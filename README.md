# 深渊协议 · ABYSS PROTOCOL

> 仓库地址：https://github.com/FQM-0/culiu-Ethan

## 项目简介

《深渊协议》是一款运行在浏览器里的第一人称射击游戏。设施 09 在海底 3.2 km 处失联 47 小时，玩家扮演特勤队员下潜重启核心并撤离。整个游戏是 Three.js 单页应用，枪械、人物、掩体等模型由 Blender 脚本生成后烘焙成 JS 几何数据，不依赖任何外部模型文件；Flask 只负责托管静态资源并维护 1v1 房间对决的房间状态。

## 主要功能

- **故事模式（25 章）**：从「第一章 · 深渊苏醒」到「第二十五章 · 诺曼底登陆」，每章有独立地点、简报与任务目标；第十八章「覆灭行动」、第二十三章「黑匣终局」各拆 4 个小节；目标类型覆盖潜行 STEALTH、限时骇入 BREACH、掩护 OVERWATCH、撤离等（`static/js/story.js`、`static/js/storymaps.js`）
- **开放战场**：A / B / C 三点争夺，友军与敌军实时计分，阵亡后重新部署（`static/js/battle.js`）
- **1v1 房间对决**：创建房间拿到 4 位房号，对手输码加入，房主开局；先 5 杀获胜，阵亡 3 秒后在出生点复活；客户端 120 ms 轮询同步，命中与击杀由服务端结算（`static/js/pvp.js` + `app.py`）
- **军械库与改装台**：24 把枪械（突击步枪 / 霰弹 / 狙击 / 电磁轨道枪 / 冲锋枪 / 机枪 / 手枪 / 左轮），按枪械单独购买改装件与涂装，另有 4 套人物皮肤；金币通过战斗结算获得（`static/js/armory.js`、`static/js/weapons.js`）
- **枪械系统**：主/副武器切换、弹匣与备弹、换弹、开镜与红点/全息镜内画面、后坐力与扩散、命中/爆头反馈、枪械动画（`static/js/weapons.js`、`static/js/handmodels.js`）
- **敌人与 Boss**：巡逻敌人、直升机支援、Boss「守望者 WARDEN」独立血条（`static/js/enemies.js`、`static/js/heli.js`、`static/js/boss.js`）
- **本地账号系统**：账号名本机唯一（忽略大小写），密码以随机盐 + 2000 轮迭代 SHA-256 保存，每个账号拥有独立 UID 与独立游戏存档，退出登录即写档（`static/js/login.js`）
- **画面表现**：UnrealBloom 后处理、程序化噪声贴图、受击闪屏与方向指示、目标路径指示牌、过场字幕（`static/js/fx.js`、`static/vendor/postprocessing/*`）

## 技术栈

| 层 | 技术 |
|---|---|
| 前端框架 | 原生 JS + Three.js（`static/vendor/three.min.js`），无构建步骤 |
| 后处理 | EffectComposer / RenderPass / ShaderPass / UnrealBloomPass / MaskPass |
| 模型来源 | Blender 3 建模，`blender/build_guns.py`、`build_models.py`、`build_mods.py` 导出并烘焙为 `static/js/blenderguns.js`、`blendermods.js`、`blendermodels.js` |
| 后端 | Python 3.13 + Flask 3.1，静态托管 + 房间 API，房间状态保存在进程内存 |
| 线上运行 | gunicorn（`gunicorn app:app`） |
| 数据存储 | 浏览器 localStorage（账号 / 存档 / 金币）；服务端仅运行时日志写入 `DATA_DIR` |

## 项目架构

```
abyss/
├── app.py                      Flask 入口：静态托管 + /healthz + /api/pvp/*
├── requirements.txt            flask==3.1.3 / gunicorn==23.0.0
├── check.py                    deploy-kit-v1 部署自检（12 项）
├── logo.png                    项目封面（854×480）
├── static/
│   ├── index.html              单页骨架：登录页、标题页、军械库、改装台、故事模式、房间对决、结算
│   ├── css/style.css           全部界面与 HUD 样式
│   ├── js/
│   │   ├── login.js            本地账号系统（加盐迭代哈希、会话恢复）
│   │   ├── main.js             场景装配、主循环、输入与状态机
│   │   ├── level.js            设施关卡几何、碰撞与可交互物
│   │   ├── weapons.js          24 把枪械参数、射击与后坐力
│   │   ├── armory.js           军械库、改装台、金币与皮肤
│   │   ├── enemies.js / boss.js / heli.js   敌人、Boss、直升机
│   │   ├── story.js / storymaps.js         25 章战役与地图生成
│   │   ├── battle.js           开放战场占点模式
│   │   ├── pvp.js              房间对决客户端（大厅、竞技场、同步）
│   │   ├── blenderguns.js / blendermods.js / blendermodels.js  Blender 烘焙几何
│   │   └── handmodels.js / playerrig.js / audio.js / fx.js / noise.js
│   └── vendor/                 three.min.js 与后处理着色器
├── blender/                    .blend 源文件与 build_*.py 导出脚本
├── *需求文档.md                 建模 / 骨骼 / 任务扩充 / 手模重制的设计文档
└── data/                       运行时目录（自动创建，已被 .gitignore 忽略）
```

### 接口表（`app.py`）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 返回 `static/index.html` |
| GET | `/healthz` | 健康检查，返回纯文本 `ok`，不查任何状态 |
| GET | `/api/health` | 房间数量与进程运行时长 |
| POST | `/api/pvp/create` | 建房，返回 `playerId` / `token` / 4 位 `roomId` 与房间快照 |
| POST | `/api/pvp/join` | 按房号加入（仅等待中、最多 2 人） |
| POST | `/api/pvp/start` | 房主开局，重置击杀与位置 |
| POST | `/api/pvp/sync` | 上报自身位置/血量、提交命中、拉取房间快照（同时处理复活与胜负判定） |
| POST | `/api/pvp/leave` | 离开房间，人走光即销毁房间 |
| POST | `/api/pvp/state` | 只读拉取房间快照 |

房间为临时状态：每 10 秒清理一次，25 秒无心跳的房间会被回收；服务重启后房间不保留。

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DATA_DIR` | 项目根目录下的 `data/` | 运行时目录，日志 `app.log` 写在这里；部署时应指向可写且不随代码覆盖的路径 |

本项目的业务数据全部在浏览器 localStorage 中，服务端不落库，因此没有数据库文件。

## 本地运行 / 部署

```bash
pip install -r requirements.txt

# 本地调试（房间对决需要 http 访问，file:// 打开会提示「需要联网版本」）
flask --app app run --port 8000 --host 0.0.0.0

# 线上
gunicorn app:app
```

注意：房间状态保存在进程内存中，线上务必保持**单 worker**（gunicorn 默认即 1 个 sync worker），多 worker 会让两个玩家落进不同的房间表。

## 自检

```bash
python check.py
```

通过后输出「全部 12 项通过，可以提交到 GitHub 了」。
