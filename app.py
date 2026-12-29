#!/usr/bin/env python3
"""深渊协议 · ABYSS PROTOCOL —— 静态站点 + 1v1 房间对决 API。

前端为 Three.js 单页游戏（static/ 下的 index.html / js / css / vendor），
后端只承担两件事：托管静态资源 + 维护进程内的对战房间（临时状态，不落库）。
"""
import logging
import math
import os
import random
import secrets
import threading
import time
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

# 运行时目录：日志等运行期产物都写这里，避免污染代码目录
DATA_DIR = Path(os.environ.get("DATA_DIR", BASE_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)


def setup_logging():
    handler = logging.FileHandler(DATA_DIR / "app.log", encoding="utf-8")
    handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    logger = logging.getLogger("abyss")
    logger.setLevel(logging.INFO)
    logger.addHandler(handler)
    return logger


log = setup_logging()

START_TS = time.time()

KILL_TARGET = 5
RESPAWN_MS = 3000
MAX_PLAYERS = 2
MAX_BODY_BYTES = 32768
ROOM_IDLE_MS = 25000
SWEEP_INTERVAL_S = 10

# 竞技场出生点（与世界坐标一致：12×12 格，每格 3.2m）
SPAWNS = [
    {"x": 17.6, "z": 33.6, "yaw": 0.0},            # 0 号位（房主）：南侧，面向 -Z
    {"x": 17.6, "z": 4.8, "yaw": math.pi},         # 1 号位（加入者）：北侧，面向 +Z
]

app = Flask(__name__, static_folder=str(STATIC_DIR), static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = MAX_BODY_BYTES
app.config["JSON_SORT_KEYS"] = False

ROOMS = {}
ROOMS_LOCK = threading.RLock()


# ---------------------------------------------------------------- 工具函数
def now_ms():
    return int(time.time() * 1000)


def rid(nbytes):
    return secrets.token_hex(nbytes)


def clean_name(value):
    """昵称清洗：去控制字符、去首尾空白、限长 12。"""
    text = "" if value is None else value
    if not isinstance(text, str):
        text = str(text)
    text = "".join(ch for ch in text if not (ord(ch) < 0x20 or ord(ch) == 0x7F)).strip()
    if not text:
        text = "玩家"
    return text[:12]


def as_text(value):
    """对齐 JS 的 String(value || '')。"""
    if value is None or value is False:
        return ""
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if value == 0:
            return ""
        return str(value)
    if isinstance(value, str):
        return value
    return ""


def as_number(value):
    """只认真正的数字，其它（字符串 / 布尔 / None）一律视为非法。"""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    return float(value)


def round3(value):
    return round(value + 0.0, 3)


# ---------------------------------------------------------------- 房间模型
def new_room_id():
    for _ in range(200):
        candidate = str(1000 + random.randint(0, 8999))
        if candidate not in ROOMS:
            return candidate
    return str(1000 + random.randint(0, 8999))


def make_player(name, slot):
    spawn = SPAWNS[slot % len(SPAWNS)]
    return {
        "id": "p_" + rid(6),
        "token": rid(12),
        "name": clean_name(name),
        "slot": slot,
        "joinedAt": now_ms(),
        "lastSeen": now_ms(),
        "x": spawn["x"],
        "y": 0,
        "z": spawn["z"],
        "yaw": spawn["yaw"],
        "hp": 100,
        "kills": 0,
        "deaths": 0,
        "dead": False,
        "respawnAt": 0,
    }


def reset_for_match(room):
    for player in room["players"].values():
        spawn = SPAWNS[player["slot"] % len(SPAWNS)]
        player.update({
            "x": spawn["x"], "y": 0, "z": spawn["z"], "yaw": spawn["yaw"],
            "hp": 100, "kills": 0, "deaths": 0, "dead": False, "respawnAt": 0,
            "lastSeen": now_ms(),
        })
    room["state"] = "playing"
    room["winnerId"] = ""
    room["startedAt"] = now_ms()
    room["endedAt"] = 0


def snapshot(room):
    players = []
    for player in room["players"].values():
        players.append({
            "id": player["id"],
            "name": player["name"],
            "slot": player["slot"],
            "host": player["id"] == room["hostId"],
            "x": round3(player["x"]),
            "y": round3(player["y"]),
            "z": round3(player["z"]),
            "yaw": round3(player["yaw"]),
            "hp": player["hp"],
            "kills": player["kills"],
            "deaths": player["deaths"],
            "dead": player["dead"],
            "respawnAt": player["respawnAt"],
        })
    players.sort(key=lambda p: p["slot"])
    return {
        "roomId": room["id"],
        "state": room["state"],
        "hostId": room["hostId"],
        "winnerId": room["winnerId"],
        "killTarget": KILL_TARGET,
        "respawnMs": RESPAWN_MS,
        "now": now_ms(),
        "players": players,
    }


def authenticate(room, body):
    if not room:
        return None, "房间不存在"
    player = room["players"].get(as_text(body.get("playerId")))
    token = body.get("token")
    if player is None or not isinstance(token, str):
        return None, "房间已失效"
    if not secrets.compare_digest(player["token"].encode(), token.encode()):
        return None, "房间已失效"
    return player, None


# ---------------------------------------------------------------- 接口实现
def act_create(body):
    with ROOMS_LOCK:
        room_id = new_room_id()
        room = {
            "id": room_id, "createdAt": now_ms(), "hostId": "",
            "state": "waiting", "winnerId": "", "startedAt": 0, "endedAt": 0,
            "players": {},
        }
        host = make_player(body.get("name"), 0)
        room["players"][host["id"]] = host
        room["hostId"] = host["id"]
        ROOMS[room_id] = room
        log.info("create room=%s host=%s", room_id, host["id"])
        return {"playerId": host["id"], "token": host["token"],
                "roomId": room_id, "room": snapshot(room)}


def act_join(body):
    with ROOMS_LOCK:
        room_id = as_text(body.get("roomId")).strip()
        room = ROOMS.get(room_id)
        if not room:
            return {"error": "房间不存在，请核对房号"}
        if room["state"] == "playing":
            return {"error": "对局已经开始，无法加入"}
        if len(room["players"]) >= MAX_PLAYERS:
            return {"error": "房间已满（仅支持 1 对 1）"}
        # 取最小的空闲出生位：房主离开后剩余玩家仍占着 slot 1，按人数取会撞位
        used_slots = {p["slot"] for p in room["players"].values()}
        slot = next((i for i in range(MAX_PLAYERS) if i not in used_slots), len(room["players"]))
        player = make_player(body.get("name"), slot)
        room["players"][player["id"]] = player
        log.info("join room=%s player=%s", room_id, player["id"])
        return {"playerId": player["id"], "token": player["token"],
                "roomId": room_id, "room": snapshot(room)}


def act_start(body):
    with ROOMS_LOCK:
        room = ROOMS.get(as_text(body.get("roomId")))
        player, err = authenticate(room, body)
        if err:
            return {"error": err}
        if room["hostId"] != player["id"]:
            return {"error": "只有房主可以开始对决"}
        if room["state"] == "playing":
            return {"error": "对局进行中"}
        if len(room["players"]) < MAX_PLAYERS:
            return {"error": "需要两名玩家才能开始"}
        for other in room["players"].values():
            other["lastSeen"] = now_ms()
        reset_for_match(room)
        log.info("start room=%s", room["id"])
        return {"room": snapshot(room)}


def act_sync(body):
    with ROOMS_LOCK:
        room = ROOMS.get(as_text(body.get("roomId")))
        player, err = authenticate(room, body)
        if err:
            return {"error": err}
        now = now_ms()
        player["lastSeen"] = now

        # 客户端上报自身状态（位置 / 朝向 / 血量）
        self_state = body.get("self")
        if isinstance(self_state, dict) and not player["dead"]:
            for key, low, high in (("x", -200, 200), ("y", 0, 50), ("z", -200, 200)):
                value = as_number(self_state.get(key))
                if value is not None:
                    player[key] = max(low, min(high, value))
            yaw = as_number(self_state.get("yaw"))
            if yaw is not None:
                player["yaw"] = yaw
            hp = as_number(self_state.get("hp"))
            if hp is not None:
                player["hp"] = max(1, min(100, int(hp + 0.5)))

        # 命中结算（服务端权威）
        hits = body.get("hits")
        if room["state"] == "playing" and isinstance(hits, list):
            for hit in hits[:24]:
                if room["state"] != "playing" or player["dead"]:
                    break
                if not isinstance(hit, dict):
                    continue
                target = room["players"].get(as_text(hit.get("target")))
                if not target or target["id"] == player["id"] or target["dead"]:
                    continue
                damage = as_number(hit.get("dmg"))
                if damage is None or damage <= 0:
                    continue
                damage = min(200.0, damage)
                target["hp"] = max(0.0, target["hp"] - damage)
                if target["hp"] <= 0:
                    target["hp"] = 0
                    target["dead"] = True
                    target["deaths"] += 1
                    target["respawnAt"] = now + RESPAWN_MS
                    player["kills"] += 1
                    if player["kills"] >= KILL_TARGET and room["state"] == "playing":
                        room["state"] = "ended"
                        room["winnerId"] = player["id"]
                        room["endedAt"] = now

        # 复活判定
        if room["state"] == "playing":
            for other in room["players"].values():
                if other["dead"] and now >= other["respawnAt"]:
                    spawn = SPAWNS[other["slot"] % len(SPAWNS)]
                    other.update({
                        "dead": False, "hp": 100,
                        "x": spawn["x"], "y": 0, "z": spawn["z"], "yaw": spawn["yaw"],
                        "respawnAt": 0,
                    })

        return {"room": snapshot(room)}


def act_leave(body):
    with ROOMS_LOCK:
        room = ROOMS.get(as_text(body.get("roomId")))
        player, err = authenticate(room, body)
        if err:
            return {"left": True}
        del room["players"][player["id"]]
        remaining = list(room["players"].keys())
        if not remaining:
            ROOMS.pop(room["id"], None)
            log.info("close room=%s", room["id"])
            return {"left": True, "closed": True}
        if room["hostId"] == player["id"]:
            room["hostId"] = remaining[0]
        # 只剩一人：回到等待状态
        room["state"] = "waiting"
        room["winnerId"] = ""
        for other in room["players"].values():
            other.update({"kills": 0, "deaths": 0, "hp": 100,
                          "dead": False, "respawnAt": 0})
        return {"left": True, "room": snapshot(room)}


def act_state(body):
    with ROOMS_LOCK:
        room = ROOMS.get(as_text(body.get("roomId")))
        player, err = authenticate(room, body)
        if err:
            return {"error": err}
        player["lastSeen"] = now_ms()
        return {"room": snapshot(room)}


HANDLERS = {
    "create": act_create,
    "join": act_join,
    "start": act_start,
    "sync": act_sync,
    "leave": act_leave,
    "state": act_state,
}


# ---------------------------------------------------------------- 后台清理
def sweep_rooms():
    while True:
        time.sleep(SWEEP_INTERVAL_S)
        now = now_ms()
        with ROOMS_LOCK:
            stale = [rid_ for rid_, room in ROOMS.items()
                     if all(now - p["lastSeen"] >= ROOM_IDLE_MS
                            for p in room["players"].values())]
            for rid_ in stale:
                ROOMS.pop(rid_, None)
                log.info("sweep room=%s", rid_)


threading.Thread(target=sweep_rooms, name="room-sweep", daemon=True).start()


# ---------------------------------------------------------------- 路由
@app.get("/healthz")
def healthz():
    return "ok", 200


@app.get("/api/health")
def api_health():
    return jsonify(ok=True, rooms=len(ROOMS), uptime=int(time.time() - START_TS))


@app.post("/api/pvp/<action>")
def api_pvp(action):
    handler = HANDLERS.get(action)
    if handler is None:
        return jsonify(ok=False, error="未知接口"), 404
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify(ok=False, error="请求格式错误"), 400
    try:
        out = handler(body)
    except Exception:  # 未预料的异常不向客户端抛栈
        log.exception("handler error action=%s", action)
        return jsonify(ok=False, error="服务端异常"), 500
    if isinstance(out, dict) and out.get("error"):
        return jsonify(ok=False, error=out["error"])
    return jsonify(ok=True, data=out)


@app.errorhandler(413)
def too_large(_err):
    return jsonify(ok=False, error="请求格式错误"), 400


@app.get("/")
def index():
    return send_from_directory(STATIC_DIR, "index.html")


if __name__ == "__main__":
    print("本地调试请用：flask --app app run --port 8000 --host 0.0.0.0")
    print("线上由 gunicorn 启动：gunicorn app:app")
