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

- `props[]`：**每条一张 enclosed PNG**（角色 cutout、物体、箭头、标记）。不得含文字。常出镜角色可跨 Beat 复用同一资产。按 cue 依次出场 → 多项 `props[]`，各 `start` 写为对应 cue 相对 Beat 起点的秒数。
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
