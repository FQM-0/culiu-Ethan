# ABYSS PROTOCOL 新章节（防空阵地 / 诺曼底登陆）与 Blender 建模需求文档

> 状态：**仅需求与方案文档**，尚未开始写代码（遵循 `.trae/rules/myruse.md` 规则 1）。

## 一、需求来源与范围

- 用户原始需求：**「制作几个新任务，一个是使用防空炮击落直升机和战机，周围要有掩体，第二个是诺曼底登陆，建模使用blender」**。
- 拆为三条已明确的要求（不做额外扩展）：

| 编号 | 用户要求 | 说明 |
| --- | --- | --- |
| 1 | 新任务：使用防空炮击落直升机和战机，防空炮周围要有掩体 | 玩家操作防空炮，目标为空中来袭的直升机与战机；炮位周围布置掩体 |
| 2 | 新任务：诺曼底登陆 | 抢滩登陆题材的新任务 |
| 3 | 建模使用 Blender | 相关模型用 Blender 制作（本机已安装 `/Applications/Blender.app`，Blender 5.3.1，可用 `--background` 无头运行） |

- 本文档中「四、待确认清单」之外的玩法细节、命名、文件改动等均属**技术方案建议**，需用户确认后再实施。

---

## 二、现状分析

### 2.1 章节与玩法系统

- 故事章节共 **23 章**（第一~第二十三章），定义在 [story.js](file:///Users/xuyangluo/vccode/abyss/js/story.js) 的 `MISSIONS` 与 `STEPS`；
- 地图定义在 [storymaps.js](file:///Users/xuyangluo/vccode/abyss/js/storymaps.js)：统一 `44 × 34` 网格、单格 `3.2m`，`BY_KEY` 按 `mapKey` 注册；地图物件目前全部用 `box / cyl / 程序化几何` 拼装；
- 已有四种特殊玩法（潜行 `sneak`、限时骇入 `hack`、狙击掩护 `snipe`、限时追击 `chase`），共用左上角 `.mission-panel` 任务面板；新增玩法可沿用同一套面板；
- 撤离：露天地图靠近撤离点按 `E` 触发直升机过场（[heli.js](file:///Users/xuyangluo/vccode/abyss/js/heli.js) + [main.js](file:///Users/xuyangluo/vccode/abyss/js/main.js) 的 `extractHeli / updateHeliCine`），室内与特定章节即时结算；
- 敌人 [enemies.js](file:///Users/xuyangluo/vccode/abyss/js/enemies.js)、[boss.js](file:///Users/xuyangluo/vccode/abyss/js/boss.js) 均为**地面单位**，目前没有空中敌人、没有敌机 AI；
- 金币结算 [armory.js](file:///Users/xuyangluo/vccode/abyss/js/armory.js)：`BASE_COINS[chapter] || 200`、`TARGET_TIME[chapter] || 480`，新增章节沿用默认值即可，也可补表。

### 2.2 运行方式与资源加载限制

- 项目**无构建**、原生 HTML + Three.js r137（[vendor/three.min.js](file:///Users/xuyangluo/vccode/abyss/vendor/three.min.js)），`file://` 直接双击打开；
- `vendor/` 里只有 `three.min.js`、`postprocessing`、`shaders`，**没有 GLTFLoader / OBJLoader**；
- 因此 Blender 导出的 `.glb` **不能**用 `fetch / XHR` 直接加载（`file://` 下会被浏览器拦截），必须采用内嵌或转换为 JS 顶点数据的方式（见 3.2）。

---

## 三、技术方案（建议）

### 3.1 章节编号与命名（建议）

| 章节 | 建议标题 | 场景 | 玩法标识 |
| --- | --- | --- | --- |
| 第二十四章 | 铁幕防空（名称可改） | 露天防空阵地 · 黄昏 | `flak` |
| 第二十五章 | 诺曼底登陆（名称可改） | 滩头抢滩 · 清晨 | `beach` |

- 两章都接在第二十三章之后（`MISSIONS` 索引 23、24），按现有故事模式流程进入、结算、写入 `abyss_story_v1`。

### 3.2 Blender 建模与接入管线（建议）

**目录与流程**

```
abyss/blender/                  Blender 建模脚本（Python，可 --background 无头运行）
   build_models.py              生成并导出全部新模型
   export/*.glb                 中间产物（不直接给页面引用）
abyss/js/blendermodels.js       游戏内模型模块（对外暴露 BlenderModels）
abyss/assets/                   如需保留 .glb 原文件，放此处
```

**接入策略（二选一，建议 A）**

- **方案 A（建议）**：引入 three r137 配套的 `GLTFLoader.js` 放到 `vendor/`，把 `export/*.glb` 转成 base64 字符串内嵌进 `js/blendermodels.js`，运行时 `new THREE.GLTFLoader().parse(arrayBuffer, '', cb)` 同步解析——不产生任何网络 / 文件请求，`file://` 可用。
- **方案 B**：在 Blender 导出脚本里直接把网格的顶点 / 面 / 材质颜色导成 JSON 数组，`js/blendermodels.js` 用 `BufferGeometry` 直接构造，不依赖 GLTFLoader。

**Blender 建模清单（建议）**

| 类别 | 模型 | 用途 |
| --- | --- | --- |
| 防空 | 防空炮（炮座 + 双联炮管 + 座椅 + 护盾 + 弹箱） | 第二十四章玩家操作武器 |
| 空中 | 武装直升机 | 第二十四章击落目标（可与撤离用运输直升机区分） |
| 空中 | 喷气式战机 | 第二十四章击落目标 |
| 掩体 | 沙袋垛、混凝土防爆墙、弹药箱、钢板掩体 | 第二十四章炮位周围掩体 |
| 诺曼底 | 登陆艇（含可放下的舱门） | 第二十五章开场与滩头 |
| 诺曼底 | 反坦克拒马（捷克刺猬）、木桩雷、铁丝网 | 滩头障碍 |
| 诺曼底 | 海堤 / 混凝土碉堡（含机枪射孔） | 滩头防线与终点 |
| 诺曼底 | 沙袋机枪工事 | 敌方火力点 |

**模型规范（建议）**

- 单位：米；朝向：+Z 朝前（与现有枪械 / 直升机约定一致，可按实际模型调整并在文档记录）；
- 风格与现有游戏一致：低多边形、块面感、纯色材质（不使用图片贴图）；
- 单模型面数控制（建议 < 3000 面），单模型材质数 ≤ 4；
- 每个模型原点放在底部中心（便于落位），并记录在 `blendermodels.js` 的清单里；
- 所有新模型通过 `BlenderModels.create(name)` 返回 `THREE.Group`，场景代码只调这个接口。

### 3.3 第二十四章 · 防空炮击落直升机与战机（建议）

- **地图**：露天防空阵地（沿用 `44 × 34` 网格）；中央为防空炮位，炮位四周布置掩体（沙袋 / 防爆墙 / 弹药箱 / 钢板），供玩家躲避敌机扫射；外围留出敌机航线。
- **交互**：靠近防空炮按 `E` 上炮，再按 `E` 下炮；上炮后鼠标控制炮口转向与俯仰（限制射界），左键开火（曳光弹 + 命中判定 + 爆炸特效），`R` 换弹 / 冷却。
- **防空炮属性**：炮位耐久（可被敌机扫射打掉）、弹匣与备弹、射界限制；炮位被毁或玩家生命归零则任务失败。
- **敌机**：波次来袭的**武装直升机**（低空盘旋 / 扫射）与**喷气战机**（高速掠过），沿预定航线飞越阵地；各自有生命值，被击落后坠毁爆炸并结算击落数。
- **通关条件**：击落全部波次敌机（或撑完倒计时）后结算；保留故事章节的结局简报与金币结算。
- **HUD**：沿用 `.mission-panel`（建议标题「防空 · FLAK」，显示剩余敌机 / 波次进度）。

### 3.4 第二十五章 · 诺曼底登陆（建议）

- **地图**：海水 + 滩头（沙滩）+ 障碍带 + 海堤 + 碉堡；可用 Blender 的登陆艇 / 拒马 / 木桩雷 / 铁丝网 / 碉堡，地形仍用现有程序化网格或 Blender 低模地块（待确认）。
- **流程（建议）**：登陆艇内开场过场 → 舱门放下 → 抢滩（穿越障碍带，承受碉堡机枪与滩头守军火力）→ 突破海堤攻入碉堡 → 通关结算。
- **敌人**：碉堡机枪火力点（固定火力，压制滩头）、滩头守军（沿用现有 `Enemies` 步兵）；是否加入涨潮 / 天气 / 登陆艇晃动等演出效果待确认。
- **HUD**：沿用 `.mission-panel`，显示抢滩进度与本步目标。

### 3.5 预计改动的文件（建议）

| 文件 | 改动 |
| --- | --- |
| [story.js](file:///Users/xuyangluo/vccode/abyss/js/story.js) | `MISSIONS` 追加两章、`STEPS` 追加步骤、「防空」「抢滩」两种玩法逻辑与 HUD 面板 |
| [storymaps.js](file:///Users/xuyangluo/vccode/abyss/js/storymaps.js) | 新增 `buildFlak`、`buildBeach` 两张地图并注册进 `BY_KEY`，放置 Blender 模型 |
| `js/blendermodels.js`（新增） | 内嵌 Blender 模型并提供 `BlenderModels.create(name)` |
| `js/aircraft.js`（新增，可选） | 直升机 / 战机 AI、航线、受击与坠毁、防空炮弹道与命中 |
| [main.js](file:///Users/xuyangluo/vccode/abyss/js/main.js) | 如需上炮后的视角 / HUD / 准星切换 |
| [index.html](file:///Users/xuyangluo/vccode/abyss/index.html) | 引入新脚本并按规则递增 `?v=` 版本号 |
| `blender/build_models.py` + `export/*.glb`（新增） | Blender 建模与导出脚本 |

### 3.6 约束（建议）

- 不改动现有 23 章与既有机能（武器、手模、撤离直升机、军械库、第三人称）；
- 新增静态资源必须递增 `index.html` 的 `?v=`；保持 `file://` 直接打开可玩；
- 新模型注意低配机器性能（面数与 draw call）、过场与战斗期间控制台无报错。

---

## 四、待确认清单

1. 两个新任务是否就做成**独立章节**（第二十四章、第二十五章），接在第二十三章之后，走故事模式与军械库结算？
2. 章节标题是否采用建议的「铁幕防空」「诺曼底登陆」，或由用户另行命名？
3. Blender 模型接入用**方案 A（内嵌 GLB + GLTFLoader）**还是**方案 B（顶点数组转 JS）**？
4. 防空炮是**固定炮位（按 E 上下炮）**还是其他操作方式（如随身携带、第三人称固定炮台）？
5. 防空炮周围掩体的形式（沙袋 / 混凝土 / 弹药箱）与数量是否有指定？
6. 诺曼底登陆是否需要**登陆艇开场过场**、海水 / 涨潮 / 天气等演出？
7. 哪些内容必须由 Blender 建模（全部新模型 / 只限载具与炮，地形与掩体沿用程序化几何）？
8. 敌机种类与波次规模（直升机、战机各几架）是否有指定？

> 确认以上各项并指示「开始写代码」后，再进入实施。

---

## 五、实施记录（已按用户指示「开始写代码」完成）

### 1. Blender 建模（可在 Blender 中直接查看）

- 脚本：[blender/build_models.py](file:///Users/xuyangluo/vccode/abyss/blender/build_models.py)（Blender 5.3.1，无头运行：`/Applications/Blender.app/Contents/MacOS/Blender --background --python abyss/blender/build_models.py`）。
- 场景文件：[blender/abyss_models.blend](file:///Users/xuyangluo/vccode/abyss/blender/abyss_models.blend) —— 打开即可看到 17 个模型（按网格排布，带名称标签；末排为「装配示例」：防空炮整机、武装直升机整机、喷气战机、舱门放下的登陆艇）。
- 生成 17 个模型（共 5084 三角面）：

| 模型名 | 说明 |
| --- | --- |
| `aa_gun_base` / `aa_gun_mount` / `aa_gun_barrel` | 防空炮底座 / 旋转炮架（偏航组）/ 炮管俯仰组（耳轴原点），中央留瞄视缺口 |
| `heli_air_body` / `heli_air_rotor` | 武装直升机机身（座舱、短翼火箭巢、起落橇、尾桨）+ 主旋翼 |
| `jet` | 喷气式战机（机翼、垂尾、双喷口、挂载导弹） |
| `sandbag_wall` / `blast_wall` / `ammo_crate` / `steel_shield` | 沙袋垛 / 混凝土防爆墙 / 弹药箱堆 / 钢板掩体 |
| `landing_craft` / `landing_craft_ramp` | 登陆艇艇身 / 可放下的艇首舱门（铰链组） |
| `hedgehog` / `mine_stake` / `wire_fence` | 反坦克拒马（捷克刺猬）/ 木桩雷 / 铁丝网段 |
| `bunker` / `mg_nest` | 混凝土碉堡（射击孔、屋顶沙袋、天线）/ 沙袋机枪工事 |

- 同一脚本导出 [js/blendermodels.js](file:///Users/xuyangluo/vccode/abyss/js/blendermodels.js)（顶点 / 法线 / 顶点色，658 KB；`BlenderModels.create(name)` 直接返回 `THREE.Mesh`，不依赖 GLTFLoader，`file://` 可用）。

### 2. 第二十四章 · 铁幕防空（`mapKey: flak`，玩法 `flak`）

- 地图 [storymaps.js](file:///Users/xuyangluo/vccode/abyss/js/storymaps.js) `buildFlak()`：中央防空炮位（`BlenderModels` 三部件由 Story 组装），四周沙袋垛 / 混凝土防爆墙 / 钢板掩体 / 弹药箱 / 拒马形成掩体环（均为实体掩体），东南角撤离点。
- 玩法（[story.js](file:///Users/xuyangluo/vccode/abyss/js/story.js)）：靠近炮位按 `E` 上炮（锁定移动、隐藏随身武器），鼠标控制炮架偏航与炮管俯仰，左键开火（曳光 + 命中判定 + 空爆火花），`R` 装填；炮位右侧视角避开炮身，准心清晰。
- 敌机三波共 8 架（5 架武装直升机 + 3 架喷气战机），直升机低空掠过并扫射玩家（站在掩体后且视线被掩体挡住则免伤，炮位上无掩体），战机高速通场；被击落时爆炸坠毁并计数。
- 清空全部波次后进入撤离步骤：东南侧撤离点触发运输直升机过场并结算。
- HUD 沿用 `.mission-panel`：「防空 · FLAK」显示剩余敌机、弹药与已击落数。

### 3. 第二十五章 · 诺曼底登陆（`mapKey: beach`，玩法 `beach`）

- 地图 `buildBeach()`：南侧海水与登陆艇（艇首舱门进入步骤后自动放下）、滩头两排反坦克拒马 + 木桩雷 + 两段铁丝网、带 9 格缺口的海堤、海堤后的混凝土碉堡（正面朝向滩头）与两处沙袋机枪工事，滩头守军 5 名。
- 玩法：进入步骤舱门放下动画 → 「抢滩」阶段（推进百分比 / 距海堤距离，碉堡机枪定时扫射，滩头障碍可阻断其视线挡弹）→ 到达海堤缺口切换「攻入碉堡」→ 靠近碉堡触发「碉堡已被攻占」并结算章节。
- HUD：「抢滩 · LANDING」（推进 % / 距海堤）→「突击 · ASSAULT」（距碉堡）。

### 4. 其他改动

- [main.js](file:///Users/xuyangluo/vccode/abyss/js/main.js)：`Story.setup` 注入 `hurt`；上炮期间锁定移动、隐藏随身武器、左键交由 `Story.turretFire` 接管、`R` 交由 `Story.turretReload`；上炮时手电与视图模型补光调暗避免炮身过曝。
- [story.js](file:///Users/xuyangluo/vccode/abyss/js/story.js)：新增 `MISSIONS[23/24]`、`STEPS[23/24]`、`initFlak / updateFlak / turretFire / turretReload / turretMounted / initBeach / updateBeach`，`debugState()` 增加 `flak / beach` 字段。
- [index.html](file:///Users/xuyangluo/vccode/abyss/index.html)：新增 `js/blendermodels.js?v=2`；版本更新 `storymaps.js?v=20`、`story.js?v=20`、`main.js?v=25`；故事模式副标题更新为「二十五章连续行动 · 终章「诺曼底登陆」」。

### 5. 自动验收结果

- 故事章节数 `Story.count() = 25`；`BlenderModels.names().length = 17`；页面加载与全流程 `ERRORS []`。
- 第二十四章：进入后 `theme = flak`、`kind = flak`；靠近炮位提示「操作防空炮」，按 `E` 后 `mounted = true`；按住左键自动瞄准开火，三波 8 架全部击落（`killed 8 / escaped 0`，弹药 24 → 消耗 22 发含装填）；自动进入 `extract`，在撤离点触发直升机过场（`state = cinematic`、`__ABYSS.heli()` 有值），过场结束 `state = story`、`progress = 25`。
- 第二十五章：`theme = beach`、`kind = beach`；进入后舱门动画 `rampT 0 → 1`；抵达海堤缺口 `phase 0 → 1`、目标文本切换为「攻入碉堡」；抵达碉堡 `state = story` 完成结算。
- 回归：`abyss_smoke.py`（Heli 自检、第六章王座无直升机、第一章撤离）`ERRORS []`；第一人称武器投影检查 `ERR []`（枪械/手模未受影响）。
