# -*- coding: utf-8 -*-
"""
深渊协议 · 枪械配件 Blender 建模脚本（12 种配件 · 精细重制）
------------------------------------------------------------
配件槽位与原点约定（与 js/gunmodels.js 的 attachMods 一致，直接按 Three.js 坐标书写）：
  - 单位：米；+Y 向上、+X 向右、枪口朝 -Z；
  - 瞄准镜 mod_* ：原点在导轨上表面中心，底座向下延伸嵌入导轨；
  - 辅助件 mod_* ：原点在护木下方挂点中心（y = -0.062, z = muzzleZ + 0.17）；
  - 枪口件 mod_* ：原点在枪口（枪管轴 y = 0.03），向后 +0.02 包住枪管、向前延伸 len；
导出到 Blender 场景文件时转换为 (x, -z, y)（Blender 中 Z 向上、+Y 朝前）。

运行（无头）：
  /Applications/Blender.app/Contents/MacOS/Blender --background --python abyss/blender/build_mods.py
"""
import bpy
import math
import os
import json
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ABYSS = os.path.dirname(HERE)
BLEND_PATH = os.path.join(HERE, 'abyss_mods.blend')
JS_PATH = os.path.join(ABYSS, 'js', 'blendermods.js')

PAL = {
    'armor':    0x2b343b,
    'fabric':   0x121a1f,
    'dark':     0x1c2429,
    'steel':    0x3b474f,
    'glow':     0x5ff0d8,
    'glowSoft': 0xff9a5a,
    'visor':    0x6cf0ff,
    'white':    0xe4eef2,
    'hole':     0x0a1013,
    'rubber':   0x0d1216,
    'redGlow':  0xff4a3a,
}
EMISSIVE = {'glow', 'glowSoft', 'visor', 'redGlow'}

EMBED = 0.002


def hex_rgb(h):
    return ((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


class Mod:
    def __init__(self, name, label):
        self.name = name
        self.label = label
        self.verts = []
        self.faces = []
        self.parts = []

    # ---------------------------------------------------------- 基础几何
    def _push(self, pts, faces, mat):
        base = len(self.verts)
        xs, ys, zs = [], [], []
        for v in pts:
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
        for i in range(seg):
            a = 2 * math.pi * i / seg
            pts.append((math.cos(a) * r0, math.sin(a) * r0, -h / 2.0))
        for i in range(seg):
            a = 2 * math.pi * i / seg
            pts.append((math.cos(a) * r1, math.sin(a) * r1, h / 2.0))
        faces = []
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((i, j, seg + j, seg + i))
        faces.append(tuple(reversed(range(seg))))
        faces.append(tuple(range(seg, 2 * seg)))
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

    def at(self, loc, rot, dx=0.0, dy=0.0, dz=0.0):
        m = Euler(rot or (0, 0, 0), 'XYZ').to_matrix()
        v = m @ Vector((dx, dy, dz))
        return (loc[0] + v.x, loc[1] + v.y, loc[2] + v.z)

    # ---------------------------------------------------------- 配件通用小件
    def rail_clamp(self, w=0.046, h=0.022, ln=0.07, z=0.0, bolts=2):
        """顶部夹具：向下嵌入导轨，两侧螺栓 + 六角螺母"""
        self.box((w, h, ln), (0, h / 2.0 - 0.012, z), 'dark')
        for i in range(bolts):
            bz = z + ln * (0.28 if i == 0 else -0.24) if bolts > 1 else z
            self.cyl(0.0058, 0.0058, w + 0.012, (0, 0.0, bz), 'steel', axis='x', seg=8)
            self.cyl(0.0088, 0.0088, 0.007, (-w / 2.0 - 0.006, 0.0, bz), 'dark', axis='x', seg=6)

    def bolt(self, xf, y, z, r=0.0038, h=0.006, mat='dark'):
        """侧面板上的小螺栓（向外凸出）"""
        s = 1.0 if xf >= 0 else -1.0
        self.cyl(r, r, h, (xf + s * (h / 2.0 - 0.001), y, z), mat, axis='x', seg=6)


MODELS = {}
ORDER = []


def reg(name, label):
    m = Mod(name, label)
    MODELS[name] = m
    ORDER.append(name)
    return m


# ================================================================ 瞄准镜
def build_reddot():
    g = reg('mod_reddot', '红点镜')
    g.rail_clamp(0.046, 0.022, 0.066, z=0.004)
    # 升高座（与夹具 / 镜框互相嵌入）
    g.box((0.036, 0.026, 0.05), (0, 0.020, 0.002), 'armor')
    g.box((0.024, 0.012, 0.034), (0, 0.020, 0.002), 'steel')
    # 镜框：四壁围出透光窗
    g.box((0.008, 0.046, 0.05), (0.021, 0.044, 0.0), 'armor')
    g.box((0.008, 0.046, 0.05), (-0.021, 0.044, 0.0), 'armor')
    g.box((0.05, 0.008, 0.05), (0, 0.063, 0.0), 'armor')
    g.box((0.05, 0.010, 0.05), (0, 0.0255, 0.0), 'dark')
    # 顶部防护筋与导光条
    g.box((0.03, 0.006, 0.054), (0, 0.068, 0.0), 'steel')
    g.box((0.008, 0.004, 0.012), (0, 0.072, 0.014), 'glow')
    # 镜片
    g.box((0.034, 0.029, 0.0025), (0, 0.0445, 0.009), 'visor')
    # 发射器与红色光点
    g.box((0.014, 0.010, 0.008), (0, 0.0325, -0.006), 'dark')
    g.box((0.005, 0.005, 0.003), (0, 0.036, -0.0018), 'redGlow')
    # 顶部 / 右侧调节旋钮
    g.cyl(0.0075, 0.0075, 0.008, (0.0, 0.072, -0.008), 'steel', axis='y', seg=8)
    g.box((0.012, 0.0025, 0.003), (0.0, 0.0765, -0.008), 'hole')
    g.cyl(0.007, 0.007, 0.008, (0.0275, 0.044, -0.004), 'steel', axis='x', seg=8)
    g.box((0.003, 0.010, 0.0025), (0.0315, 0.044, -0.004), 'hole')
    # 左侧亮度按键 + 电池仓
    g.box((0.005, 0.016, 0.014), (-0.027, 0.044, 0.002), 'dark')
    g.box((0.004, 0.006, 0.006), (-0.0295, 0.050, 0.002), 'glowSoft')
    g.box((0.004, 0.006, 0.006), (-0.0295, 0.044, 0.002), 'steel')
    g.cyl(0.010, 0.010, 0.008, (-0.027, 0.022, 0.022), 'steel', axis='x', seg=8)
    # 后部遮光翼
    g.box((0.006, 0.036, 0.008), (0.024, 0.046, 0.026), 'armor')
    g.box((0.006, 0.036, 0.008), (-0.024, 0.046, 0.026), 'armor')


def build_holo():
    g = reg('mod_holo', '全息瞄准镜')
    g.rail_clamp(0.056, 0.024, 0.082, z=0.008)
    # 快拆扳手（右侧）
    g.box((0.010, 0.022, 0.058), (0.031, 0.0, 0.008), 'steel')
    g.box((0.008, 0.010, 0.036), (0.038, -0.006, 0.022), 'dark', (0.35, 0, 0))
    # 主机体
    g.box((0.062, 0.03, 0.086), (0, 0.024, -0.004), 'armor')
    g.box((0.032, 0.012, 0.06), (0, 0.024, 0.020), 'steel')
    # 全息护罩：四壁
    g.box((0.009, 0.052, 0.074), (0.0305, 0.055, -0.010), 'armor')
    g.box((0.009, 0.052, 0.074), (-0.0305, 0.055, -0.010), 'armor')
    g.box((0.070, 0.010, 0.074), (0, 0.076, -0.010), 'armor')
    g.box((0.070, 0.014, 0.074), (0, 0.038, -0.010), 'dark')
    # 顶部防护脊 + 前檐
    g.box((0.044, 0.007, 0.064), (0, 0.083, -0.014), 'steel')
    g.box((0.070, 0.014, 0.010), (0, 0.072, -0.049), 'armor')
    g.box((0.020, 0.006, 0.030), (0, 0.088, -0.016), 'armor')
    # 后橡胶眼罩（四边框）
    g.box((0.068, 0.008, 0.010), (0, 0.079, 0.030), 'rubber')
    g.box((0.068, 0.008, 0.010), (0, 0.032, 0.030), 'rubber')
    g.box((0.008, 0.055, 0.010), (0.030, 0.055, 0.030), 'rubber')
    g.box((0.008, 0.055, 0.010), (-0.030, 0.055, 0.030), 'rubber')
    # 前后全息玻璃与红色环形分划
    g.box((0.052, 0.028, 0.0025), (0, 0.056, 0.012), 'visor')
    g.box((0.052, 0.028, 0.0020), (0, 0.056, -0.040), 'visor')
    g.ring(0.010, 0.0016, (0, 0.056, 0.008), 'redGlow', axis='z', seg=16, sides=4)
    g.box((0.0034, 0.0034, 0.0016), (0, 0.056, 0.0078), 'redGlow')
    for k in range(4):
        a = k * math.pi / 2
        g.box((0.0022, 0.0075, 0.0016), (math.cos(a) * 0.0145, 0.056 + math.sin(a) * 0.0145, 0.008),
              'redGlow', (0, 0, a - math.pi / 2))
    # 侧护甲板 + 螺栓
    for s in (1, -1):
        g.box((0.007, 0.034, 0.052), (s * 0.036, 0.056, -0.010), 'steel')
        g.bolt(s * 0.0395, 0.066, -0.026, 0.004)
        g.bolt(s * 0.0395, 0.066, 0.006, 0.004)
        g.bolt(s * 0.0395, 0.046, -0.010, 0.004)
    # 调节旋钮（顶 / 右）
    g.cyl(0.010, 0.010, 0.010, (0.020, 0.088, 0.000), 'steel', axis='y', seg=10)
    g.cyl(0.007, 0.007, 0.005, (0.020, 0.0945, 0.000), 'dark', axis='y', seg=8)
    g.box((0.004, 0.0025, 0.014), (0.020, 0.0975, 0.000), 'hole')
    g.cyl(0.009, 0.009, 0.012, (0.042, 0.050, 0.006), 'steel', axis='x', seg=10)
    g.cyl(0.006, 0.006, 0.005, (0.050, 0.050, 0.006), 'dark', axis='x', seg=8)
    # 左侧电池仓盖（滚花）
    g.cyl(0.014, 0.014, 0.010, (-0.037, 0.024, -0.008), 'dark', axis='x', seg=12)
    g.ring(0.013, 0.0022, (-0.042, 0.024, -0.008), 'steel', axis='x', seg=12, sides=4)
    # 后部控制键
    for i, bx in enumerate((-0.018, 0.0, 0.018)):
        g.box((0.010, 0.009, 0.006), (bx, 0.020, 0.041), 'dark')
    g.box((0.007, 0.006, 0.003), (0.018, 0.020, 0.0445), 'glow')
    g.box((0.024, 0.006, 0.004), (-0.012, 0.010, 0.041), 'glowSoft')


def build_x2():
    g = reg('mod_x2', '2× 战术镜')
    CY = 0.046
    g.rail_clamp(0.05, 0.022, 0.085, z=0.0, bolts=0)
    for mz in (0.050, -0.052):
        g.box((0.038, 0.032, 0.032), (0, 0.008, mz), 'armor')
        g.ring(0.026, 0.0065, (0, CY, mz), 'steel', axis='z', seg=16, sides=6)
        g.cyl(0.006, 0.006, 0.060, (0, 0.0, mz), 'steel', axis='x', seg=8)
        g.cyl(0.0095, 0.0095, 0.008, (-0.032, 0.0, mz), 'dark', axis='x', seg=6)
        g.box((0.016, 0.006, 0.022), (0.0, 0.079, mz), 'armor')
    # 镜筒
    g.cyl(0.022, 0.022, 0.26, (0, CY, -0.03), 'dark', axis='z', seg=16)
    # 物镜钟形
    g.cyl(0.028, 0.023, 0.045, (0, CY, -0.1525), 'armor', axis='z', seg=16)
    g.ring(0.028, 0.004, (0, CY, -0.175), 'steel', axis='z', seg=16, sides=6)
    g.cyl(0.024, 0.024, 0.006, (0, CY, -0.176), 'visor', axis='z', seg=16)
    # 目镜
    g.cyl(0.023, 0.026, 0.04, (0, CY, 0.115), 'armor', axis='z', seg=16)
    g.ring(0.026, 0.006, (0, CY, 0.135), 'rubber', axis='z', seg=16, sides=6)
    g.cyl(0.021, 0.021, 0.006, (0, CY, 0.136), 'visor', axis='z', seg=16)
    g.ring(0.0285, 0.0028, (0, CY, 0.098), 'steel', axis='z', seg=16, sides=4)
    # 镜筒装饰环
    for rz in (-0.10, 0.0, 0.05):
        g.ring(0.023, 0.0022, (0, CY, rz), 'steel', axis='z', seg=16, sides=4)
    # 顶部仰角旋钮 / 右侧风偏旋钮 / 左侧照明旋钮
    g.cyl(0.012, 0.011, 0.018, (0, CY + 0.028, -0.002), 'steel', axis='y', seg=10)
    g.cyl(0.008, 0.008, 0.006, (0, CY + 0.038, -0.002), 'dark', axis='y', seg=8)
    g.box((0.0025, 0.003, 0.014), (0, CY + 0.041, -0.002), 'glow')
    g.cyl(0.010, 0.010, 0.016, (0.028, CY, -0.002), 'steel', axis='x', seg=10)
    g.cyl(0.007, 0.007, 0.005, (0.037, CY, -0.002), 'dark', axis='x', seg=8)
    g.cyl(0.011, 0.011, 0.014, (-0.028, CY, 0.032), 'steel', axis='x', seg=10)
    g.box((0.002, 0.006, 0.006), (-0.0365, CY, 0.032), 'glow')


def build_x4():
    g = reg('mod_x4', '4× 精确镜')
    CY = 0.052
    g.rail_clamp(0.052, 0.022, 0.105, z=0.0, bolts=0)
    for mz in (0.068, -0.078):
        g.box((0.040, 0.036, 0.036), (0, 0.010, mz), 'armor')
        g.ring(0.030, 0.007, (0, CY, mz), 'steel', axis='z', seg=18, sides=6)
        g.cyl(0.0065, 0.0065, 0.064, (0, 0.0, mz), 'steel', axis='x', seg=8)
        g.cyl(0.0105, 0.0105, 0.008, (-0.034, 0.0, mz), 'dark', axis='x', seg=6)
        g.box((0.018, 0.006, 0.024), (0.0, 0.084, mz), 'armor')
    # 镜筒
    g.cyl(0.024, 0.024, 0.36, (0, CY, -0.04), 'dark', axis='z', seg=18)
    # 物镜钟 + 遮光筒
    g.cyl(0.035, 0.025, 0.06, (0, CY, -0.21), 'armor', axis='z', seg=18)
    g.cyl(0.036, 0.036, 0.07, (0, CY, -0.275), 'armor', axis='z', seg=18)
    for rz in (-0.255, -0.292):
        g.ring(0.0375, 0.0026, (0, CY, rz), 'steel', axis='z', seg=18, sides=4)
    g.ring(0.0365, 0.004, (0, CY, -0.310), 'steel', axis='z', seg=18, sides=6)
    g.cyl(0.031, 0.031, 0.006, (0, CY, -0.311), 'visor', axis='z', seg=18)
    # 目镜
    g.cyl(0.026, 0.032, 0.055, (0, CY, 0.155), 'armor', axis='z', seg=18)
    g.ring(0.037, 0.003, (0, CY, 0.132), 'steel', axis='z', seg=18, sides=4)
    g.ring(0.030, 0.006, (0, CY, 0.183), 'rubber', axis='z', seg=18, sides=6)
    g.cyl(0.024, 0.024, 0.006, (0, CY, 0.185), 'visor', axis='z', seg=18)
    # 镜筒装饰环 + 镜盖铰链
    for rz in (-0.10, -0.02, 0.06):
        g.ring(0.0255, 0.0024, (0, CY, rz), 'steel', axis='z', seg=18, sides=4)
    g.box((0.014, 0.010, 0.024), (0, CY + 0.038, -0.205), 'steel')
    g.box((0.010, 0.008, 0.018), (0, CY + 0.040, -0.258), 'steel')
    # 顶部仰角旋钮（带刻度槽）
    g.cyl(0.014, 0.014, 0.022, (0, CY + 0.030, 0.010), 'steel', axis='y', seg=12)
    g.cyl(0.010, 0.010, 0.008, (0, CY + 0.043, 0.010), 'dark', axis='y', seg=10)
    g.box((0.012, 0.0025, 0.0025), (0, CY + 0.0475, 0.010), 'hole')
    g.box((0.0025, 0.003, 0.016), (0.0135, CY + 0.030, 0.010), 'glow')
    # 右侧风偏旋钮
    g.cyl(0.012, 0.012, 0.02, (0.032, CY, 0.010), 'steel', axis='x', seg=12)
    g.cyl(0.008, 0.008, 0.006, (0.0445, CY, 0.010), 'dark', axis='x', seg=10)
    g.box((0.0025, 0.010, 0.0025), (0.048, CY, 0.010), 'hole')
    # 左侧视差调焦轮 + 发光指针
    g.cyl(0.016, 0.014, 0.018, (-0.034, CY, 0.010), 'steel', axis='x', seg=12)
    g.ring(0.016, 0.0028, (-0.044, CY, 0.010), 'dark', axis='x', seg=12, sides=4)
    g.cyl(0.010, 0.010, 0.008, (-0.046, CY, 0.010), 'dark', axis='x', seg=10)
    g.box((0.003, 0.010, 0.004), (-0.0505, CY, 0.010), 'glow')


def build_x6():
    g = reg('mod_x6', '6× 高倍镜')
    CY = 0.058
    g.rail_clamp(0.056, 0.024, 0.125, z=0.0, bolts=0)
    for mz in (0.098, -0.020, -0.120):
        g.box((0.044, 0.040, 0.040), (0, 0.012, mz), 'armor')
        g.ring(0.033, 0.008, (0, CY, mz), 'steel', axis='z', seg=18, sides=6)
        g.cyl(0.007, 0.007, 0.070, (0, 0.0, mz), 'steel', axis='x', seg=8)
        g.cyl(0.011, 0.011, 0.008, (-0.037, 0.0, mz), 'dark', axis='x', seg=6)
        g.box((0.020, 0.006, 0.026), (0.0, 0.092, mz), 'armor')
    # 镜筒
    g.cyl(0.027, 0.027, 0.40, (0, CY, -0.04), 'dark', axis='z', seg=18)
    # 物镜钟 + 三筋遮光筒
    g.cyl(0.042, 0.028, 0.075, (0, CY, -0.2475), 'armor', axis='z', seg=18)
    g.cyl(0.043, 0.043, 0.085, (0, CY, -0.3275), 'armor', axis='z', seg=18)
    for rz in (-0.302, -0.330, -0.356):
        g.ring(0.0445, 0.0028, (0, CY, rz), 'steel', axis='z', seg=18, sides=4)
    g.ring(0.0435, 0.0045, (0, CY, -0.370), 'steel', axis='z', seg=18, sides=6)
    g.cyl(0.038, 0.038, 0.006, (0, CY, -0.371), 'visor', axis='z', seg=18)
    # 目镜
    g.cyl(0.029, 0.037, 0.06, (0, CY, 0.178), 'armor', axis='z', seg=18)
    g.ring(0.043, 0.003, (0, CY, 0.152), 'steel', axis='z', seg=18, sides=4)
    g.ring(0.035, 0.0065, (0, CY, 0.209), 'rubber', axis='z', seg=18, sides=6)
    g.cyl(0.028, 0.028, 0.006, (0, CY, 0.211), 'visor', axis='z', seg=18)
    # 镜筒环
    for rz in (-0.145, -0.070, 0.050):
        g.ring(0.0285, 0.0026, (0, CY, rz), 'steel', axis='z', seg=18, sides=4)
    # 镜盖铰链
    g.box((0.016, 0.010, 0.026), (0, CY + 0.044, -0.238), 'steel')
    g.box((0.012, 0.008, 0.020), (0, CY + 0.046, -0.300), 'steel')
    # 顶部大仰角旋钮
    g.cyl(0.017, 0.017, 0.026, (0, CY + 0.034, 0.020), 'steel', axis='y', seg=14)
    g.cyl(0.013, 0.013, 0.010, (0, CY + 0.050, 0.020), 'dark', axis='y', seg=12)
    g.box((0.016, 0.0028, 0.0028), (0, CY + 0.056, 0.020), 'hole')
    g.box((0.003, 0.003, 0.018), (0.016, CY + 0.034, 0.020), 'glow')
    # 右侧风偏旋钮
    g.cyl(0.014, 0.014, 0.022, (0.036, CY, 0.020), 'steel', axis='x', seg=12)
    g.cyl(0.010, 0.010, 0.008, (0.050, CY, 0.020), 'dark', axis='x', seg=10)
    g.box((0.0028, 0.012, 0.0028), (0.0545, CY, 0.020), 'hole')
    # 左侧视差手轮（大滚花轮）
    g.cyl(0.024, 0.024, 0.014, (-0.033, CY, 0.020), 'steel', axis='x', seg=16)
    g.ring(0.024, 0.0032, (-0.040, CY, 0.020), 'dark', axis='x', seg=16, sides=6)
    g.cyl(0.012, 0.012, 0.010, (-0.044, CY, 0.020), 'steel', axis='x', seg=10)
    g.box((0.003, 0.010, 0.005), (-0.050, CY, 0.020), 'glow')
    # 顶部水平气泡
    g.box((0.020, 0.014, 0.040), (0, CY + 0.030, -0.090), 'dark')
    g.cyl(0.005, 0.005, 0.030, (0, CY + 0.033, -0.090), 'glow', axis='z', seg=8)
    # 遮光筒顶部肋条
    g.box((0.020, 0.008, 0.070), (0, CY + 0.044, -0.320), 'steel')
    # 目镜快速对焦拨杆
    g.box((0.008, 0.036, 0.008), (0.044, CY + 0.008, 0.152), 'steel')


# ================================================================ 辅助件
def build_laser():
    g = reg('mod_laser', '战术激光指示器')
    # 顶部夹具（夹住护木下导轨）
    g.box((0.044, 0.020, 0.072), (0, 0.012, 0.010), 'dark')
    g.cyl(0.0055, 0.0055, 0.054, (0, 0.012, 0.018), 'steel', axis='x', seg=8)
    g.cyl(0.0085, 0.0085, 0.006, (-0.0275, 0.012, 0.018), 'dark', axis='x', seg=6)
    g.cyl(0.0050, 0.0050, 0.050, (0, 0.012, -0.008), 'steel', axis='x', seg=8)
    # 主体 + 两侧护板
    g.box((0.050, 0.032, 0.116), (0, -0.008, 0.003), 'armor')
    for s in (1, -1):
        g.box((0.008, 0.022, 0.082), (s * 0.027, -0.008, 0.008), 'steel')
        g.bolt(s * 0.031, -0.001, -0.018, 0.0035)
        g.bolt(s * 0.031, -0.001, 0.008, 0.0035)
        g.bolt(s * 0.031, -0.001, 0.032, 0.0035)
        for k in range(3):
            g.box((0.006, 0.012, 0.004), (s * 0.029, -0.015, -0.028 + k * 0.007), 'dark')
    # 前发射器
    g.cyl(0.013, 0.015, 0.024, (0, -0.006, -0.062), 'dark', axis='z', seg=12)
    g.ring(0.0135, 0.003, (0, -0.006, -0.073), 'steel', axis='z', seg=12, sides=6)
    g.cyl(0.009, 0.009, 0.005, (0, -0.006, -0.074), 'redGlow', axis='z', seg=10)
    # 顶部模式旋钮 + 拨杆
    g.cyl(0.008, 0.008, 0.016, (0.012, 0.003, 0.028), 'steel', axis='y', seg=10)
    g.box((0.004, 0.006, 0.020), (0.020, 0.004, 0.032), 'dark', (0.4, 0, 0))
    g.box((0.012, 0.0025, 0.0025), (0.012, 0.012, 0.028), 'hole')
    # 右侧电池仓盖
    g.cyl(0.011, 0.011, 0.012, (0.032, -0.008, -0.024), 'steel', axis='x', seg=10)
    g.ring(0.011, 0.0022, (0.038, -0.008, -0.024), 'dark', axis='x', seg=10, sides=4)
    # 后部开关面板与指示灯
    g.box((0.022, 0.018, 0.010), (0, -0.008, 0.062), 'dark')
    g.box((0.010, 0.005, 0.003), (0, -0.003, 0.066), 'glow')
    g.box((0.006, 0.008, 0.003), (-0.014, -0.008, 0.066), 'steel')
    # 底部散热片
    for k in range(4):
        g.box((0.032, 0.005, 0.009), (0, -0.026, -0.026 + k * 0.018), 'steel')
    # 警示标牌（橙色发光）
    g.box((0.0035, 0.008, 0.020), (0.030, -0.010, 0.044), 'glowSoft')


def build_grip():
    g = reg('mod_grip', '垂直握把')
    # 顶部导轨夹
    g.box((0.044, 0.022, 0.072), (0, 0.011, 0.0), 'dark')
    g.cyl(0.0058, 0.0058, 0.054, (0, 0.010, 0.004), 'steel', axis='x', seg=8)
    g.cyl(0.009, 0.009, 0.007, (-0.030, 0.010, 0.004), 'dark', axis='x', seg=6)
    g.cyl(0.0058, 0.0058, 0.054, (0, 0.010, -0.020), 'steel', axis='x', seg=8)
    g.cyl(0.009, 0.009, 0.007, (0.030, 0.010, -0.020), 'dark', axis='x', seg=6)
    # 上护套
    g.box((0.050, 0.018, 0.062), (0, -0.004, 0.0), 'armor')
    # 握把主体（上粗下细）
    g.cyl(0.021, 0.024, 0.115, (0, -0.068, 0.0), 'fabric', axis='y', seg=14)
    # 内部金属脊
    g.box((0.024, 0.100, 0.030), (0, -0.062, 0.004), 'armor')
    # 指槽防滑环
    for k, ry in enumerate((-0.032, -0.058, -0.084)):
        g.ring(0.0225, 0.0042, (0, ry, 0), 'dark', axis='y', seg=14, sides=6)
        g.ring(0.023, 0.0026, (0, ry - 0.012, 0), 'steel', axis='y', seg=14, sides=4)
    # 两侧防滑贴片
    for s in (1, -1):
        g.box((0.006, 0.060, 0.030), (s * 0.0215, -0.064, 0.0), 'steel')
        for k in range(4):
            g.box((0.007, 0.008, 0.004), (s * 0.0215, -0.040 - k * 0.016, 0.0), 'dark')
    # 底部端盖 + 六角螺钉 + 挂绳环
    g.cyl(0.016, 0.020, 0.016, (0, -0.129, 0.0), 'armor', axis='y', seg=12)
    g.cyl(0.006, 0.006, 0.007, (0, -0.138, 0.0), 'steel', axis='y', seg=6)
    g.ring(0.008, 0.0025, (0.014, -0.132, 0.018), 'steel', axis='x', seg=10, sides=5)
    # 扳机式锁紧扳手（右侧）
    g.box((0.008, 0.016, 0.050), (0.028, 0.004, 0.0), 'steel')
    g.box((0.008, 0.008, 0.030), (0.034, -0.006, 0.018), 'dark', (0.35, 0, 0))


def build_bipod():
    g = reg('mod_bipod', '两脚架')
    # 顶部导轨夹
    g.box((0.046, 0.022, 0.076), (0, 0.011, 0.0), 'dark')
    g.cyl(0.006, 0.006, 0.056, (0, 0.010, 0.006), 'steel', axis='x', seg=8)
    g.cyl(0.009, 0.009, 0.007, (-0.031, 0.010, 0.006), 'dark', axis='x', seg=6)
    g.cyl(0.006, 0.006, 0.056, (0, 0.010, -0.018), 'steel', axis='x', seg=8)
    g.cyl(0.009, 0.009, 0.007, (0.031, 0.010, -0.018), 'dark', axis='x', seg=6)
    # 铰接座
    g.box((0.062, 0.018, 0.040), (0, -0.006, 0.0), 'armor')
    g.cyl(0.008, 0.008, 0.070, (0, -0.006, 0.0), 'steel', axis='x', seg=10)
    g.cyl(0.011, 0.011, 0.007, (0.038, -0.006, 0.0), 'dark', axis='x', seg=6)
    g.cyl(0.011, 0.011, 0.007, (-0.038, -0.006, 0.0), 'dark', axis='x', seg=6)
    # 两条外张支腿
    for s in (1, -1):
        p0 = (s * 0.030, -0.004, 0.0)
        rot = (math.pi + 0.25, 0, s * 0.381)     # 局部 +Y 指向下 / 外 / 前
        # 上节方管
        g.box((0.018, 0.086, 0.026), g.at(p0, rot, dy=0.040), 'dark', rot)
        # 锁紧箍 + 锁钮
        g.box((0.025, 0.026, 0.033), g.at(p0, rot, dy=0.080), 'steel', rot)
        g.cyl(0.007, 0.007, 0.030, g.at(p0, rot, dx=s * 0.020, dy=0.080), 'steel', axis='x', seg=8)
        # 下节伸缩杆
        g.box((0.013, 0.088, 0.019), g.at(p0, rot, dy=0.134), 'armor', rot)
        # 弹簧环
        g.ring(0.0115, 0.0026, g.at(p0, rot, dy=0.114), 'steel', axis='y', seg=10, sides=5, rot=rot)
        # 脚垫 + 钢钉
        g.box((0.032, 0.018, 0.040), g.at(p0, rot, dy=0.178), 'fabric', rot)
        g.box((0.036, 0.009, 0.046), g.at(p0, rot, dy=0.187), 'steel', rot)
        # 上节侧面减重槽
        g.box((0.008, 0.040, 0.014), g.at(p0, rot, dx=s * 0.006, dy=0.038), 'armor', rot)
    # 横向连接杆与中心转轴
    g.box((0.132, 0.008, 0.014), (0, -0.094, -0.025), 'steel')
    g.cyl(0.007, 0.007, 0.022, (0, -0.094, -0.025), 'dark', axis='z', seg=8)


# ================================================================ 枪口件
def build_suppressor():
    g = reg('mod_suppressor', '消音器')
    # 尾部安装环
    g.cyl(0.040, 0.044, 0.036, (0, 0, 0.002), 'steel', axis='z', seg=16)
    g.ring(0.043, 0.0026, (0, 0, 0.011), 'dark', axis='z', seg=16, sides=5)
    g.ring(0.043, 0.0026, (0, 0, -0.005), 'dark', axis='z', seg=16, sides=5)
    # 主筒体
    g.cyl(0.049, 0.049, 0.210, (0, 0, -0.115), 'fabric', axis='z', seg=18)
    # 消音隔板环（逐圈嵌入）
    for rz in (-0.040, -0.085, -0.130, -0.175):
        g.ring(0.0505, 0.0038, (0, 0, rz), 'dark', axis='z', seg=18, sides=6)
    # 前盖 + 前端环 + 内膛孔
    g.cyl(0.049, 0.042, 0.045, (0, 0, -0.2375), 'steel', axis='z', seg=18)
    g.ring(0.0425, 0.003, (0, 0, -0.258), 'dark', axis='z', seg=18, sides=6)
    g.cyl(0.015, 0.015, 0.005, (0, 0, -0.2595), 'hole', axis='z', seg=12)
    # 发光工作指示环
    g.ring(0.0505, 0.0022, (0, 0, -0.024), 'glow', axis='z', seg=18, sides=4)
    # 侧面铭牌与编号条
    g.box((0.005, 0.020, 0.050), (0.047, 0.0, -0.085), 'armor')
    g.box((0.0025, 0.004, 0.030), (0.0505, 0.006, -0.085), 'glow')
    g.box((0.0025, 0.003, 0.016), (0.0505, -0.005, -0.085), 'glowSoft')


def build_comp():
    g = reg('mod_comp', '战术补偿器')
    # 尾部压紧垫圈 + 扳手位
    g.cyl(0.030, 0.030, 0.010, (0, 0, 0.014), 'steel', axis='z', seg=14)
    g.box((0.068, 0.022, 0.018), (0, 0, 0.004), 'steel')
    # 主体
    g.box((0.060, 0.058, 0.070), (0, 0, -0.022), 'dark')
    g.box((0.050, 0.012, 0.070), (0, 0.028, -0.022), 'armor')
    g.box((0.050, 0.008, 0.070), (0, -0.027, -0.022), 'steel')
    # 顶部三个泄气口（暗槽）
    for pz in (-0.004, -0.022, -0.040):
        g.box((0.028, 0.010, 0.012), (0, 0.031, pz), 'hole')
    # 两侧泄气口
    for s in (1, -1):
        g.box((0.006, 0.030, 0.060), (s * 0.031, -0.008, -0.022), 'armor')
        g.box((0.006, 0.014, 0.012), (s * 0.0315, 0.008, -0.013), 'hole')
        g.box((0.006, 0.014, 0.012), (s * 0.0315, 0.008, -0.033), 'hole')
        g.box((0.004, 0.003, 0.022), (s * 0.0335, 0.020, -0.022), 'glow')
    # 前端冠部 + 内膛
    g.box((0.062, 0.062, 0.012), (0, 0, -0.061), 'steel')
    g.cyl(0.014, 0.014, 0.005, (0, 0, -0.0675), 'hole', axis='z', seg=12)


def build_brake():
    g = reg('mod_brake', '重制退器')
    # 尾部安装环 + 扳手位
    g.cyl(0.032, 0.032, 0.020, (0, 0, 0.008), 'steel', axis='z', seg=14)
    g.box((0.070, 0.026, 0.016), (0, 0, 0.006), 'dark')
    g.ring(0.033, 0.0022, (0, 0, 0.014), 'steel', axis='z', seg=14, sides=4)
    # 芯体
    g.box((0.058, 0.052, 0.100), (0, 0, -0.048), 'dark')
    # 三道制退挡板
    for bz in (-0.022, -0.056, -0.090):
        g.box((0.074, 0.064, 0.014), (0, 0, bz), 'steel')
    # 挡板间的侧向泄气暗腔（宽于芯体、窄于挡板）
    for bz in (-0.039, -0.073):
        g.box((0.062, 0.020, 0.019), (0, 0.006, bz), 'hole')
        g.box((0.030, 0.008, 0.019), (0, 0.030, bz), 'hole')
        g.box((0.030, 0.008, 0.019), (0, -0.030, bz), 'hole')
    # 前盖 + 内膛
    g.box((0.066, 0.058, 0.010), (0, 0, -0.103), 'armor')
    g.cyl(0.015, 0.015, 0.005, (0, 0, -0.1095), 'hole', axis='z', seg=12)
    # 顶部加强筋与侧面品号
    g.box((0.020, 0.008, 0.078), (0, 0.033, -0.055), 'armor')
    g.box((0.004, 0.010, 0.020), (0.037, 0.0, -0.006), 'glowSoft')


def build_flashhider():
    g = reg('mod_flashhider', '消焰器')
    # 尾部安装环
    g.cyl(0.029, 0.031, 0.018, (0, 0, 0.009), 'steel', axis='z', seg=14)
    g.ring(0.0315, 0.0022, (0, 0, 0.012), 'dark', axis='z', seg=14, sides=4)
    # 鸟笼筒体
    g.cyl(0.026, 0.028, 0.052, (0, 0, -0.025), 'dark', axis='z', seg=14)
    # 六道泄焰槽
    for k in range(6):
        a = k * math.pi / 3
        g.box((0.010, 0.006, 0.030), (math.cos(a) * 0.0265, math.sin(a) * 0.0265, -0.022),
              'hole', (0, 0, a + math.pi / 2))
    # 冠部收口环
    g.ring(0.029, 0.004, (0, 0, -0.048), 'steel', axis='z', seg=14, sides=6)
    # 中心暗腔
    g.cyl(0.016, 0.016, 0.030, (0, 0, -0.065), 'hole', axis='z', seg=12)
    # 五叉消焰齿
    for k in range(5):
        a = k * 2 * math.pi / 5 + 0.3
        g.box((0.013, 0.013, 0.036), (math.cos(a) * 0.021, math.sin(a) * 0.021, -0.061),
              'steel', (0, 0, a))
    # 侧面识别线
    g.box((0.004, 0.004, 0.016), (0.0295, 0.0, -0.006), 'glowSoft')


# ================================================================ AK-47 专属配件
def build_pu4():
    g = reg('mod_pu4', 'PU 4× 狙击镜')
    g.rail_clamp(0.046, 0.022, 0.085, z=0.0, bolts=0)
    CY = 0.048
    for mz in (0.050, -0.055):
        g.box((0.036, 0.034, 0.030), (0, 0.008, mz), 'armor')
        g.ring(0.024, 0.006, (0, CY, mz), 'steel', axis='z', seg=16, sides=6)
        g.cyl(0.0055, 0.0055, 0.058, (0, 0.0, mz), 'steel', axis='x', seg=8)
        g.cyl(0.009, 0.009, 0.007, (-0.031, 0.0, mz), 'dark', axis='x', seg=6)
    g.cyl(0.019, 0.019, 0.28, (0, CY, -0.035), 'dark', axis='z', seg=16)
    g.cyl(0.027, 0.020, 0.045, (0, CY, -0.175), 'armor', axis='z', seg=16)
    g.ring(0.027, 0.0035, (0, CY, -0.198), 'steel', axis='z', seg=16, sides=6)
    g.cyl(0.023, 0.023, 0.005, (0, CY, -0.199), 'visor', axis='z', seg=16)
    g.cyl(0.020, 0.024, 0.04, (0, CY, 0.125), 'armor', axis='z', seg=16)
    g.ring(0.028, 0.0055, (0, CY, 0.145), 'rubber', axis='z', seg=16, sides=6)
    g.cyl(0.019, 0.019, 0.005, (0, CY, 0.146), 'visor', axis='z', seg=16)
    for rz in (-0.09, 0.02, 0.07):
        g.ring(0.0205, 0.0022, (0, CY, rz), 'steel', axis='z', seg=16, sides=4)
    g.cyl(0.013, 0.012, 0.020, (0, CY + 0.025, -0.01), 'steel', axis='y', seg=10)
    g.cyl(0.009, 0.009, 0.008, (0, CY + 0.038, -0.01), 'dark', axis='y', seg=8)
    g.box((0.003, 0.003, 0.014), (0, CY + 0.042, -0.01), 'glowSoft')
    g.cyl(0.011, 0.011, 0.016, (0.025, CY, -0.01), 'steel', axis='x', seg=10)
    g.cyl(0.008, 0.008, 0.006, (0.034, CY, -0.01), 'dark', axis='x', seg=8)
    g.box((0.012, 0.03, 0.08), (-0.026, 0.02, 0.0), 'steel')
    g.bolt(-0.032, 0.02, 0.03, 0.004)
    g.bolt(-0.032, 0.02, -0.03, 0.004)


def build_gp25():
    g = reg('mod_gp25', 'GP-25 下挂榴弹筒')
    g.box((0.044, 0.020, 0.08), (0, 0.012, 0.012), 'dark')
    g.cyl(0.0055, 0.0055, 0.054, (0, 0.012, 0.03), 'steel', axis='x', seg=8)
    g.cyl(0.0085, 0.0085, 0.006, (-0.0275, 0.012, 0.03), 'dark', axis='x', seg=6)
    g.cyl(0.0050, 0.0050, 0.050, (0, 0.012, -0.012), 'steel', axis='x', seg=8)
    g.box((0.04, 0.05, 0.06), (0, -0.004, -0.01), 'armor')
    g.cyl(0.026, 0.026, 0.18, (0, -0.038, -0.02), 'dark', axis='z', seg=14)
    g.cyl(0.028, 0.027, 0.03, (0, -0.038, -0.115), 'steel', axis='z', seg=14)
    g.ring(0.027, 0.0045, (0, -0.038, -0.128), 'armor', axis='z', seg=14, sides=6)
    g.cyl(0.018, 0.018, 0.005, (0, -0.038, -0.131), 'hole', axis='z', seg=12)
    g.cyl(0.022, 0.024, 0.03, (0, -0.038, 0.075), 'steel', axis='z', seg=12)
    g.ring(0.024, 0.0035, (0, -0.038, 0.086), 'dark', axis='z', seg=12, sides=4)
    g.box((0.03, 0.036, 0.05), (0, -0.07, -0.02), 'steel')
    g.box((0.02, 0.02, 0.06), (0.03, -0.03, 0.02), 'armor')
    g.box((0.012, 0.012, 0.09), (0.038, -0.03, 0.02), 'steel')
    g.box((0.012, 0.03, 0.012), (0.038, -0.045, 0.045), 'dark')
    g.box((0.012, 0.014, 0.02), (0.038, -0.04, 0.055), 'steel')
    g.cyl(0.008, 0.008, 0.014, (0.03, -0.03, 0.07), 'steel', axis='x', seg=8)
    g.box((0.016, 0.04, 0.05), (-0.03, -0.02, -0.01), 'armor')
    g.box((0.006, 0.05, 0.014), (-0.034, 0.018, 0.005), 'dark')
    g.box((0.006, 0.004, 0.012), (-0.034, 0.044, 0.003), 'glowSoft')
    g.ring(0.0265, 0.0025, (0, -0.038, -0.05), 'steel', axis='z', seg=14, sides=4)
    g.ring(0.0265, 0.0025, (0, -0.038, 0.03), 'steel', axis='z', seg=14, sides=4)
    g.box((0.004, 0.008, 0.03), (0.027, -0.038, -0.02), 'glow')


def build_ak_slant():
    g = reg('mod_ak_slant', 'AK 斜切制退器')
    g.cyl(0.023, 0.024, 0.022, (0, 0, 0.010), 'steel', axis='z', seg=12)
    g.ring(0.0235, 0.0025, (0, 0, 0.014), 'dark', axis='z', seg=12, sides=4)
    g.cyl(0.021, 0.021, 0.055, (0, 0, -0.030), 'dark', axis='z', seg=12)
    g.box((0.044, 0.014, 0.05), (0, 0.013, -0.045), 'steel', (0.45, 0, 0))
    g.ring(0.020, 0.004, (0, 0, -0.070), 'steel', axis='z', seg=12, sides=5)
    g.cyl(0.014, 0.014, 0.006, (0, 0, -0.074), 'hole', axis='z', seg=10)
    g.box((0.004, 0.006, 0.02), (0.0215, 0, -0.02), 'glowSoft')


def build_ak_pbs():
    g = reg('mod_ak_pbs', 'PBS-1 消音器')
    g.cyl(0.034, 0.038, 0.04, (0, 0, 0.002), 'steel', axis='z', seg=14)
    g.ring(0.037, 0.0026, (0, 0, 0.012), 'dark', axis='z', seg=14, sides=5)
    g.ring(0.037, 0.0026, (0, 0, -0.008), 'dark', axis='z', seg=14, sides=5)
    g.cyl(0.040, 0.040, 0.16, (0, 0, -0.095), 'fabric', axis='z', seg=16)
    for rz in (-0.045, -0.095, -0.145):
        g.ring(0.041, 0.0032, (0, 0, rz), 'dark', axis='z', seg=16, sides=5)
    g.cyl(0.040, 0.034, 0.045, (0, 0, -0.195), 'steel', axis='z', seg=16)
    g.ring(0.0345, 0.003, (0, 0, -0.216), 'dark', axis='z', seg=16, sides=5)
    g.cyl(0.014, 0.014, 0.005, (0, 0, -0.218), 'hole', axis='z', seg=12)
    g.ring(0.0405, 0.0022, (0, 0, -0.020), 'glow', axis='z', seg=16, sides=4)
    g.box((0.004, 0.016, 0.04), (0.039, 0, -0.095), 'armor')
    g.box((0.0025, 0.004, 0.024), (0.042, 0.004, -0.095), 'glowSoft')


def build_all():
    build_reddot()
    build_holo()
    build_x2()
    build_x4()
    build_x6()
    build_laser()
    build_grip()
    build_bipod()
    build_suppressor()
    build_comp()
    build_brake()
    build_flashhider()
    build_pu4()
    build_gp25()
    build_ak_slant()
    build_ak_pbs()


build_all()

# 供 JS 挂载使用的元数据：瞄准镜瞄点 [y, z]、枪口前伸长 len、激光发射点 [x, y, z]
META = {
    'mod_reddot':      {'sight': [0.044, 0.0], 'win': [0.034, 0.0275]},
    'mod_holo':        {'sight': [0.058, -0.010], 'win': [0.052, 0.026]},
    'mod_x2':          {'sight': [0.046, -0.030]},
    'mod_x4':          {'sight': [0.052, -0.040]},
    'mod_x6':          {'sight': [0.058, -0.040]},
    'mod_laser':       {'laser': [0.0, -0.006, -0.074]},
    'mod_grip':        {},
    'mod_bipod':       {},
    'mod_suppressor':  {'len': 0.260},
    'mod_comp':        {'len': 0.070},
    'mod_brake':       {'len': 0.112},
    'mod_flashhider':  {'len': 0.081},
    'mod_pu4':         {'sight': [0.048, -0.035]},
    'mod_gp25':        {},
    'mod_ak_slant':    {'len': 0.077},
    'mod_ak_pbs':      {'len': 0.235},
}


# ================================================================ 连通性检查
def check_connectivity(eps=0.003):
    def touch(a, b):
        return not (a[1] + eps < b[0] or b[1] + eps < a[0] or
                    a[3] + eps < b[2] or b[3] + eps < a[2] or
                    a[5] + eps < b[4] or b[5] + eps < a[4])
    bad = 0
    for name in ORDER:
        g = MODELS[name]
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
            print('  %-16s %4d parts  connected' % (name, n))
        else:
            bad += 1
            print('  %-16s %4d parts  COMPONENTS=%d' % (name, n, len(comps)))
            ranked = sorted(comps.items(), key=lambda kv: -len(kv[1]))
            for root, idxs in ranked[1:]:
                p0 = g.parts[idxs[0]]
                print('     comp size %3d  bbox x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f]' % (
                    len(idxs), p0[0], p0[1], p0[2], p0[3], p0[4], p0[5]))
    print('[check] disconnected mods: %d' % bad)
    return bad


def fmt(x):
    s = ('%.3f' % x).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


# ================================================================ 导出 JS
def export_js():
    out = {}
    for name in ORDER:
        g = MODELS[name]
        P_, N_, C_ = [], [], []
        EP_, EN_, EC_ = [], [], []
        for f, mk in g.faces:
            if mk not in PAL:
                print('[bad mat]', name, repr(mk))
                continue
            rgb = hex_rgb(PAL[mk])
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
    lines.append('   深渊协议 · Blender 枪械配件模型（自动生成，请勿手改）')
    lines.append('   ------------------------------------------------------------')
    lines.append('   来源脚本：abyss/blender/build_mods.py（Blender %s）' % bpy.app.version_string)
    lines.append('   场景文件：abyss/blender/abyss_mods.blend（可在 Blender 中打开查看）')
    lines.append('   约定：+Y 向上、-Z 朝前；p/n/c 为常规件，ep/en/ec 为自发光件')
    lines.append('   ============================================================ */')
    lines.append('window.BlenderMods = (function () {')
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
    lines.append('  // 挂载元数据：瞄具瞄点 sight [y,z] / 枪口前伸长 len / 激光发射点 laser [x,y,z]')
    lines.append('  var META = {')
    for idx, name in enumerate(ORDER):
        mt = META.get(name, {})
        comma = ',' if idx < len(ORDER) - 1 else ''
        parts = []
        if 'sight' in mt:
            parts.append('sight: [%s, %s]' % (fmt(mt['sight'][0]), fmt(mt['sight'][1])))
        if 'win' in mt:
            parts.append('win: [%s, %s]' % (fmt(mt['win'][0]), fmt(mt['win'][1])))
        if 'laser' in mt:
            parts.append('laser: [%s, %s, %s]' % (fmt(mt['laser'][0]), fmt(mt['laser'][1]), fmt(mt['laser'][2])))
        if 'len' in mt:
            parts.append('len: %s' % fmt(mt['len']))
        lines.append('    %s: { %s }%s' % (name, ', '.join(parts), comma))
    lines.append('  };')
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
    lines.append('  // 创建配件模型：返回 THREE.Group（常规件 + 自发光件两个网格）')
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
    lines.append('  function meta(name) { return META[name] || null; }')
    lines.append('  function info() {')
    lines.append('    var o = {};')
    lines.append('    Object.keys(RAW).forEach(function (k) { o[k] = { label: RAW[k].label, tris: RAW[k].tris }; });')
    lines.append('    return o;')
    lines.append('  }')
    lines.append('')
    lines.append('  return { create: create, geometry: geometry, names: names, has: has, info: info, meta: meta };')
    lines.append('})();')

    with open(JS_PATH, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    total = sum(out[n]['tris'] for n in ORDER)
    print('[js] wrote %s  (%d mods, %d tris, %.1f KB)' % (JS_PATH, len(ORDER), total, os.path.getsize(JS_PATH) / 1024.0))
    for n in ORDER:
        print('  %-16s %6d tris' % (n, out[n]['tris']))
    return out


# ================================================================ 写入 Blender 场景
def write_blend():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'

    mats = {}
    for key, hx in PAL.items():
        r, g_, b_ = hex_rgb(hx)
        m = bpy.data.materials.new('mod_' + key)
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

    COLS = 4
    SPX, SPY = 1.15, 1.05
    for i, name in enumerate(ORDER):
        g = MODELS[name]
        gx = (i % COLS) * SPX
        gy = -(i // COLS) * SPY
        bverts = [(v[0], -v[2], v[1]) for v in g.verts]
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
        ob.location = (gx, gy, 0.20)
        scene.collection.objects.link(ob)

        cu = bpy.data.curves.new('lbl_' + name, type='FONT')
        cu.body = name.replace('mod_', '') + '  ' + g.label
        cu.size = 0.075
        cu.align_x = 'CENTER'
        lbl = bpy.data.objects.new('lbl_' + name, cu)
        lbl.location = (gx, gy - 0.22, 0.01)
        scene.collection.objects.link(lbl)

    # 展台
    gme = bpy.data.meshes.new('table')
    S = 5.0
    gme.from_pydata([(-S, -S, -0.01), (S, -S, -0.01), (S, S, -0.01), (-S, S, -0.01)], [], [(0, 1, 2, 3)])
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
    sun.rotation_euler = (math.radians(46), 0, math.radians(28))
    scene.collection.objects.link(sun)

    cam_d = bpy.data.cameras.new('Camera')
    cam = bpy.data.objects.new('Camera', cam_d)
    rows = (len(ORDER) + COLS - 1) // COLS
    cx = (COLS - 1) * SPX * 0.5
    cy = -(rows - 1) * SPY * 0.5 - 0.10
    cam.location = (cx, cy - 3.0, 3.6)
    target = Vector((cx, cy, 0.15)) - Vector(cam.location)
    cam.rotation_euler = target.to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam_d.lens = 38

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print('[blender] saved:', BLEND_PATH)


bad = check_connectivity()
if os.environ.get('MODS_NO_EXPORT'):
    print('skip export')
else:
    export_js()
    write_blend()
