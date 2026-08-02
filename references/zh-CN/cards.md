# 卡片系统

卡片不是装饰 — 也不是骨架。卡片是 HyperFrames 里老师在场景已承载理解变化后，在黑板上写下需记住结构的等价物（`references/director-system.md`）。

加卡前问：

```text
Does this sentence contain a structure the audience must remember?
```

若否，不要加卡。用微场景、prop、小 callout、特效或外部字幕。

## 何时用卡片

口播命名、对比、引用、列举或提问，且该结构应在句过后仍被记住时用卡。

好的卡片触发：

- 出现命名概念。
- 引入定义或规则。
- 对比两侧。
- 须保留引用或原文。
- 方法有步骤。
- 命名诊断标签或警告。
- 问题应让观众停顿。
- 结尾需要一种耐久余味。

避免卡片用于：

- 纯过渡短语。
- 微场景已可见的情绪形容词。
- 逐行字幕。
- 仅重复图像已解释的文字。
- 会造成超过一个次要焦点的额外关键词。

## 卡片类型

用能解释结构的最小类型。

| Type | 时机 | 形态 |
| --- | --- | --- |
| `concept` | 出现需记住的命名想法。 | 短标题 + 一句强短语。 |
| `definition` | beat 解释术语含义。 | 术语 + 简洁定义行。 |
| `quote` | 须保留原文、书评或格言。 | 实心引用卡，较大正文，平静入场。 |
| `contrast` | beat 说 X 对 Y、不是 X 而是 Y、真对假。 | 两行、两列或配对卡。 |
| `question` | beat 让观众判断或停顿。 | 问号能量，稀疏行。 |
| `list` | beat 给步骤、标准或序列。 | 无编号堆叠行或错开 mini-card。 |
| `evidence` | 具体例子支持论点。 | 标签 + 证据短语，次于微场景。 |
| `principle` | beat 命名可复用规则。 | 规则标题 + 一句。 |
| `warning` | beat 诊断陷阱、错误或危险。 | 强标签 + 短后果。 |
| `closing` | 结尾需记住的余味。 | 大静短语，极少标签。 |
| `note` | 仅当无更严类型可用时作回退。 | 小边注。 |

可见卡上不要用英文元标签如 `01 / doubt`、`concept` 或 `closing`。可见标签用中文或源语言，如 `概念`、`原文`、`分辨`、`自问`、`收束`。

## 卡片风格

卡片结构与视觉皮肤是不同决策。

- 卡片 **type** 回答「记住什么结构？」
- 卡片 **skin** 回答「包装什么材质？」须遵循已批准主题：
  - `visual_system.overlay_styles.family` 如 `cut-label`、`paper-slip`、`editorial-rail`
  - `visual_system.component_skin` 如 `editorial`、`paper`、`cinematic`
- 不要让旧默认卡皮覆盖 `style_anchor` 或已解析主题快照。
- **透明度/实心遵循已批准主题与舞台**，非全局禁令。有些 look 需要不透明纸；有些需要柔和或半透明包装。门禁是**在此 BG、此 taste 下可读**，不是「永远实心」或「永远不透明」。
- 可见标签保持中文（或源语言）。无英文元标签如 `concept` / `01 / doubt`。
- 卡片 motion 默认来自**卡片动效表**（`card_type` 选动作，`energy_band` 选数字）。见下文「Motion Patterns」与 `src/motion-system/card-motion-table.mjs`。

今日主题对齐皮肤：

| Theme family | 外观 |
| --- | --- |
| `cut-label` | **轨道卡**：四角模切纸；两层偏移衬纸；朱红标题 chip；方纸条；稀疏填充剪纸角章（猴 / 猪 / 沙僧 / 三藏 / 取经团）加细 L 轨与铜钱印。**仪式卡**（`takeover` / `quote` / `closing`）：矩形纸面 + 主题 `ceremonial_frame` 华丽边框（workspace 资产）。同卡不要叠章与满框。主题 token 须与场景色板共享（深蓝黑 / 米白 / 朱红 / 赭黄） |
| `paper-slip` | 安静纸笺配细墨线 |
| `editorial-rail` | 左结构轨；杂志感 |

主题包可覆盖 `base_preset` token 子集（`colors` / `shape` / `texture`），使卡包装与场景艺术共享一种材质语言。不要主题在 `visual_language.palette_discipline` 声明色板而 CSS 仍继承无关 preset（如剪纸片上的 editorial 绿）。

若包装须有重量感（三个独立术语依次 slam），优先 BOX recipe 如 `slam-stack`（`references/box-recipes.md`），或回退为独立短卡 / 错开 mini-card。每次落地前给 hold。

## 卡片文案规则

- 优先 1–3 可见行。**每行是一个横向记忆单元**（左 → 右，读完）。
- 卡片尺寸由内容驱动，不由 `type` 固定成同一块板：编译器按最长行与总字量判定
  `compact` / `regular` / `expanded`，短句应降低宽高与内边距，长句才扩展。
- `card.width` 只是作者下限；不得用固定大高度补偿字号，也不得让短句卡占满侧轨。
- **默认不要把一个想法折到第二行。** 折行迫使上下重读，显块，与卡动画打架。
- 窄轨一行太长：**加宽卡以适配**（编译器 auto-fit）或**缩短 / 拆成两个记忆行** — 绝不用 `overflow` 裁字，也不要软折一句。
- 遮挡是**舞台问题**，不是排版问题：保持单行，再用 `shift_scene` / `split_stage` / `deemphasize_scene` / `handoff_hide` 清场。
- 折行是**不可缩短原文引用**（`type: quote`）的最后手段。
- 概念卡应短到一秒内读完。
- 对比卡须示全对比，非仅一侧。
- list / contrast / evidence / warning **集合卡**不会自动加 ①②③ — 剪纸板上显廉价。用布局（标题 chip、配对键、间距）表达结构；仅当序号是刻意教学手段时设 `markers: true`。
- **引用 / 原文**（`type: quote`）：居中引文板 — 标题与行居中，每个 `lines[]` 单行 nowrap，自动加宽适配。不要短语中间软折（「耳目口鼻皆无」/「知识」）。收束卡共享居中板感受。
- 列表卡通常是**集合**：整卡壳入场，再**卡内排版**（标题 → 所有行作一组 → bar）。不要默认逐项内容 stagger。

## 结构专属处理

有些口播形状不是普通卡。抄文案前先定布局：

| 口播形状 | 触发 | 优先卡片计划 | Motion |
| --- | --- | --- | --- |
| 列举（集合） | 同级项记为一组（阵容、角色、借口） | 一张 list 卡；每项**单行**行；无自动 ①②③ | 默认**整卡**壳，再卡内组排版。**不是**每行单独。 |
| 引用 / 原文 | 书评句、格言、源文措辞 | `type: quote` 居中引文板；每个 `lines[]` 行一个想法；宽度适配 | 整卡壳 → 居中行作为一组升起。 |
| 列举（逐步） | 观众须先 A 再 B 再 C，或每项稍后展开 | 错开 mini-card **或** 一张卡显式 `motion.enter: "stagger_list"` | 仅 opt-in。永不当 `list` 的静默默认。 |
| 对比 | 「不是 X 而是 Y」「X 对 Y」 | 配对行或 A/B 卡；每侧一行 | 整卡 enter；终态两侧可见。 |
| 短对比 | 两侧都不超过约 8 个字 | 两条扁平色条纵向排列；第一条落地后第二条接力出现 | 同向滑入，保留短停顿；不用高大的双栏板。 |
| 左右对决 | 口播说左边…右边… / 一个说…一个说…且场景已是双舞台 | **两张** mini-card 在对向锚点，对齐各声部；双方落地后可选第三中心问题。**不要**把两声塞进单右轨堆 — 与口播几何打架。 | 每侧错开 `slap` / `reveal`；场景作对决舞台（`orbit` / 轻 `deemphasize`），非单 `split_stage` 轨。 |
| 步骤 / 序列 | 「首先，然后，最后」 | 有编号感 mini-card，无英文元标签 | 口播到时 reveal 每步 — 仅此时用 stagger。 |
| 定义 | 先命名术语再解释 | 术语 + 一条短单行解释 | 整卡 `reveal`。 |
| 警告 / 诊断 | 陷阱或失败模式 | 一张 warning 卡；短单行后果 | 坚实 `reveal` 或少见 `slap`。 |

三个耐久概念的列表不要仅按数量选布局。用匹配导演任务的最小形式：一组记一张堆叠卡，分阶段认知用独立 mini-card，对比用配对卡，微场景/符号已承载列表则无卡。

## 遮挡策略

除非 beat 刻意把注意力从微场景交棒，否则卡片不得遮住微场景脸、手或主动作。

每个有卡 beat 恰选一种策略：

| Strategy | 时机 | 行为 |
| --- | --- | --- |
| `orbit` | 默认。微场景仍是主演员。 | 卡片在微场景周围留白。 |
| `handoff_hide` | 卡片是主教学时刻。 | 卡片出现前微场景退出或隐藏，需要时可返回。 |
| `takeover` | 原文引用 / 收束须**独占舞台** — 非共享侧轨。 | 场景几乎退出（opacity ~8%，缩小）；卡片居中放大作主板。配额 ≤2/片。 |
| `deemphasize_scene` | 读卡时场景情绪仍须在场。 | 微场景 fade 到 35–65% 或轻 blur；卡成次要焦点。 |
| `shift_scene` | 场景太大但仍须可见。 | 卡入场时**动画**居中微场景移开（或缩小）；之后恢复。 |
| `callout` | 仅需小标签。 | 小卡或带引导线标签靠近相关物体。 |
| `split_stage` | 较长解释须同屏。 | 动画共享分割：场景让出空间，卡占教学轨。 |

### 舞台所有权（谁是主角）

每个有卡 beat 选一种注意力模式：

| 模式 | 时机 | 做法 |
| --- | --- | --- |
| 侧轨 | 场景仍是演员；卡是记忆辅助 | `orbit` / `shift_scene` / `split_stage` |
| 交棒 takeover | 原文引用或收束须全屏阅读 | `occlusion_strategy: "takeover"` + center anchor |
| 接力 relay | 观众须按 A → B → C 处理 | 多张 mini-card，**同锚点**，错开 `start`；编译器堆叠槽位并软化前项 |
| Board beat | 无微场景图；排版/BOX 即镜头 | `scene.type: "board"`（≤ 全片 1/3） |

接力规则：若导演任务是逐步认知，不要把三行同级放进一张卡。发出 N 张短卡同 `anchor`，`y` 不设（编译器 auto-stack），能量 band 的间隙 ≥ `cardMinGap`。

有卡时的布局规则：

- 场景 `layout.x/y` 保持居中静息（`0` / `0`，除非导演明确要固定偏移）。
- 卡片清场是 **motion handoff**，不是永久场景偏置。
- 优先右轨卡；**宽度 auto-fit 最长单行单元**（`1440×1080` 上常 280–480px），高于字幕安全底带。不要强迫窄轨导致裁切或中间折行。
- 侧轨卡把编译后的实际宽度交给遮挡动效；舞台按卡宽确定缩放与位移，保证主体与卡之间有明确沟槽，并保留画布安全边距。
- `left` / `right` 侧轨按画布安全区的外边缘对齐，不以百分比锚点居中。卡片随内容变窄时应向画布外侧收回，不得向主体漂移。

大卡卡住脸还叫 `orbit` 则避免。若 `orbit` 放不下，用 `shift_scene`、`deemphasize_scene` 或 `handoff_hide`。

## 焦点顺序

默认顺序：

```text
micro-scene establishes -> prop/effect clarifies -> card writes the remembered structure
```

卡片主导教学 beat：

```text
micro-scene establishes -> micro-scene dims/hides/shifts -> card becomes the board -> optional return to micro-scene
```

不要 prop、effect、card 同一瞬间入场。排队让观众知道看哪里。

## Motion Patterns

用 motion 让注意力可读，非装饰。

**卡片动效表是默认选择器**（`src/motion-system/card-motion-table.mjs`，由 hydrate 应用；显式 `card.motion.*` 始终优先）：

| 句子在干什么 | Card types | 默认 enter |
| --- | --- | --- |
| 命名 / 定义 / 警告 / 收束 / 引用 / 列表 / 对比 | 多数类型 | `reveal` — 整卡壳，再**卡内排版**作一组 |
| 提问 / 漂浮 | `question`, `note` | `fade` |
| 重判决 | 任意类型 `high` band + `slam`（或 `slam` + `warning`） | `slap` — 预算 ≤ 2–3/片 |
| 逐步认知（仅 opt-in） | 任意，经显式 `motion.enter` | `stagger_list` 或 `rise_lines` |

**整卡 ≠ 死文字。** 壳落地后，标题/行/bar 仍动画 — 行**一起**动（stagger 0）。壳先作空板出现，再排版填入（CSS 标题/行初 opacity 0）。

**不要默认列举为逐项内容 stagger 或自动 ①②③。** 集合列表作一张卡入场；结构来自标题 chip、配对键、间距。仅有意序号时设 `markers: true`。

`energy_band` 选数字（`CARD_BAND_TIMING`）：

| Band | enter_duration | line stagger（仅 opt-in） | hold_after landing |
| --- | --- | --- | --- |
| `low` | 0.55s | 0.42s | 0.8s |
| `medium` | 0.42s | 0.34s | 1.0s |
| `high` | 0.30s | 0.26s | **1.5s**（重击需双倍 rest） |

硬节奏规则（质量检查为 `card_gap_too_tight` / `card_landing_no_rest`）：

- **落地后 hold**：卡 settle 后 `hold_after` 秒内无竞争。
- **靠近 beat 末尾落地是 bug**：最后一张卡在其可见窗口关闭前须有 `hold_after` 可读静止。
- `bar`：卡落地后横线展开（整卡 enter 的卡内表达）。
- `settle`：slap 后微小 scale-down/回弹给重量感。

避免卡壳 bounce、elastic 或夸张 back-ease。好卡像被放置，不是被扔。（仅显式选该 enter 时 `stagger_list` 项可有 mild `back.out` settle。）

## 验收清单

- 卡存在是因为 beat 含需记住的结构。
- 所选类型是最小准确类型。
- 可见文案不是字幕重复。
- 除非 `handoff_hide`，卡在微场景可读后入场。
- 卡不遮脸、手或主动作。
- beat 仍有一个主锚点，至多一个次要焦点。
- 去掉卡微场景情绪仍可读；保留卡让想法更易记。
