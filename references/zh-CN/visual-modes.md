# 视觉模式

除非用户明确要求混合模式，否则选一个项目级 mode。两种模式都是同一 beat 时间轴的一等输出。

核心区别：

```text
full-image = camera motion over a complete frame
enclosed = layer motion over a staged micro-scene
```

标准模式名仅用 `enclosed`。旧版 `micro-scene` 与 `micro_scene` 输入可读以兼容，但新 builder、validator 与 exporter 应在决策前规范化。

## Full-Image 模式

脚本需要电影感场景、地点、环境叙事、情绪氛围或快速一图一 beat 生产时用。

结构：

```text
BG: hidden or fallback canvas
Scene: one full-frame image that covers the canvas
Props/Cards: optional overlays, used sparingly
Subtitle: external by default
Motion: camera movement such as slow push, pan, drift, or parallax-lite
```

图像目标：4:3 输出 1440x1080，或项目画布比例。源图可更大，用 `cover` 裁切。

规则：

- 图像应是完整可读镜头：主体、空间、氛围与视觉语境在画框内。
- 默认 `fit: "cover"`；除非用户明确要画框/图板 look，否则避免 letterbox。
- HyperFrames 应动画虚拟镜头，而非单个绘制物体，除非也提供分层资产。
- 卡片与 props 是可选叠加；不应与全画幅图打架。
- full-image 适合快速成片与强氛围，但比 enclosed 可编辑性低。

## Enclosed 构图模式

默认用于解说、哲学、书摘口播，以及日后会用 props、符号、文字卡与 motion 的视频。

结构：

```text
BG: visible stage, usually pure white in the smoke loop
Scene: timing authority
  micro_scene: one 1:1 main visual anchor (context / integrated relationship)
  props: each entry = one enclosed PNG (recurring cast, objects, symbols, arrows)
  cards: optional concept/contrast/quote packaging
  effects: optional atmospheric or emphasis layer
Subtitle: external by default
Motion: object/layer movement such as fade, scale, float, or card reveal
```

图像目标：1024x1024 或更大正方形。优先透明 PNG。若图像模型不能产 alpha，在白底生成后抠图。

### Enclosed 资产管线（强制）

```text
generate square art
→ remove background to real alpha PNG (rembg or equivalent)
→ reject cream/paper solid fill mistaken for “transparent”
→ opaque-bounding-box center-crop back onto a 1:1 square
→ verify ink-mass center ≈ canvas center (not only alpha bbox)
→ reject if any ink / non-transparent mark is within 8% of a canvas edge
→ update scene.collision_rect from the new alpha bbox
→ pass enclosed alpha gate (corners clear, enough transparent area, edges not opaque)
```

硬规则：

- **正方形画布 ≠ 主体居中。** 抠图只产生 alpha；不重新居中主体。
- 抠图后计算不透明包围盒，将该簇放在新 1:1 画布中央并控制 negative space（完整微场景的主体群通常约占正方形 55–72%），重写 `collision_rect`。
- **8% 安全边界**：人、手、脚、道具、建筑边、树枝、雨线、运动线和所有不透明/半透明墨迹都必须离四边至少 8%。不得碰边、越界、由画外伸入或被裁断；任一边失败即拒收重出或重裁。
- **真透明**：奶油/宣纸/主题色实底填满方块不算合格 enclosed。实底会让 alpha 外框≈整画布，光学居中后墨迹仍贴上半屏——这是「位置整体偏上」的资产根因。
- **墨迹重心**：在非底色像素上估重心，须接近画布中心；墨团贴顶、贴角或挤在一隅 → 拒收，重裁或重出，不要靠永久 `layout.y` 掩盖。
- 不要出货底部过重、偏侧或贴一边而对侧空空的 cutout。
- 保持文件 1:1。不要改宽高比来「修」构图。

### Enclosed layout 与 cards

- 无对手微场景默认 `layout`：`anchor: "center"`，`x: 0`，`y: 0`。
- 卡片需要空间时，**初始**场景仍居中。用遮挡 motion（`shift_scene`、`split_stage`、`deemphasize_scene`、`handoff_hide`）使场景在卡入场时移动或让位。
- **不要**用永久负 `layout.x` 作为清卡的常规手段。静态偏置会让整 beat 在卡出现前就显偏心。

构图规则：

- 一个主视觉锚点，至多一个次要焦点。
- 当 `scene.composition` 记录舞台几何时，主锚点可宽、有方向、分离或刻意 off-center。
- 保留足够透明呼吸空间让作者轮廓完成；
  当声明的空间关系与 boundary behavior 解释形状时，不要机械均等边距。
- 对可抠角色资产，脚下仅允许两三道淡水平墨迹接地线。给角色视觉重量，不造完整地面。
- 不要给微场景 cutout 加圆形背景、纸纹、暗角、画框、完整地面、投射阴影或风景背景。
- 不要完整室内/街道/自然全景。
- 不要在微场景内塞第二个密集场景。
- props 与 cards 解释口播；不要成为第二背景。
- **每个 prop = 一张 enclosed PNG**（抠图 cutout），与微场景分开出图；常出镜角色进道具库跨 Beat 复用。按 cue 依次出场时写多个 `props[]`，`start` 写为 `cue.start - beat.start` 的 Beat 内秒数。
- 硬终止仅当
  `boundary.behavior: "authored-termination"` 声明其语义所有者时允许。
  拒绝无关轮廓在同一条 x/y 线上一起终止。

### 基线构图契约（自动注入）

**模式层**（与风格无关 — 每个 enclosed 场景经 `buildShotPrompt`）：

编译后的可执行提示词固定按 `风格 → 主体 → 动作 → 场景 → 目的 → 细节`
排序。前五项先回答“画什么、为何画”，模式契约、构图、材质、输出与禁止项统一收进
末尾细节；不得把长契约放在主体之前，也不得重复复述同一字段。enclosed 的输出语义是
“纯白底生成源图，后处理为透明 PNG”，调用脚本不可再追加会覆盖构图的居中白底包装。

- **完整形状** — 肢体/手/臂不被画框截断或从画外伸入。渲染完整人物，或无角色由 prop/动作承载 beat。
- **有意作者轮廓** — 无不透明矩形、硬裁边界、
  或暴露隐藏资产画布的共享垂直/水平终止线。
- **作者硬终止有效** — 须声明语义所有者，几何须与资产裁切区分。
- **一个主锚点，至多一个次要焦点** — 抽象质量、
  hierarchy、relation、negative space 组织注意力，
  不引入第二完整背景。

无 bridge 字段的旧 storyboard 保留保守居中封闭簇 prompt。新项目应启用 `directing_plan.shot_bridge`
并从 `references/shot-bridge.md` 声明抽象构图语法。

**主题层**（风格专属 — 来自 `visual_system.asset_generation.enclosed`）：

| 字段 | 职责 | 示例 |
| --- | --- | --- |
| `edge_language` | 此批准 look 中边缘应如何 | 剪纸模切 / 干笔水墨 / editorial 细线 |
| `material_language` | 各件材质一致 | 一种纸语言 / 一种水墨 / 克制 editorial |

不要把「die-cut paper」放进模式基线 — 那仅属于剪纸主题。水墨与 editorial 包注入自己的 edge/material 行。

为何拆分：Bridge 选*舞台几何*；boundary behavior 决定可见轮廓如何终止；主题决定材质感受（纸/墨/线）。截断肢体仍是通用模式失败。质量门禁含 `prompt_silhouette_contract_missing`、`prompt_truncated_limb` 与 `shot_bridge_*` 族。

## 模式选择

用户未指定 mode 时**一律默认 `enclosed`**。只有用户明确说“full-image/整页/满幅场景/电影式
环境主导”，或已经批准的 storyboard 明确采用 full-image 配方时，才可使用 `full-image`。
题材类型、风格推荐、地点故事或模型自己的审美判断都不能越过这个默认值。

## 导出映射

```text
full-image -> Codex image-gen jobs -> HyperFrames image clip + camera motion
enclosed   -> native micro-scene assets -> HyperFrames layered DOM + simple keyframes
```

两路在 composition 前汇合。HyperFrames 仍是唯一 timing 与渲染后端。
