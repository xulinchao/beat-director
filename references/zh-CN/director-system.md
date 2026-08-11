# 导演系统

## 精简节（写分镜时只读这一段）

观点、哲理、知识解释或递进论证先按 `copy-analysis.md` 做一次不落盘的
文案预检。它只澄清修辞职责、观众认知差值、表达策略、可视命题和母题边界；
不增加 Schema 字段，也不决定层数。预检结论再进入下面三问。

**分层目的：** 微场景、道具（人/物）、字卡 **各自动画** — 一层一演员，一层一 `motion`。

**最小充分原则：** 分层是动画能力，不是对象配额。每帧先确定一个主视觉锚点，默认 0–1 个有职责的道具；只有文案明确形成对比、因果或转化时才加入第二个。抽象概念交给 cards，具体动作和具体物件仍保留在 scene/props。

**统一人设：** 单一讲述者先声明项目级 `character_id`、参考表和固定外观锚点；跨 Beat 继承身份，不继承上一幕环境与普通道具。没有文案授权，不用门、房间、出口、墙替代所有抽象缺席。

**场景 = Beat = 一幕**（可跨多句 SRT）。一幕 = 一块舞台 + 一条时间轴；幕间 `transition_in` 切场。

每个 Beat 只答三问：

1. 这一幕让观众懂什么？（`intent` / `visual_event`）
2. 按 cue 时间戳，谁先谁后、各怎么动？（`scene` + `props[]` / `cards[]` 的 Beat 内 `start`、`motion`）
3. 下一幕接着演还是换场？（`continuity` + `transition_in`）

编排：start 错开 = 串行；start 相近 = 并行；层间切换 = 剪辑切/叠化（motion），不是 PPT 换页。

Beat 的 `start/end` 使用全片绝对时间；支持层的 `start` 使用 Beat 内相对时间：
`layer.start = cue.start - beat.start`。`scene` 从 Beat 内 0 秒开始，没有层级 `start`。

**需生成且独立动画的图像演员 = 各自 enclosed PNG**（微场景 + 每个 prop；
cards/effects 不在此规则内）。`visual_job`、`unit_plan`、shot bridge、能量带 —
第一次 review 后、最终批准前再展开；改完必须重新 review。

---

Occam 核心：`SRT → 令人满意的图像`。图像正确后，下游组装/渲染视为黑盒。

```text
Beat → 三问 → 初审 → visual_job → unit_plan → continuity → thin bridge
→ 最终 review → approve 当前哈希 → assets → 图像验收
```

图像计划错误时，不得用层事后编造故事。

## 决策顺序（出图前展开）

1. **陈述观众理解的变化**（`intent`）与一个可观察的 `visual_event`。
2. **静音/去文案测试：** 若去掉字幕与轨道卡片，单帧（或按时间排列的单帧序列）是否仍能大致传达该任务？若否，先改写 proposition，再谈风格。
3. **命名 `director.visual_job`**（compare、classify、process、conflict 等）。
4. **选择 `director.unit_plan`** — 唯一决定生成多少图像单元的分叉：
   - `integrated` — 意义在一张同时存在的静帧中成立（关系、对决、图示）。
   - `sequential` — 意义需按时间分阶段呈现（逐个点名角色）。在写 prompt 之前冻结单元数量与角色。
5. **声明与上一 Beat 的连续性**（`director.continuity` + 简短备注）：`carry` | `transform` | `new` | `none`。
   连续性首先继承人物身份、画面语法和论证状态；不默认继承上一幕的道具、场所或背景。
   只有当前 Beat 的动作仍直接作用于同一物件时，才使用 `carry` / `transform`。
6. **桥接**任务到抽象 `scene.composition` 与边界（`references/shot-bridge.md`）。桥接仅负责资产内空间语法与反重复 — 不负责 unit_plan、舞台 `layout` 或题材内容。
7. **选定一个主视觉锚点**（integrated 集群，或 sequential 中当前入场的单元）。每帧至多一个次要焦点。
8. **层放最后补：** 若字/道具/特效 **参与** 理解，写入演绎顺序（与图同级）；若 **不参与**（纯装饰），才省略。不要先堆层再编命题。
9. **能量**（`energy_direction` + `energy_band`）在图像计划确定之后（`references/energy-system.md`）。
10. 景别、构图、镜头、切镜理由。enclosed 静息姿态靠近 `layout x:0,y:0`；用遮挡清出卡片空间，而非永久 layout 偏移。
11. 标记 Hero Beat；为每个 Hero 补全 `shot_spec`。
12. 描述最终静帧（`sequential` 时描述所有单元落位后的终态）。

不要先建层再编理由。不要先选卡片动效再定能量。不要因主题皮肤好看就选构图。

不要复活已归档的语义层 Schema
（`visual_argument` / `visual_logic` / `layer_plan` / `realization` /
`scene_then_overlay`）。仅供研究：`docs/semantic-layer-experiment.zh-CN.md`。

## Unit Plan（合 / 分）

判据 = **意义如何在时间中发生**，而非「谁看起来更抢眼」。

| 选择 | 时机 | 图像后果 |
| --- | --- | --- |
| `integrated` | 单张静帧已能承载关系 | 一张 `micro_scene` PNG（群组在图内排好左/中/右等） |
| `sequential` | 观众须按 cue 依次遇见各单元 | **多张 enclosed PNG**（常写进 `props[]`，各 `start` 写为 cue 相对 Beat 起点的秒数）；或少见地拆多 Beat |

自检：删掉时间轴，只留一帧 — 意义还在吗？是 → `integrated`。否 →
**多 PNG + Beat 内 cue 偏移写入 `start`**（多数用 `props[]`，不必发明新 Schema）。

`sequential` 与「同幕多个 `props[]`」在出图侧等价：**每张图一条资产**。默认关系图仍用 `integrated` 微场景。

## Continuity（连续性）

第一个 Beat 之后的每一拍都应回答：下一幕需要继承什么意义，而不是上一舞台留下了什么物件？

- `carry` — 身份/论证关系继续，且当前句仍需要同一主体或物件；不是“背景继续摆着”
- `transform` — 当前句直接作用于上一幕的同一主体或物件，并出现一处可见状态变化
- `new` — 有意重置（话题/情绪断裂）
- `none` — 冷开场，或当前句明确要求完全换场

若人物身份和论证关系仍然清楚，多数 Beat 为 `new` 并不会造成断裂；真正需要避免的是
把同一扇门、同一房间、同一套背景或同一道具仅作为“连续性胶水”反复留在画面里。

### 场景隔离与元素生命周期

在临时文案预检中为每个 Beat 记录：

```text
identity_carry: 允许继承的人物身份/画面语法
active_elements: 当前句动作真正需要的主体与物件
retired_elements: 本幕结束后退出的物件/场所
forbidden_inference: 文案没有授权的道具、地点和隐喻
```

默认 `retired_elements` 包含上一幕的道具和场所。一个物件跨 Beat 携带必须同时满足：

1. 当前口播明确点名，或当前动作不可替代地作用于它；
2. `continuity_note` 写清“同一物件发生了什么变化”；
3. 它不是仅用于填充留白的背景母题。

不满足任一项，就换场或删掉该物件。人物身份可以继续，场景和道具不能凭惯性继续。

## Proposition 质量

用可见因果替换主观形容词。将「高级、震撼、唯美、史诗」转化为光线、镜头、尺度、位置、运动、色彩、质感与时长。

优先具体主题物件，而非遥远 stock 隐喻，除非刻意使用 `metaphor_brief`（`references/metaphor-method.md`）。

## 开场

第一帧须已包含有意义的视觉信息。短内容应在两三秒内出现新视觉事件。仅当第一 Beat 内含分阶段内部变化时，才允许较长的首 Beat。

## Hero Beat

少量令人难忘的帧：

- 开场图像
- 核心揭示
- 最强论证或情绪转折
- 终帧

每个 Hero Beat 须补全：

- Subject（主体）
- Subject motion（主体运动）
- Scene（场景）
- Spatial framing（空间构图）
- Camera（镜头）

## Focus Transition（焦点过渡）

使用：

- `none`
- `reveal`
- `disappear`
- `switch`
- `alternate`

描述焦点如何变化：切、摇、移焦、遮挡、光揭示或交棒。

## 节奏

- 避免连续三个相同景别。
- 避免连续三个近乎相同的时长。
- 保护强视觉或强动作；不要过度切碎。
- 运动后以静止形成对比。
- 限制转场词汇表。

## Overlays（点缀）

卡片、字幕、标签与 HUD 是叠加层。它们打磨记忆与收束；**不是**骨架。

- 默认：Scene 建立 → 可选卡片在轨道上写下需记住的结构。
- `occlusion_strategy: "takeover"` — 引用/收束独占画面；场景几乎退场（全片 ≤2 次）。
- 同锚点错开 mini-card — 接力堆叠，前项软化。
- `scene.type: "board"` — 无场景图；板面**即**镜头（≤ 全片 1/3 Beat）。

若 Beat 只有卡片在场时才成立，则 proposition 或 unit_plan 有误 — 先修图像计划。

## 图像验收（庆祝渲染之前）

对每个生成的主图（及每个 sequential 单元）：

1. 是否服务本 Beat 的 `visual_job` 与 `visual_event`？
2. `integrated` 结构无字幕可读吗？`sequential` 顺序与口播一致吗？
3. 需要时，与上一 Beat 的连续性仍可辨认吗？
4. 已批准的风格锚点是否完整（非新美学孤岛）？

未通过 → 同一已批准方案可重新生成资产；若修改 `beats.json`，必须重新生成
中文 review 并由用户批准新哈希，再生成资产。不要仅在 HyperFrames 里「修理解」。
