# 场景层

enclosed 构图视频使用此模型。

```text
BG (global only)
  Scene (one play / one beat stage)
    micro_scene — optional enclosed PNG (context or integrated relationship)
    props[] — each item one enclosed PNG (cast, objects, symbols; reusable across beats)
    cards[] — text packaging when structure must be remembered
    effects[] — optional emphasis
Subtitle track (optional; default external editing app)
```

一句话：

```text
Scene = stage; layers = same timeline (scene PNG + prop PNGs + cards); each independently generated image actor = its own PNG.
```

## 留白单动作配方（可选）

当项目希望靠近“一个角色、一个动作、少量必要符号”的手绘故事页构图时，给
`visual_system.asset_generation.recipe_id` 设为
`handdrawn-layered-enclosed`。这是构图配方，不是画风切换：仍然使用
`enclosed`，也不改变 `scene / props / cards / caption` 的分层契约。

它只收紧三个地方：

1. `scene` 出图只表达一个可见动作；不补全房间、街道或完整风景，主体周围保留大块连续留白。
2. `props[]` 默认最多一个，并且必须是动作确实需要的物体/符号；概念、列表、规则、对比和结论改用 `cards[]`。
3. `caption`/`cards` 继续独立入场、强调和退出，画面不生成图内文字。

连续性另有一条硬规则：角色身份可以复用，但 scene 的环境和道具默认在 Beat 结束时
退出。下一幕只有在口播或动作再次需要时才重新出现；不要把同一门、房间、桌椅或其他
背景物当作连接镜头的胶水。

配方只影响提示词和质量检查，不会覆盖已有 `neutral-editorial`、`ink-paper-contemplative`
或其他主题，也不会把镜头切换成 `full-image`。

## 成员

| 成员 | 是 | 不是 |
| --- | --- | --- |
| BG | 一张 1440x1080 纸面：颜色 + 质感 | 讲故事或第二场景 |
| Scene | 时间与布局权威 | 单张完整 JPG |
| Micro-scene | 情境/关系主图：场所、合成关系、integrated 静帧 | 整张环境全景或塞满所有角色 |
| Props | **每条一项 enclosed PNG**：常出镜角色、物体、箭头、符号；`start` 写 Beat 内 cue 偏移 | 无图符号槽或第二套场景 |
| Text cards | 耐久结构包装：概念、定义、引用、对比、问题、列表、证据、原则、警告、收束或备注 | 逐行字幕 |
| Subtitle | 默认外部字幕层 | 必填 HyperFrames 文字 |

## 决策顺序

1. 三问 + `scene.type` + 层顺序/`start`（`start = cue.start - beat.start`）（`references/director-system.md` 精简节）。
2. 第一次 review 后、最终批准前再补：`visual_job`、`unit_plan`、continuity、shot bridge；修改后重跑 review。
3. 判断本幕需要哪些图片资产：微场景与哪些 `props[]`。cards/effects 通常不是 PNG。
4. 选最轻的层组合解决信息问题。默认无多余层。
5. 将层按 `start` 排在时间轴上；有卡片时选遮挡策略。
6. beat **无**微场景图且排版拥有镜头时，设 `scene.type: "board"`（仍在 `visual_mode: enclosed` 下）。
7. 每帧一个主锚点，至多一个次要焦点；按 cue 入场时主锚点随当前层切换。
8. 最终 review 并由用户批准当前哈希后出图；逐图验收通过再 build。
9. 验证去掉可选层后命题仍成立。

## 支持层规则

参与理解的层才加。不要因 schema 有 `props` 就填满 `props[]`。

- `props[]`：**每条一张 enclosed PNG**（角色 cutout、物体、箭头、标记）。不得含文字。常出镜角色可跨 Beat 复用同一资产；普通物件默认不跨 Beat 复用，除非当前动作仍直接作用于它。按 cue 依次出场 → 多项 `props[]`，各 `start` 写为对应 cue 相对 Beat 起点的秒数。
- `cards[]`：需记住结构的实心 HTML/CSS 文字包装。允许卡片族见 `references/cards.md`。应在微场景可读后入场，除非 beat 刻意用 `handoff_hide`、`deemphasize_scene` 或 `shift_scene`，否则不要遮住脸、手或主动作。
- `effects[]`：环境强调如 `glow` 或 `mist`。应让注意力更易读，不创造新主体。

## 支持层选择

按信息需求选支持层，不按习惯。

| 需求 | 优先 | 避免 |
| --- | --- | --- |
| 情绪需强调，如怀疑、惊讶、压力或犹豫 | 微场景表演 + 轻符号/特效，如大动画问号或脉冲 | 不改变意义的额外物体 props |
| 观众需记住概念、列表、对比、引用或规则 | 卡片或卡片堆 | 迫使猜测的纯符号 props |
| 观众需方向、因果或关系 | 箭头、连接器、高亮、时间线标记或局部 motion | 与关系无关的装饰物 |
| 观众仅需氛围 | 特效、色彩或微妙背景处理 | 成为第二锚点的 prop |
| 微场景已清楚传达 beat | 无支持层 | 为热闹加 props/cards |

### 选型硬门禁（根因）

「道具突然出现、不知道什么意思」几乎总是**用错了支持层**，不是排版问题。

1. **概念 / 名单 / 规则 / 定义 / 对比数字** → 必须 `cards[]`，可见中文。禁止仅靠无字 prop（卷轴≠自律，摄影机≠电影人，齿轮≠深层逻辑）。
2. **`job: memory`**（或 `serves: audience_takeaway` 且口播在命名）→ 同镜须有可读卡；仅符号 prop → review 视为阻塞，改卡或删层。
3. **真道具**仅当口播名词可指认具体物体/角色，且静音仍能认出「那是什么」时使用。
4. **静音自检**：关掉口播只看该层；若观众不能在约 1 秒内说出它在补哪一句意思 → 不合格。不要用侧槽、箭头或旁白脑补。
5. prop 入场默认 `fade`；不要默认 `fade_scale`。顶边余量不足时禁止对主图做 `slow_push_in` / 入场放大。

每个支持层可声明 `job`：

- `attention`
- `memory`
- `emotion`
- `relationship`
- `rhythm`
- `context`

无 job 的层在审核时应视为可疑。

每个支持层还应声明 `serves`：所支持的 A-roll 信息点。好值是简短语义目标，如 `primary_anchor`、`audience_takeaway`、`visible_beats.relationship`、`visible_beats.judgment`、`final_still`，或 beat 中的具体短语。`job` 说层执行什么观众操作，`serves` 说帮助 A-roll 哪一部分。

默认焦点顺序：

```text
micro-scene first -> light symbol/effect if needed -> card text last
```

每个 Beat 仍必须先回答“当前句需要什么”，再决定是否重建 micro-scene；不能因为上一幕
有某个物件就把它列入本幕的 active elements。

若去掉支持层后 beat 无主视觉想法，则支持层做得太多。若去掉后观众无变化，则删掉。

## 舞台区域

不要靠任意像素 nudge 放微场景。先选舞台区域，再在区域内居中主锚点。

| 拓扑 | 微场景区域 | 卡片区域 |
| --- | --- | --- |
| no card | 全画布中心 | none |
| card right | 画布左 58–64% | 右 30–34% |
| card left | 画布右 58–64% | 左 30–34% |
| split_stage | 每侧固定区域 | 对侧固定区域 |
| handoff_hide | 微场景可始居中，再 dim 或 hide | handoff 时卡可占中心 |

在其区域内，微场景应看起来居中且有意。留白属于构图计划，不是偶然 `x` 偏移。

启用 bridge 的项目，「居中」指在声明舞台内光学有意，
不是每个资产都必须成为对称中心徽章。
`scene.composition` 控制感知质量、hierarchy、空间关系、
flow、balance、depth、negative space，不规定场景内容。
其 boundary behavior 仍须防止隐藏资产矩形露出。见 `references/shot-bridge.md`。

## 舞台防漂移门禁

`composition.balance` / `negative_space` **不会**自动变成最终舞台坐标。enclosed 资产经 opaque-bbox center-crop 后通常几何居中；给下一动作腾位必须写舞台层字段。

| 规则 | 阻断/警告 |
| --- | --- |
| 每个 prop 必须显式 `layout` / `x` / `y` / `anchor` | 缺省 → 居中叠主图 → **阻断** |
| enclosed `layout.scale` | 无支撑层建议 ≤0.62；有 prop/侧卡 ≤0.58；硬上限 0.70 |
| 声明了方向性 `negative_space` | 必须有 prop 或侧卡消费，否则警告空声明 |
| `\|balance\|≥0.25` 且有 prop，layout 仍居中 | 警告：勿只改 balance |
| 侧卡 | 大主图时避免裸 `orbit`；优先 `shift_scene` / `split_stage` / `deemphasize_scene` |
| prop 出图体量 | 素材画布约 35–55%，不要 75–90% 第二主图 |
| 命名概念仅用无字 prop | **阻断**：改中文卡或重画进主场景 |
| 无侧卡/无真道具槽却长期 `\|layout.x\|` 或大 `layout.y` 空挂 | 警告：先居中；腾位用遮挡策略 |
| 奶油实底 / 墨迹贴顶贴角仍过 alpha 外框 | **拒收资产**：真透明 + 墨迹重心居中（见 `visual-modes.md`） |

机检见 `analyzeStoryboardQuality()`；中文 review 页眉有「舞台布局验收」段。

## 卡片遮挡

卡片可成为次要焦点，但不得意外遮住主动作。

使用以下策略之一：

- `orbit`：卡片在微场景周围留白处。
- `handoff_hide`：微场景退出或隐藏，卡片成为教学板。
- `deemphasize_scene`：微场景 fade 或软化，同时读卡。
- `shift_scene`：卡片入场前微场景 scale 或移开。
- `callout`：小标签指向微场景某部分。
- `split_stage`：一侧微场景，一侧卡片。

快照审核中若卡片遮住脸或手则失败，除非所选策略先 hide 或 deemphasize 微场景。
