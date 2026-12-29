# ABYSS PROTOCOL Player 骨骼系统需求文档

## 一、需求来源与范围

- 用户原始需求：**「制作一个 player 的骨骼系统」**。
- 本文档为需求整理与技术方案建议，**尚未开始编写代码**；待用户确认后，再按确认结果实施。
- 用户尚未明确提出的内容，本文档一律放在「待确认事项」中，不擅自当作既定需求。

---

## 二、现状分析（代码依据）

### 2.1 当前玩家模型的构建方式

玩家模型目前由 `js/armory.js` 中的 `Armory.buildBodyModel(p)`（约 387–968 行）**一次性手工拼装**而成：

- 用 `THREE.BoxGeometry` / `THREE.CylinderGeometry` / `THREE.TorusGeometry` 直接生成大量方块与圆柱网格，挂到对应的 `THREE.Group` 上充当「关节」。
- 没有显式的骨骼概念：没有 `THREE.Bone`、`SkinnedMesh`、`Skeleton`，也没有骨骼命名表；关节只是普通 `Group`，靠固定坐标和手工旋转来摆姿势。
- 模型构建完成后，通过 `g.userData` 暴露一组部件引用，供动画代码直接改 `rotation` / `position`：

| userData 字段 | 含义 | 局部坐标 / 父子关系 |
|---|---|---|
| `torso` | 躯干（含胸甲、背包、肩甲） | 根节点下 `(0, 1.12, 0)` |
| `head` | 头部（含头盔、目镜、呼吸器） | `torso` 下 `(0, 0.58, 0)` |
| `armL` / `armR` | 左 / 右肩关节（上臂） | `torso` 下 `(∓0.3, 0.46, 0)` |
| `foreL` / `foreR` | 左 / 右肘关节（前臂） | 对应 `arm` 下 `(0, -0.28, 0)` |
| `legL` / `legR` | 左 / 右髋关节（大腿） | 根节点下 `(∓0.115, 1.02, 0)` |
| `shinL` / `shinR` | 左 / 右膝关节（小腿） | 对应 `leg` 下 `(0, -0.44, 0)` |
| `gun` | 躯干上的枪械挂点 | `torso` 下 `(0.15, 0.26, -0.3)` |
| `gunMount` | 枪械模型挂载组（缩放 0.78） | `gun` 下 |
| `gunModel` | 当前挂载的枪模（`attachBodyGun` 时写入） | `gunMount` 下 |

- 骨盆 / 腰带 / 腿部挂件等直接挂在根节点 `g` 上，根节点本身即「角色原点」。
- 角色模型当前被 4 处使用：
  1. `js/main.js` 第三人称游戏内身体（`buildBody` / `rebuildBody`）；
  2. `js/armory.js` 标题页 3D 展示（`mountHomeBody` + `poseHomeBody`）；
  3. `js/armory.js` 皮肤/军械库预览（`buildBodyModel(skinPalette(id))`）；
  4. `js/story.js` 撤离过场临时生成的玩家模型（`startOutro` / `updateOutro`）。

### 2.2 当前动作逻辑的分布（三处，各自独立）

| 位置 | 负责内容 | 实现方式 |
|---|---|---|
| `js/main.js` `updatePlayer`（约 939–1064 行） | 第三人称：行走 / 冲刺 / 瞄准 / 换弹 / 射击后坐 / 原地转身 | 直接改 `userData` 各 `Group.rotation`，用 `bodyAnim` 权重平滑；手部用两骨 IK `ikArm()`（约 41–81 行）贴枪 |
| `js/armory.js` `poseHomeBody`（约 1180–1223 行） | 标题页待机：呼吸、重心慢摆、视线微动、低姿持枪 | 一套独立参数，另有一套重复的两骨 IK `homeIkArm()`（约 1142–1177 行） |
| `js/story.js` `updateOutro`（约 2338–2347 行） | 撤离过场：被队友架着跑 | 直接写死 `legL/legR/armL/armR` 的旋转角 |

### 2.3 现存问题（骨骼系统要解决的问题）

1. **没有统一的骨架层**：所有关节都是匿名 `Group`，靠 `userData` 零散引用，无法按「骨骼」概念统一管理、查询、重置或做姿势混合。
2. **动作代码分散且重复**：同一套身体比例参数、IK 两骨求解代码在 `main.js` 与 `armory.js` 各写了一份；过场又是另一套硬编码。
3. **缺失的关节层级**：没有 `spine`（腰→胸分段）、`neck`、`foot`、`hand` 等节点；躯干扭转、头部俯仰、脚部落地等只能整块旋转，后续扩展动作受限。
4. **骨架尺寸散落硬编码**：`ikArm` 里写死了 `L1 = L2 = 0.28`、肩点 `(sd*0.3, 0.46, 0)`，`poseHomeBody` 里又写死 `torso.position.y = 1.12` 等，模型一改就要同步多处。
5. **无统一姿势接口**：没有「默认姿势 / 目标姿势 / 权重混合」的概念，姿势之间靠各调用点自己插值。

---

## 三、骨骼系统技术方案（建议）

> 以下为技术方案建议，具体取舍以用户确认为准。

### 3.1 目标与红线

- 目标：为 Player 建立**统一的、有命名的骨骼层级 + 动作/IK 接口**，把现有第三人称、标题页待机、撤离过场三处动作逻辑收敛到同一套骨骼系统上。
- 红线（与既有约束保持一致）：
  - **只影响外观与动作，绝不改动任何玩法数值**（移动速度、伤害、散布、换弹时间等一律不变）。
  - 改造后**模型外形、比例、各部件位置与现有 8 套皮肤细节保持原样**，现有动作观感尽量逐帧等价。
  - 第三人称 / 第一人称切换、换皮肤重建（`rebuildBody`）、换武器挂枪（`attachBodyGun`）等既有流程不受影响。
  - 静态资源 URL 继续带版本号（新增 JS 文件需带 `?v=`），index.html 缓存版本递增。
  - 不改动敌方 / 幸存者的模型逻辑（本次只针对 Player，除非用户另行确认）。

### 3.2 骨骼层级设计

在保持现有模型几何与坐标不变的前提下，把现有 `Group` 关节**升级为有命名的骨骼节点**（节点仍为 `THREE.Object3D` / `Group`，不引入 `SkinnedMesh` 蒙皮，避免重写 8 套皮肤的全部网格）：

```
root（角色根，原点在地面）
└─ pelvis（髋部/骨盆，y≈1.02 附近）
   ├─ spine（躯干下段）
   │  └─ chest（躯干上段，承接现有 torso 内容）
   │     ├─ neck
   │     │  └─ head（现有 headG）
   │     ├─ shoulderL → upperArmL（armL） → forearmL（foreL） → handL
   │     ├─ shoulderR → upperArmR（armR） → forearmR（foreR） → handR
   │     ├─ weaponSocket（现有 gun）
   │     │  └─ weaponMount（现有 gunMount）
   │     └─ backpack（现有 pack）
   ├─ thighL（legL） → shinL → footL
   └─ thighR（legR） → shinR → footR
```

- 各骨骼的枢轴（pivot）位置与现有 `Group.position` 完全一致（即表中 2.1 的坐标），确保改造后外观不偏移。
- 新增的 `spine` / `neck` / `hand` / `foot` 等节点在初始状态下为零旋转、零偏移的「透明节点」，不改变现有姿势表现；仅作为后续扩展动作与 IK 的挂点。
- 骨骼尺寸参数（上臂长、前臂长、大腿长、小腿长、肩宽、髋高等）集中定义在骨架配置里，IK 与动画统一从骨架读取，不再各处硬编码。

### 3.3 模块划分与接口（已按此实施）

- 新增独立模块 `js/playerrig.js`（暴露全局 `PlayerRig`），在 `index.html` 中按顺序引在 `armory.js` 之前；`Armory.buildBodyModel` 调用 `PlayerRig.createSkeleton()` 建立骨架，再把全部模型网格挂到对应骨骼上（`Armory.buildBodyModel` 对外签名不变）。
- 实际接口：
  - `PlayerRig.REST`：骨骼静止姿势参数（髋高、胸高、肩宽、上臂/前臂/大腿/小腿长度、武器挂点等），IK 与动画统一从这里读取。
  - `PlayerRig.createSkeleton()`：返回 `{ root, bones, rest }`，`rig.bones` 为命名骨骼对象（`pelvis`、`spine`、`chest`、`neck`、`head`、`backpack`、`weaponSocket`、`weaponMount`、`shoulderL/R`、`upperArmL/R`、`forearmL/R`、`handL/R`、`thighL/R`、`shinL/R`、`footL/R`，共 22 根）。
  - `PlayerRig.resetPose(rig)`：所有骨骼复位到静止姿势，并清空第三人称动作状态。
  - `PlayerRig.solveArmIK(rig, sd, target, px, py, pz, slack)`：统一的两骨 IK，`target` 为 chest 局部坐标（替代 `main.js` 的 `ikArm` 与 `armory.js` 的 `homeIkArm` 两份重复代码）。
  - `PlayerRig.kickRecoil(base)`：开火时给第三人称身体后坐弹簧加冲量。
  - `PlayerRig.applyLocomotion(rig, dt, ctx)`：第三人称行走/冲刺/瞄准/换弹/后坐/转身踏步/头部跟随的姿势计算（从 `main.js` 迁出，参数与顺序保持一致）。
  - `PlayerRig.poseIdle(rig, t)`：标题页待机姿势（从 `poseHomeBody` 迁出，保持参数一致）。
  - `PlayerRig.poseCarryRun(rig, swing)`：撤离过场「被架着跑」姿势（从 `updateOutro` 迁出）。
- 兼容层：`g.userData` 保留现有全部字段名（`head`、`torso`、`gun`、`gunMount`、`armL`、`armR`、`foreL`、`foreR`、`legL`、`legR`、`shinL`、`shinR`），映射到新的骨骼节点；并新增 `userData.rig` / `userData.bones`。`window.__ABYSS.body()` 等既有入口不受影响。

### 3.4 动作与状态

- 将现有动作整理为清晰的姿势状态，不新增用户未要求的玩法：
  - 待机（呼吸微动）；
  - 行走 / 冲刺（步频、摆臂、躯干前倾与扭转、重心起伏）；
  - 瞄准（重心下沉、据枪、头部跟随）；
  - 换弹（下枪 → 取弹匣 → 推入 → 拉栓 → 回位，左手 IK 脱离护木）；
  - 射击后坐（二阶弹簧回正）；
  - 原地转身踏步；
  - 标题页待机；
  - 撤离过场。
- 权重平滑（aim / reload / rc / rv / pivot / walkT）保持原逻辑与参数，集中在 `PlayerRig` 内统一管理。

### 3.5 代码改动清单（实施结果）

| 文件 | 改动 |
|---|---|
| `js/playerrig.js`（新增） | 骨骼系统模块：骨架创建、复位、两骨 IK、后坐冲量、第三人称 / 首页待机 / 撤离过场姿势 |
| `js/armory.js` | `buildBodyModel` 改用骨架节点挂载几何（原 `Group` 改为命名骨骼）；骨盆网格按 pelvis 骨骼坐标换算；`userData` 增加 `rig` / `bones`；删除重复的 `homeIkArm` 与手写待机代码，`poseHomeBody` 委托给 `PlayerRig.poseIdle` |
| `js/main.js` | 删除本地 `ikArm`、`bodyAnim`、`bodyWalk` 与 IK 临时量；第三人称姿势块改为调用 `PlayerRig.applyLocomotion`；开火后坐改为 `PlayerRig.kickRecoil` |
| `js/story.js` | 撤离过场玩家姿势改为 `PlayerRig.poseCarryRun` |
| `index.html` | 在 `armory.js` 前引入 `js/playerrig.js?v=1`；`armory.js` v28、`story.js` v17、`main.js` v20 |

### 3.6 与皮肤的兼容

- 现有 8 套皮肤（深潜者 / 白障 / 沙岬 / 夜行 / 曜石 / 赤线 / 重甲步兵 / 联邦特勤）的专属几何目前都挂在 `torso`、`headG`、`pack`、手臂、腿部节点上。
- 骨骼化后，这些挂点名称与坐标保持不变（`chest` 即原 `torso`、`head` 即原 `headG`、`backpack` 即原 `pack`、手臂/腿部节点一致），皮肤细节代码未做改动，仍挂载在对应骨骼上。

### 3.7 验证方式与结果

- 语法检查：`js/playerrig.js`、`js/armory.js`、`js/main.js`、`js/story.js` 全部通过。
- 运行时（本地 HTTP + 浏览器）：页面加载无控制台报错；骨架 22 根骨骼全部生成。
- 静止位核对：chest 世界高度 1.12、head 1.70、上臂 (±0.3, 1.58)、大腿 (±0.115, 1.02)、小腿 (±0.115, 0.58)、武器挂点 (0.15, 1.38, -0.3)、骨盆网格 (0, 1.03) 等均与原坐标一致。
- 标题页：3D 人物待机持枪姿势正常，双手贴合握把与护木。
- 第三人称：进入设施后按 V 切到第三人称，人物模型、持枪姿态正常，无报错。
- 姿势函数冒烟测试：`applyLocomotion`（静止/行走/冲刺瞄准/换弹四种状态循环）、`kickRecoil`、`poseIdle`、`poseCarryRun`、`resetPose` 全部执行无异常，骨骼位置/四元数无 NaN。
- 待用户手动强刷浏览器后进一步体验确认：行走/冲刺/换弹/射击/转身/换皮肤/换武器/撤离过场。

---

## 四、本次不包含（除非用户另行确认）

- 敌方士兵 / 幸存者的骨骼化改造。
- 新增动作、新动画或新皮肤。
- 任何数值、碰撞、相机行为的调整。
- 骨骼调试可视化界面（可作可选需求另行确认）。

---

## 五、确认与实施记录

- 用户已确认开始实施（「开始写代码」），并按原建议方案落地：
  1. 改造深度：把现有模型与动作重构为骨骼驱动，外观与动作观感保持等价，不新增动作；
  2. 文件结构：新建独立 `js/playerrig.js`；
  3. 扩展关节：已加入 `spine` / `neck` / `shoulderL/R` / `handL/R` / `footL/R`（零外观影响）；
  4. 骨骼调试图层：本次未加入。
