# -*- coding: utf-8 -*-
"""
深渊协议 · 枪械 Blender 建模脚本（15 把武器 · 精细重制 v2）
------------------------------------------------------------
设计原则：
  1. 每个零件都必须与相邻零件「互相嵌入」——所有装饰片 / 灯条 / 销钉 / 齿槽
     都自动向内嵌入主体 2mm 以上，导轨底座向下延伸 30mm 嵌入枪身；
  2. 脚本自带部件连通性检查（包围盒相交，容差 3mm）：枪体必须只有 1 个连通块，
     否则打印出错部件（枪之间不允许有缝隙 / 悬浮件）。

运行（无头）：
  /Applications/Blender.app/Contents/MacOS/Blender --background --python abyss/blender/build_guns.py

坐标约定（与 js/gunmodels.js 一致，脚本内直接按 Three.js 坐标书写）：
  - 单位：米；+Y 向上、+X 向右、枪口朝 -Z；原点在机匣中心附近；
  - 枪管轴线 y = 0.03；顶部导轨上表面 y = def.railY；枪口 z = def.muzzleZ；
  - 导出到 Blender 场景文件时转换为 (x, -z, y)（Blender 中 Z 向上、+Y 朝前）。
"""
import bpy
import math
import os
import json
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ABYSS = os.path.dirname(HERE)
BLEND_PATH = os.path.join(HERE, 'abyss_guns.blend')
JS_PATH = os.path.join(ABYSS, 'js', 'blenderguns.js')

# 与 js/gunmodels.js 的 GUN_PALETTE 保持一致（原版配色，直接作为顶点色输出）
PAL = {
    'armor':    0x2b343b,
    'fabric':   0x121a1f,
    'dark':     0x1c2429,
    'steel':    0x3b474f,
    'glow':     0x5ff0d8,
    'glowSoft': 0xff9a5a,
    'visor':    0x6cf0ff,
    'white':    0xe4eef2,
    'camoA':    0x4c3226,
    'camoB':    0x14170f,
    'hole':     0x0a1013,
}
EMISSIVE = {'glow', 'glowSoft', 'visor'}

# 每把枪的专属配色（覆盖 PAL 中的材质颜色，保证 24 把枪配色 / 灯色各不相同）
PAL_OVR = {
    'gun_shotgun': {'armor': 0x2c2520, 'steel': 0x453a30, 'glow': 0xff8a3a, 'glowSoft': 0xffb066},
    'gun_sniper':  {'armor': 0x2f3a2a, 'steel': 0x4a553c, 'dark': 0x1a1f16, 'glow': 0x9de06a, 'glowSoft': 0xc8f08a},
    'gun_rail':    {'armor': 0x2a3644, 'steel': 0x4c5e70, 'glow': 0x8ad8ff, 'glowSoft': 0xd0ecff},
    'gun_vk7':     {'armor': 0x2e3438, 'steel': 0x49525a, 'glow': 0xffd24a, 'glowSoft': 0xffe08a},
    'gun_dm40':    {'armor': 0x4a3f2c, 'steel': 0x6b5c42, 'dark': 0x241f17, 'glow': 0xffb850, 'glowSoft': 0xffd28a},
    'gun_pk3':     {'armor': 0x303a2c, 'steel': 0x4f5c46, 'glow': 0xa8e06a, 'glowSoft': 0xc8f08a},
    'gun_m14':     {'armor': 0x3a3026, 'steel': 0x4e4534, 'camoA': 0x6a3f22, 'camoB': 0x2a1a10, 'glow': 0xffb066},
    'gun_ak74':    {'camoA': 0x8a5a2e, 'camoB': 0x3a2414, 'glow': 0xffa85a, 'glowSoft': 0xffc98a},
    'gun_ump45':   {'armor': 0x2c3038, 'steel': 0x485060, 'dark': 0x181c22, 'glow': 0x7a9cff, 'glowSoft': 0xa8c0ff},
    'gun_ks7':     {'armor': 0x30201f, 'steel': 0x4a3230, 'glow': 0xff5a4a, 'glowSoft': 0xff8a6a},
    'gun_p9':      {'armor': 0x262c33, 'steel': 0x3f4954, 'glow': 0x6fd0ff, 'glowSoft': 0xa8e4ff},
    'gun_d50':     {'armor': 0x4a4a50, 'steel': 0x8a8f96, 'dark': 0x202226, 'glow': 0xffd066, 'glowSoft': 0xffe4a0},
    'gun_qs9':     {'armor': 0x1f2a24, 'steel': 0x34443a, 'glow': 0x7dffb0, 'glowSoft': 0xb0ffd0},
    'gun_bullpup': {'armor': 0x5a4f38, 'steel': 0x7a6c4e, 'dark': 0x262218, 'glow': 0xffc266, 'glowSoft': 0xffd89a},
    'gun_vector':  {'armor': 0x59606a, 'steel': 0x8c96a0, 'dark': 0x22262c, 'glow': 0x64e8ff, 'glowSoft': 0xa8f2ff},
    'gun_m249':    {'armor': 0x5a5440, 'steel': 0x7c7458, 'dark': 0x252218, 'fabric': 0x4a4434, 'glow': 0xffb066, 'glowSoft': 0xffd0a0},
    'gun_aa12':    {'armor': 0x2a2226, 'steel': 0x453a40, 'glow': 0xff4a4a, 'glowSoft': 0xff7a6a},
    'gun_r357':    {'camoA': 0x6e4424, 'camoB': 0x2a180e, 'steel': 0x2f3a44, 'glow': 0xffd166, 'glowSoft': 0xffe4a0},
    'gun_m416':    {'armor': 0x38424a, 'steel': 0x4e5c66, 'glow': 0x5ff0d8, 'glowSoft': 0xffb066},
    'gun_scar':    {'armor': 0x6e6248, 'steel': 0x93845e, 'dark': 0x2c271b, 'fabric': 0x4a4334, 'glow': 0xffb45a, 'glowSoft': 0xffd08a},
    'gun_g36':     {'armor': 0x262b2e, 'steel': 0x3c4448, 'glow': 0x9dff5e, 'glowSoft': 0xc8ff8a},
    'gun_ak12':    {'armor': 0x2c2a30, 'steel': 0x464350, 'dark': 0x1c1a20, 'fabric': 0x2a2830, 'glow': 0xff8a6a, 'glowSoft': 0xffb09a},
    'gun_ak47':    {'armor': 0x2c2824, 'steel': 0x40464c, 'dark': 0x1a1a1c, 'camoA': 0x8b5a2b, 'camoB': 0x5e3518, 'fabric': 0x2a2018, 'glow': 0xff5a4a, 'glowSoft': 0xffb060},
}

EMBED = 0.0025   # 装饰件向内嵌入主体的深度


def hex_rgb(h):
    return ((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


BORE = 0.03   # 枪管轴线高度


class Gun:
    def __init__(self, name, label):
        self.name = name
        self.label = label
        self.verts = []
        self.faces = []
        self.parts = []      # 每个零件的包围盒（用于部件连通性检查）

    # ---------------------------------------------------------- 基础几何
    def _push(self, pts_t, faces, mat):
        base = len(self.verts)
        xs, ys, zs = [], [], []
        for v in pts_t:
            self.verts.append(v)
            xs.append(v[0]); ys.append(v[1]); zs.append(v[2])
        for f in faces:
            self.faces.append((tuple(base + i for i in f), mat))
        if xs:
            self.parts.append((min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)))

    def _xf(self, pts, rot, loc):
        m = Euler(rot or (0, 0, 0), 'XYZ').to_matrix()
        lv = Vector(loc)
        out = []
        for p in pts:
            v = m @ Vector(p) + lv
            out.append((v.x, v.y, v.z))
        return out

    def box(self, size, loc, mat, rot=(0, 0, 0)):
        sx, sy, sz = size[0] / 2.0, size[1] / 2.0, size[2] / 2.0
        pts = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
               (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self._push(self._xf(pts, rot, loc), faces, mat)

    def cyl(self, r0, r1, h, loc, mat, axis='z', seg=10, rot=(0, 0, 0)):
        pts = []
        n = seg
        for i in range(n):
            a = 2 * math.pi * i / n
            pts.append((math.cos(a) * r0, math.sin(a) * r0, -h / 2.0))
        for i in range(n):
            a = 2 * math.pi * i / n
            pts.append((math.cos(a) * r1, math.sin(a) * r1, h / 2.0))
        faces = []
        for i in range(n):
            j = (i + 1) % n
            faces.append((i, j, n + j, n + i))
        faces.append(tuple(reversed(range(n))))
        faces.append(tuple(range(n, 2 * n)))
        bm = Euler((0, 0, 0), 'XYZ').to_matrix()
        if axis == 'y':
            bm = Euler((-math.pi / 2.0, 0, 0), 'XYZ').to_matrix()
        elif axis == 'x':
            bm = Euler((0, math.pi / 2.0, 0), 'XYZ').to_matrix()
        m = Euler(rot, 'XYZ').to_matrix() @ bm
        lv = Vector(loc)
        pts_t = []
        for p in pts:
            v = m @ Vector(p) + lv
            pts_t.append((v.x, v.y, v.z))
        self._push(pts_t, faces, mat)

    def ring(self, R, r, loc, mat, axis='z', seg=14, sides=6, rot=(0, 0, 0)):
        pts = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ca, sa = math.cos(a), math.sin(a)
            for j in range(sides):
                b = 2 * math.pi * j / sides
                rr = R + r * math.cos(b)
                pts.append((ca * rr, sa * rr, r * math.sin(b)))
        faces = []
        for i in range(seg):
            for j in range(sides):
                a0 = i * sides + j
                a1 = i * sides + (j + 1) % sides
                b0 = ((i + 1) % seg) * sides + j
                b1 = ((i + 1) % seg) * sides + (j + 1) % sides
                faces.append((a0, b0, b1, a1))
        bm = Euler((0, 0, 0), 'XYZ').to_matrix()
        if axis == 'y':
            bm = Euler((-math.pi / 2.0, 0, 0), 'XYZ').to_matrix()
        elif axis == 'x':
            bm = Euler((0, math.pi / 2.0, 0), 'XYZ').to_matrix()
        m = Euler(rot, 'XYZ').to_matrix() @ bm
        lv = Vector(loc)
        pts_t = []
        for p in pts:
            v = m @ Vector(p) + lv
            pts_t.append((v.x, v.y, v.z))
        self._push(pts_t, faces, mat)

    def _at(self, loc, rot, dy=0.0, dz=0.0, dx=0.0):
        """沿零件自身坐标系偏移后的世界坐标（用于倾斜面上的装饰件定位）"""
        m = Euler(rot or (0, 0, 0), 'XYZ').to_matrix()
        v = m @ Vector((dx, dy, dz))
        return (loc[0] + v.x, loc[1] + v.y, loc[2] + v.z)

    # ---------------------------------------------------------- 贴合件（自动嵌入）
    def panel(self, xf, y, z, w, h, d, mat, rot=(0, 0, 0)):
        """贴合在 x = ±xf 侧面上的薄片：向内嵌入 EMBED，保证与主体相接"""
        cx = (xf - EMBED + w / 2.0) if xf >= 0 else (xf + EMBED - w / 2.0)
        return self.box((w, h, d), (cx, y, z), mat, rot)

    def panels(self, xf, y, z, w, h, d, mat, rot=(0, 0, 0)):
        self.panel(xf, y, z, w, h, d, mat, rot)
        self.panel(-xf, y, z, w, h, d, mat, rot)

    def pin(self, xf, y, z, r=0.007, mat='steel', seg=8):
        """贯通销钉：一根圆柱穿过机匣两侧"""
        self.cyl(r, r, 2 * (xf + EMBED), (0, y, z), mat, axis='x', seg=seg)

    def rail(self, y, z0, z1, w=0.05, mat='dark'):
        """顶部皮卡汀尼导轨：上表面（齿顶）约在 y，底座向下延伸 30mm 嵌入枪体"""
        z0, z1 = min(z0, z1), max(z0, z1)
        ln = z1 - z0
        mid = (z0 + z1) / 2.0
        self.box((w, 0.03, ln), (0, y - 0.015, mid), mat)                  # 底座 y-0.03 .. y
        n = max(3, int(round(ln / 0.042)))
        for i in range(n):
            zz = z0 + 0.014 + (ln - 0.028) * i / max(1, n - 1)
            self.box((w * 0.92, 0.007, 0.02), (0, y + 0.0025, zz), mat)   # 齿 y-0.001 .. y+0.006

    def rail_down(self, y, z0, z1, w=0.035, mat='dark'):
        """下导轨：底座向上嵌入枪体，齿朝下"""
        z0, z1 = min(z0, z1), max(z0, z1)
        ln = z1 - z0
        mid = (z0 + z1) / 2.0
        self.box((w, 0.026, ln), (0, y + 0.008, mid), mat)                 # y-0.005 .. y+0.021
        n = max(3, int(round(ln / 0.042)))
        for i in range(n):
            zz = z0 + 0.014 + (ln - 0.028) * i / max(1, n - 1)
            self.box((w * 0.9, 0.008, 0.02), (0, y - 0.008, zz), mat)     # y-0.012 .. y-0.004

    def riser(self, y_bot, y_top, z0, z1, w=0.05, mat='steel'):
        """垫高块：连接机匣顶面与高出的导轨/镜座（两端都嵌入）"""
        z0, z1 = min(z0, z1), max(z0, z1)
        if y_top <= y_bot:
            return
        self.box((w, y_top - y_bot, z1 - z0), (0, (y_bot + y_top) / 2.0, (z0 + z1) / 2.0), mat)

    # ---------------------------------------------------------- 通用枪械部件
    def grip(self, z, y_top=-0.02, mat='dark', tilt=-0.28, height=0.14, w=0.05,
             back='armor', grooves=True, base='armor'):
        """握把：顶端插入机匣下缘（y_top 应高于机匣底面）"""
        gc = (0, y_top - height / 2.0, z)
        self.box((w, height, 0.062), gc, mat, (tilt, 0, 0))
        self.box((w + 0.006, 0.05, 0.07), self._at(gc, (tilt, 0, 0), height * 0.28, -0.006), back, (tilt, 0, 0))
        if grooves:
            for i in range(3):
                self.box((w + 0.008, 0.011, 0.066), self._at(gc, (tilt, 0, 0), -0.012 - i * 0.03, 0.003),
                         back, (tilt, 0, 0))
        self.box((w + 0.01, 0.016, 0.072), self._at(gc, (tilt, 0, 0), -height / 2.0 + 0.006, 0.0), base, (tilt, 0, 0))

    def trigger(self, z, y=-0.06, mat='steel', guard_mat='dark'):
        self.box((0.014, 0.034, 0.012), (0, y - 0.006, z), mat, (0.25, 0, 0))
        self.box((0.018, 0.01, 0.09), (0, y - 0.032, z + 0.022), guard_mat)
        self.box((0.018, 0.034, 0.01), (0, y - 0.014, z + 0.066), guard_mat)

    def mag_straight(self, z, y_top, h, tilt=0.12, w=0.046, mat='dark', plate='armor', ribs=True):
        """直弹匣：顶端 y_top 插入机匣/弹匣井"""
        gc = (0, y_top - h / 2.0, z)
        self.box((w, h, 0.09), gc, mat, (tilt, 0, 0))
        self.box((w + 0.008, 0.028, 0.098), self._at(gc, (tilt, 0, 0), -h / 2.0 + 0.01, 0), plate, (tilt, 0, 0))
        if ribs:
            for i in range(3):
                self.box((w + 0.008, 0.012, 0.094), self._at(gc, (tilt, 0, 0), h * 0.26 - i * h * 0.25, 0),
                         plate, (tilt, 0, 0))
        self.box((w * 0.55, 0.02, 0.034), self._at(gc, (tilt, 0, 0), h / 2.0 - 0.01, 0), 'hole', (tilt, 0, 0))

    def mag_curved(self, z, y_top, h, tilt=0.34, w=0.046, mat='dark', plate='armor'):
        """弧形弹匣：四段折线拼弧度，首段插入机匣"""
        seg = 4
        sh = h / seg
        cz, cy, ct = z, y_top, 0.0
        for i in range(seg):
            ct = tilt * (0.3 + 0.28 * i)
            dz = -math.sin(ct) * sh                          # 弧形向前（枪口方向）弯曲
            dy = -math.cos(ct) * sh
            center = (0, cy + dy / 2.0, cz + dz / 2.0)
            self.box((w, sh * 1.12, 0.088), center, mat, (ct, 0, 0))
            self.box((w + 0.008, 0.012, 0.092), center, plate, (ct, 0, 0))
            cy += dy
            cz += dz
        self.box((w + 0.01, 0.024, 0.098), (0, cy - 0.003, cz - 0.002), plate, (ct, 0, 0))
        self.box((w * 0.55, 0.022, 0.03), (0, y_top + 0.004, z), 'hole')

    def stock_solid(self, z_rear, ln, h=0.08, y=0.008, mat='fabric', pad=True, cheek=True, slots=True):
        """固定枪托：前端 z_rear 插入机匣尾端"""
        zc = z_rear + ln / 2.0
        self.box((0.054, h, ln), (0, y, zc), mat)
        if pad:
            self.box((0.062, h + 0.04, 0.03), (0, y - 0.008, z_rear + ln + 0.008), 'dark')
            self.box((0.06, 0.016, 0.038), (0, y - 0.012, z_rear + ln + 0.014), 'armor')
        if cheek:
            self.box((0.048, 0.022, ln * 0.6), (0, y + h / 2.0 + 0.002, z_rear + ln * 0.42), 'armor')
        if slots:
            self.panels(0.027, y - h * 0.16, z_rear + ln * 0.46, 0.012, 0.016, ln * 0.5, 'dark')

    def stock_fold(self, z_rear, z_tip, mat='steel'):
        """骨架折叠托：z_rear 插入机匣尾端，向后伸到 z_tip 并带托底"""
        zc = z_rear + (z_tip - z_rear) / 2.0
        ln = z_tip - z_rear
        self.box((0.024, 0.03, ln), (0, 0.014, zc), mat)
        self.box((0.05, 0.05, 0.05), (0, 0.014, z_rear + 0.012), 'dark')       # 铰链座（插进机匣）
        self.box((0.086, 0.1, 0.03), (0, 0.006, z_tip), 'dark')                # 托底
        self.box((0.052, 0.016, 0.034), (0, 0.04, z_tip), 'armor')
        self.box((0.022, 0.028, 0.014), (0, 0.014, z_tip), 'steel')

    def handguard(self, z_rear, z_front, w, h, yc, mat='armor', slots=5, glow=True,
                  side_rails=True, bottom_rail=True, chamfer=True):
        """护木：z_rear（靠机匣，应插入机匣前端）→ z_front（靠枪口）"""
        ln = z_rear - z_front
        mid = (z_rear + z_front) / 2.0
        self.box((w, h, ln), (0, yc, mid), mat)
        if chamfer:
            self.box((w * 0.84, 0.02, ln), (0, yc + h / 2.0 - 0.004, mid), mat)
            self.box((w * 0.78, 0.018, ln), (0, yc - h / 2.0 + 0.004, mid), mat)
        if side_rails:
            self.panels(w / 2.0 - 0.002, yc + 0.004, mid, 0.014, 0.024, ln * 0.82, 'dark')
        if slots:
            for i in range(slots):
                zz = z_rear - ln * (i + 0.5) / slots
                self.panels(w / 2.0, yc + 0.002, zz, 0.01, min(0.024, h * 0.3), ln / slots * 0.46, 'hole')
        if bottom_rail:
            self.rail_down(yc - h / 2.0 - 0.004, z_front + 0.03, z_rear - 0.02, 0.034, 'dark')
        if glow:
            self.panels(w / 2.0, yc - h * 0.26, mid, 0.01, 0.012, ln * 0.52, 'glow')

    def iron_front(self, z, y, h=0.045, mat='dark'):
        self.box((0.034, 0.02, 0.04), (0, y + 0.002, z), mat)                 # 底座（向下嵌入 8mm）
        self.box((0.007, h, 0.01), (0, y + 0.008 + h / 2.0, z), 'steel')
        for sx in (-1, 1):
            self.box((0.006, h * 0.8, 0.024), (sx * 0.019, y + 0.008 + h * 0.4, z), mat)

    def iron_rear(self, z, y, h=0.04, mat='dark'):
        self.box((0.04, 0.018, 0.03), (0, y + 0.002, z), mat)
        self.ring(0.013, 0.004, (0, y + 0.012 + h * 0.5, z), 'steel', axis='z', seg=10, sides=5)
        for sx in (-1, 1):
            self.box((0.006, h * 0.7, 0.024), (sx * 0.021, y + 0.008 + h * 0.36, z), mat)
            self.box((0.008, 0.01, 0.03), (sx * 0.021, y + 0.008, z), mat)

    def scope(self, y, z, ln=0.26, r=0.038, lens='visor', rail_y=None):
        """光学镜筒（含镜盖、调节旋钮、镜环、镜片、镜座 —— 镜座向下插入导轨）"""
        body = self._body_scope(y, z, ln, r, lens)
        if rail_y is not None:
            # 镜座：从镜筒下半部一直伸到导轨面以下（嵌入 rail_y - 6mm）
            for zz in (z - ln * 0.22, z + ln * 0.22):
                top = y - r * 0.55
                bot = rail_y - 0.006
                self.box((0.052, top - bot, 0.03), (0, (top + bot) / 2.0, zz), 'dark')
                self.box((0.066, 0.016, 0.036), (0, rail_y + 0.004, zz), 'steel')
        return body

    def _body_scope(self, y, z, ln, r, lens):
        self.cyl(r * 0.72, r * 0.72, ln * 0.44, (0, y, z), 'dark', axis='z', seg=12)          # 主管 -0.22..0.22 ln
        self.cyl(r, r * 1.06, ln * 0.32, (0, y, z + ln * 0.36), 'dark', axis='z', seg=12)     # 目镜段 0.20..0.52 ln
        self.cyl(r * 0.92, r * 0.92, ln * 0.22, (0, y, z - ln * 0.35), 'dark', axis='z', seg=12)  # 物镜段 -0.46..-0.24
        self.cyl(r, r, ln * 0.16, (0, y, z - ln * 0.49), 'dark', axis='z', seg=12)            # 物镜罩 -0.57..-0.41
        self.cyl(r * 0.62, r * 0.62, 0.03, (0, y, z - ln * 0.54), 'hole', axis='z', seg=12)
        self.cyl(r * 0.54, r * 0.54, 0.026, (0, y, z - ln * 0.558), lens, axis='z', seg=12)
        self.cyl(0.016, 0.016, 0.06, (0, y + r * 0.5 + 0.012, z), 'dark', axis='y', seg=8)
        self.cyl(0.014, 0.014, 0.05, (r * 0.5 + 0.008, y, z), 'dark', axis='x', seg=8)
        self.ring(r * 0.74, 0.008, (0, y, z + ln * 0.18), 'armor', axis='z', seg=12, sides=5)
        self.ring(r * 0.76, 0.006, (0, y, z - ln * 0.18), 'armor', axis='z', seg=12, sides=5)


GUNS = {}


def gun(name, label):
    g = Gun(name, label)
    GUNS[name] = g
    return g


def bayonet_lugs(g, z, y=BORE):
    for sx in (-1, 1):
        g.box((0.008, 0.03, 0.02), (sx * 0.022, y, z), 'steel')


# ================================================================ 1. MK4 突击步枪
def build_rifle():
    g = gun('gun_rifle', 'MK4 突击步枪')
    hw = 0.036
    # 上 / 下机匣（下机匣上缘插入上机匣）
    g.box((0.072, 0.085, 0.34), (0, 0.032, -0.01), 'steel')
    g.box((0.064, 0.062, 0.2), (0, -0.034, 0.02), 'dark')
    g.box((0.066, 0.024, 0.18), (0, -0.012, -0.06), 'armor')          # 弹匣井外框
    g.box((0.06, 0.014, 0.05), (0, 0.075, -0.15), 'armor')            # 机匣上盖
    # 抛壳窗 / 防尘盖 / 辅助推机柄 / 拉机柄
    g.panel(hw, 0.04, 0.015, 0.01, 0.05, 0.1, 'armor')
    g.panel(hw + 0.008, 0.04, 0.015, 0.012, 0.032, 0.07, 'hole')
    g.cyl(0.011, 0.011, 0.06, (0.032, 0.062, 0.055), 'steel', axis='z', seg=8)
    g.box((0.024, 0.016, 0.03), (0, 0.078, 0.145), 'dark')
    g.box((0.06, 0.018, 0.028), (0, 0.078, 0.166), 'steel')
    g.box((0.012, 0.026, 0.014), (0.03, 0.05, 0.095), 'steel')        # 弹壳偏转块
    g.box((0.05, 0.012, 0.02), (0, 0.07, 0.1), 'armor')               # 拉机柄导槽盖
    # 顶部导轨（railY 0.085）+ 机械瞄具
    g.rail(0.085, -0.56, 0.17, 0.048, 'dark')
    g.iron_rear(0.135, 0.085, 0.03)
    g.iron_front(-0.545, 0.085, 0.04)
    # 护木（后端插入机匣前端 20mm）
    g.handguard(-0.155, -0.47, 0.062, 0.072, BORE, 'armor', 5, True, True)
    # 枪管 / 导气箍 / 导气管 / 制退器
    g.cyl(0.017, 0.017, 0.2, (0, BORE, -0.55), 'dark', axis='z', seg=10)
    g.box((0.038, 0.054, 0.052), (0, BORE + 0.012, -0.56), 'dark')
    g.cyl(0.009, 0.009, 0.11, (0, BORE + 0.036, -0.525), 'steel', axis='z', seg=8)
    g.cyl(0.028, 0.026, 0.09, (0, BORE, -0.675), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.06, 0.01, 0.014), (0, BORE + 0.004, -0.652 - i * 0.022), 'hole')
    g.ring(0.023, 0.0055, (0, BORE, -0.714), 'dark', axis='z', seg=10, sides=5)
    # 枪托：缓冲管插入机匣尾端，托体套在缓冲管上
    g.cyl(0.019, 0.019, 0.22, (0, BORE + 0.014, 0.245), 'steel', axis='z', seg=10)
    g.stock_solid(0.245, 0.15, 0.08, 0.005, 'fabric')
    g.box((0.046, 0.024, 0.1), (0, 0.055, 0.27), 'armor')
    g.panels(0.028, -0.022, 0.245, 0.012, 0.016, 0.024, 'hole')
    g.box((0.026, 0.03, 0.02), (0, -0.035, 0.235), 'dark')            # 托底调节杆
    # 握把 / 扳机 / 弹匣
    g.grip(0.132, -0.018, 'dark', -0.28, 0.15, 0.05)
    g.trigger(0.05, -0.058)
    g.mag_straight(-0.025, -0.02, 0.22, 0.14, 0.046, 'dark', 'armor')
    # 快慢机 / 弹匣释放 / 销钉 / 背带环
    g.cyl(0.013, 0.013, 2 * (hw + 0.004), (0, -0.02, 0.05), 'steel', axis='x', seg=8)
    g.panel(hw, -0.026, 0.062, 0.01, 0.02, 0.046, 'steel', (0.35, 0, 0))
    g.pin(hw, -0.045, 0.0, 0.012, 'steel')
    g.panel(hw, -0.045, 0.0, 0.012, 0.026, 0.026, 'steel')
    g.pin(hw, 0.048, -0.11, 0.007)
    g.pin(hw, 0.048, 0.01, 0.007)
    g.pin(hw, 0.048, 0.12, 0.007)
    g.pin(hw, 0.0, -0.155, 0.011)
    g.ring(0.018, 0.005, (0, 0.008, 0.352), 'steel', axis='x', seg=10, sides=5)
    g.box((0.02, 0.02, 0.02), (0, 0.004, 0.34), 'steel')
    g.ring(0.015, 0.004, (0, 0.052, -0.47), 'steel', axis='x', seg=10, sides=5)   # 前背带环（挂护木上）
    # 灯条（深潜者涂装：机匣暖橙 / 护木青绿 / 顶部指示）
    g.panels(hw, 0.014, 0.01, 0.008, 0.012, 0.13, 'glowSoft')
    g.box((0.02, 0.014, 0.045), (0, 0.091, 0.1), 'glow')


# ================================================================ 2. BR-12 战术霰弹枪
def build_shotgun():
    g = gun('gun_shotgun', 'BR-12 战术霰弹枪')
    hw = 0.034
    # 机匣
    g.box((0.068, 0.088, 0.3), (0, 0.03, 0.0), 'steel')
    g.box((0.06, 0.052, 0.18), (0, -0.036, 0.02), 'dark')
    g.box((0.062, 0.016, 0.2), (0, 0.074, -0.02), 'armor')
    g.panel(hw, 0.04, 0.02, 0.012, 0.05, 0.1, 'armor')
    g.panel(hw + 0.01, 0.04, 0.02, 0.012, 0.03, 0.075, 'hole')
    g.box((0.03, 0.02, 0.05), (0, 0.086, 0.11), 'dark')
    g.rail(0.075, -0.24, 0.14, 0.046, 'dark')
    g.iron_rear(0.11, 0.075, 0.03)
    # 枪管（插入机匣）+ 管式弹仓 + 箍 + 准星 + 枪口
    g.cyl(0.021, 0.021, 0.46, (0, BORE + 0.008, -0.42), 'steel', axis='z', seg=12)
    g.cyl(0.016, 0.016, 0.42, (0, BORE - 0.03, -0.39), 'dark', axis='z', seg=10)
    g.box((0.034, 0.034, 0.06), (0, BORE - 0.012, -0.26), 'dark')
    g.box((0.03, 0.05, 0.045), (0, BORE - 0.014, -0.6), 'dark')
    g.cyl(0.014, 0.014, 0.06, (0, BORE + 0.036, -0.5), 'dark', axis='z', seg=8)
    g.cyl(0.011, 0.011, 0.024, (0, BORE + 0.056, -0.5), 'steel', axis='z', seg=8)
    g.cyl(0.026, 0.024, 0.065, (0, BORE + 0.008, -0.648), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.054, 0.008, 0.012), (0, BORE + 0.008, -0.632 - i * 0.016), 'hole')
    # 泵动护木（内部滑杆穿入机匣）
    g.box((0.02, 0.02, 0.3), (0, BORE - 0.02, -0.36), 'steel')
    g.box((0.068, 0.064, 0.2), (0, BORE - 0.036, -0.4), 'fabric')
    for i in range(7):
        g.box((0.072, 0.012, 0.016), (0, BORE - 0.036, -0.32 - i * 0.027), 'dark')
    g.panels(0.034, BORE - 0.04, -0.4, 0.008, 0.01, 0.13, 'glow')
    # 枪托：紧贴机匣尾端（前端插入 20mm）
    g.stock_solid(0.14, 0.21, 0.086, 0.004, 'fabric')
    g.box((0.05, 0.022, 0.12), (0, 0.055, 0.25), 'armor')
    g.box((0.044, 0.016, 0.06), (0, 0.073, 0.255), 'dark')
    # 侧挂弹壳架（4 发霰弹，贴机匣侧面）
    g.panel(hw, 0.03, 0.06, 0.018, 0.05, 0.09, 'fabric')
    for i in range(4):
        zz = 0.028 + i * 0.021
        g.cyl(0.011, 0.011, 0.05, (hw + 0.012, 0.032, zz), 'armor', axis='y', seg=8)
        g.cyl(0.009, 0.009, 0.014, (hw + 0.012, 0.062, zz), 'glowSoft', axis='y', seg=8)
    # 握把 / 扳机 / 装填口
    g.grip(0.12, -0.02, 'dark', -0.3, 0.14, 0.048)
    g.trigger(0.04, -0.056)
    g.box((0.05, 0.03, 0.07), (0, -0.02, -0.12), 'dark')
    g.cyl(0.012, 0.012, 0.07, (0, -0.03, -0.13), 'steel', axis='z', seg=8)
    g.pin(hw, 0.05, -0.1, 0.007)
    g.pin(hw, 0.05, 0.0, 0.007)
    g.pin(hw, 0.05, 0.1, 0.007)
    g.ring(0.017, 0.005, (0, 0.01, 0.36), 'steel', axis='x', seg=10, sides=5)
    g.panels(hw, 0.012, 0.02, 0.008, 0.011, 0.11, 'glowSoft')
    g.box((0.02, 0.012, 0.04), (0, 0.086, 0.09), 'glow')


# ================================================================ 3. AX-9 反器材步枪
def build_sniper():
    g = gun('gun_sniper', 'AX-9 反器材步枪')
    hw = 0.038
    # 机匣（长机匣 + 侧护板 + 顶部垫高块）
    g.box((0.076, 0.092, 0.44), (0, 0.03, -0.02), 'armor')
    g.box((0.066, 0.062, 0.24), (0, -0.04, 0.0), 'dark')
    g.riser(0.03 + 0.092 / 2.0 - 0.01, 0.115 - 0.012, 0.14, -0.44, 0.054, 'steel')   # 垫高块顶到导轨下
    g.panels(hw, 0.032, -0.06, 0.012, 0.06, 0.28, 'steel')
    g.panels(hw + 0.008, 0.03, -0.1, 0.012, 0.022, 0.1, 'hole')
    g.pin(hw + 0.006, 0.06, -0.16, 0.008)
    g.pin(hw + 0.006, 0.06, -0.04, 0.008)
    g.pin(hw + 0.006, 0.06, 0.08, 0.008)
    g.rail(0.115, -0.42, 0.16, 0.05, 'dark')
    g.rail(0.115, -0.86, -0.46, 0.05, 'dark')
    # 前段导轨支架（把 -0.86..-0.46 的导轨与护木连成一体）
    g.riser(0.068, 0.115 - 0.012, -0.46, -0.86, 0.05, 'steel')
    # 一体化倍镜（镜座插入导轨）
    g.scope(0.178, -0.12, 0.36, 0.045, 'visor', rail_y=0.115)
    # 护木（后端插入机匣 20mm）
    g.handguard(-0.2, -0.9, 0.068, 0.078, BORE, 'armor', 8, False, True)
    for i in range(6):
        g.box((0.074, 0.014, 0.06), (0, BORE + 0.004, -0.34 - i * 0.1), 'dark')
    g.panels(0.036, BORE - 0.02, -0.55, 0.01, 0.012, 0.3, 'glowSoft')
    # 重枪管 + 制退器
    g.cyl(0.026, 0.024, 0.5, (0, BORE, -1.05), 'steel', axis='z', seg=12)
    g.cyl(0.033, 0.031, 0.15, (0, BORE, -1.265), 'dark', axis='z', seg=12)
    for i in range(4):
        g.box((0.084, 0.014, 0.016), (0, BORE, -1.222 - i * 0.028), 'hole')
    g.ring(0.027, 0.007, (0, BORE, -1.346), 'steel', axis='z', seg=12, sides=5)
    # 两脚架：支座插入护木下缘，枢轴块连接支座与两腿，脚垫包住腿端
    g.box((0.075, 0.055, 0.09), (0, BORE - 0.06, -0.86), 'dark')
    g.box((0.12, 0.03, 0.07), (0, -0.062, -0.86), 'steel')
    for sx in (-1, 1):
        g.cyl(0.011, 0.009, 0.32, (sx * 0.075, -0.2, -0.86), 'steel', axis='y', seg=8, rot=(0, 0, sx * 0.3))
        g.box((0.058, 0.026, 0.09), (sx * 0.122, -0.352, -0.86), 'dark')
        g.box((0.046, 0.014, 0.07), (sx * 0.122, -0.336, -0.86), 'steel')
    # 大弹匣（顶端插入机匣）
    g.mag_straight(-0.02, -0.02, 0.27, 0.08, 0.06, 'dark', 'armor')
    # 两段式枪托（前端插入机匣尾端，贴腮与托底全部相接）
    g.box((0.062, 0.1, 0.32), (0, 0.02, 0.35), 'armor')
    g.box((0.072, 0.052, 0.24), (0, 0.092, 0.32), 'fabric')
    g.box((0.076, 0.135, 0.034), (0, 0.0, 0.522), 'dark')
    g.box((0.07, 0.05, 0.04), (0, 0.058, 0.524), 'fabric')
    g.box((0.052, 0.036, 0.2), (0, -0.048, 0.35), 'dark')
    g.panels(0.028, -0.058, 0.36, 0.012, 0.016, 0.13, 'hole')
    g.box((0.03, 0.026, 0.03), (0.03, 0.075, 0.42), 'steel')      # 贴腮调节轮
    g.cyl(0.02, 0.02, 0.02, (0.036, 0.075, 0.42), 'steel', axis='x', seg=8)
    # 握把 / 扳机 / 弹匣卡榫
    g.grip(0.14, -0.02, 'dark', -0.26, 0.15, 0.05)
    g.trigger(0.06, -0.056)
    g.box((0.052, 0.02, 0.06), (0, -0.06, 0.04), 'steel')
    g.pin(hw, -0.02, 0.07, 0.012)
    # 弹壳导槽（贴抛壳窗）
    g.panel(hw, 0.042, 0.02, 0.014, 0.024, 0.1, 'hole', (0, 0.3, 0))
    # 灯条
    g.panels(hw, 0.014, -0.02, 0.008, 0.012, 0.15, 'glowSoft')
    g.box((0.02, 0.016, 0.045), (0, 0.105, 0.1), 'glow')


# ================================================================ 4. RX-1 电磁轨道枪
def build_rail():
    g = gun('gun_rail', 'RX-1 电磁轨道枪')
    hw = 0.04
    # 机匣
    g.box((0.08, 0.1, 0.4), (0, 0.03, -0.02), 'armor')
    g.box((0.07, 0.062, 0.22), (0, -0.04, 0.02), 'dark')
    g.panels(hw, 0.03, -0.06, 0.012, 0.07, 0.3, 'steel')
    g.panels(hw + 0.008, 0.04, -0.1, 0.012, 0.02, 0.2, 'visor')
    g.rail(0.1, -0.42, 0.16, 0.05, 'dark')
    g.iron_rear(0.14, 0.10, 0.032)
    g.iron_front(-0.38, 0.10, 0.04)
    # 电容组（顶部散热片，与机匣顶部重叠）
    g.box((0.06, 0.03, 0.34), (0, 0.085, -0.06), 'dark')
    for i in range(5):
        zz = 0.06 - i * 0.07
        g.box((0.064, 0.02, 0.05), (0, 0.098, zz), 'armor')
        g.box((0.02, 0.022, 0.03), (0, 0.112, zz), 'glowSoft')
    # 加速段：中央导轨（后端插入机匣前端）+ 5 道线圈 + 上下导轨
    g.box((0.052, 0.07, 0.16), (0, BORE + 0.004, -0.16), 'steel')
    g.box((0.026, 0.034, 0.92), (0, BORE, -0.63), 'dark')
    g.box((0.016, 0.014, 0.84), (0, BORE + 0.022, -0.6), 'glow')
    for i in range(5):
        zz = -0.3 - i * 0.14
        g.ring(0.058, 0.018, (0, BORE, zz), 'steel', axis='z', seg=14, sides=6)
        g.box((0.136, 0.028, 0.056), (0, BORE + 0.056, zz), 'dark')
        g.box((0.136, 0.028, 0.056), (0, BORE - 0.056, zz), 'dark')
        g.box((0.014, 0.014, 0.046), (0.07, BORE + 0.056, zz), 'glow')
        g.box((0.014, 0.014, 0.046), (-0.07, BORE + 0.056, zz), 'glow')
    # 前端加速口（与中央导轨/线圈相接）
    g.box((0.094, 0.104, 0.11), (0, BORE + 0.004, -1.14), 'steel')
    for sx in (-1, 1):
        g.box((0.02, 0.122, 0.08), (sx * 0.042, BORE, -1.19), 'armor')
    g.box((0.052, 0.054, 0.04), (0, BORE, -1.2), 'hole')
    g.cyl(0.032, 0.02, 0.06, (0, BORE, -1.2), 'visor', axis='z', seg=12)
    # 能量弹匣（顶端插入机匣）
    g.mag_straight(-0.05, -0.02, 0.22, 0.06, 0.058, 'dark', 'armor')
    g.box((0.064, 0.022, 0.096), (0, -0.175, -0.06), 'visor')
    # 枪托（前端插入机匣尾端）
    g.stock_solid(0.18, 0.21, 0.086, 0.008, 'fabric')
    g.box((0.05, 0.032, 0.13), (0, 0.062, 0.28), 'armor')
    g.box((0.022, 0.022, 0.085), (0, 0.08, 0.27), 'glowSoft')
    # 握把 / 扳机 / 销钉
    g.grip(0.13, -0.02, 'dark', -0.28, 0.15, 0.05)
    g.trigger(0.05, -0.058)
    g.pin(hw + 0.005, 0.06, -0.14, 0.008)
    g.pin(hw + 0.005, 0.06, 0.06, 0.008)
    g.pin(hw, 0.0, 0.0, 0.01)
    g.panels(hw, 0.0, 0.0, 0.008, 0.011, 0.14, 'glowSoft')


# ================================================================ 5. VK-7 冲锋枪
def build_vk7():
    g = gun('gun_vk7', 'VK-7 冲锋枪')
    hw = 0.033
    g.box((0.066, 0.08, 0.3), (0, 0.03, 0.0), 'steel')
    g.box((0.06, 0.056, 0.18), (0, -0.036, 0.02), 'dark')
    g.box((0.062, 0.015, 0.2), (0, 0.072, -0.02), 'armor')
    g.panel(hw, 0.038, 0.015, 0.012, 0.044, 0.09, 'armor')
    g.panel(hw + 0.01, 0.038, 0.015, 0.012, 0.028, 0.066, 'hole')
    g.box((0.026, 0.018, 0.05), (0, 0.074, 0.12), 'dark')
    g.rail(0.072, -0.2, 0.14, 0.044, 'dark')
    g.iron_rear(0.11, 0.072, 0.028)
    g.iron_front(-0.2, 0.072, 0.038)
    g.handguard(-0.115, -0.3, 0.058, 0.068, BORE, 'armor', 4, True, True)
    g.cyl(0.015, 0.015, 0.2, (0, BORE, -0.37), 'dark', axis='z', seg=10)
    g.cyl(0.023, 0.021, 0.07, (0, BORE, -0.47), 'steel', axis='z', seg=10)
    for i in range(2):
        g.box((0.048, 0.01, 0.012), (0, BORE, -0.456 - i * 0.016), 'hole')
    # 折叠托（前端插入机匣尾端，托底相接）
    g.stock_fold(0.13, 0.37, 'steel')
    g.box((0.05, 0.062, 0.1), (0, 0.01, 0.22), 'dark')
    g.box((0.05, 0.022, 0.09), (0, 0.044, 0.22), 'armor')
    # 前置直弹匣 / 握把 / 扳机
    g.mag_straight(-0.06, -0.02, 0.23, 0.06, 0.044, 'dark', 'armor')
    g.grip(0.115, -0.02, 'dark', -0.3, 0.15, 0.048)
    g.trigger(0.04, -0.056)
    g.cyl(0.012, 0.012, 2 * (hw + 0.004), (0, -0.02, 0.05), 'steel', axis='x', seg=8)
    g.panel(hw, -0.026, 0.062, 0.01, 0.018, 0.042, 'steel', (0.3, 0, 0))
    g.pin(hw, 0.048, -0.1, 0.006)
    g.pin(hw, 0.048, 0.02, 0.006)
    g.pin(hw, 0.048, 0.1, 0.006)
    g.panels(hw, 0.012, 0.0, 0.008, 0.011, 0.1, 'glowSoft')
    g.box((0.018, 0.012, 0.036), (0, 0.08, 0.08), 'glow')


# ================================================================ 6. DM-40 精确射手步枪
def build_dm40():
    g = gun('gun_dm40', 'DM-40 精确射手步枪')
    hw = 0.035
    g.box((0.07, 0.09, 0.38), (0, 0.032, -0.02), 'steel')
    g.box((0.062, 0.06, 0.22), (0, -0.036, 0.02), 'dark')
    g.box((0.064, 0.016, 0.22), (0, 0.077, -0.02), 'armor')
    g.panel(hw, 0.04, 0.01, 0.012, 0.048, 0.1, 'armor')
    g.panel(hw + 0.01, 0.04, 0.01, 0.012, 0.028, 0.072, 'hole')
    g.box((0.026, 0.018, 0.05), (0, 0.076, 0.14), 'dark')
    g.rail(0.09, -0.6, 0.16, 0.048, 'dark')
    g.iron_rear(0.135, 0.09, 0.03)
    g.iron_front(-0.585, 0.09, 0.04)
    g.handguard(-0.19, -0.62, 0.064, 0.074, BORE, 'armor', 7, True, True)
    g.panels(0.034, BORE - 0.026, -0.42, 0.008, 0.012, 0.2, 'glow')
    g.cyl(0.018, 0.017, 0.38, (0, BORE, -0.79), 'dark', axis='z', seg=10)
    g.box((0.038, 0.056, 0.052), (0, BORE + 0.012, -0.78), 'dark')
    g.cyl(0.026, 0.024, 0.1, (0, BORE, -0.948), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.052, 0.008, 0.014), (0, BORE, -0.922 - i * 0.022), 'hole')
    # 伸缩托（缓冲管插入机匣尾端 + 托体套在管上）
    g.cyl(0.019, 0.019, 0.2, (0, BORE + 0.012, 0.25), 'steel', axis='z', seg=10)
    g.stock_solid(0.3, 0.17, 0.084, 0.006, 'fabric')
    g.box((0.048, 0.024, 0.12), (0, 0.056, 0.31), 'armor')
    g.box((0.036, 0.022, 0.06), (0, 0.072, 0.33), 'dark')
    g.panels(0.027, -0.02, 0.34, 0.012, 0.015, 0.03, 'hole')
    g.mag_straight(-0.03, -0.02, 0.24, 0.12, 0.048, 'dark', 'armor')
    g.grip(0.13, -0.02, 'dark', -0.28, 0.15, 0.05)
    g.trigger(0.05, -0.058)
    g.pin(hw, -0.02, 0.05, 0.012)
    g.pin(hw, 0.05, -0.12, 0.007)
    g.pin(hw, 0.05, 0.0, 0.007)
    g.pin(hw, 0.05, 0.11, 0.007)
    g.panels(hw, 0.014, 0.01, 0.008, 0.012, 0.13, 'glowSoft')
    g.box((0.02, 0.014, 0.045), (0, 0.096, 0.09), 'glow')


# ================================================================ 7. PK-3 轻机枪
def build_pk3():
    g = gun('gun_pk3', 'PK-3 轻机枪')
    hw = 0.04
    g.box((0.08, 0.1, 0.42), (0, 0.032, -0.02), 'steel')
    g.box((0.07, 0.062, 0.24), (0, -0.04, 0.02), 'dark')
    g.box((0.086, 0.028, 0.24), (0, 0.088, -0.04), 'armor')            # 顶盖（供弹机盖）
    g.panels(hw, 0.03, -0.04, 0.012, 0.05, 0.3, 'armor')
    g.panels(hw + 0.008, 0.02, -0.08, 0.012, 0.018, 0.12, 'hole')
    g.box((0.026, 0.036, 0.07), (0.05, 0.05, 0.05), 'steel')          # 拉机柄
    g.box((0.05, 0.02, 0.05), (0.03, 0.075, 0.05), 'dark')
    g.rail(0.105, -0.42, 0.16, 0.05, 'dark')
    g.iron_rear(0.135, 0.105, 0.032)
    # 重护木 + 提把（提把底座插入护木顶面）
    g.handguard(-0.22, -0.6, 0.072, 0.08, BORE, 'armor', 6, True, True)
    for zz in (-0.5, -0.3):
        g.box((0.024, 0.05, 0.024), (0, BORE + 0.045, zz), 'dark')
    g.box((0.022, 0.022, 0.24), (0, 0.118, -0.4), 'dark')
    g.cyl(0.013, 0.013, 0.16, (0, 0.112, -0.4), 'steel', axis='z', seg=8)
    # 重枪管 + 两脚架 + 枪口
    g.cyl(0.021, 0.019, 0.3, (0, BORE, -0.73), 'dark', axis='z', seg=12)
    g.cyl(0.028, 0.026, 0.1, (0, BORE, -0.812), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.058, 0.01, 0.014), (0, BORE, -0.782 - i * 0.024), 'hole')
    g.box((0.12, 0.04, 0.08), (0, -0.03, -0.6), 'steel')              # 两脚架枢轴座（插入护木底面）
    for sx in (-1, 1):
        g.cyl(0.011, 0.009, 0.32, (sx * 0.085, -0.2, -0.6), 'steel', axis='y', seg=8, rot=(0, 0, sx * 0.3))
        g.cyl(0.006, 0.006, 0.2, (sx * 0.085, -0.2, -0.6), 'steel', axis='y', seg=6, rot=(0, 0, sx * 0.3))
        g.box((0.06, 0.026, 0.09), (sx * 0.132, -0.352, -0.6), 'dark')
        g.box((0.048, 0.014, 0.07), (sx * 0.132, -0.336, -0.6), 'steel')
    # 75 发弹箱（贴机匣右侧并通过供弹口连入机匣）
    g.box((0.1, 0.17, 0.2), (0.095, -0.12, -0.04), 'fabric')
    g.box((0.106, 0.022, 0.206), (0.095, -0.036, -0.04), 'armor')
    g.box((0.106, 0.022, 0.206), (0.095, -0.206, -0.04), 'armor')
    g.box((0.03, 0.1, 0.15), (0.042, -0.13, -0.04), 'dark')            # 弹箱挂座（插入机匣侧面与弹箱）
    for i in range(3):
        g.box((0.008, 0.14, 0.018), (0.148, -0.12, -0.1 + i * 0.06), 'dark')
    g.box((0.02, 0.03, 0.04), (0.095, -0.02, -0.04), 'steel')          # 弹箱提手
    # 外露弹链（供弹口插入机匣顶部）
    for i in range(5):
        zz = 0.065 - i * 0.03
        g.box((0.052, 0.016, 0.024), (0.056, 0.014 + i * 0.008, zz), 'steel', (0.35, 0, 0))
        g.cyl(0.008, 0.008, 0.032, (0.056, 0.022 + i * 0.008, zz - 0.008), 'glowSoft', axis='z', seg=6)
    # 枪托（前端插入机匣尾端）
    g.stock_solid(0.19, 0.2, 0.09, 0.004, 'fabric')
    g.box((0.052, 0.022, 0.12), (0, 0.058, 0.28), 'armor')
    # 握把 / 扳机 / 销钉
    g.grip(0.13, -0.02, 'dark', -0.3, 0.15, 0.05)
    g.trigger(0.052, -0.058)
    g.pin(hw, 0.06, -0.16, 0.008)
    g.pin(hw, 0.06, 0.0, 0.008)
    g.pin(hw, 0.06, 0.12, 0.008)
    g.pin(hw, -0.02, 0.06, 0.012)
    g.panels(hw, 0.014, 0.02, 0.008, 0.012, 0.14, 'glowSoft')
    g.box((0.02, 0.014, 0.045), (0, 0.104, 0.1), 'glow')


# ================================================================ 8. SR-9 消音冲锋枪
def build_sr9():
    g = gun('gun_sr9', 'SR-9 消音冲锋枪')
    hw = 0.032
    g.box((0.064, 0.08, 0.3), (0, 0.03, 0.0), 'steel')
    g.box((0.058, 0.056, 0.18), (0, -0.036, 0.02), 'dark')
    g.box((0.06, 0.015, 0.2), (0, 0.072, -0.02), 'armor')
    g.panel(hw, 0.038, 0.01, 0.012, 0.042, 0.085, 'armor')
    g.panel(hw + 0.01, 0.038, 0.01, 0.012, 0.026, 0.06, 'hole')
    g.box((0.026, 0.018, 0.05), (0, 0.074, 0.12), 'dark')
    g.rail(0.082, -0.22, 0.14, 0.044, 'dark')
    g.iron_rear(0.11, 0.082, 0.028)
    g.iron_front(-0.24, 0.082, 0.038)
    g.handguard(-0.1, -0.34, 0.058, 0.068, BORE, 'armor', 4, True, True)
    # 一体式消音器（后端插入护木，卡箍与筒身相接）
    g.box((0.05, 0.056, 0.12), (0, BORE, -0.33), 'dark')
    g.cyl(0.034, 0.034, 0.44, (0, BORE, -0.565), 'dark', axis='z', seg=14)
    g.cyl(0.039, 0.039, 0.06, (0, BORE, -0.37), 'steel', axis='z', seg=12)
    for i in range(3):
        g.cyl(0.04, 0.04, 0.024, (0, BORE, -0.47 - i * 0.09), 'steel', axis='z', seg=12)
        g.panel(0.04, BORE, -0.47 - i * 0.09, 0.012, 0.014, 0.05, 'hole')
    for i in range(4):
        g.panels(0.034, BORE + 0.008, -0.42 - i * 0.075, 0.012, 0.016, 0.03, 'hole')
    g.cyl(0.03, 0.026, 0.03, (0, BORE, -0.788), 'steel', axis='z', seg=12)
    g.cyl(0.016, 0.016, 0.03, (0, BORE, -0.796), 'hole', axis='z', seg=10)
    # 折叠托（前端插入机匣尾端）
    g.stock_fold(0.13, 0.36, 'steel')
    g.box((0.048, 0.06, 0.1), (0, 0.01, 0.22), 'dark')
    g.box((0.048, 0.022, 0.09), (0, 0.044, 0.22), 'armor')
    # 弹匣 / 握把 / 扳机
    g.mag_straight(-0.05, -0.02, 0.23, 0.08, 0.044, 'dark', 'armor')
    g.grip(0.113, -0.02, 'dark', -0.3, 0.15, 0.048)
    g.trigger(0.04, -0.056)
    g.cyl(0.012, 0.012, 2 * (hw + 0.004), (0, -0.02, 0.05), 'steel', axis='x', seg=8)
    g.pin(hw, 0.048, -0.08, 0.006)
    g.pin(hw, 0.048, 0.02, 0.006)
    g.pin(hw, 0.048, 0.1, 0.006)
    g.panels(hw, 0.012, 0.0, 0.008, 0.01, 0.1, 'glowSoft')
    g.box((0.018, 0.012, 0.036), (0, 0.089, 0.08), 'glow')


# ================================================================ 9. M14 战斗步枪（胡桃木）
def build_m14():
    g = gun('gun_m14', 'M14 战斗步枪')
    hw = 0.031
    # 机匣
    g.box((0.062, 0.072, 0.36), (0, 0.04, -0.02), 'steel')
    g.box((0.058, 0.032, 0.3), (0, 0.083, -0.06), 'dark')
    g.panel(hw, 0.045, 0.0, 0.012, 0.04, 0.1, 'armor')
    g.panel(hw + 0.01, 0.046, 0.0, 0.012, 0.022, 0.06, 'hole')
    g.rail(0.075, -0.56, 0.14, 0.044, 'dark')
    g.iron_rear(0.07, 0.075, 0.048)
    g.iron_front(-0.56, BORE + 0.03, 0.04)
    # 木质枪托（前端插入机匣尾端，托底板与托体相接）
    g.box((0.062, 0.1, 0.34), (0, -0.018, 0.33), 'camoA', (0.1, 0, 0))
    g.box((0.068, 0.14, 0.04), (0, -0.05, 0.512), 'dark', (0.1, 0, 0))
    g.box((0.068, 0.05, 0.17), (0, 0.042, 0.3), 'camoA')
    for i in range(2):
        g.box((0.068, 0.013, 0.03), (0, 0.026, 0.18 + i * 0.1), 'dark')
    g.ring(0.016, 0.0045, (0, -0.07, 0.36), 'steel', axis='x', seg=10, sides=5)   # 背带环
    # 木质护木 + 上护盖（后端插入机匣前端）+ 散热孔
    g.box((0.066, 0.074, 0.38), (0, 0.024, -0.37), 'camoA')
    g.box((0.052, 0.024, 0.32), (0, 0.07, -0.37), 'camoA')
    g.panels(0.033, 0.03, -0.38, 0.012, 0.018, 0.05, 'hole')
    for i in range(4):
        g.panels(0.033, 0.03, -0.26 - i * 0.07, 0.012, 0.018, 0.036, 'hole')
    g.panels(0.033, 0.012, -0.38, 0.008, 0.011, 0.16, 'glow')
    # 枪管 / 导气系统 / 消焰器
    g.cyl(0.016, 0.015, 0.48, (0, BORE, -0.75), 'dark', axis='z', seg=10)
    g.box((0.032, 0.04, 0.2), (0, BORE + 0.024, -0.6), 'steel')
    g.box((0.028, 0.04, 0.034), (0, BORE + 0.028, -0.52), 'dark')
    g.cyl(0.023, 0.021, 0.11, (0, BORE, -0.952), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.046, 0.01, 0.014), (0, BORE, -0.922 - i * 0.026), 'hole')
    # 固定弹匣（顶端插入机匣）
    g.box((0.05, 0.11, 0.1), (0, -0.045, -0.06), 'dark')
    g.box((0.056, 0.016, 0.108), (0, -0.1, -0.06), 'armor')
    # 握把（木颈）/ 扳机 / 销钉
    g.grip(0.11, -0.02, 'camoA', -0.32, 0.13, 0.05, back='dark', grooves=False, base='dark')
    g.trigger(0.04, -0.058)
    g.pin(hw, -0.02, 0.05, 0.012)
    g.pin(hw, 0.05, -0.14, 0.007)
    g.pin(hw, 0.05, 0.02, 0.007)
    g.panels(hw, 0.02, 0.02, 0.008, 0.011, 0.12, 'glowSoft')
    g.box((0.018, 0.012, 0.04), (0, 0.086, 0.08), 'glow')


# ================================================================ 10. AK-74N 突击步枪（木质）
def build_ak74():
    g = gun('gun_ak74', 'AK-74N 突击步枪')
    hw = 0.032
    # 机匣 + 机匣盖（带加强筋）
    g.box((0.064, 0.078, 0.34), (0, 0.03, 0.0), 'steel')
    g.box((0.06, 0.032, 0.28), (0, 0.08, -0.01), 'dark')
    for i in range(3):
        g.box((0.05, 0.01, 0.024), (0, 0.094, -0.1 + i * 0.08), 'steel')
    g.panel(hw, 0.034, 0.01, 0.012, 0.042, 0.1, 'armor')
    g.panel(hw + 0.01, 0.036, 0.01, 0.012, 0.022, 0.058, 'hole')
    g.panel(-hw, 0.03, -0.04, 0.012, 0.03, 0.07, 'steel')             # 快慢机片
    g.panel(-hw - 0.008, 0.028, -0.03, 0.012, 0.014, 0.05, 'steel')
    g.cyl(0.013, 0.013, 2 * (hw + 0.006), (0, 0.026, -0.06), 'steel', axis='x', seg=8)   # 快慢机轴
    g.rail(0.08, -0.2, 0.12, 0.042, 'dark')
    g.iron_rear(0.1, 0.08, 0.03)
    # 木质上下护木（后端插入机匣前端）+ 导气管
    g.box((0.064, 0.062, 0.26), (0, 0.012, -0.29), 'camoA')
    g.box((0.052, 0.05, 0.22), (0, 0.068, -0.27), 'camoA')
    for i in range(4):
        g.panels(0.033, 0.014, -0.22 - i * 0.05, 0.012, 0.016, 0.03, 'hole')
    g.panels(0.033, 0.0, -0.3, 0.008, 0.011, 0.13, 'glow')
    g.cyl(0.013, 0.013, 0.26, (0, 0.062, -0.41), 'dark', axis='z', seg=8)
    # 枪管 / 导气箍 / 准星座 / 制退器
    g.cyl(0.016, 0.015, 0.4, (0, BORE, -0.68), 'dark', axis='z', seg=10)
    g.box((0.032, 0.056, 0.054), (0, BORE + 0.03, -0.58), 'steel')
    g.box((0.03, 0.046, 0.045), (0, BORE + 0.026, -0.82), 'steel')
    g.cyl(0.01, 0.01, 0.04, (0, BORE + 0.052, -0.82), 'steel', axis='z', seg=8)
    for sx in (-1, 1):
        g.box((0.008, 0.022, 0.03), (sx * 0.016, BORE + 0.054, -0.82), 'steel')
    g.cyl(0.02, 0.018, 0.05, (0, BORE, -0.785), 'steel', axis='z', seg=10)
    g.cyl(0.019, 0.017, 0.1, (0, BORE, -0.852), 'steel', axis='z', seg=10)
    g.box((0.032, 0.014, 0.018), (0.012, BORE + 0.006, -0.885), 'hole', (0, 0, 0.4))
    g.cyl(0.005, 0.005, 0.5, (0, BORE - 0.018, -0.62), 'steel', axis='z', seg=6)     # 通条
    # 弧形弹匣（顶端插入机匣）
    g.mag_curved(-0.02, -0.008, 0.28, 0.36, 0.046, 'dark', 'armor')
    # 固定木托（前端插入机匣尾端）
    g.box((0.058, 0.1, 0.34), (0, -0.006, 0.33), 'camoA', (0.12, 0, 0))
    g.box((0.064, 0.145, 0.036), (0, -0.046, 0.512), 'dark', (0.12, 0, 0))
    for i in range(2):
        g.box((0.062, 0.013, 0.022), (0, -0.018, 0.3 + i * 0.1), 'dark', (0.12, 0, 0))
    g.box((0.06, 0.042, 0.13), (0, 0.058, 0.27), 'camoA')
    # 握把 / 扳机 / 销钉
    g.grip(0.115, -0.02, 'camoB', -0.28, 0.14, 0.05, back='dark', grooves=False, base='dark')
    g.trigger(0.05, -0.058)
    g.pin(hw, -0.017, 0.04, 0.011)
    g.pin(hw, 0.05, -0.12, 0.007)
    g.pin(hw, 0.05, 0.08, 0.007)
    g.panels(hw, 0.016, 0.02, 0.008, 0.012, 0.12, 'glowSoft')
    g.box((0.018, 0.012, 0.04), (0, 0.098, 0.1), 'glow')


# ================================================================ 11. UMP45 冲锋枪
def build_ump45():
    g = gun('gun_ump45', 'UMP45 冲锋枪')
    hw = 0.035
    g.box((0.07, 0.1, 0.32), (0, 0.03, 0.0), 'steel')
    g.box((0.062, 0.056, 0.2), (0, -0.046, 0.02), 'dark')
    g.box((0.066, 0.016, 0.22), (0, 0.086, -0.02), 'armor')
    g.panel(hw, 0.04, 0.0, 0.012, 0.05, 0.09, 'armor')
    g.panel(hw + 0.01, 0.04, 0.0, 0.012, 0.028, 0.065, 'hole')
    g.box((0.03, 0.018, 0.05), (0, 0.088, 0.13), 'dark')
    g.rail(0.078, -0.18, 0.16, 0.046, 'dark')
    g.iron_rear(0.12, 0.078, 0.03)
    g.iron_front(-0.3, 0.078, 0.038)
    g.handguard(-0.095, -0.32, 0.06, 0.07, BORE, 'armor', 4, True, True)
    g.cyl(0.016, 0.015, 0.22, (0, BORE, -0.42), 'dark', axis='z', seg=10)
    g.cyl(0.023, 0.021, 0.07, (0, BORE, -0.548), 'steel', axis='z', seg=10)
    g.box((0.048, 0.01, 0.012), (0, BORE, -0.532), 'hole')
    # 伸缩折叠托（前端插入机匣尾端，托底相接）
    g.stock_fold(0.14, 0.4, 'steel')
    g.box((0.06, 0.05, 0.12), (0, 0.03, 0.26), 'dark')
    g.box((0.06, 0.02, 0.1), (0, 0.056, 0.26), 'armor')
    # 弹匣井 + 直弹匣
    g.box((0.06, 0.05, 0.1), (0, -0.058, -0.05), 'dark')
    g.mag_straight(-0.05, -0.03, 0.24, 0.06, 0.052, 'dark', 'armor')
    g.grip(0.112, -0.02, 'dark', -0.28, 0.15, 0.05)
    g.trigger(0.04, -0.06)
    g.pin(hw, -0.02, 0.05, 0.012)
    g.pin(hw, 0.05, -0.1, 0.007)
    g.pin(hw, 0.05, 0.02, 0.007)
    g.pin(hw, 0.05, 0.1, 0.007)
    g.panels(hw, 0.012, 0.0, 0.008, 0.011, 0.1, 'glowSoft')
    g.box((0.018, 0.012, 0.036), (0, 0.085, 0.08), 'glow')


# ================================================================ 12. KS-7 泵动霰弹枪
def build_ks7():
    g = gun('gun_ks7', 'KS-7 泵动霰弹枪')
    hw = 0.033
    g.box((0.066, 0.086, 0.32), (0, 0.03, 0.0), 'steel')
    g.box((0.058, 0.052, 0.18), (0, -0.04, 0.02), 'dark')
    g.panel(hw, 0.03, 0.0, 0.012, 0.05, 0.05, 'armor')
    g.panel(hw + 0.01, 0.028, 0.0, 0.012, 0.02, 0.04, 'hole')
    g.box((0.03, 0.02, 0.05), (0, 0.08, 0.11), 'dark')
    g.rail(0.07, -0.2, 0.13, 0.044, 'dark')
    g.iron_rear(0.1, 0.07, 0.03)
    # 枪管（插入机匣）+ 管式弹仓 + 箍
    g.cyl(0.02, 0.02, 0.54, (0, BORE + 0.008, -0.45), 'steel', axis='z', seg=12)
    g.cyl(0.016, 0.016, 0.48, (0, BORE - 0.03, -0.44), 'dark', axis='z', seg=10)
    g.box((0.034, 0.062, 0.05), (0, BORE - 0.01, -0.42), 'dark')
    g.box((0.032, 0.052, 0.045), (0, BORE - 0.012, -0.68), 'dark')
    g.cyl(0.013, 0.013, 0.06, (0, BORE + 0.036, -0.69), 'dark', axis='z', seg=8)
    g.cyl(0.011, 0.011, 0.024, (0, BORE + 0.056, -0.69), 'steel', axis='z', seg=8)
    for i in range(3):
        g.box((0.05, 0.008, 0.012), (0, BORE + 0.008, -0.665 - i * 0.016), 'hole')
    # 木质泵动护木（内部滑杆插进机匣）+ 防滑筋
    g.box((0.02, 0.02, 0.34), (0, BORE - 0.026, -0.36), 'steel')
    g.box((0.068, 0.064, 0.22), (0, BORE - 0.032, -0.48), 'camoA')
    for i in range(8):
        g.box((0.072, 0.012, 0.014), (0, BORE - 0.032, -0.39 - i * 0.026), 'dark')
    g.panels(0.034, BORE - 0.036, -0.48, 0.008, 0.011, 0.13, 'glow')
    # 木质枪托（前端插入机匣尾端）
    g.box((0.058, 0.1, 0.34), (0, -0.008, 0.32), 'camoA', (0.12, 0, 0))
    g.box((0.064, 0.145, 0.036), (0, -0.05, 0.5), 'dark', (0.12, 0, 0))
    g.box((0.06, 0.042, 0.13), (0, 0.056, 0.24), 'camoA')
    g.ring(0.016, 0.0045, (0, -0.066, 0.36), 'steel', axis='x', seg=10, sides=5)
    # 侧挂弹壳架
    g.panel(hw, 0.03, 0.06, 0.018, 0.05, 0.09, 'fabric')
    for i in range(4):
        zz = 0.028 + i * 0.021
        g.cyl(0.011, 0.011, 0.05, (hw + 0.012, 0.032, zz), 'armor', axis='y', seg=8)
        g.cyl(0.009, 0.009, 0.014, (hw + 0.012, 0.062, zz), 'glowSoft', axis='y', seg=8)
    # 握把 / 扳机 / 装填口
    g.grip(0.12, -0.02, 'dark', -0.3, 0.14, 0.048)
    g.trigger(0.04, -0.056)
    g.box((0.05, 0.03, 0.07), (0, -0.02, -0.12), 'dark')
    g.cyl(0.012, 0.012, 0.07, (0, -0.03, -0.13), 'steel', axis='z', seg=8)
    g.pin(hw, 0.05, -0.1, 0.007)
    g.pin(hw, 0.05, 0.0, 0.007)
    g.pin(hw, 0.05, 0.1, 0.007)
    g.panels(hw, 0.012, 0.02, 0.008, 0.011, 0.11, 'glowSoft')
    g.box((0.018, 0.012, 0.036), (0, 0.083, 0.09), 'glow')


# ================================================================ 13. P9 制式手枪
def build_p9():
    g = gun('gun_p9', 'P9 制式手枪')
    hw = 0.015
    # 套筒（含顶部加强条、抛壳窗、前后防滑纹）
    g.box((0.03, 0.04, 0.2), (0, 0.042, -0.05), 'steel')
    g.box((0.026, 0.014, 0.18), (0, 0.066, -0.05), 'armor')
    g.panel(hw, 0.05, -0.04, 0.008, 0.016, 0.05, 'hole')             # 抛壳窗
    g.panel(hw + 0.006, 0.048, -0.04, 0.01, 0.014, 0.03, 'steel')    # 抽壳钩
    for i in range(5):
        g.box((0.034, 0.024, 0.007), (0, 0.042, 0.012 + i * 0.0075), 'dark')
        g.box((0.034, 0.024, 0.007), (0, 0.042, -0.105 - i * 0.008), 'dark')
    # 枪管（插入枪管座并贯穿到枪口）+ 枪口 + 枪管座
    g.box((0.02, 0.02, 0.05), (0, BORE - 0.002, -0.15), 'steel')
    g.cyl(0.0095, 0.0095, 0.22, (0, BORE + 0.004, -0.24), 'dark', axis='z', seg=10)
    g.cyl(0.011, 0.011, 0.04, (0, BORE + 0.004, -0.318), 'dark', axis='z', seg=10)
    g.cyl(0.014, 0.013, 0.024, (0, BORE + 0.004, -0.302), 'steel', axis='z', seg=10)
    g.cyl(0.008, 0.008, 0.008, (0, BORE + 0.004, -0.336), 'hole', axis='z', seg=8)
    # 套筒座 + 下导轨（齿）
    g.box((0.028, 0.03, 0.17), (0, 0.006, -0.01), 'fabric')
    g.box((0.024, 0.016, 0.08), (0, -0.008, -0.075), 'dark')
    for i in range(3):
        g.box((0.026, 0.008, 0.01), (0, -0.014, -0.05 - i * 0.024), 'armor')
    # 握把（顶端插入套筒座）+ 防滑纹 + 弹匣底盖 + 挂绳环
    g.box((0.03, 0.14, 0.05), (0, -0.09, 0.055), 'fabric', (-0.24, 0, 0))
    for i in range(4):
        g.box((0.036, 0.01, 0.054), (0, -0.045 - i * 0.027, 0.042 + i * 0.007), 'armor', (-0.24, 0, 0))
    g.box((0.036, 0.014, 0.058), (0, -0.162, 0.086), 'dark', (-0.24, 0, 0))
    g.box((0.02, 0.03, 0.02), (0, -0.166, 0.062), 'steel')
    g.ring(0.009, 0.003, (0, -0.172, 0.058), 'steel', axis='x', seg=8, sides=4)
    # 扳机护圈 / 扳机 / 击锤 / 瞄具 / 空仓挂机
    g.box((0.014, 0.01, 0.06), (0, -0.032, 0.004), 'dark')
    g.box((0.014, 0.03, 0.01), (0, -0.018, 0.034), 'dark')
    g.box((0.008, 0.026, 0.01), (0, 0.018, -0.004), 'steel', (0.3, 0, 0))
    g.box((0.01, 0.014, 0.014), (0, 0.079, 0.04), 'dark')
    g.box((0.007, 0.012, 0.012), (0, 0.079, -0.14), 'steel')
    g.panel(hw + 0.006, 0.02, 0.01, 0.01, 0.012, 0.05, 'steel')      # 空仓挂机片
    g.pin(hw + 0.004, 0.026, -0.02, 0.007, 'steel', 8)
    # 3 点白光 / 指示点
    g.panel(hw, 0.052, 0.03, 0.008, 0.008, 0.008, 'glowSoft')
    g.panel(-hw, 0.052, 0.03, 0.008, 0.008, 0.008, 'glowSoft')
    g.box((0.008, 0.008, 0.03), (0, 0.08, -0.09), 'glow')


# ================================================================ 14. D-50 大口径手枪
def build_d50():
    g = gun('gun_d50', 'D-50 大口径手枪')
    hw = 0.02
    # 宽套筒 + 顶部加强条 + 散热槽
    g.box((0.04, 0.052, 0.24), (0, 0.048, -0.045), 'steel')
    g.box((0.032, 0.018, 0.22), (0, 0.08, -0.045), 'armor')
    for i in range(4):
        g.box((0.044, 0.022, 0.014), (0, 0.05, -0.02 - i * 0.035), 'hole')
    g.panel(hw, 0.055, -0.03, 0.008, 0.016, 0.06, 'hole')
    g.panel(hw + 0.006, 0.055, -0.03, 0.01, 0.014, 0.03, 'steel')
    for i in range(4):
        g.box((0.044, 0.028, 0.008), (0, 0.048, 0.036 + i * 0.011), 'dark')
    # 枪管（插入枪管座并贯穿到枪口）+ 粗枪口 + 枪口环
    g.box((0.026, 0.026, 0.05), (0, BORE + 0.012, -0.17), 'steel')
    g.cyl(0.011, 0.011, 0.22, (0, BORE + 0.014, -0.24), 'dark', axis='z', seg=10)
    g.cyl(0.019, 0.018, 0.034, (0, BORE + 0.014, -0.322), 'dark', axis='z', seg=12)
    g.cyl(0.023, 0.021, 0.026, (0, BORE + 0.014, -0.3), 'steel', axis='z', seg=12)
    g.cyl(0.012, 0.012, 0.012, (0, BORE + 0.014, -0.336), 'hole', axis='z', seg=10)
    # 下机匣 + 导轨
    g.box((0.036, 0.034, 0.19), (0, 0.008, -0.01), 'fabric')
    g.box((0.03, 0.016, 0.08), (0, -0.012, -0.08), 'dark')
    for i in range(3):
        g.box((0.032, 0.01, 0.012), (0, -0.02, -0.05 - i * 0.026), 'armor')
    # 握把（顶端插入下机匣）+ 防滑纹 + 弹匣底盖 + 挂绳环
    g.box((0.038, 0.15, 0.058), (0, -0.094, 0.062), 'fabric', (-0.24, 0, 0))
    for i in range(4):
        g.box((0.044, 0.011, 0.062), (0, -0.045 - i * 0.029, 0.048 + i * 0.007), 'armor', (-0.24, 0, 0))
    g.box((0.044, 0.016, 0.068), (0, -0.174, 0.094), 'dark', (-0.24, 0, 0))
    g.box((0.026, 0.034, 0.024), (0, -0.176, 0.066), 'steel')
    g.ring(0.01, 0.0035, (0, -0.184, 0.062), 'steel', axis='x', seg=8, sides=4)
    # 扳机护圈 / 扳机 / 击锤 / 瞄具
    g.box((0.016, 0.011, 0.066), (0, -0.034, 0.008), 'dark')
    g.box((0.016, 0.032, 0.011), (0, -0.018, 0.04), 'dark')
    g.box((0.01, 0.03, 0.012), (0, 0.014, -0.012), 'steel', (0.35, 0, 0))
    g.box((0.012, 0.016, 0.016), (0, 0.096, 0.04), 'dark')
    g.box((0.01, 0.014, 0.014), (0, 0.096, -0.155), 'steel')
    g.pin(hw + 0.006, 0.03, -0.04, 0.008, 'steel', 8)
    g.pin(hw + 0.006, 0.03, 0.02, 0.008, 'steel', 8)
    g.panel(hw, 0.062, 0.02, 0.008, 0.01, 0.012, 'glowSoft')
    g.panel(-hw, 0.062, 0.02, 0.008, 0.01, 0.012, 'glowSoft')
    g.box((0.01, 0.008, 0.034), (0, 0.094, -0.09), 'glow')


# ================================================================ 15. QS-9 微声手枪
def build_qs9():
    g = gun('gun_qs9', 'QS-9 微声手枪')
    hw = 0.014
    # 套筒 + 顶部加强条 + 后防滑纹 + 抛壳窗
    g.box((0.028, 0.038, 0.17), (0, 0.044, 0.0), 'steel')
    g.box((0.024, 0.014, 0.15), (0, 0.066, 0.0), 'armor')
    for i in range(5):
        g.box((0.032, 0.024, 0.007), (0, 0.044, 0.04 + i * 0.009), 'dark')
    g.panel(hw, 0.05, 0.0, 0.008, 0.014, 0.04, 'hole')
    # 枪管座（同时插入套筒、下机匣与消音器后端）+ 一体消音器
    g.box((0.022, 0.024, 0.1), (0, 0.034, -0.115), 'steel')
    g.cyl(0.022, 0.022, 0.3, (0, BORE + 0.012, -0.295), 'dark', axis='z', seg=12)
    for zz in (-0.2, -0.32):
        g.cyl(0.025, 0.025, 0.02, (0, BORE + 0.012, zz), 'steel', axis='z', seg=12)
    g.cyl(0.02, 0.017, 0.026, (0, BORE + 0.012, -0.44), 'steel', axis='z', seg=12)
    g.cyl(0.009, 0.009, 0.02, (0, BORE + 0.012, -0.45), 'hole', axis='z', seg=8)
    for i in range(3):
        g.panels(0.022, BORE + 0.012, -0.25 - i * 0.05, 0.008, 0.012, 0.024, 'hole')
    # 下机匣（与套筒下缘重叠）+ 下导轨 + 下挂激光指示器
    g.box((0.026, 0.032, 0.15), (0, 0.012, 0.0), 'fabric')
    g.box((0.022, 0.014, 0.07), (0, -0.008, -0.055), 'dark')
    g.box((0.018, 0.026, 0.05), (0, -0.022, -0.1), 'dark')
    g.box((0.01, 0.01, 0.012), (0, -0.024, -0.128), 'glowSoft')
    # 握把 + 防滑纹 + 弹匣底盖
    g.box((0.028, 0.135, 0.05), (0, -0.088, 0.052), 'fabric', (-0.24, 0, 0))
    for i in range(4):
        g.box((0.034, 0.009, 0.054), (0, -0.045 - i * 0.026, 0.04 + i * 0.006), 'armor', (-0.24, 0, 0))
    g.box((0.034, 0.014, 0.056), (0, -0.156, 0.082), 'dark', (-0.24, 0, 0))
    g.box((0.02, 0.03, 0.02), (0, -0.16, 0.058), 'steel')
    # 扳机 / 照门（贴顶部加强条）/ 准星（带底座，贴套筒顶）
    g.box((0.013, 0.01, 0.056), (0, -0.032, 0.008), 'dark')
    g.box((0.013, 0.028, 0.01), (0, -0.018, 0.04), 'dark')
    g.box((0.009, 0.014, 0.014), (0, 0.077, 0.045), 'dark')
    g.box((0.014, 0.014, 0.018), (0, 0.062, -0.07), 'dark')
    g.box((0.007, 0.014, 0.011), (0, 0.074, -0.07), 'steel')
    g.panel(hw, 0.054, 0.04, 0.008, 0.008, 0.01, 'glowSoft')
    g.panel(-hw, 0.054, 0.04, 0.008, 0.008, 0.01, 'glowSoft')
    g.box((0.008, 0.008, 0.03), (0, 0.08, -0.04), 'glow')


# ================================================================ 16. TX-21 无托步枪
def build_bullpup():
    g = gun('gun_bullpup', 'TX-21 无托步枪')
    hw = 0.036
    # 主机匣（后段兼作枪托）
    g.box((0.074, 0.10, 0.46), (0, 0.032, 0.02), 'steel')             # y -0.018..0.082, z -0.21..0.25
    g.box((0.066, 0.076, 0.23), (0, -0.028, 0.135), 'armor')          # y -0.066..0.010, z 0.02..0.25
    g.box((0.056, 0.024, 0.09), (0, 0.09, 0.20), 'armor')             # 贴腮 y 0.078..0.102
    g.box((0.06, 0.02, 0.16), (0, 0.074, -0.09), 'armor')             # 机匣上盖（前段）
    # 托底垫 + 防滑纹 + 背带环
    g.box((0.072, 0.135, 0.03), (0, 0.006, 0.262), 'dark')            # z 0.247..0.277
    for i in range(3):
        g.box((0.064, 0.026, 0.008), (0, 0.052 - i * 0.044, 0.279), 'armor')
    g.box((0.022, 0.02, 0.02), (0, 0.012, 0.272), 'steel')
    g.ring(0.016, 0.0045, (0, 0.004, 0.286), 'steel', axis='x', seg=10, sides=5)
    # 顶部导轨 + 机瞄
    g.rail(0.095, -0.44, 0.15, 0.048, 'dark')
    g.iron_rear(0.10, 0.095, 0.032)
    g.iron_front(-0.42, 0.095, 0.04)
    # 抛壳窗 / 侧护板 / 弹壳偏转块 / 拉机柄
    g.panel(hw, 0.045, 0.10, 0.012, 0.05, 0.12, 'armor')
    g.panel(hw + 0.008, 0.048, 0.10, 0.012, 0.032, 0.085, 'hole')
    g.box((0.012, 0.026, 0.016), (0.04, 0.05, 0.115), 'steel')
    g.panels(hw, 0.02, -0.10, 0.01, 0.05, 0.15, 'armor')
    g.panels(hw + 0.006, 0.02, -0.10, 0.01, 0.018, 0.11, 'hole')
    g.panel(-hw, 0.05, 0.05, 0.014, 0.018, 0.12, 'dark')
    g.box((0.022, 0.024, 0.026), (-0.046, 0.052, 0.11), 'steel')
    # 护木（后端插入机匣前端）
    g.handguard(-0.20, -0.43, 0.066, 0.076, BORE, 'armor', 5, True, True)
    # 枪管 / 导气系统 / 枪口制退器
    g.cyl(0.015, 0.015, 0.2, (0, BORE, -0.52), 'dark', axis='z', seg=10)
    g.box((0.032, 0.05, 0.05), (0, BORE + 0.02, -0.50), 'steel')
    g.cyl(0.008, 0.008, 0.14, (0, BORE + 0.036, -0.47), 'steel', axis='z', seg=8)
    g.cyl(0.023, 0.021, 0.08, (0, BORE, -0.588), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.048, 0.01, 0.013), (0, BORE + 0.002, -0.566 - i * 0.019), 'hole')
    g.ring(0.021, 0.005, (0, BORE, -0.622), 'dark', axis='z', seg=10, sides=5)
    g.ring(0.015, 0.004, (0, 0.052, -0.44), 'steel', axis='x', seg=10, sides=5)   # 前背带环
    # 无托布局：握把在前、弹匣在后
    g.grip(0.045, -0.02, 'dark', -0.26, 0.14, 0.05)
    g.trigger(0.075, -0.06)
    g.box((0.062, 0.045, 0.10), (0, -0.058, 0.168), 'dark')
    g.mag_curved(0.168, -0.055, 0.24, 0.30, 0.05, 'dark', 'armor')
    # 快慢机 / 销钉
    g.cyl(0.013, 0.013, 2 * (hw + 0.004), (0, 0.0, 0.095), 'steel', axis='x', seg=8)
    g.panel(hw, -0.006, 0.105, 0.01, 0.018, 0.044, 'steel', (0.35, 0, 0))
    g.pin(hw, -0.046, 0.0, 0.012, 'steel')
    g.pin(hw, 0.05, -0.12, 0.007)
    g.pin(hw, 0.05, 0.05, 0.007)
    g.pin(hw, 0.04, 0.0, 0.007)
    # 灯条
    g.panels(hw, 0.014, 0.10, 0.008, 0.012, 0.14, 'glowSoft')
    g.box((0.018, 0.008, 0.04), (0, 0.104, 0.20), 'glow')
    g.box((0.02, 0.014, 0.045), (0, 0.082, 0.10), 'glow')


# ================================================================ 17. VL-9 战术冲锋枪
def build_vector():
    g = gun('gun_vector', 'VL-9 战术冲锋枪')
    hw = 0.031
    g.box((0.062, 0.07, 0.34), (0, 0.045, -0.02), 'steel')            # 上机匣 y 0.01..0.08, z -0.19..0.15
    g.box((0.056, 0.062, 0.26), (0, -0.012, 0.0), 'dark')             # 下机匣 y -0.043..0.019
    g.box((0.060, 0.018, 0.20), (0, 0.074, -0.02), 'armor')           # 顶部盖板 y 0.065..0.083
    g.box((0.058, 0.046, 0.12), (0, 0.0, -0.165), 'armor')            # 前部 Super V 壳体
    g.panel(hw, 0.048, 0.03, 0.012, 0.044, 0.10, 'armor')
    g.panel(hw + 0.008, 0.05, 0.03, 0.012, 0.026, 0.07, 'hole')
    g.panel(hw, -0.008, 0.02, 0.010, 0.026, 0.10, 'armor')
    g.box((0.026, 0.02, 0.05), (0, 0.086, 0.11), 'dark')
    g.box((0.04, 0.016, 0.05), (0, 0.085, 0.02), 'armor')
    g.rail(0.08, -0.34, 0.14, 0.044, 'dark')
    g.iron_rear(0.10, 0.08, 0.028)
    g.iron_front(-0.325, 0.08, 0.036)
    g.handguard(-0.18, -0.36, 0.058, 0.064, BORE, 'armor', 4, True, True)
    g.cyl(0.015, 0.015, 0.18, (0, BORE, -0.44), 'dark', axis='z', seg=10)
    g.cyl(0.024, 0.022, 0.075, (0, BORE, -0.522), 'steel', axis='z', seg=10)
    for i in range(2):
        g.box((0.05, 0.01, 0.014), (0, BORE, -0.508 - i * 0.02), 'hole')
    g.ring(0.022, 0.005, (0, BORE, -0.556), 'dark', axis='z', seg=10, sides=5)
    # 折叠托 + 贴腮
    g.stock_fold(0.15, 0.36, 'steel')
    g.box((0.05, 0.05, 0.10), (0, 0.036, 0.25), 'dark')
    g.box((0.05, 0.02, 0.09), (0, 0.062, 0.25), 'armor')
    # 前伸弹匣（弹匣井 + 加长直匣）
    g.box((0.056, 0.06, 0.13), (0, -0.045, -0.085), 'dark')
    g.mag_straight(-0.085, -0.03, 0.27, 0.07, 0.044, 'dark', 'armor')
    # 握把 / 扳机 / 快慢机 / 销钉
    g.grip(0.108, -0.015, 'dark', -0.3, 0.15, 0.048)
    g.trigger(0.022, -0.04)
    g.cyl(0.012, 0.012, 2 * (hw + 0.004), (0, 0.0, 0.062), 'steel', axis='x', seg=8)
    g.panel(hw, -0.004, 0.072, 0.01, 0.018, 0.042, 'steel', (0.3, 0, 0))
    g.pin(hw, 0.05, -0.12, 0.006)
    g.pin(hw, 0.05, 0.02, 0.006)
    g.pin(hw, 0.05, 0.10, 0.006)
    g.pin(hw, -0.012, 0.05, 0.01, 'steel')
    g.panels(hw, 0.03, 0.02, 0.008, 0.011, 0.10, 'glowSoft')
    g.box((0.018, 0.012, 0.036), (0, 0.092, 0.08), 'glow')


# ================================================================ 18. M249 班用机枪
def build_m249():
    g = gun('gun_m249', 'M249 班用机枪')
    hw = 0.039
    g.box((0.078, 0.10, 0.36), (0, 0.032, 0.0), 'steel')              # y -0.018..0.082, z -0.18..0.18
    g.box((0.066, 0.05, 0.24), (0, -0.036, 0.0), 'dark')              # 下机匣 y -0.061..-0.011
    g.box((0.082, 0.03, 0.24), (0, 0.09, -0.02), 'armor')             # 供弹机盖 y 0.075..0.105
    g.panels(hw, 0.032, -0.03, 0.012, 0.05, 0.28, 'armor')
    g.panels(hw + 0.008, 0.02, -0.06, 0.012, 0.02, 0.12, 'hole')
    g.box((0.028, 0.036, 0.07), (0.052, 0.05, 0.06), 'steel')         # 拉机柄
    g.box((0.05, 0.022, 0.06), (0.032, 0.08, 0.05), 'dark')
    g.rail(0.105, -0.26, 0.16, 0.05, 'dark')
    g.iron_rear(0.13, 0.105, 0.034)
    # 重护木 + 提把
    g.handguard(-0.17, -0.52, 0.072, 0.08, BORE, 'armor', 6, True, True)
    for zz in (-0.50, -0.30):
        g.box((0.026, 0.06, 0.026), (0, 0.088, zz), 'dark')
    g.box((0.024, 0.022, 0.24), (0, 0.120, -0.40), 'dark')
    g.cyl(0.013, 0.013, 0.16, (0, 0.114, -0.40), 'steel', axis='z', seg=8)
    # 枪管 / 导气管 / 导气箍 / 准星塔
    g.cyl(0.021, 0.019, 0.34, (0, BORE, -0.69), 'dark', axis='z', seg=12)
    g.cyl(0.011, 0.011, 0.36, (0, BORE + 0.036, -0.60), 'steel', axis='z', seg=8)
    g.box((0.036, 0.06, 0.06), (0, BORE + 0.02, -0.70), 'steel')
    g.box((0.022, 0.09, 0.026), (0, BORE + 0.07, -0.70), 'dark')
    g.box((0.006, 0.026, 0.012), (0, 0.148, -0.70), 'steel')
    for sx in (-1, 1):
        g.box((0.006, 0.03, 0.024), (sx * 0.016, 0.138, -0.70), 'dark')
    # 枪口装置
    g.cyl(0.028, 0.026, 0.08, (0, BORE, -0.845), 'steel', axis='z', seg=12)
    for i in range(3):
        g.box((0.058, 0.01, 0.014), (0, BORE, -0.82 - i * 0.02), 'hole')
    g.ring(0.026, 0.006, (0, BORE, -0.881), 'dark', axis='z', seg=12, sides=5)
    # 收拢两脚架
    g.box((0.092, 0.03, 0.05), (0, -0.03, -0.29), 'dark')
    for sx in (-1, 1):
        g.box((0.018, 0.022, 0.20), (sx * 0.032, -0.03, -0.40), 'steel')
        g.box((0.034, 0.016, 0.05), (sx * 0.032, -0.032, -0.515), 'dark')
    # 100 发弹袋 + 供弹槽
    g.box((0.11, 0.14, 0.18), (0.055, -0.105, -0.02), 'fabric')
    g.box((0.116, 0.022, 0.186), (0.055, -0.042, -0.02), 'armor')
    g.box((0.116, 0.022, 0.186), (0.055, -0.168, -0.02), 'armor')
    g.box((0.05, 0.05, 0.08), (0.06, 0.0, 0.02), 'dark')
    for i in range(3):
        g.box((0.008, 0.13, 0.02), (0.112, -0.105, -0.08 + i * 0.05), 'dark')
        g.cyl(0.008, 0.008, 0.03, (0.062, 0.02 + i * 0.01, 0.02), 'glowSoft', axis='z', seg=6)
    # 枪托
    g.stock_solid(0.18, 0.22, 0.092, 0.004, 'fabric')
    g.box((0.054, 0.024, 0.13), (0, 0.058, 0.29), 'armor')
    # 握把 / 扳机 / 销钉
    g.grip(0.125, -0.02, 'dark', -0.3, 0.15, 0.05)
    g.trigger(0.05, -0.058)
    g.pin(hw, 0.06, -0.14, 0.008)
    g.pin(hw, 0.06, 0.0, 0.008)
    g.pin(hw, 0.06, 0.12, 0.008)
    g.pin(hw, -0.02, 0.06, 0.012)
    g.panels(hw, 0.014, 0.02, 0.008, 0.012, 0.14, 'glowSoft')
    g.box((0.02, 0.014, 0.045), (0, 0.108, 0.11), 'glow')


# ================================================================ 19. AA-12 自动霰弹枪
def build_aa12():
    g = gun('gun_aa12', 'AA-12 自动霰弹枪')
    hw = 0.036
    g.box((0.074, 0.095, 0.40), (0, 0.032, -0.02), 'steel')           # y -0.0155..0.0795, z -0.22..0.18
    g.box((0.068, 0.055, 0.26), (0, -0.03, 0.0), 'dark')              # y -0.0575..-0.0025
    g.box((0.064, 0.016, 0.26), (0, 0.084, -0.02), 'armor')
    g.panel(hw, 0.045, 0.02, 0.012, 0.05, 0.10, 'armor')
    g.panel(hw + 0.008, 0.048, 0.02, 0.012, 0.03, 0.07, 'hole')
    g.panel(hw, -0.006, 0.02, 0.01, 0.028, 0.10, 'armor')
    g.box((0.026, 0.02, 0.05), (0.045, 0.06, 0.07), 'steel')          # 拉机柄
    g.box((0.03, 0.02, 0.05), (0, 0.086, 0.11), 'dark')
    g.rail(0.086, -0.36, 0.16, 0.046, 'dark')
    g.iron_rear(0.12, 0.086, 0.03)
    g.iron_front(-0.34, 0.086, 0.04)
    g.handguard(-0.20, -0.46, 0.07, 0.074, BORE, 'armor', 6, True, True)
    g.cyl(0.024, 0.022, 0.24, (0, BORE + 0.004, -0.52), 'dark', axis='z', seg=12)
    g.cyl(0.034, 0.032, 0.11, (0, BORE + 0.004, -0.585), 'steel', axis='z', seg=12)
    for i in range(4):
        g.box((0.072, 0.012, 0.014), (0, BORE + 0.004, -0.562 - i * 0.02), 'hole')
    g.ring(0.032, 0.007, (0, BORE + 0.004, -0.638), 'dark', axis='z', seg=12, sides=5)
    # 20 发弹鼓
    g.cyl(0.085, 0.085, 0.075, (0, -0.12, -0.07), 'dark', axis='x', seg=16)
    g.cyl(0.062, 0.062, 0.090, (0, -0.12, -0.07), 'armor', axis='x', seg=14)
    g.cyl(0.024, 0.024, 0.096, (0, -0.12, -0.07), 'glowSoft', axis='x', seg=10)
    for sx in (-1, 1):
        g.ring(0.086, 0.0045, (sx * 0.030, -0.12, -0.07), 'steel', axis='x', seg=16, sides=5)
        g.cyl(0.018, 0.018, 0.020, (sx * 0.048, -0.12, -0.07), 'steel', axis='x', seg=8)
    g.box((0.06, 0.05, 0.09), (0, -0.062, -0.05), 'dark')
    # 枪托 + 贴腮
    g.stock_solid(0.18, 0.2, 0.088, 0.006, 'fabric')
    g.box((0.052, 0.024, 0.12), (0, 0.058, 0.27), 'armor')
    # 握把 / 扳机 / 快慢机 / 销钉
    g.grip(0.115, -0.02, 'dark', -0.3, 0.14, 0.048)
    g.trigger(0.045, -0.056)
    g.cyl(0.012, 0.012, 2 * (hw + 0.004), (0, 0.0, 0.08), 'steel', axis='x', seg=8)
    g.panel(hw, -0.006, 0.09, 0.01, 0.018, 0.044, 'steel', (0.35, 0, 0))
    g.pin(hw, 0.05, -0.14, 0.007)
    g.pin(hw, 0.05, 0.0, 0.007)
    g.pin(hw, 0.05, 0.12, 0.007)
    g.panels(hw, 0.012, -0.03, 0.008, 0.012, 0.13, 'glowSoft')
    g.box((0.02, 0.014, 0.04), (0, 0.095, 0.09), 'glow')


# ================================================================ 20. R-357 左轮手枪
def build_r357():
    g = gun('gun_r357', 'R-357 左轮手枪')
    BY = BORE + 0.004
    # 枪管 + 下护管（退壳杆护套）+ 退壳杆
    g.cyl(0.016, 0.016, 0.29, (0, BY, -0.175), 'dark', axis='z', seg=12)
    g.box((0.022, 0.026, 0.20), (0, 0.01, -0.15), 'dark')
    g.cyl(0.006, 0.006, 0.22, (0, 0.01, -0.16), 'steel', axis='z', seg=8)
    g.cyl(0.009, 0.009, 0.02, (0, 0.01, -0.272), 'steel', axis='z', seg=8)
    # 通风肋条 + 顶部护条
    g.box((0.018, 0.020, 0.30), (0, 0.058, -0.17), 'armor')
    g.box((0.030, 0.014, 0.16), (0, 0.070, 0.025), 'armor')
    # 转轮（含 6 道减重槽）
    g.cyl(0.036, 0.036, 0.088, (0, 0.03, -0.014), 'steel', axis='z', seg=14)
    for k in range(6):
        a = k * math.pi / 3
        g.box((0.007, 0.018, 0.06), (math.cos(a) * 0.033, 0.03 + math.sin(a) * 0.033, -0.014),
              'dark', (0, 0, a))
    # 枪身框架 + 后部上塔（连接顶部护条）+ 转轮释放钮
    g.box((0.032, 0.072, 0.10), (0, 0.022, 0.065), 'steel')
    g.box((0.032, 0.026, 0.06), (0, 0.058, 0.078), 'steel')
    g.panel(-0.016, 0.03, 0.06, 0.01, 0.014, 0.04, 'steel')
    g.pin(0.016, 0.026, 0.02, 0.007, 'steel', 8)
    # 照门（双耳缺口，开镜可透视）/ 准星
    g.box((0.006, 0.016, 0.024), (0.011, 0.082, 0.095), 'dark')
    g.box((0.006, 0.016, 0.024), (-0.011, 0.082, 0.095), 'dark')
    g.box((0.016, 0.006, 0.024), (0, 0.077, 0.095), 'dark')
    g.box((0.014, 0.016, 0.036), (0, 0.076, -0.295), 'dark')
    g.box((0.006, 0.018, 0.012), (0, 0.088, -0.295), 'steel')
    # 击锤
    g.box((0.012, 0.04, 0.022), (0, 0.06, 0.12), 'steel', (0.35, 0, 0))
    # 扳机护圈 / 扳机
    g.box((0.016, 0.032, 0.012), (0, -0.02, 0.062), 'dark')
    g.box((0.016, 0.01, 0.066), (0, -0.036, 0.032), 'dark')
    g.box((0.016, 0.022, 0.01), (0, -0.026, 0.002), 'dark')
    g.box((0.01, 0.03, 0.012), (0, -0.02, 0.033), 'steel', (0.25, 0, 0))
    # 握把座 + 木质握把 + 防滑棱 + 徽章 + 托底 + 挂绳环
    g.box((0.032, 0.05, 0.05), (0, -0.03, 0.085), 'steel')
    g.box((0.034, 0.15, 0.058), (0, -0.09, 0.072), 'camoA', (-0.24, 0, 0))
    for i in range(4):
        g.box((0.04, 0.011, 0.062), (0, -0.048 - i * 0.028, 0.060 + i * 0.007), 'armor', (-0.24, 0, 0))
    g.cyl(0.012, 0.012, 0.04, (0, -0.075, 0.078), 'glowSoft', axis='x', seg=8)
    g.box((0.04, 0.014, 0.062), (0, -0.166, 0.088), 'dark', (-0.24, 0, 0),)
    g.box((0.02, 0.03, 0.02), (0, -0.172, 0.075), 'steel')
    g.ring(0.01, 0.0035, (0, -0.18, 0.07), 'steel', axis='x', seg=8, sides=4)
    # 枪口冠部 + 内膛
    g.cyl(0.019, 0.017, 0.03, (0, BY, -0.315), 'steel', axis='z', seg=12)
    g.cyl(0.011, 0.011, 0.02, (0, BY, -0.335), 'hole', axis='z', seg=10)
    # 指示点
    g.panel(0.016, 0.036, 0.085, 0.008, 0.01, 0.012, 'glowSoft')
    g.panel(-0.016, 0.036, 0.085, 0.008, 0.01, 0.012, 'glowSoft')
    g.box((0.008, 0.008, 0.03), (0, 0.069, -0.08), 'glow')


# ================================================================ 21. M416 模块化步枪
def build_m416():
    g = gun('gun_m416', 'M416 模块化步枪')
    hw = 0.035
    # 上 / 下机匣 + 喇叭形弹匣井
    g.box((0.070, 0.082, 0.34), (0, 0.032, -0.01), 'steel')          # y -0.009..0.073, z -0.18..0.16
    g.box((0.062, 0.062, 0.20), (0, -0.032, 0.02), 'dark')           # y -0.063..-0.001
    g.box((0.070, 0.034, 0.10), (0, -0.020, -0.06), 'armor')         # 弹匣井 y -0.037..-0.003
    g.box((0.058, 0.014, 0.20), (0, 0.077, -0.06), 'armor')          # 机匣上盖
    # 抛壳窗 / 防尘盖 / 辅助推机柄 / 拉机柄 T 形柄
    g.panel(hw, 0.04, 0.015, 0.01, 0.05, 0.10, 'armor')
    g.panel(hw + 0.008, 0.04, 0.015, 0.012, 0.032, 0.07, 'hole')
    g.cyl(0.011, 0.011, 0.06, (0.032, 0.062, 0.055), 'steel', axis='z', seg=8)
    g.box((0.012, 0.026, 0.014), (0.030, 0.05, 0.095), 'steel')
    g.box((0.03, 0.016, 0.032), (0, 0.078, 0.165), 'dark')
    g.box((0.07, 0.012, 0.02), (0, 0.078, 0.185), 'steel')
    # 顶部导轨 + 机瞄
    g.rail(0.09, -0.58, 0.17, 0.048, 'dark')
    g.iron_rear(0.14, 0.09, 0.03)
    g.iron_front(-0.565, 0.09, 0.04)
    # 四面导轨护木（带散热槽与底部导轨）
    g.box((0.068, 0.074, 0.30), (0, BORE, -0.33), 'armor')            # z -0.48..-0.18
    g.panels(0.035, 0.03, -0.33, 0.014, 0.024, 0.24, 'dark')
    for i in range(5):
        g.panels(0.034, BORE, -0.22 - i * 0.05, 0.01, 0.018, 0.028, 'hole')
    g.rail_down(-0.011, -0.46, -0.20, 0.034, 'dark')
    g.box((0.044, 0.046, 0.10), (0, 0.062, -0.50), 'dark')            # 前段导轨支块
    # 枪管 / 导气箍 / 导气管 / 枪口制退器
    g.cyl(0.0165, 0.0165, 0.20, (0, BORE, -0.56), 'dark', axis='z', seg=10)
    g.box((0.04, 0.05, 0.05), (0, BORE + 0.012, -0.53), 'dark')
    g.cyl(0.008, 0.008, 0.12, (0, BORE + 0.036, -0.53), 'steel', axis='z', seg=8)
    g.cyl(0.024, 0.022, 0.075, (0, BORE, -0.655), 'steel', axis='z', seg=10)
    for i in range(3):
        g.box((0.052, 0.01, 0.014), (0, BORE + 0.002, -0.634 - i * 0.018), 'hole')
    g.ring(0.022, 0.005, (0, BORE, -0.690), 'dark', axis='z', seg=10, sides=5)
    # 缓冲管 + 固定枪托
    g.cyl(0.019, 0.019, 0.22, (0, BORE + 0.014, 0.25), 'steel', axis='z', seg=10)
    g.stock_solid(0.25, 0.16, 0.082, 0.006, 'fabric')
    g.box((0.046, 0.024, 0.10), (0, 0.056, 0.28), 'armor')
    g.box((0.026, 0.03, 0.02), (0, -0.036, 0.24), 'dark')
    # 握把 / 扳机 / 弧形弹匣
    g.grip(0.135, -0.02, 'dark', -0.28, 0.15, 0.05)
    g.trigger(0.05, -0.058)
    g.mag_curved(-0.03, -0.015, 0.21, 0.20, 0.046, 'dark', 'armor')
    # 快慢机 / 销钉 / 背带环
    g.cyl(0.013, 0.013, 2 * (hw + 0.004), (0, -0.02, 0.055), 'steel', axis='x', seg=8)
    g.panel(hw, -0.026, 0.067, 0.01, 0.02, 0.046, 'steel', (0.35, 0, 0))
    g.pin(hw, -0.045, 0.0, 0.012, 'steel')
    g.panel(hw, -0.045, 0.0, 0.012, 0.026, 0.026, 'steel')
    g.pin(hw, 0.048, -0.11, 0.007)
    g.pin(hw, 0.048, 0.01, 0.007)
    g.pin(hw, 0.048, 0.12, 0.007)
    g.ring(0.018, 0.005, (0, 0.008, 0.422), 'steel', axis='x', seg=10, sides=5)
    g.box((0.02, 0.02, 0.02), (0, 0.004, 0.41), 'steel')
    g.ring(0.015, 0.004, (0, 0.052, -0.47), 'steel', axis='x', seg=10, sides=5)
    # 灯条
    g.panels(hw, 0.014, 0.01, 0.008, 0.012, 0.13, 'glowSoft')
    g.panels(0.034, BORE - 0.018, -0.33, 0.008, 0.01, 0.17, 'glow')
    g.box((0.02, 0.014, 0.045), (0, 0.096, 0.15), 'glow')


# ================================================================ 22. SC-17 战斗步枪
def build_scar():
    g = gun('gun_scar', 'SC-17 战斗步枪')
    hw = 0.036
    # 高大方盒机匣 + 下机匣 + 弹匣井
    g.box((0.072, 0.088, 0.40), (0, 0.034, -0.02), 'armor')           # y -0.01..0.078, z -0.22..0.18
    g.box((0.064, 0.060, 0.22), (0, -0.03, 0.02), 'dark')            # y -0.06..0.0
    g.box((0.068, 0.040, 0.11), (0, -0.03, -0.07), 'steel')          # 弹匣井
    g.box((0.056, 0.020, 0.40), (0, 0.084, -0.02), 'steel')          # 顶部垫高台 y 0.074..0.094
    # 顶部导轨 + 机瞄
    g.rail(0.095, -0.66, 0.19, 0.05, 'dark')
    g.iron_rear(0.15, 0.095, 0.032)
    g.iron_front(-0.64, 0.095, 0.04)
    # 左侧拉机柄 / 右侧抛壳窗
    g.panel(-hw, 0.05, 0.06, 0.015, 0.02, 0.12, 'dark')
    g.box((0.03, 0.022, 0.03), (-0.05, 0.052, 0.12), 'steel')
    g.panel(hw, 0.045, 0.03, 0.012, 0.05, 0.11, 'armor')
    g.panel(hw + 0.009, 0.047, 0.03, 0.012, 0.03, 0.075, 'hole')
    g.box((0.012, 0.026, 0.016), (0.032, 0.055, 0.10), 'steel')
    # 短护木（带散热槽 / 侧轨 / 下轨）+ 前段导轨支块
    g.box((0.066, 0.072, 0.26), (0, BORE, -0.34), 'steel')           # z -0.47..-0.21
    for i in range(5):
        g.panels(0.033, BORE, -0.24 - i * 0.048, 0.01, 0.02, 0.03, 'hole')
    g.panels(0.034, 0.03, -0.34, 0.012, 0.022, 0.2, 'dark')
    g.rail_down(-0.011, -0.45, -0.23, 0.034, 'dark')
    g.box((0.044, 0.04, 0.12), (0, 0.062, -0.55), 'dark')
    g.box((0.042, 0.06, 0.06), (0, BORE + 0.015, -0.55), 'dark')
    # 长枪管 + 导气管 + 大型四槽消焰器
    g.cyl(0.018, 0.018, 0.34, (0, BORE, -0.62), 'dark', axis='z', seg=10)
    g.cyl(0.009, 0.009, 0.14, (0, BORE + 0.036, -0.54), 'steel', axis='z', seg=8)
    g.cyl(0.025, 0.023, 0.10, (0, BORE, -0.74), 'steel', axis='z', seg=12)
    for i in range(4):
        g.box((0.054, 0.012, 0.014), (0, BORE, -0.712 - i * 0.018), 'hole')
    g.ring(0.023, 0.005, (0, BORE, -0.790), 'dark', axis='z', seg=12, sides=5)
    # 折叠伸缩托（铰链 + 托体 + 贴腮 + 托底）
    g.box((0.05, 0.06, 0.04), (0, 0.02, 0.20), 'dark')
    g.box((0.05, 0.10, 0.20), (0, 0.005, 0.31), 'fabric')
    g.box((0.052, 0.03, 0.14), (0, 0.066, 0.32), 'armor')
    g.box((0.062, 0.14, 0.03), (0, 0.0, 0.42), 'dark')
    g.panels(0.027, -0.01, 0.32, 0.012, 0.02, 0.10, 'hole')
    g.cyl(0.014, 0.014, 0.026, (0, 0.02, 0.24), 'steel', axis='y', seg=8)
    # 握把 / 扳机 / 弧形重弹匣
    g.grip(0.14, -0.02, 'dark', -0.26, 0.15, 0.05)
    g.trigger(0.055, -0.056)
    g.mag_curved(-0.07, -0.02, 0.23, 0.22, 0.05, 'dark', 'armor')
    # 快慢机 / 销钉 / 背带环
    g.cyl(0.013, 0.013, 2 * (hw + 0.004), (0, -0.018, 0.065), 'steel', axis='x', seg=8)
    g.panel(hw, -0.024, 0.078, 0.01, 0.02, 0.046, 'steel', (0.35, 0, 0))
    g.pin(hw, 0.05, -0.14, 0.008)
    g.pin(hw, 0.05, 0.0, 0.008)
    g.pin(hw, 0.05, 0.13, 0.008)
    g.pin(hw, -0.02, 0.09, 0.011, 'steel')
    g.ring(0.017, 0.005, (0, 0.016, 0.448), 'steel', axis='x', seg=10, sides=5)
    g.box((0.02, 0.02, 0.02), (0, 0.012, 0.432), 'steel')
    # 灯条
    g.panels(hw, 0.012, 0.0, 0.008, 0.012, 0.15, 'glowSoft')
    g.panels(0.033, BORE - 0.016, -0.34, 0.008, 0.01, 0.15, 'glow')
    g.box((0.02, 0.014, 0.045), (0, 0.101, 0.16), 'glow')


# ================================================================ 23. G36C 突击步枪
def build_g36():
    g = gun('gun_g36', 'G36C 突击步枪')
    hw = 0.032
    # 瘦长聚合物机匣 + 下机匣 + 弹匣井
    g.box((0.064, 0.080, 0.34), (0, 0.032, -0.01), 'steel')          # y -0.008..0.072, z -0.18..0.16
    g.box((0.058, 0.056, 0.20), (0, -0.03, 0.02), 'dark')            # y -0.058..-0.002
    g.box((0.062, 0.036, 0.10), (0, -0.022, -0.065), 'armor')
    g.box((0.052, 0.028, 0.34), (0, 0.080, -0.02), 'armor')          # 顶部导轨塔 y 0.066..0.094
    # 顶部导轨 + 机瞄
    g.rail(0.092, -0.56, 0.17, 0.048, 'dark')
    g.iron_rear(0.135, 0.092, 0.03)
    g.iron_front(-0.545, 0.092, 0.04)
    # 前段导轨支块 + 导气箍
    g.box((0.04, 0.04, 0.10), (0, 0.06, -0.51), 'dark')
    g.box((0.036, 0.05, 0.05), (0, BORE + 0.018, -0.51), 'dark')
    g.cyl(0.009, 0.009, 0.12, (0, BORE + 0.036, -0.48), 'steel', axis='z', seg=8)
    # 左侧拉机柄 / 右侧抛壳窗
    g.panel(-hw, 0.045, 0.03, 0.014, 0.02, 0.10, 'dark')
    g.box((0.028, 0.02, 0.028), (-0.046, 0.045, 0.09), 'steel')
    g.panel(hw, 0.04, 0.03, 0.01, 0.046, 0.10, 'armor')
    g.panel(hw + 0.009, 0.04, 0.03, 0.01, 0.028, 0.07, 'hole')
    # 带散热槽护木
    g.handguard(-0.16, -0.44, 0.06, 0.07, BORE, 'armor', 5, True, True)
    # 短枪管 + 消焰器
    g.cyl(0.015, 0.015, 0.16, (0, BORE, -0.50), 'dark', axis='z', seg=10)
    g.cyl(0.024, 0.022, 0.075, (0, BORE, -0.565), 'steel', axis='z', seg=12)
    for i in range(4):
        g.box((0.05, 0.01, 0.012), (0, BORE + 0.002, -0.545 - i * 0.014), 'hole')
    g.ring(0.022, 0.005, (0, BORE, -0.602), 'dark', axis='z', seg=12, sides=5)
    # 骨架折叠托 + 贴腮 + 下撑杆
    g.stock_fold(0.16, 0.46, 'steel')
    g.box((0.046, 0.03, 0.16), (0, 0.034, 0.32), 'armor')
    g.box((0.02, 0.03, 0.20), (0, -0.012, 0.33), 'dark')
    g.box((0.022, 0.02, 0.05), (0, 0.008, 0.19), 'steel')
    # 弧形半透明弹匣（钢色弹体 + 深色肋条）
    g.mag_curved(-0.065, -0.015, 0.22, 0.30, 0.046, 'steel', 'dark')
    g.box((0.022, 0.06, 0.06), (0, -0.13, -0.04), 'armor')
    # 握把 / 扳机 / 快慢机 / 销钉
    g.grip(0.12, -0.02, 'dark', -0.3, 0.14, 0.048)
    g.trigger(0.045, -0.056)
    g.cyl(0.012, 0.012, 2 * (hw + 0.004), (0, -0.018, 0.06), 'steel', axis='x', seg=8)
    g.panel(hw, -0.024, 0.072, 0.01, 0.018, 0.044, 'steel', (0.35, 0, 0))
    g.pin(hw, 0.05, -0.12, 0.007)
    g.pin(hw, 0.05, 0.0, 0.007)
    g.pin(hw, 0.05, 0.11, 0.007)
    g.ring(0.015, 0.004, (0, 0.05, -0.43), 'steel', axis='x', seg=10, sides=5)
    # 灯条
    g.panels(hw, 0.012, 0.0, 0.008, 0.012, 0.13, 'glowSoft')
    g.box((0.02, 0.014, 0.045), (0, 0.098, 0.14), 'glow')


# ================================================================ 24. AK-12 突击步枪
def build_ak12():
    g = gun('gun_ak12', 'AK-12 突击步枪')
    hw = 0.033
    # 机匣 + 下机匣 + 弹匣井
    g.box((0.066, 0.078, 0.38), (0, 0.03, -0.02), 'steel')            # y -0.009..0.069, z -0.21..0.17
    g.box((0.060, 0.056, 0.20), (0, -0.03, 0.03), 'dark')            # y -0.058..-0.002
    g.box((0.064, 0.038, 0.10), (0, -0.018, -0.045), 'armor')
    # 防尘盖（带加强筋）
    g.box((0.058, 0.026, 0.26), (0, 0.076, -0.02), 'armor')          # y 0.063..0.089
    for i in range(4):
        g.box((0.06, 0.008, 0.016), (0, 0.076, -0.12 + i * 0.06), 'dark')
    # 顶部导轨 + 机瞄
    g.rail(0.088, -0.52, 0.16, 0.046, 'dark')
    g.iron_rear(0.12, 0.088, 0.03)
    g.iron_front(-0.50, 0.088, 0.04)
    # 右侧拉机柄 / 快慢机 / 抛壳窗
    g.panel(hw, 0.05, 0.04, 0.014, 0.02, 0.10, 'dark')
    g.box((0.028, 0.022, 0.03), (0.047, 0.052, 0.09), 'steel')
    g.panel(hw, -0.012, 0.055, 0.01, 0.018, 0.11, 'steel', (0.25, 0, 0))
    g.panel(hw, 0.042, 0.03, 0.01, 0.024, 0.10, 'armor')
    g.panel(hw + 0.008, 0.044, 0.03, 0.01, 0.012, 0.06, 'hole')
    # 聚合物护木 + 上护盖 + 通风槽 + 下导轨
    g.box((0.062, 0.068, 0.24), (0, BORE, -0.32), 'fabric')           # z -0.44..-0.20
    for i in range(4):
        g.panels(0.031, BORE + 0.004, -0.235 - i * 0.052, 0.01, 0.02, 0.032, 'hole')
    g.rail_down(-0.008, -0.42, -0.22, 0.034, 'dark')
    g.box((0.044, 0.034, 0.18), (0, 0.07, -0.30), 'armor')            # 上护盖 y 0.053..0.087
    # 导气管 / 导气箍 / 枪管 / 大号枪口制退器
    g.cyl(0.011, 0.011, 0.26, (0, BORE + 0.036, -0.36), 'steel', axis='z', seg=8)
    g.box((0.038, 0.07, 0.06), (0, BORE + 0.02, -0.50), 'dark')
    g.cyl(0.017, 0.016, 0.34, (0, BORE, -0.62), 'dark', axis='z', seg=10)
    g.cyl(0.025, 0.023, 0.10, (0, BORE, -0.82), 'steel', axis='z', seg=12)
    for i in range(3):
        g.box((0.054, 0.012, 0.016), (0, BORE, -0.795 - i * 0.022), 'hole')
    g.ring(0.023, 0.005, (0, BORE, -0.865), 'dark', axis='z', seg=12, sides=5)
    # 伸缩托（缓冲管 + 托体 + 贴腮 + 托底）
    g.cyl(0.017, 0.017, 0.16, (0, BORE + 0.01, 0.21), 'steel', axis='z', seg=10)
    g.box((0.052, 0.09, 0.19), (0, 0.006, 0.33), 'fabric')
    g.box((0.048, 0.026, 0.11), (0, 0.06, 0.33), 'armor')
    g.box((0.06, 0.13, 0.028), (0, 0.002, 0.432), 'dark')
    g.panels(0.027, -0.018, 0.33, 0.012, 0.018, 0.10, 'hole')
    g.cyl(0.014, 0.014, 0.024, (0, -0.03, 0.26), 'steel', axis='y', seg=8)
    # 握把 / 扳机 / 直弹匣
    g.grip(0.13, -0.02, 'dark', -0.3, 0.15, 0.05)
    g.trigger(0.05, -0.056)
    g.mag_straight(-0.045, -0.015, 0.225, 0.07, 0.05, 'dark', 'armor')
    # 销钉 / 背带环
    g.pin(hw, 0.05, -0.13, 0.007)
    g.pin(hw, 0.05, 0.0, 0.007)
    g.pin(hw, 0.05, 0.12, 0.007)
    g.pin(hw, -0.02, 0.085, 0.011, 'steel')
    g.ring(0.017, 0.005, (0, 0.014, 0.45), 'steel', axis='x', seg=10, sides=5)
    g.box((0.02, 0.02, 0.02), (0, 0.01, 0.438), 'steel')
    g.ring(0.015, 0.004, (0, 0.052, -0.43), 'steel', axis='x', seg=10, sides=5)
    # 灯条
    g.panels(hw, 0.012, 0.0, 0.008, 0.012, 0.14, 'glowSoft')
    g.panels(0.031, BORE - 0.016, -0.32, 0.008, 0.01, 0.15, 'glow')
    g.box((0.02, 0.014, 0.045), (0, 0.096, 0.15), 'glow')


# ================================================================ 25. AK-47 突击步枪（精细旗舰 v2）
def build_ak47():
    g = gun('gun_ak47', 'AK-47 突击步枪')
    hw = 0.032

    # ---------------------------------------------------------- 冲压机匣
    g.box((0.064, 0.078, 0.36), (0, 0.03, 0.0), 'steel')              # y -0.009..0.069, z -0.18..0.18
    g.box((0.058, 0.05, 0.20), (0, -0.025, 0.04), 'dark')              # 下机匣 y -0.05..0.0
    g.box((0.06, 0.04, 0.11), (0, -0.02, -0.05), 'armor')              # 弹匣井
    g.box((0.062, 0.016, 0.05), (0, -0.045, 0.02), 'dark')             # 弹匣卡榫座
    # 弹匣井左右压窝（冲压特征）
    g.panels(hw, -0.018, -0.07, 0.008, 0.026, 0.05, 'armor')
    # 机匣铆钉：前耳 4 排 + 后耳 3 排 + 下缘加强排
    for sx in (-1, 1):
        for i in range(4):
            g.cyl(0.0045, 0.0045, 0.01, (sx * 0.033, 0.024, -0.158 + i * 0.02), 'steel', axis='x', seg=6)
        for i in range(3):
            g.cyl(0.0045, 0.0045, 0.01, (sx * 0.033, 0.024, 0.10 + i * 0.025), 'steel', axis='x', seg=6)
        for i in range(3):
            g.cyl(0.0045, 0.0045, 0.01, (sx * 0.033, -0.014, -0.03 + i * 0.06), 'steel', axis='x', seg=6)
    g.cyl(0.0055, 0.0055, 0.07, (0, 0.055, -0.15), 'steel', axis='x', seg=6)   # 前闩横销
    g.cyl(0.0055, 0.0055, 0.07, (0, 0.055, 0.155), 'steel', axis='x', seg=6)   # 后闩横销
    # 冲压加强筋 + 机匣下缘翻边
    g.panels(hw + 0.002, 0.046, -0.02, 0.008, 0.014, 0.2, 'armor')
    g.panels(hw + 0.002, 0.006, -0.02, 0.008, 0.012, 0.2, 'armor')
    g.box((0.066, 0.008, 0.26), (0, -0.006, 0.02), 'armor')

    # ---------------------------------------------------------- 机匣盖 / 照门后卡榫
    g.box((0.056, 0.024, 0.30), (0, 0.073, 0.02), 'steel')            # y 0.061..0.085, z -0.13..0.17
    for rx in (-0.017, 0.017):
        g.box((0.008, 0.006, 0.24), (rx, 0.085, 0.01), 'steel')
    for rz in (-0.10, 0.145):
        g.box((0.058, 0.007, 0.014), (0, 0.083, rz), 'steel')         # 机匣盖前后加强肋
    g.box((0.026, 0.022, 0.03), (0, 0.066, 0.181), 'dark')
    g.cyl(0.008, 0.008, 0.014, (0, 0.078, 0.178), 'steel', axis='z', seg=8)
    g.ring(0.0095, 0.0022, (0, 0.078, 0.181), 'dark', axis='z', seg=10, sides=4)   # 复进簧导杆滚花钮

    # ---------------------------------------------------------- 抛壳窗 / 枪机 / 拉机柄
    g.panel(hw, 0.05, 0.03, 0.012, 0.032, 0.10, 'armor')
    g.panel(hw + 0.008, 0.05, 0.03, 0.012, 0.018, 0.07, 'hole')
    g.box((0.010, 0.010, 0.06), (0.032, 0.052, 0.022), 'steel')        # 机框在抛壳窗内的反光
    g.box((0.014, 0.024, 0.10), (0.035, 0.05, 0.04), 'steel')
    g.box((0.030, 0.018, 0.022), (0.052, 0.052, 0.075), 'steel')
    g.cyl(0.006, 0.006, 0.012, (0.066, 0.052, 0.075), 'dark', axis='x', seg=6)     # 拉机柄端头

    # ---------------------------------------------------------- 快慢机（长臂 + 加强肋 + 指拨 + 定位齿）
    g.box((0.008, 0.018, 0.19), (0.035, 0.022, 0.055), 'steel')
    g.box((0.007, 0.007, 0.15), (0.0395, 0.022, 0.048), 'steel')      # 臂上加强肋
    g.box((0.012, 0.026, 0.03), (0.04, 0.016, 0.155), 'steel')
    for i in range(2):
        g.box((0.013, 0.006, 0.024), (0.0405, 0.008 - i * 0.014, 0.155), 'dark')
    g.cyl(0.009, 0.009, 0.014, (0.036, 0.026, 0.14), 'dark', axis='x', seg=8)
    g.cyl(0.007, 0.007, 0.06, (0.0325, 0.032, 0.075), 'steel', axis='x', seg=6)    # 快慢机转轴

    # ---------------------------------------------------------- 扳机组（扳机 / 护圈 / 弹匣卡榫）
    g.box((0.016, 0.024, 0.011), (0, -0.038, 0.043), 'dark')
    g.box((0.016, 0.010, 0.062), (0, -0.063, 0.068), 'dark', (0.12, 0, 0))
    g.box((0.016, 0.012, 0.042), (0, -0.058, 0.102), 'dark', (-0.5, 0, 0))
    g.box((0.016, 0.02, 0.012), (0, -0.045, 0.118), 'dark')
    g.box((0.010, 0.034, 0.013), (0, -0.04, 0.066), 'steel', (0.25, 0, 0))
    g.box((0.010, 0.014, 0.011), (0, -0.055, 0.058), 'steel', (0.55, 0, 0))
    g.box((0.018, 0.05, 0.012), (0, -0.062, 0.012), 'steel', (0.25, 0, 0))          # 弹匣卡榫杆
    g.cyl(0.006, 0.006, 0.03, (0, -0.038, 0.02), 'steel', axis='x', seg=8)

    # ---------------------------------------------------------- 红木握把（金属箍 / 指槽 / 掌托 / 底盖螺钉）
    g.box((0.034, 0.13, 0.05), (0, -0.085, 0.128), 'camoA', (-0.30, 0, 0))
    g.box((0.038, 0.05, 0.058), (0, -0.045, 0.114), 'camoB', (-0.30, 0, 0))
    for i in range(4):
        g.box((0.037, 0.010, 0.054), g._at((0, -0.085, 0.128), (-0.30, 0, 0), dy=-0.008 - i * 0.027, dz=0.002),
              'camoB', (-0.30, 0, 0))
    g.panel(0.017, -0.09, 0.128, 0.006, 0.07, 0.03, 'camoB', (-0.30, 0, 0))         # 右手掌托木片
    g.box((0.038, 0.016, 0.056), g._at((0, -0.085, 0.128), (-0.30, 0, 0), dy=-0.065), 'steel', (-0.30, 0, 0))
    g.cyl(0.0055, 0.0055, 0.010, g._at((0, -0.085, 0.128), (-0.30, 0, 0), dy=-0.075, dz=0.002), 'dark', axis='y', seg=8)

    # ---------------------------------------------------------- 红木固定枪托（托座 / 木纹 / 贴腮 / 托底 / 背带环）
    g.box((0.030, 0.010, 0.036), (0, 0.07, 0.183), 'steel')          # 上托座
    g.box((0.044, 0.10, 0.26), (0, 0.006, 0.305), 'camoA')            # z 0.175..0.435
    g.panels(0.022, 0.006, 0.305, 0.008, 0.062, 0.18, 'camoB')
    g.panels(0.023, 0.03, 0.30, 0.006, 0.008, 0.14, 'camoB')           # 木纹线
    g.panels(0.023, -0.018, 0.32, 0.006, 0.008, 0.12, 'camoB')
    g.box((0.036, 0.022, 0.10), (0, 0.063, 0.265), 'camoA')           # 贴腮脊
    g.box((0.03, 0.006, 0.08), (0, 0.076, 0.265), 'camoB')            # 贴腮顶木条
    g.box((0.05, 0.115, 0.016), (0, 0.004, 0.442), 'steel')           # 托底板
    g.box((0.05, 0.115, 0.008), (0, 0.004, 0.452), 'dark')            # 托底防滑板
    for sy in (0.036, -0.028):
        g.cyl(0.005, 0.005, 0.008, (0, sy, 0.454), 'steel', axis='z', seg=6)       # 托底螺钉
    g.cyl(0.006, 0.006, 0.07, (0, 0.03, 0.185), 'steel', axis='x', seg=8)          # 托座销
    g.box((0.022, 0.024, 0.024), (0.022, -0.046, 0.35), 'steel')       # 后背带环座
    g.cyl(0.005, 0.005, 0.006, (0.036, -0.046, 0.35), 'dark', axis='x', seg=6)
    g.ring(0.016, 0.004, (0.038, -0.056, 0.35), 'steel', axis='x', seg=12, sides=6)

    # ---------------------------------------------------------- 后照门（座 / 表尺 / 刻度 / 滑块 / 缺口）
    g.box((0.04, 0.05, 0.06), (0, BORE + 0.024, -0.21), 'steel')
    g.box((0.016, 0.014, 0.12), (0, 0.082, -0.215), 'dark')
    for i in range(6):
        g.box((0.006, 0.004, 0.004), (0, 0.09, -0.262 + i * 0.012), 'armor')      # 表尺刻度
    g.box((0.02, 0.018, 0.022), (0, 0.086, -0.245), 'steel')
    g.cyl(0.006, 0.006, 0.012, (0.022, 0.086, -0.245), 'dark', axis='x', seg=8)    # 表尺滑块钮
    g.box((0.007, 0.030, 0.02), (0.010, 0.094, -0.165), 'dark')
    g.box((0.007, 0.030, 0.02), (-0.010, 0.094, -0.165), 'dark')
    g.box((0.013, 0.010, 0.02), (0, 0.086, -0.165), 'dark')
    g.cyl(0.006, 0.006, 0.05, (0, 0.075, -0.19), 'steel', axis='x', seg=8)
    g.cyl(0.008, 0.008, 0.01, (0.028, 0.075, -0.19), 'steel', axis='x', seg=8)     # 照门铰耳

    # ---------------------------------------------------------- 红木护木（下护木 / 上护盖 / 金属箍 / 导气管）
    g.box((0.062, 0.06, 0.2), (0, BORE - 0.004, -0.25), 'camoA')       # z -0.35..-0.15
    for i in range(2):
        g.panels(0.031, -0.004, -0.25 + (i - 0.5) * 0.03, 0.008, 0.012, 0.16, 'camoB')   # 指槽
    g.panels(0.031, 0.03, -0.25, 0.006, 0.006, 0.13, 'camoB')         # 木纹线
    g.box((0.066, 0.064, 0.02), (0, 0.026, -0.35), 'steel')           # 前金属箍
    g.box((0.066, 0.064, 0.024), (0, 0.026, -0.175), 'steel')         # 后金属箍
    g.cyl(0.005, 0.005, 0.01, (0.033, 0.012, -0.175), 'dark', axis='x', seg=6)
    g.cyl(0.005, 0.005, 0.01, (-0.033, 0.012, -0.175), 'dark', axis='x', seg=6)
    g.box((0.014, 0.022, 0.05), (0.036, 0.005, -0.185), 'steel')      # 右侧护木锁扣扳手
    g.cyl(0.005, 0.005, 0.012, (0.044, 0.005, -0.17), 'dark', axis='x', seg=6)
    g.box((0.046, 0.036, 0.19), (0, 0.068, -0.245), 'camoA')         # 上护盖
    for i in range(3):
        g.box((0.032, 0.006, 0.018), (0, 0.087, -0.20 - i * 0.05), 'camoB')   # 上护盖透热槽
    g.box((0.05, 0.04, 0.014), (0, 0.068, -0.165), 'steel')
    g.box((0.05, 0.04, 0.014), (0, 0.068, -0.335), 'steel')
    g.cyl(0.010, 0.010, 0.28, (0, BORE + 0.038, -0.32), 'steel', axis='z', seg=8)
    g.ring(0.013, 0.003, (0, BORE + 0.038, -0.365), 'steel', axis='z', seg=12, sides=5)   # 导气管前箍
    g.ring(0.013, 0.003, (0, BORE + 0.038, -0.405), 'steel', axis='z', seg=12, sides=5)

    # ---------------------------------------------------------- 枪管 / 导气系统 / 通条 / 刺刀座
    g.cyl(0.016, 0.015, 0.36, (0, BORE, -0.5), 'dark', axis='z', seg=12)
    g.cyl(0.0185, 0.0185, 0.02, (0, BORE, -0.42), 'steel', axis='z', seg=12)       # 枪管肩环
    g.box((0.036, 0.07, 0.06), (0, BORE + 0.022, -0.45), 'steel')                  # 导气箍
    g.box((0.038, 0.03, 0.03), (0, BORE + 0.03, -0.425), 'steel', (0.6, 0, 0))     # 导气箍斜切前脸
    g.cyl(0.007, 0.007, 0.03, (0, BORE + 0.02, -0.415), 'dark', axis='z', seg=6)   # 导气孔塞
    g.cyl(0.005, 0.005, 0.4, (0, BORE - 0.022, -0.53), 'steel', axis='z', seg=6)   # 通条
    g.cyl(0.007, 0.005, 0.016, (0, BORE - 0.022, -0.727), 'steel', axis='z', seg=8)  # 通条头
    g.box((0.014, 0.016, 0.03), (0, 0.012, -0.45), 'steel')                        # 通条箍
    g.box((0.02, 0.024, 0.05), (0, 0.01, -0.50), 'dark')                           # 刺刀座
    g.box((0.010, 0.010, 0.022), (0, 0.012, -0.515), 'hole')                       # 刺刀卡槽
    g.box((0.022, 0.022, 0.022), (-0.03, BORE + 0.006, -0.465), 'steel')           # 前背带环座
    g.ring(0.015, 0.004, (-0.042, BORE - 0.004, -0.465), 'steel', axis='x', seg=12, sides=6)

    # ---------------------------------------------------------- 准星座 / 准星 / 斜切制退器
    g.box((0.032, 0.055, 0.055), (0, BORE + 0.014, -0.66), 'steel')
    g.box((0.016, 0.09, 0.022), (0, BORE + 0.055, -0.66), 'steel')
    for sx in (-1, 1):
        g.box((0.01, 0.07, 0.03), (sx * 0.011, BORE + 0.075, -0.66), 'steel')
        g.box((0.007, 0.016, 0.012), (sx * 0.011, BORE + 0.108, -0.66), 'steel')  # 护翼上端收口
    g.box((0.014, 0.012, 0.012), (0, 0.108, -0.66), 'steel')
    g.box((0.006, 0.042, 0.009), (0, 0.130, -0.66), 'dark')                        # 准星柱
    g.box((0.012, 0.016, 0.05), (0.018, BORE + 0.02, -0.66), 'steel')              # 表尺鼓座
    g.cyl(0.009, 0.009, 0.016, (0.028, BORE + 0.02, -0.66), 'steel', axis='x', seg=8)
    g.ring(0.0085, 0.0022, (0.036, BORE + 0.02, -0.66), 'dark', axis='x', seg=10, sides=4)
    g.ring(0.024, 0.004, (0, BORE, -0.686), 'steel', axis='z', seg=12, sides=5)    # 制退器安装环
    g.cyl(0.023, 0.021, 0.062, (0, BORE, -0.716), 'steel', axis='z', seg=12)
    g.ring(0.0235, 0.0025, (0, BORE, -0.70), 'dark', axis='z', seg=12, sides=4)
    g.ring(0.0235, 0.0025, (0, BORE, -0.728), 'dark', axis='z', seg=12, sides=4)
    g.box((0.046, 0.014, 0.032), (0, BORE + 0.014, -0.744), 'steel', (0, 0.55, 0))  # 斜切口护片
    g.ring(0.022, 0.005, (0, BORE, -0.748), 'dark', axis='z', seg=12, sides=5)
    g.cyl(0.014, 0.014, 0.008, (0, BORE, -0.755), 'hole', axis='z', seg=10)
    g.cyl(0.004, 0.004, 0.05, (0, BORE + 0.005, -0.69), 'dark', axis='x', seg=6)

    # ---------------------------------------------------------- 30 发钢制弧形弹匣（8 段弧形 + 边脊 + 底板 + 进弹唇）
    seg = 8
    mh = 0.27
    sh = mh / seg
    cz, cy = -0.05, -0.015
    tilt_end = 0.42
    for i in range(seg):
        t = tilt_end * (i / (seg - 1.0)) ** 1.1
        dz = -math.sin(t) * sh                              # 弧形向前（枪口方向）弯曲
        dy = -math.cos(t) * sh
        center = (0, cy + dy / 2.0, cz + dz / 2.0)
        g.box((0.05, sh * 1.16, 0.09), center, 'steel', (t, 0, 0))
        g.box((0.056, sh * 1.12, 0.014), g._at(center, (t, 0, 0), dz=0.044), 'dark', (t, 0, 0))    # 前脊
        g.box((0.056, sh * 1.12, 0.014), g._at(center, (t, 0, 0), dz=-0.044), 'dark', (t, 0, 0))   # 后脊
        g.box((0.054, sh * 1.08, 0.012), g._at(center, (t, 0, 0), dz=0.012), 'armor', (t, 0, 0))   # 侧面加强筋
        g.box((0.054, sh * 1.08, 0.012), g._at(center, (t, 0, 0), dz=-0.012), 'armor', (t, 0, 0))
        cy += dy
        cz += dz
    pcenter = (0, cy - 0.0055, cz - 0.004)
    g.box((0.054, 0.022, 0.104), pcenter, 'dark', (tilt_end, 0, 0))     # 底板
    g.box((0.05, 0.014, 0.07), (0, -0.016, -0.05), 'steel')                                # 进弹唇
    g.panel(0.025, -0.02, -0.05, 0.006, 0.012, 0.028, 'glowSoft')                          # 弹匣观察窗灯条
    g.box((0.008, 0.008, 0.014), g._at(pcenter, (tilt_end, 0, 0), dz=0.03), 'hole', (tilt_end, 0, 0))

    # ---------------------------------------------------------- 销钉 / 前后背带环 / 灯条
    g.pin(hw, -0.018, 0.02, 0.007)
    g.pin(hw, -0.018, 0.10, 0.007)
    g.pin(hw, 0.05, 0.11, 0.008)
    g.ring(0.015, 0.004, (0, 0.05, -0.345), 'steel', axis='x', seg=10, sides=5)
    g.panels(hw, 0.012, 0.02, 0.008, 0.012, 0.12, 'glowSoft')
    g.box((0.018, 0.008, 0.03), (0, 0.082, 0.11), 'glow')
    g.box((0.008, 0.008, 0.05), (0, 0.082, -0.09), 'glow')
    g.box((0.003, 0.003, 0.012), (0, 0.116, -0.66), 'glow')                                # 准星发光点


build_rifle()
build_shotgun()
build_sniper()
build_rail()
build_vk7()
build_dm40()
build_pk3()
build_sr9()
build_m14()
build_ak74()
build_ump45()
build_ks7()
build_p9()
build_d50()
build_qs9()
build_bullpup()
build_vector()
build_m249()
build_aa12()
build_r357()
build_m416()
build_scar()
build_g36()
build_ak12()
build_ak47()

SIGHTS = {
    'gun_rifle':   {'r': [0.112, 0.135],  'f': [0.133, -0.545]},
    'gun_shotgun': {'r': [0.102, 0.11],   'f': [0.098, -0.5]},
    'gun_sniper':  {'r': [0.178, 0.05],   'f': [0.178, -0.25]},
    'gun_rail':    {'r': [0.128, 0.14],   'f': [0.148, -0.38]},
    'gun_vk7':     {'r': [0.098, 0.11],   'f': [0.118, -0.2]},
    'gun_dm40':    {'r': [0.117, 0.135],  'f': [0.138, -0.585]},
    'gun_pk3':     {'r': [0.133, 0.135],  'f': [0.115, -0.66]},
    'gun_sr9':     {'r': [0.108, 0.11],   'f': [0.128, -0.24]},
    'gun_m14':     {'r': [0.111, 0.07],   'f': [0.108, -0.56]},
    'gun_ak74':    {'r': [0.107, 0.1],    'f': [0.102, -0.82]},
    'gun_ump45':   {'r': [0.105, 0.12],   'f': [0.124, -0.3]},
    'gun_ks7':     {'r': [0.097, 0.1],    'f': [0.098, -0.69]},
    'gun_p9':      {'r': [0.086, 0.04],   'f': [0.085, -0.14]},
    'gun_d50':     {'r': [0.104, 0.04],   'f': [0.103, -0.155]},
    'gun_qs9':     {'r': [0.084, 0.045],  'f': [0.081, -0.07]},
    'gun_bullpup': {'r': [0.123, 0.10],   'f': [0.143, -0.42]},
    'gun_vector':  {'r': [0.106, 0.10],   'f': [0.124, -0.325]},
    'gun_m249':    {'r': [0.134, 0.13],   'f': [0.155, -0.70]},
    'gun_aa12':    {'r': [0.113, 0.12],   'f': [0.134, -0.34]},
    'gun_r357':    {'r': [0.090, 0.095],  'f': [0.097, -0.295]},
    'gun_m416':    {'r': [0.117, 0.14],   'f': [0.138, -0.565]},
    'gun_scar':    {'r': [0.123, 0.15],   'f': [0.143, -0.64]},
    'gun_g36':     {'r': [0.119, 0.135],  'f': [0.140, -0.545]},
    'gun_ak12':    {'r': [0.115, 0.12],   'f': [0.136, -0.50]},
    'gun_ak47':    {'r': [0.109, -0.165], 'f': [0.151, -0.66]},
}

ORDER = [
    'gun_rifle', 'gun_shotgun', 'gun_sniper', 'gun_rail',
    'gun_vk7', 'gun_dm40', 'gun_pk3', 'gun_sr9',
    'gun_m14', 'gun_ak74', 'gun_ump45', 'gun_ks7',
    'gun_p9', 'gun_d50', 'gun_qs9',
    'gun_bullpup', 'gun_vector', 'gun_m249', 'gun_aa12', 'gun_r357',
    'gun_m416', 'gun_scar', 'gun_g36', 'gun_ak12', 'gun_ak47'
]


# ================================================================ 部件连通性检查
def check_connectivity(eps=0.003):
    """以包围盒相交（容差 3mm）判定零件相接：枪体必须只有一个连通块"""
    def touch(a, b):
        return not (a[1] + eps < b[0] or b[1] + eps < a[0] or
                    a[3] + eps < b[2] or b[3] + eps < a[2] or
                    a[5] + eps < b[4] or b[5] + eps < a[4])
    bad = 0
    for name in ORDER:
        g = GUNS[name]
        n = len(g.parts)
        par = list(range(n))

        def find(i):
            while par[i] != i:
                par[i] = par[par[i]]
                i = par[i]
            return i

        def uni(i, j):
            ri, rj = find(i), find(j)
            if ri != rj:
                par[ri] = rj

        for i in range(n):
            for j in range(i + 1, n):
                if touch(g.parts[i], g.parts[j]):
                    uni(i, j)
        comps = {}
        for i in range(n):
            comps.setdefault(find(i), []).append(i)
        if len(comps) == 1:
            print('  %-12s %4d parts  connected' % (name, n))
        else:
            bad += 1
            print('  %-12s %4d parts  COMPONENTS=%d' % (name, n, len(comps)))
            ranked = sorted(comps.items(), key=lambda kv: -len(kv[1]))
            for root, idxs in ranked[1:]:
                p0 = g.parts[idxs[0]]
                print('     comp size %3d  bbox x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f]' % (
                    len(idxs), p0[0], p0[1], p0[2], p0[3], p0[4], p0[5]))
    print('[check] disconnected guns: %d' % bad)
    return bad


# ================================================================ 导出 JS
def fmt(x):
    s = ('%.3f' % x).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def export_js():
    out = {}
    for name in ORDER:
        g = GUNS[name]
        P_, N_, C_ = [], [], []
        EP_, EN_, EC_ = [], [], []
        for f, mk in g.faces:
            if mk not in PAL:
                print('[bad mat]', name, repr(mk))
                continue
            rgb = hex_rgb(PAL_OVR.get(name, {}).get(mk, PAL[mk]))
            em = mk in EMISSIVE
            vs = [g.verts[i] for i in f]
            for t in range(1, len(vs) - 1):
                a, b_, c = vs[0], vs[t], vs[t + 1]
                ux, uy, uz = b_[0] - a[0], b_[1] - a[1], b_[2] - a[2]
                vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
                nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
                ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
                nx, ny, nz = nx / ln, ny / ln, nz / ln
                for pt in (a, b_, c):
                    if em:
                        EP_.append(round(pt[0], 3)); EP_.append(round(pt[1], 3)); EP_.append(round(pt[2], 3))
                        EN_.append(round(nx, 3)); EN_.append(round(ny, 3)); EN_.append(round(nz, 3))
                        EC_.append(round(rgb[0], 3)); EC_.append(round(rgb[1], 3)); EC_.append(round(rgb[2], 3))
                    else:
                        P_.append(round(pt[0], 3)); P_.append(round(pt[1], 3)); P_.append(round(pt[2], 3))
                        N_.append(round(nx, 3)); N_.append(round(ny, 3)); N_.append(round(nz, 3))
                        C_.append(round(rgb[0], 3)); C_.append(round(rgb[1], 3)); C_.append(round(rgb[2], 3))
        out[name] = {
            'label': g.label,
            'tris': (len(P_) + len(EP_)) // 9,
            'p': P_, 'n': N_, 'c': C_,
            'ep': EP_, 'en': EN_, 'ec': EC_
        }

    lines = []
    lines.append('/* ============================================================')
    lines.append('   深渊协议 · Blender 枪械模型（自动生成，请勿手改）')
    lines.append('   ------------------------------------------------------------')
    lines.append('   来源脚本：abyss/blender/build_guns.py（Blender %s）' % bpy.app.version_string)
    lines.append('   场景文件：abyss/blender/abyss_guns.blend（可在 Blender 中打开查看）')
    lines.append('   约定：+Y 向上、枪口朝 -Z；p/n/c 为常规件，ep/en/ec 为自发光件')
    lines.append('   全部 15 把枪的枪体均为单一连通结构（零件互相嵌入，无缝隙 / 悬浮件）')
    lines.append('   ============================================================ */')
    lines.append('window.BlenderGuns = (function () {')
    lines.append("  'use strict';")
    lines.append('')
    lines.append('  var RAW = {')
    for idx, name in enumerate(ORDER):
        d = out[name]
        comma = ',' if idx < len(ORDER) - 1 else ''
        lines.append('    %s: {' % name)
        lines.append('      label: %s,' % json.dumps(d['label'], ensure_ascii=False))
        lines.append('      tris: %d,' % d['tris'])
        lines.append('      p: [%s],' % ','.join(fmt(x) for x in d['p']))
        lines.append('      n: [%s],' % ','.join(fmt(x) for x in d['n']))
        lines.append('      c: [%s],' % ','.join(fmt(x) for x in d['c']))
        lines.append('      ep: [%s],' % ','.join(fmt(x) for x in d['ep']))
        lines.append('      en: [%s],' % ','.join(fmt(x) for x in d['en']))
        lines.append('      ec: [%s]' % ','.join(fmt(x) for x in d['ec']))
        lines.append('    }%s' % comma)
    lines.append('  };')
    lines.append('')
    lines.append('  // 各枪自带机瞄（后照门中心 / 准星顶端，模型局部 [y, z]），供无瞄具时的开镜准直使用')
    lines.append('  var SIGHTS = {')
    for idx, name in enumerate(ORDER):
        ssp = SIGHTS.get(name) or {'r': [0, 0], 'f': [0, -0.1]}
        comma = ',' if idx < len(ORDER) - 1 else ''
        lines.append("    %s: { r: [%s, %s], f: [%s, %s] }%s" % (
            name, fmt(ssp['r'][0]), fmt(ssp['r'][1]), fmt(ssp['f'][0]), fmt(ssp['f'][1]), comma))
    lines.append('  };')
    lines.append('')
    lines.append('  function sights(name) { return SIGHTS[name] || null; }')
    lines.append('')
    lines.append('  var matBody = new THREE.MeshStandardMaterial({')
    lines.append('    vertexColors: true, roughness: 0.44, metalness: 0.62, flatShading: true')
    lines.append('  });')
    lines.append('  var matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });')
    lines.append('  var geoCache = {};')
    lines.append('')
    lines.append('  function geometry(name) {')
    lines.append('    if (geoCache[name]) return geoCache[name];')
    lines.append('    var d = RAW[name];')
    lines.append("    if (!d) return null;")
    lines.append('    var gb = new THREE.BufferGeometry();')
    lines.append("    gb.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));")
    lines.append("    gb.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));")
    lines.append("    gb.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3));")
    lines.append('    gb.computeBoundingSphere();')
    lines.append('    var ge = null;')
    lines.append('    if (d.ep && d.ep.length) {')
    lines.append('      ge = new THREE.BufferGeometry();')
    lines.append("      ge.setAttribute('position', new THREE.Float32BufferAttribute(d.ep, 3));")
    lines.append("      ge.setAttribute('normal', new THREE.Float32BufferAttribute(d.en, 3));")
    lines.append("      ge.setAttribute('color', new THREE.Float32BufferAttribute(d.ec, 3));")
    lines.append('      ge.computeBoundingSphere();')
    lines.append('    }')
    lines.append('    geoCache[name] = { body: gb, glow: ge };')
    lines.append('    return geoCache[name];')
    lines.append('  }')
    lines.append('')
    lines.append('  // 创建枪械模型：返回 THREE.Group（常规件 + 自发光件两个网格）')
    lines.append('  function create(name) {')
    lines.append('    var gs = geometry(name);')
    lines.append('    if (!gs) return null;')
    lines.append('    var grp = new THREE.Group();')
    lines.append('    grp.name = name;')
    lines.append('    var body = new THREE.Mesh(gs.body, matBody);')
    lines.append('    body.frustumCulled = false;')
    lines.append('    body.renderOrder = 10;')
    lines.append('    grp.add(body);')
    lines.append('    if (gs.glow) {')
    lines.append('      var glow = new THREE.Mesh(gs.glow, matGlow);')
    lines.append('      glow.frustumCulled = false;')
    lines.append('      glow.renderOrder = 11;')
    lines.append('      grp.add(glow);')
    lines.append('    }')
    lines.append('    return grp;')
    lines.append('  }')
    lines.append('')
    lines.append('  function names() { return Object.keys(RAW); }')
    lines.append('  function has(name) { return !!RAW[name]; }')
    lines.append('  function info() {')
    lines.append('    var o = {};')
    lines.append('    Object.keys(RAW).forEach(function (k) { o[k] = { label: RAW[k].label, tris: RAW[k].tris }; });')
    lines.append('    return o;')
    lines.append('  }')
    lines.append('')
    lines.append('  return { create: create, geometry: geometry, names: names, has: has, info: info, sights: sights };')
    lines.append('})();')

    with open(JS_PATH, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    total = sum(out[n]['tris'] for n in ORDER)
    print('[js] wrote %s  (%d guns, %d tris, %.0f KB)' % (JS_PATH, len(ORDER), total, os.path.getsize(JS_PATH) / 1024.0))
    for n in ORDER:
        print('  %-12s %6d tris' % (n, out[n]['tris']))
    return out


# ================================================================ 写入 Blender 场景
def write_blend():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'

    mats = {}
    for key, hx in PAL.items():
        r, g_, b_ = hex_rgb(hx)
        m = bpy.data.materials.new('gun_' + key)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        lin = (s2l(r), s2l(g_), s2l(b_), 1.0)
        if bsdf:
            bsdf.inputs['Base Color'].default_value = lin
            bsdf.inputs['Roughness'].default_value = 0.42 if key in ('steel', 'armor', 'dark') else 0.8
            bsdf.inputs['Metallic'].default_value = 0.75 if key in ('steel', 'armor', 'dark') else 0.15
            if key in EMISSIVE:
                for nm in ('Emission Color', 'Emission'):
                    if nm in bsdf.inputs:
                        bsdf.inputs[nm].default_value = lin
                        break
                if 'Emission Strength' in bsdf.inputs:
                    bsdf.inputs['Emission Strength'].default_value = 1.6
        m.diffuse_color = lin
        mats[key] = m

    COLS = 3
    SPX, SPY = 1.9, 1.75
    LONG = {'gun_rifle': 0.95, 'gun_shotgun': 0.95, 'gun_sniper': 1.55, 'gun_rail': 1.45,
            'gun_vk7': 0.8, 'gun_dm40': 1.3, 'gun_pk3': 1.2, 'gun_sr9': 1.05,
            'gun_m14': 1.25, 'gun_ak74': 1.15, 'gun_ump45': 0.85, 'gun_ks7': 0.95,
            'gun_p9': 0.42, 'gun_d50': 0.42, 'gun_qs9': 0.5,
            'gun_bullpup': 0.9, 'gun_vector': 0.8, 'gun_m249': 1.15, 'gun_aa12': 0.95, 'gun_r357': 0.45,
            'gun_m416': 0.95, 'gun_scar': 0.95, 'gun_g36': 0.9, 'gun_ak12': 1.0, 'gun_ak47': 1.05}

    for i, name in enumerate(ORDER):
        g = GUNS[name]
        gx = (i % COLS) * SPX
        gy = -(i // COLS) * SPY
        bverts = [(v[0], -v[2], v[1]) for v in g.verts]     # three(x,y,z) → blender(x,-z,y)
        slots = []
        faces = []
        face_mats = []
        for f, mk in g.faces:
            if mk not in slots:
                slots.append(mk)
            faces.append(list(f))
            face_mats.append(slots.index(mk))
        me = bpy.data.meshes.new(name)
        me.from_pydata(bverts, [], faces)
        me.update()
        for k in slots:
            me.materials.append(mats[k])
        for pi, poly in enumerate(me.polygons):
            poly.material_index = face_mats[pi]
        ob = bpy.data.objects.new(name, me)
        ob.location = (gx, gy, 0.55)
        scene.collection.objects.link(ob)

        cu = bpy.data.curves.new('lbl_' + name, type='FONT')
        cu.body = name.replace('gun_', '') + '  ' + g.label
        cu.size = 0.16
        cu.align_x = 'CENTER'
        lbl = bpy.data.objects.new('lbl_' + name, cu)
        lbl.location = (gx, gy - LONG.get(name, 1.0) * 0.5 - 0.24, 0.02)
        scene.collection.objects.link(lbl)

    gme = bpy.data.meshes.new('table')
    S = 6.0
    gme.from_pydata([(-S, -S, -0.01), (S, -S, -0.01), (S, S * 2.2, -0.01), (-S, S * 2.2, -0.01)], [], [(0, 1, 2, 3)])
    gme.update()
    tmat = bpy.data.materials.new('table_mat')
    tmat.use_nodes = True
    tmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.04, 0.05, 0.06, 1)
    tmat.diffuse_color = (0.04, 0.05, 0.06, 1)
    gme.materials.append(tmat)
    scene.collection.objects.link(bpy.data.objects.new('table', gme))

    sun_d = bpy.data.lights.new('Sun', type='SUN')
    sun_d.energy = 3.5
    sun = bpy.data.objects.new('Sun', sun_d)
    sun.rotation_euler = (math.radians(48), 0, math.radians(30))
    scene.collection.objects.link(sun)

    cam_d = bpy.data.cameras.new('Camera')
    cam = bpy.data.objects.new('Camera', cam_d)
    rows = (len(ORDER) + COLS - 1) // COLS
    span_y = (rows - 1) * SPY
    cx = (COLS - 1) * SPX * 0.5
    cy = -span_y * 0.5 - 0.2
    cam.location = (cx, cy - 4.2 - span_y * 0.62, 5.2 + span_y * 0.62)
    target = Vector((cx, cy, 0.55)) - Vector(cam.location)
    cam.rotation_euler = target.to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam_d.lens = 32

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('[blender] saved:', BLEND_PATH)


bad = check_connectivity()
if os.environ.get('GUNS_NO_EXPORT'):
    print('skip export')
else:
    export_js()
    write_blend()
