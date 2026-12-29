# -*- coding: utf-8 -*-
"""
深渊协议 · 新章节 Blender 建模脚本
------------------------------------------------------------
用途：
  1. 在 Blender 里程序化生成「第二十四章 铁幕防空」「第二十五章 诺曼底登陆」全部模型；
  2. 保存 abyss/blender/abyss_models.blend（打开即可在 Blender 中查看全部模型）；
  3. 生成 abyss/js/blendermodels.js（顶点 / 法线 / 颜色数据，游戏内免加载器直接使用）。

运行（无头）：
  /Applications/Blender.app/Contents/MacOS/Blender --background --python abyss/blender/build_models.py

约定：
  - 单位：米；Blender 中 +Y 为模型正前方、+Z 向上；
  - 导出到 Three.js 时坐标转换为 (x, z, -y)（Three 中正前方为 -Z、+Y 向上）；
  - 材质为纯色（无贴图），颜色定义为 sRGB，写入 Blender 时转线性。
"""
import bpy
import math
import os
import json
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ABYSS = os.path.dirname(HERE)
BLEND_PATH = os.path.join(HERE, 'abyss_models.blend')
JS_PATH = os.path.join(ABYSS, 'js', 'blendermodels.js')

# ---------------------------------------------------------------- 调色板（sRGB 十六进制, 粗糙度, 金属度, 自发光）
PALETTE = {
    'steel_dark':  (0x2b3238, 0.55, 0.72, 0.0),
    'steel':       (0x46525a, 0.52, 0.70, 0.0),
    'steel_lt':    (0x74828a, 0.42, 0.78, 0.0),
    'gunmetal':    (0x1d242a, 0.60, 0.66, 0.0),
    'dark':        (0x0e1317, 0.85, 0.20, 0.0),
    'olive':       (0x4c5642, 0.75, 0.22, 0.0),
    'olive_dk':    (0x343c2c, 0.80, 0.18, 0.0),
    'khaki':       (0x8c8258, 0.92, 0.04, 0.0),
    'khaki_dk':    (0x6e6646, 0.94, 0.04, 0.0),
    'sand':        (0xc0ac84, 0.95, 0.02, 0.0),
    'sand_dk':     (0x9a865e, 0.95, 0.02, 0.0),
    'wood':        (0x6a4a2c, 0.90, 0.04, 0.0),
    'concrete':    (0x8c8c84, 0.92, 0.04, 0.0),
    'concrete_dk': (0x64645e, 0.94, 0.04, 0.0),
    'glass':       (0x2a4252, 0.15, 0.60, 0.0),
    'rubber':      (0x161818, 0.95, 0.02, 0.0),
    'white':       (0xd6dad6, 0.80, 0.05, 0.0),
    'warn':        (0xd8a020, 0.70, 0.10, 0.0),
    'glow_cyan':   (0x5ff0d8, 0.35, 0.00, 1.0),
    'glow_orange': (0xffa040, 0.35, 0.00, 1.0),
    'glow_red':    (0xff4a3a, 0.35, 0.00, 1.0),
    'glow_green':  (0x5cff7a, 0.35, 0.00, 1.0),
}


def hex_rgb(h):
    return ((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


class Model:
    """单个模型：累积几何（顶点 + 多边形 + 材质名），同时用于 .blend 与 JS 导出"""
    def __init__(self, name, label):
        self.name = name
        self.label = label
        self.verts = []
        self.faces = []      # [([idx...], matkey)]

    def _add(self, pts, faces, matkey, rot=None, loc=(0, 0, 0)):
        m = Euler(rot or (0, 0, 0), 'XYZ').to_matrix()
        lv = Vector(loc)
        base = len(self.verts)
        for p in pts:
            v = m @ Vector(p) + lv
            self.verts.append((v.x, v.y, v.z))
        for f in faces:
            self.faces.append((tuple(base + i for i in f), matkey))

    def box(self, size, loc, matkey, rot=(0, 0, 0)):
        sx, sy, sz = size[0] / 2.0, size[1] / 2.0, size[2] / 2.0
        pts = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
               (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self._add(pts, faces, matkey, rot, loc)

    def cyl(self, r0, r1, h, loc, matkey, axis='z', seg=10, rot=(0, 0, 0)):
        """r0 = -h/2 端半径，r1 = +h/2 端半径（沿局部 Z），axis 为最终朝向轴"""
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
        faces.append(tuple(reversed(range(n))))            # 底盖 -Z
        faces.append(tuple(range(n, 2 * n)))               # 顶盖 +Z
        bm = Euler((0, 0, 0), 'XYZ').to_matrix()
        if axis == 'y':
            bm = Euler((-math.pi / 2.0, 0, 0), 'XYZ').to_matrix()
        elif axis == 'x':
            bm = Euler((0, math.pi / 2.0, 0), 'XYZ').to_matrix()
        em = Euler(rot, 'XYZ').to_matrix()
        m = em @ bm
        lv = Vector(loc)
        base = len(self.verts)
        for p in pts:
            v = m @ Vector(p) + lv
            self.verts.append((v.x, v.y, v.z))
        for f in faces:
            self.faces.append((tuple(base + i for i in f), matkey))

    def tris(self):
        total = 0
        for f, _ in self.faces:
            total += max(0, len(f) - 2)
        return total


M = {}   # name -> Model


def model(name, label):
    mm = Model(name, label)
    M[name] = mm
    return mm


# ================================================================ 防空炮（拆成 底座 / 炮架 / 炮管 三件，供游戏内旋转）
def build_aa_gun():
    b = model('aa_gun_base', 'AA-4 防空炮 · 底座')
    # 八角混凝土基座 + 底圈
    b.cyl(2.25, 2.25, 0.30, (0, 0, 0.15), 'concrete', seg=8)
    b.cyl(2.5, 2.5, 0.08, (0, 0, 0.04), 'concrete_dk', seg=8)
    # 四条支撑腿 + 地脚
    for k in range(4):
        a = math.radians(45 + 90 * k)
        dx, dy = math.cos(a), math.sin(a)
        b.box((2.7, 0.34, 0.22), (dx * 1.95, dy * 1.95, 0.42), 'steel_dark', (0, 0, a))
        b.cyl(0.48, 0.44, 0.14, (dx * 3.2, dy * 3.2, 0.09), 'concrete_dk', seg=8)
        b.box((0.4, 0.5, 0.16), (dx * 1.05, dy * 1.05, 0.78), 'steel', (0, 0, a))
    # 回转基座
    b.cyl(1.0, 1.06, 0.62, (0, 0, 0.61), 'steel_dark', seg=12)
    b.cyl(1.14, 1.14, 0.16, (0, 0, 0.98), 'steel', seg=12)
    b.cyl(1.19, 1.19, 0.05, (0, 0, 0.86), 'glow_cyan', seg=12)
    # 弹药箱（基座旁）
    b.box((1.05, 0.78, 0.68), (2.15, -0.25, 0.62), 'olive_dk')
    b.box((1.09, 0.82, 0.08), (2.15, -0.25, 0.99), 'olive')
    b.box((0.16, 0.06, 0.12), (2.15, 0.15, 0.72), 'steel_lt')
    b.box((0.22, 0.05, 0.05), (2.15, 0.16, 0.62), 'steel_lt')
    # 地垫钢板
    for k in range(4):
        a = math.radians(45 + 90 * k)
        b.box((0.9, 0.9, 0.05), (math.cos(a) * 1.6, math.sin(a) * 1.6, 0.33), 'gunmetal', (0, 0, a))
    return b

    # ---------------- 旋转炮架（偏航组，原点 = 回转轴心，上表面即底座顶）


def build_aa_gun_mount():
    b = model('aa_gun_mount', 'AA-4 防空炮 · 旋转炮架（偏航组）')
    # 回转盘
    b.cyl(0.9, 0.88, 0.22, (0, 0, 0.11), 'steel_dark', seg=12)
    b.cyl(0.92, 0.92, 0.05, (0, 0, 0.21), 'glow_cyan', seg=12)
    # 横梁与立柱
    b.box((1.5, 0.32, 0.24), (0, -0.02, 0.34), 'steel_dark')
    for sx in (-0.62, 0.62):
        b.box((0.16, 0.72, 0.66), (sx, 0.06, 0.5), 'steel')
        b.cyl(0.18, 0.18, 0.22, (sx * 1.16, 0.15, 0.78), 'steel_lt', axis='x', seg=10)
    # 防盾：左右盾翼 + 中央低位护板（中央留出瞄视缺口，炮手能越过炮身向天空瞄准）
    for sx in (-0.62, 0.62):
        b.box((0.6, 0.09, 1.16), (sx, 0.42, 0.92), 'steel', (0.14, 0, 0))
        b.box((0.64, 0.08, 0.3), (sx, 0.6, 1.56), 'steel_dark', (-0.42, 0, 0))
        b.box((0.1, 0.14, 1.08), (sx * 1.46, 0.37, 0.9), 'steel_dark')
    b.box((1.9, 0.12, 0.1), (0, 0.36, 0.36), 'steel_dark')
    b.box((0.86, 0.09, 0.32), (0, 0.42, 0.4), 'steel')
    b.box((0.18, 0.12, 0.16), (0, 0.5, 0.62), 'gunmetal')
    # 炮手座椅
    b.cyl(0.13, 0.13, 0.5, (0, -0.86, 0.25), 'steel_dark', seg=8)
    b.box((0.64, 0.62, 0.14), (0, -0.92, 0.55), 'olive_dk')
    b.box((0.64, 0.13, 0.66), (0, -1.24, 0.88), 'olive_dk', (0.14, 0, 0))
    b.box((0.7, 0.5, 0.06), (0, -0.56, 0.18), 'steel_dark')
    # 左右手轮 + 弹药桶
    for sx in (-1, 1):
        b.cyl(0.18, 0.18, 0.07, (sx * 0.82, -0.34, 0.74), 'steel_lt', axis='x', seg=10)
        b.box((0.05, 0.34, 0.05), (sx * 0.86, -0.34, 0.74), 'steel_dark')
        b.box((0.05, 0.05, 0.34), (sx * 0.86, -0.34, 0.74), 'steel_dark')
        b.box((0.34, 0.52, 0.46), (sx * 0.9, 0.02, 0.44), 'olive')
        b.box((0.3, 0.4, 0.08), (sx * 0.9, 0.02, 0.7), 'steel_dark')
    return b

    # ---------------- 俯仰炮管组（俯仰组，原点 = 耳轴）


def build_aa_gun_barrel():
    b = model('aa_gun_barrel', 'AA-4 防空炮 · 炮管俯仰组')
    b.box((0.88, 0.9, 0.3), (0, 0.25, 0.02), 'steel_dark')
    for sx in (-0.24, 0.24):
        b.box((0.36, 0.52, 0.38), (sx, -0.12, 0.0), 'gunmetal')
        b.cyl(0.125, 0.125, 0.86, (sx, 0.92, 0), 'steel', axis='y', seg=10)
        b.cyl(0.085, 0.085, 2.7, (sx, 1.62, 0), 'steel_dark', axis='y', seg=10)
        b.cyl(0.145, 0.13, 0.36, (sx, 2.98, 0), 'gunmetal', axis='y', seg=10)
        b.cyl(0.06, 0.06, 1.2, (sx, 0.72, -0.25), 'steel_lt', axis='y', seg=8)
        b.box((0.1, 0.12, 0.12), (sx, 1.38, 0), 'steel')
    b.box((0.2, 0.32, 0.16), (0, 0.06, 0.3), 'steel_dark')
    b.box((0.11, 0.06, 0.1), (0, 0.24, 0.31), 'glow_cyan')
    b.box((0.66, 0.16, 0.08), (0, 0.52, 0.24), 'steel')
    return b


# ================================================================ 空中目标
def build_heli():
    b = model('heli_air_body', '敌 · 武装直升机（机身）')
    # 机身
    b.box((1.55, 3.4, 1.45), (0, 0.2, 0), 'olive_dk')
    b.box((1.2, 3.0, 0.26), (0, 0.2, -0.8), 'gunmetal')
    b.box((1.15, 1.2, 1.05), (0, 2.25, -0.05), 'olive')
    b.box((1.0, 0.4, 0.62), (0, 2.83, -0.3), 'glass', (0.36, 0, 0))
    # 座舱玻璃与框架
    b.box((1.33, 0.92, 0.78), (0, 1.8, 0.44), 'glass')
    b.box((1.4, 0.12, 0.12), (0, 1.52, 0.86), 'gunmetal')
    b.box((0.1, 0.1, 0.82), (-0.69, 1.82, 0.44), 'gunmetal')
    b.box((0.1, 0.1, 0.82), (0.69, 1.82, 0.44), 'gunmetal')
    # 发动机舱 / 进气 / 排气
    b.box((1.3, 1.7, 0.6), (0, 0.05, 0.88), 'olive')
    for sx in (-0.62, 0.62):
        b.box((0.3, 0.9, 0.34), (sx, 0.62, 0.88), 'dark')
        b.cyl(0.11, 0.11, 0.52, (sx * 1.28, 0.12, 0.94), 'gunmetal', axis='x', seg=8)
    # 尾梁 / 垂尾 / 平尾
    b.box((0.52, 3.6, 0.52), (0, -3.2, 0.26), 'olive_dk')
    b.cyl(0.26, 0.12, 0.9, (0, -5.35, 0.4), 'olive_dk', axis='y', seg=8)
    b.box((0.13, 0.95, 1.2), (0, -4.85, 0.9), 'olive', (-0.26, 0, 0))
    b.box((1.55, 0.48, 0.09), (0, -4.6, 0.34), 'olive_dk')
    # 尾桨
    b.cyl(0.1, 0.1, 0.12, (0.36, -4.96, 0.95), 'gunmetal', axis='x', seg=8)
    b.box((0.06, 0.16, 1.15), (0.36, -4.96, 0.95), 'steel_dark')
    b.box((0.06, 0.16, 1.15), (0.36, -4.96, 0.95), 'steel_dark', (1.5708, 0, 0))
    b.box((0.06, 0.14, 0.28), (0.36, -4.96, 1.62), 'warn')
    # 短翼 / 火箭巢 / 挂架
    for sx in (-1, 1):
        b.box((0.95, 1.15, 0.16), (sx * 1.25, 0.35, -0.16), 'olive_dk')
        b.cyl(0.24, 0.24, 1.26, (sx * 1.62, 0.48, -0.38), 'gunmetal', axis='y', seg=10)
        b.cyl(0.25, 0.25, 0.08, (sx * 1.62, 1.13, -0.38), 'dark', axis='y', seg=10)
        b.box((0.1, 0.92, 0.1), (sx * 1.1, 0.45, -0.5), 'steel')
        b.cyl(0.065, 0.065, 0.95, (sx * 1.1, 0.5, -0.58), 'steel_lt', axis='y', seg=8)
        # 起落橇 + 支柱
        b.cyl(0.085, 0.085, 3.15, (sx * 0.88, 0.1, -1.35), 'steel_dark', axis='y', seg=8)
        b.box((0.1, 0.16, 0.64), (sx * 0.8, 0.85, -1.02), 'steel_dark', (0, sx * 0.3, 0))
        b.box((0.1, 0.16, 0.64), (sx * 0.8, -0.65, -1.02), 'steel_dark', (0, sx * 0.3, 0))
        # 航行灯
        b.box((0.1, 0.12, 0.1), (sx * 1.68, 0.48, -0.08), 'glow_red' if sx < 0 else 'glow_green')
    # 机腹搜索灯 / 桅杆
    b.box((0.2, 0.32, 0.08), (0, 1.95, -0.86), 'glow_orange')
    b.cyl(0.16, 0.14, 0.55, (0, 0.1, 1.05), 'gunmetal', seg=8)
    b.box((0.04, 0.56, 0.32), (0.78, -1.15, 0.34), 'white')
    b.box((0.04, 0.56, 0.32), (-0.78, -1.15, 0.34), 'white')
    return b


def build_heli_rotor():
    b = model('heli_air_rotor', '敌 · 武装直升机（主旋翼）')
    b.cyl(0.2, 0.2, 0.16, (0, 0, 0), 'steel_dark', seg=10)
    b.cyl(0.12, 0.12, 0.12, (0, 0, 0.14), 'gunmetal', seg=8)
    for k in range(4):
        a = k * math.pi / 2.0
        b.box((7.3, 0.42, 0.055), (math.cos(a) * 4.0, math.sin(a) * 4.0, 0.02), 'steel_dark', (0, 0, a))
        b.box((0.55, 0.44, 0.07), (math.cos(a) * 7.55, math.sin(a) * 7.55, 0.02), 'warn', (0, 0, a))
    return b


def build_jet():
    b = model('jet', '敌 · 喷气式战机')
    # 机身与机头
    b.cyl(0.56, 0.56, 5.6, (0, 0, 0), 'gunmetal', axis='y', seg=12)
    b.cyl(0.52, 0.06, 1.5, (0, 3.55, 0), 'steel_dark', axis='y', seg=12)
    b.cyl(0.05, 0.02, 0.5, (0, 4.55, 0), 'steel_lt', axis='y', seg=6)
    # 座舱
    b.box((0.62, 1.5, 0.42), (0, 1.55, 0.44), 'glass')
    b.box((0.68, 0.22, 0.12), (0, 0.86, 0.56), 'gunmetal')
    b.box((0.7, 1.6, 0.2), (0, 1.5, 0.26), 'steel_dark')
    # 机翼 / 翼尖 / 平尾 / 垂尾
    for sx in (-1, 1):
        b.box((4.2, 1.5, 0.13), (sx * 2.55, -0.5, -0.05), 'olive_dk', (0, 0, -sx * 0.32))
        b.box((0.11, 0.55, 0.4), (sx * 4.55, -1.05, 0.0), 'steel_dark')
        b.box((0.08, 0.1, 0.08), (sx * 4.62, -1.05, 0.2), 'glow_red' if sx < 0 else 'glow_green')
        b.box((1.7, 0.78, 0.1), (sx * 1.15, -2.65, 0.06), 'olive_dk', (0, 0, -sx * 0.34))
        # 进气道 / 挂架 / 导弹
        b.box((0.32, 1.0, 0.34), (sx * 0.62, 0.34, -0.34), 'dark')
        b.box((0.34, 0.12, 0.4), (sx * 0.62, 0.86, -0.33), 'steel')
        b.box((0.12, 0.82, 0.28), (sx * 1.95, -0.35, -0.26), 'steel_dark')
        b.cyl(0.07, 0.07, 1.2, (sx * 1.95, -0.3, -0.44), 'steel_lt', axis='y', seg=8)
        b.cyl(0.07, 0.07, 1.2, (sx * 1.45, -0.42, -0.44), 'steel_lt', axis='y', seg=8)
        # 尾喷口
        b.cyl(0.37, 0.31, 0.85, (sx * 0.34, -3.3, 0), 'gunmetal', axis='y', seg=10)
        b.cyl(0.25, 0.25, 0.07, (sx * 0.34, -3.75, 0), 'glow_orange', axis='y', seg=10)
    b.box((0.12, 1.15, 1.35), (0, -2.7, 0.86), 'olive', (-0.28, 0, 0))
    b.box((0.14, 0.6, 0.18), (0, -3.05, 1.42), 'warn', (-0.28, 0, 0))
    return b


# ================================================================ 掩体（第二十四章 防空阵地）
def build_cover():
    # 沙袋垛（横向宽 3.2m）
    b = model('sandbag_wall', '掩体 · 沙袋垛')
    bag = (0.66, 0.8, 0.34)
    rows = [
        (0.2, [-1.22, -0.42, 0.42, 1.22], ['khaki', 'khaki_dk', 'khaki', 'khaki_dk'], 0.05),
        (0.56, [-1.06, -0.3, 0.5, 1.18], ['khaki_dk', 'khaki', 'khaki_dk', 'khaki'], -0.05),
        (0.92, [-0.92, -0.12, 0.7], ['khaki', 'khaki_dk', 'khaki'], 0.04),
        (1.24, [-0.55, 0.32], ['khaki_dk', 'khaki'], -0.03)
    ]
    for z, xs, cols, ry in rows:
        for i, x in enumerate(xs):
            b.box((bag[0], bag[1], bag[2]), (x, (0.06 if i % 2 else -0.04), z), cols[i], (0, 0, ry * (1 if i % 2 else -1)))
    for sx in (-1.62, 1.62):
        b.cyl(0.09, 0.09, 1.55, (sx, 0.0, 0.78), 'wood', seg=8)
        b.cyl(0.1, 0.1, 0.1, (sx, 0, 1.56), 'steel_dark', seg=8)

    # 混凝土防爆墙（宽 3.0m）
    w = model('blast_wall', '掩体 · 混凝土防爆墙')
    w.box((3.0, 0.5, 2.0), (0, 0, 1.02), 'concrete')
    w.box((3.1, 0.64, 0.22), (0, 0, 2.12), 'concrete_dk')
    w.box((3.2, 0.8, 0.2), (0, 0, 0.1), 'concrete_dk')
    for x in (-0.95, 0.0, 0.95):
        w.box((0.42, 0.66, 0.07), (x, 0, 2.24), 'warn')
    for x in (-1.1, 1.1):
        w.box((0.14, 0.56, 1.7), (x, 0, 1.02), 'concrete_dk')
    w.box((1.9, 0.54, 0.1), (0, 0, 1.5), 'concrete_dk')

    # 弹药箱堆
    a = model('ammo_crate', '掩体 · 弹药箱堆')
    a.box((1.15, 0.8, 0.62), (0, 0, 0.31), 'olive')
    a.box((1.19, 0.84, 0.09), (0, 0, 0.65), 'olive_dk')
    for x in (-0.38, 0.38):
        a.box((0.14, 0.06, 0.16), (x, 0.42, 0.42), 'steel_lt')
    a.box((0.98, 0.68, 0.5), (0.06, 0.04, 0.96), 'olive_dk', (0, 0, 0.22))
    a.box((1.0, 0.7, 0.07), (0.06, 0.04, 1.23), 'olive', (0, 0, 0.22))
    a.box((0.14, 0.06, 0.14), (0.0, 0.44, 1.0), 'steel_lt', (0, 0, 0.22))

    # 钢板掩体
    s = model('steel_shield', '掩体 · 钢板掩体')
    s.box((2.4, 0.1, 1.78), (0, 0, 1.0), 'steel_dark')
    s.box((2.42, 0.34, 0.09), (0, 0.05, 1.92), 'steel')
    s.box((1.02, 0.14, 0.36), (0, 0, 1.44), 'gunmetal')
    s.box((0.8, 0.16, 0.12), (0, 0, 1.44), 'dark')
    for x in (-1.05, -0.6, 0.6, 1.05):
        for z in (0.36, 1.78):
            s.box((0.1, 0.13, 0.1), (x, 0, z), 'steel_lt')
    for sx in (-0.95, 0.95):
        s.box((0.13, 0.95, 0.1), (sx, -0.44, 0.48), 'steel_dark', (0.68, 0, 0))
        s.box((0.3, 0.42, 0.08), (sx, -0.82, 0.04), 'steel')
    return b


# ================================================================ 诺曼底登陆
def build_beach():
    # 登陆艇艇身（原点 = 艇底中心，艇首朝 +Y）
    b = model('landing_craft', '诺曼底 · 登陆艇（艇身）')
    b.box((2.7, 7.0, 0.34), (0, 0, 0.17), 'steel_dark')
    for sx in (-1.34, 1.34):
        b.box((0.2, 7.0, 1.28), (sx, 0, 0.96), 'steel')
        b.box((0.08, 1.9, 0.5), (sx * 1.07, 2.1, 1.25), 'olive_dk')
        b.cyl(0.05, 0.05, 3.3, (sx * 1.06, 0.4, 1.72), 'steel_lt', axis='y', seg=6)
        for y in (-1.0, 0.4, 1.8):
            b.box((0.07, 0.07, 0.42), (sx * 1.06, y, 1.52), 'steel_lt')
        b.box((0.52, 3.6, 0.36), (sx * 0.62, 0.1, 0.66), 'olive_dk')
    b.box((2.7, 0.24, 1.28), (0, -3.44, 0.96), 'steel')
    b.box((0.26, 0.26, 1.42), (-1.24, 3.42, 1.0), 'steel_dark')
    b.box((0.26, 0.26, 1.42), (1.24, 3.42, 1.0), 'steel_dark')
    b.box((2.55, 1.0, 0.1), (0, -2.95, 1.04), 'olive_dk')
    b.box((0.5, 0.34, 0.55), (0, 2.66, 1.08), 'steel_dark')
    b.box((1.0, 0.1, 0.72), (0, 3.02, 1.22), 'steel')
    b.box((0.74, 0.66, 0.56), (0, -3.82, 1.6), 'gunmetal')
    b.cyl(0.1, 0.1, 0.6, (0, -3.82, 2.1), 'steel_dark', seg=8)
    b.box((0.4, 0.4, 0.4), (0, 3.3, 0.5), 'steel_dark')

    # 登陆艇舱门（原点 = 艇首铰链）
    r = model('landing_craft_ramp', '诺曼底 · 登陆艇舱门（铰链组）')
    r.box((2.3, 0.14, 1.52), (0, 0, 0.76), 'steel_dark')
    for z in (0.3, 0.76, 1.22):
        r.box((2.3, 0.09, 0.1), (0, 0.1, z), 'steel')
    r.box((0.12, 0.18, 1.52), (-1.05, 0.08, 0.76), 'gunmetal')
    r.box((0.12, 0.18, 1.52), (1.05, 0.08, 0.76), 'gunmetal')
    r.box((2.3, 0.06, 0.12), (0, 0.12, 1.5), 'warn')

    # 反坦克拒马（捷克刺猬）
    h = model('hedgehog', '诺曼底 · 反坦克拒马（捷克刺猬）')
    for k in range(3):
        h.box((0.22, 0.22, 3.05), (0, 0, 0.95), 'steel_dark', (0.86, 0, math.radians(60 * k)))
    h.box((0.62, 0.62, 0.5), (0, 0, 0.95), 'gunmetal', (0.86, 0, 0))
    for k in range(3):
        a = math.radians(60 * k)
        h.box((0.16, 0.16, 0.66), (math.cos(a) * 0.32, math.sin(a) * 0.32, 0.95 + 0.05), 'gunmetal', (0.86, 0, a))

    # 木桩雷（倾斜木桩 + 雷体）
    m = model('mine_stake', '诺曼底 · 木桩雷')
    m.cyl(0.5, 0.34, 0.26, (0, 0, 0.13), 'sand_dk', seg=10)
    m.cyl(0.13, 0.11, 1.5, (0, 0, 0.75), 'wood', seg=8, rot=(0.52, 0, 0))
    m.box((0.46, 0.46, 0.32), (0, -0.37, 0.8), 'gunmetal', (0.52, 0, 0))
    m.box((0.2, 0.2, 0.12), (0, -0.24, 0.98), 'steel_dark')
    for sx, sy in ((-0.14, -0.5), (0.14, -0.5), (-0.14, -0.24), (0.14, -0.24)):
        m.cyl(0.03, 0.03, 0.3, (sx, sy, 0.86), 'steel_lt', seg=6)

    # 铁丝网段（横向宽 3.2m）
    wf = model('wire_fence', '诺曼底 · 铁丝网段')
    for x in (-1.5, 0.0, 1.5):
        wf.cyl(0.09, 0.1, 1.56, (x, 0, 0.78), 'wood', seg=8)
        wf.box((0.26, 0.06, 0.12), (x, 0, 0.9), 'sand_dk')
    wf.cyl(0.022, 0.022, 3.2, (0, 0, 1.06), 'steel_lt', axis='x', seg=6)
    wf.cyl(0.022, 0.022, 3.2, (0, 0, 1.34), 'steel_lt', axis='x', seg=6)
    wf.cyl(0.24, 0.24, 3.2, (0, 0, 0.3), 'steel_dark', axis='x', seg=8)
    for i in range(6):
        x = -1.42 + i * 0.56
        wf.box((0.035, 0.035, 0.72), (x, 0, 1.2), 'steel_lt', (0.85, 0, 0.5 if i % 2 else -0.5))

    # 混凝土碉堡（正面朝 +Y）
    bn = model('bunker', '诺曼底 · 混凝土碉堡')
    bn.box((6.4, 5.0, 3.2), (0, 0, 1.6), 'concrete')
    bn.box((6.52, 0.64, 3.3), (0, 2.5, 1.65), 'concrete_dk')
    bn.box((4.66, 0.56, 0.66), (0, 2.62, 2.26), 'dark')
    bn.box((4.86, 0.44, 0.22), (0, 2.72, 2.68), 'concrete_dk')
    bn.box((4.86, 0.44, 0.16), (0, 2.72, 1.9), 'concrete_dk')
    bn.box((4.4, 0.1, 0.14), (0, 2.5, 2.26), 'glow_orange')
    bn.box((7.0, 5.7, 0.4), (0, 0, 3.4), 'concrete_dk')
    for i in range(5):
        bn.box((0.72, 0.62, 0.34), (-2.6 + i * 1.3, 2.3, 3.77), 'khaki' if i % 2 else 'khaki_dk')
    for sx in (-3.36, 3.36):
        bn.box((0.5, 4.2, 2.8), (sx, -0.2, 1.4), 'concrete')
    bn.box((1.3, 0.26, 2.1), (0, -2.55, 1.07), 'dark')
    bn.box((1.56, 0.3, 0.24), (0, -2.55, 2.2), 'concrete_dk')
    bn.box((1.16, 0.12, 1.95), (0, -2.62, 1.0), 'steel_dark')
    bn.box((0.05, 0.16, 0.06), (0.42, -2.68, 1.0), 'steel_lt')
    bn.box((2.3, 1.0, 0.22), (0, -3.1, 0.11), 'concrete_dk')
    for sx in (-2.1, 2.1):
        bn.box((0.52, 0.1, 0.42), (sx, -2.53, 2.9), 'gunmetal')
    bn.cyl(0.035, 0.03, 1.7, (2.7, 1.9, 4.3), 'steel_dark', seg=6)
    bn.box((0.16, 0.16, 0.14), (2.7, 1.9, 5.2), 'glow_red')

    # 高地坡地大型碉堡（正面朝 +Y 滩头；中央为可进入的射击廊道，整体坐在比平地高的土坡高台上）
    bh = model('bunker_hill', '诺曼底 · 高地坡地大型碉堡（可进入射击）')
    for sx in (-1, 1):
        cxh = sx * 4.7
        # 土坡高台（比平地高 1.7m：土台 + 斜坡土坡）
        bh.box((6.3, 9.4, 0.6), (sx * 4.75, 0, 0.3), 'sand_dk')
        bh.box((6.2, 8.6, 1.1), (cxh, 0, 1.15), 'concrete_dk')
        bh.box((6.35, 2.9, 0.5), (sx * 4.75, 4.0, 0.66), 'sand_dk', (0.5, 0, 0))         # 正面土坡
        bh.box((2.2, 9.4, 0.5), (sx * 7.25, 0, 0.62), 'sand_dk', (0, -sx * 0.55, 0))     # 侧面土坡
        # 厚墙（内侧即廊道侧壁，z 1.7..4.5）
        bh.box((6.2, 8.2, 2.8), (cxh, 0, 3.1), 'concrete')
        bh.box((6.3, 0.7, 0.35), (cxh, 0.1, 1.78), 'concrete_dk')
        bh.box((0.12, 7.2, 2.4), (sx * 1.62, 0, 2.05), 'concrete_dk')                     # 廊道内衬
        bh.box((0.06, 1.1, 0.14), (sx * 1.7, 1.4, 2.6), 'glow_orange')                    # 廊道壁灯
        # 侧面射孔 + 外墙水渍
        bh.box((0.3, 1.5, 0.5), (sx * 7.72, 0.8, 3.5), 'dark')
        bh.box((0.34, 1.78, 0.16), (sx * 7.7, 0.8, 3.82), 'concrete_dk')
        bh.box((0.08, 2.4, 1.0), (sx * 7.76, -2.2, 2.5), 'concrete_dk')
        bh.box((0.08, 1.9, 0.8), (sx * 7.76, 2.6, 2.7), 'concrete_dk')
        # 屋顶前沿沙袋
        for i in range(3):
            bh.box((0.86, 0.7, 0.36), (sx * (2.6 + i * 1.15), 3.5, 5.0), 'khaki' if i % 2 else 'khaki_dk')
        # 坡脚碎石
        bh.box((1.0, 0.8, 0.5), (sx * 5.6, 5.2, 0.26), 'sand_dk', (0, 0, 0.4))
        bh.box((0.8, 0.7, 0.42), (sx * 2.3, 5.3, 0.22), 'sand_dk', (0, 0, -0.3))
        bh.box((0.4, 1.0, 3.3), (sx * 1.45, 3.9, 2.85), 'concrete_dk')                    # 射击孔立柱
    # 廊道顶板 / 射击孔上楣 / 胸墙 / 后门上楣 / 地坪
    bh.box((4.0, 9.0, 1.4), (0, 0, 4.15), 'concrete_dk')             # 顶板 z 3.45..4.85（前沿外挑成眉檐）
    bh.box((3.4, 0.95, 0.9), (0, 3.86, 3.0), 'concrete_dk')          # 射击孔上楣
    bh.box((3.4, 1.05, 1.16), (0, 3.84, 0.58), 'concrete_dk')        # 射击孔胸墙（下沿）
    bh.box((3.4, 0.86, 1.0), (0, -4.0, 2.9), 'concrete_dk')          # 后门上楣
    bh.box((3.2, 8.9, 0.08), (0, 0, 0.04), 'concrete_dk')            # 廊道地坪
    bh.box((0.16, 1.5, 0.1), (0, 0.6, 3.42), 'glow_orange')          # 廊道顶灯
    # 廊道内掩体（弹药箱 + 木箱）
    bh.box((0.72, 1.25, 0.78), (1.02, -2.5, 0.47), 'olive_dk')
    bh.box((0.68, 0.95, 0.5), (1.02, -2.5, 1.09), 'khaki_dk')
    bh.box((0.8, 1.3, 0.05), (1.02, -2.5, 1.35), 'dark')
    # 屋顶：观察塔 + 通风口 + 天线 + 沙袋
    bh.box((3.2, 2.4, 1.0), (0, -1.3, 5.35), 'concrete')
    bh.box((2.4, 2.5, 0.28), (0, -1.3, 5.56), 'dark')
    bh.box((3.6, 2.8, 0.2), (0, -1.3, 5.95), 'concrete_dk')
    bh.box((0.6, 0.12, 0.46), (-2.6, -3.2, 5.08), 'gunmetal')
    bh.box((0.6, 0.12, 0.46), (2.6, -3.2, 5.08), 'gunmetal')
    bh.cyl(0.05, 0.045, 2.2, (3.2, -3.4, 5.95), 'steel_dark', seg=6)
    bh.box((0.2, 0.2, 0.16), (3.2, -3.4, 7.14), 'glow_red')
    for i in range(4):
        bh.box((0.86, 0.7, 0.36), (-1.2 + i * 0.8, 2.6, 5.0), 'khaki' if i % 2 else 'khaki_dk')

    # 碉堡内重机枪（三脚架 + 冷却套筒重枪管 + 弹箱 + 护盾）
    mgb = model('mg_bunker', '诺曼底 · 碉堡重机枪')
    mgb.box((0.24, 0.24, 0.22), (0, 0, 0.92), 'steel_dark')
    mgb.box((0.1, 0.12, 1.2), (-0.42, 0.0, 0.55), 'steel_dark', (0, 0.6, 0))
    mgb.box((0.1, 0.12, 1.2), (0.42, 0.0, 0.55), 'steel_dark', (0, -0.6, 0))
    mgb.box((0.1, 1.15, 0.1), (0, -0.5, 0.52), 'steel_dark', (0.85, 0, 0))
    mgb.box((0.3, 0.3, 0.08), (-0.68, 0.0, 0.04), 'gunmetal')
    mgb.box((0.3, 0.3, 0.08), (0.68, 0.0, 0.04), 'gunmetal')
    mgb.box((0.32, 0.32, 0.08), (0, -1.02, 0.04), 'gunmetal')
    mgb.box((0.34, 0.5, 0.2), (0, 0.14, 1.0), 'steel')
    mgb.box((0.24, 0.95, 0.26), (0, 0.4, 1.24), 'steel_dark')
    mgb.cyl(0.085, 0.085, 0.78, (0, 0.86, 1.32), 'steel', axis='y', seg=10)
    for yy in (0.52, 0.76, 1.0, 1.2):
        mgb.cyl(0.095, 0.095, 0.045, (0, yy, 1.32), 'dark', axis='y', seg=10)
    mgb.cyl(0.04, 0.04, 0.62, (0, 1.48, 1.32), 'dark', axis='y', seg=8)
    mgb.cyl(0.058, 0.05, 0.2, (0, 1.82, 1.32), 'gunmetal', axis='y', seg=10)
    for i in range(3):
        mgb.box((0.09, 0.016, 0.016), (0, 1.77 + i * 0.04, 1.36), 'dark')
    mgb.box((0.32, 0.5, 0.38), (-0.34, 0.36, 1.0), 'olive_dk')
    for i in range(3):
        mgb.box((0.16, 0.09, 0.05), (-0.2 + i * 0.06, 0.5, 1.26), 'glow_orange', (0, 0, 0.5))
    mgb.box((0.56, 0.09, 0.09), (0, -0.24, 1.26), 'dark')
    mgb.box((0.09, 0.09, 0.2), (-0.26, -0.24, 1.3), 'dark')
    mgb.box((0.09, 0.09, 0.2), (0.26, -0.24, 1.3), 'dark')
    mgb.box((0.9, 0.07, 0.34), (0, 0.66, 1.12), 'steel')
    mgb.box((0.9, 0.09, 0.06), (0, 0.66, 1.31), 'dark')
    mgb.box((0.12, 0.16, 0.08), (0, 0.52, 1.62), 'steel_dark')

    # 沙袋机枪工事
    mg = model('mg_nest', '诺曼底 · 沙袋机枪工事')
    for row, z in ((0, 0.22), (1, 0.62), (2, 1.0)):
        n = 7 if row < 2 else 5
        for i in range(n):
            a = math.radians(-72 + i * (144.0 / (n - 1)))
            x, y = math.sin(a) * (1.45 + row * 0.06), math.cos(a) * (1.45 + row * 0.06)
            mg.box((0.72, 0.4, 0.34), (x, y, z), 'khaki' if (i + row) % 2 else 'khaki_dk', (0, 0, -a))
    mg.box((0.16, 0.95, 0.18), (0, 0.2, 1.0), 'gunmetal')
    mg.cyl(0.045, 0.04, 0.95, (0, 0.9, 1.02), 'steel_dark', axis='y', seg=8)
    mg.box((0.06, 0.06, 0.68), (0, 0.14, 0.7), 'steel_dark', (0.35, 0, 0))
    mg.box((0.06, 0.06, 0.68), (-0.26, 0.14, 0.7), 'steel_dark', (0.35, 0, 0.4))
    mg.box((0.06, 0.06, 0.68), (0.26, 0.14, 0.7), 'steel_dark', (0.35, 0, -0.4))
    mg.box((0.3, 0.36, 0.22), (0.3, 0.02, 0.92), 'olive_dk')
    mg.box((0.74, 0.07, 0.56), (0, 0.46, 1.06), 'steel_dark')
    return b


# ================================================================ 生成全部模型
build_aa_gun()
build_aa_gun_mount()
build_aa_gun_barrel()
build_heli()
build_heli_rotor()
build_jet()
build_cover()
build_beach()

ORDER = [
    'aa_gun_base', 'aa_gun_mount', 'aa_gun_barrel',
    'heli_air_body', 'heli_air_rotor', 'jet',
    'sandbag_wall', 'blast_wall', 'ammo_crate', 'steel_shield',
    'landing_craft', 'landing_craft_ramp', 'hedgehog', 'mine_stake', 'wire_fence', 'bunker', 'mg_nest', 'bunker_hill', 'mg_bunker'
]

# ---------------------------------------------------------------- 写入 Blender 场景
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

mats = {}
for key, (hx, rough, metal, emit) in PALETTE.items():
    r, g, b = hex_rgb(hx)
    m = bpy.data.materials.new('mat_' + key)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    lin = (s2l(r), s2l(g), s2l(b), 1.0)
    if bsdf:
        bsdf.inputs['Base Color'].default_value = lin
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        if emit > 0:
            for nm in ('Emission Color', 'Emission'):
                if nm in bsdf.inputs:
                    bsdf.inputs[nm].default_value = lin
                    break
            if 'Emission Strength' in bsdf.inputs:
                bsdf.inputs['Emission Strength'].default_value = 1.4
    m.diffuse_color = lin
    mats[key] = m

COLS = 5
SPACING_X = 11.0
SPACING_Y = 11.0

for i, name in enumerate(ORDER):
    mm = M[name]
    gx = (i % COLS) * SPACING_X
    gy = -(i // COLS) * SPACING_Y
    me = bpy.data.meshes.new(name)
    faces = []
    face_mats = []
    slots = []
    for f, mk in mm.faces:
        if mk not in slots:
            slots.append(mk)
        faces.append(list(f))
        face_mats.append(slots.index(mk))
    me.from_pydata(mm.verts, [], faces)
    me.update()
    for k in slots:
        me.materials.append(mats[k])
    for pi, poly in enumerate(me.polygons):
        poly.material_index = face_mats[pi]
    ob = bpy.data.objects.new(name, me)
    ob.location = (gx, gy, 0)
    scene.collection.objects.link(ob)

    # 模型名标签
    cu = bpy.data.curves.new('lbl_' + name, type='FONT')
    cu.body = name
    cu.size = 0.62
    cu.align_x = 'CENTER'
    lbl = bpy.data.objects.new('lbl_' + name, cu)
    lbl.location = (gx, gy - 3.6, 0.05)
    lbl.rotation_euler = (math.radians(90), 0, 0)
    scene.collection.objects.link(lbl)

# 装配示例（把拆分件按游戏里的相对位置拼起来，便于直接看到成品）
def inst(name, loc, rot=(0, 0, 0)):
    src = bpy.data.objects[name]
    ob = src.copy()
    ob.name = 'demo_' + name
    ob.location = loc
    ob.rotation_euler = rot
    scene.collection.objects.link(ob)
    return ob

# 防空炮整机
inst('aa_gun_base', (5, -46, 0))
inst('aa_gun_mount', (5, -46, 1.06))
inst('aa_gun_barrel', (5, -46 + 0.15, 1.06 + 0.78), (0.52, 0, 0))
# 武装直升机整机
inst('heli_air_body', (17, -46, 4.2))
inst('heli_air_rotor', (17, -46 + 0.1, 4.2 + 1.33), (0, 0.4, 0))
# 喷气战机
inst('jet', (29, -46, 3.4))
# 登陆艇（舱门放下）
inst('landing_craft', (41, -43, 0))
inst('landing_craft_ramp', (41, -43 + 3.48, 0.5), (-1.35, 0, 0))
for nm, px in (('防空炮整机（装配示例）', 5), ('武装直升机（装配示例）', 17), ('喷气战机（示例）', 29), ('登陆艇（舱门放下）', 41)):
    cu2 = bpy.data.curves.new('lbl_demo_' + nm, type='FONT')
    cu2.body = nm
    cu2.size = 0.72
    cu2.align_x = 'CENTER'
    lb2 = bpy.data.objects.new('lbl_demo_' + nm, cu2)
    lb2.location = (px, -51.5, 0.05)
    lb2.rotation_euler = (math.radians(90), 0, 0)
    scene.collection.objects.link(lb2)

# 地面
gme = bpy.data.meshes.new('ground')
S = 80.0
gme.from_pydata([(-S, -S * 1.6, -0.01), (S, -S * 1.6, -0.01), (S, S, -0.01), (-S, S, -0.01)], [], [(0, 1, 2, 3)])
gme.update()
gmat = bpy.data.materials.new('mat_ground')
gmat.use_nodes = True
gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.05, 0.06, 0.07, 1)
gmat.diffuse_color = (0.05, 0.06, 0.07, 1)
gme.materials.append(gmat)
gob = bpy.data.objects.new('ground', gme)
scene.collection.objects.link(gob)

# 灯光与相机
sun_d = bpy.data.lights.new('Sun', type='SUN')
sun_d.energy = 3.2
sun = bpy.data.objects.new('Sun', sun_d)
sun.rotation_euler = (math.radians(52), 0, math.radians(35))
scene.collection.objects.link(sun)

cam_d = bpy.data.cameras.new('Camera')
cam = bpy.data.objects.new('Camera', cam_d)
rows = (len(ORDER) + COLS - 1) // COLS
cx0 = (COLS - 1) * SPACING_X * 0.5
cy0 = -21.0
cam.location = (cx0, cy0 - 54, 56)
target = Vector((cx0, cy0, 0)) - Vector(cam.location)
cam.rotation_euler = target.to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(cam)
scene.camera = cam
cam_d.lens = 24

bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print('[blender] saved:', BLEND_PATH)


# ---------------------------------------------------------------- 导出 JS（Three.js 顶点数据）
def to_three(v):
    return (v[0], v[2], -v[1])


def fmt(x):
    s = ('%.3f' % x).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


out = {}
for name in ORDER:
    mm = M[name]
    P_, N_, C_ = [], [], []
    for f, mk in mm.faces:
        hx = PALETTE[mk][0]
        rgb = hex_rgb(hx)
        vs = [to_three(mm.verts[i]) for i in f]
        for t in range(1, len(vs) - 1):
            a, b_, c = vs[0], vs[t], vs[t + 1]
            ux, uy, uz = b_[0] - a[0], b_[1] - a[1], b_[2] - a[2]
            vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
            nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
            ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            nx, ny, nz = nx / ln, ny / ln, nz / ln
            for pt in (a, b_, c):
                P_.append(round(pt[0], 3)); P_.append(round(pt[1], 3)); P_.append(round(pt[2], 3))
                N_.append(round(nx, 3)); N_.append(round(ny, 3)); N_.append(round(nz, 3))
                C_.append(round(rgb[0], 3)); C_.append(round(rgb[1], 3)); C_.append(round(rgb[2], 3))
    out[name] = {'label': mm.label, 'tris': len(P_) // 9, 'p': P_, 'n': N_, 'c': C_}

lines = []
lines.append('/* ============================================================')
lines.append('   深渊协议 · Blender 模型（自动生成，请勿手改）')
lines.append('   ------------------------------------------------------------')
lines.append('   来源脚本：abyss/blender/build_models.py（Blender %s）' % bpy.app.version_string)
lines.append('   场景文件：abyss/blender/abyss_models.blend（可在 Blender 中打开查看）')
lines.append('   约定：+Y 向上、正前方 -Z；纯色顶点着色，单模型单网格。')
lines.append('   ============================================================ */')
lines.append('window.BlenderModels = (function () {')
lines.append("  'use strict';")
lines.append('')
lines.append('  var RAW = {')
for idx, name in enumerate(ORDER):
    d = out[name]
    comma = ',' if idx < len(ORDER) - 1 else ''
    lines.append("    %s: {" % name)
    lines.append("      label: %s," % json.dumps(d['label'], ensure_ascii=False))
    lines.append("      tris: %d," % d['tris'])
    lines.append("      p: [%s]," % ','.join(fmt(x) for x in d['p']))
    lines.append("      n: [%s]," % ','.join(fmt(x) for x in d['n']))
    lines.append("      c: [%s]" % ','.join(fmt(x) for x in d['c']))
    lines.append("    }%s" % comma)
lines.append('  };')
lines.append('')
lines.append("  var geoCache = {};")
lines.append("  var material = new THREE.MeshStandardMaterial({")
lines.append("    vertexColors: true, roughness: 0.74, metalness: 0.24, flatShading: true")
lines.append("  });")
lines.append('')
lines.append('  function geometry(name) {')
lines.append('    if (geoCache[name]) return geoCache[name];')
lines.append('    var d = RAW[name];')
lines.append("    if (!d) return null;")
lines.append('    var g = new THREE.BufferGeometry();')
lines.append("    g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));")
lines.append("    g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));")
lines.append("    g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3));")
lines.append('    g.computeBoundingSphere();')
lines.append('    geoCache[name] = g;')
lines.append('    return g;')
lines.append('  }')
lines.append('')
lines.append('  // 创建模型：返回 THREE.Mesh（共享几何体与材质，可自由设置 position / rotation / scale）')
lines.append('  function create(name) {')
lines.append('    var g = geometry(name);')
lines.append('    if (!g) return null;')
lines.append('    var mesh = new THREE.Mesh(g, material);')
lines.append('    mesh.name = name;')
lines.append('    mesh.castShadow = false;')
lines.append('    mesh.receiveShadow = false;')
lines.append("    mesh.frustumCulled = false;")
lines.append('    return mesh;')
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
lines.append('  return { create: create, geometry: geometry, names: names, has: has, info: info };')
lines.append('})();')

with open(JS_PATH, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines) + '\n')

total_tris = sum(out[n]['tris'] for n in ORDER)
print('[js] wrote %s  (%d models, %d tris, %.0f KB)' % (JS_PATH, len(ORDER), total_tris, os.path.getsize(JS_PATH) / 1024.0))
for n in ORDER:
    print('  %-20s %6d tris' % (n, out[n]['tris']))
