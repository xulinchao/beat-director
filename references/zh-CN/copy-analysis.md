# 文案解析：从论证到可视命题

本步骤发生在编写 `beats.json` 之前，只是导演的临时推理草稿。它不增加
Schema 字段、不生成第二份真源，也不绑定 scene / props / cards 的数量。

目的：先证明“这段话在论证中做什么”，再决定“观众应看到什么”。不要从
口播名词直接跳到道具、场景或长期母题。

## 六步预检

### 1. 还原逻辑单元

SRT cue 只提供文字和时间，不等于分镜。先按完整主张和话语连接词整理相邻
cue：`但/然而`、`因为/所以`、`不是/而是`、`更重要`、`最后` 等连接的是
论证关系，不是自动切镜指令。

连接词本身不能单独承担 Beat。原因、限定和递进引导语应与它们实际修饰的
主张一起理解；最终是否拆 Beat，再由认知变化和时长决定。

### 2. 标记修辞职责

为每个逻辑单元选择一个主要职责：

- `setup`：建立前提或语境
- `claim`：提出主张
- `objection`：提出观众可能的质疑
- `evidence`：给出事实、例子或证明
- `cause`：解释原因或结果
- `contrast`：并置两个相反判断
- `escalation`：在同一方向上加深
- `reframe`：重新解释已经出现的信息
- `instruction`：要求一个行动
- `payoff`：揭示、回扣或收束

角色描述的是句子在全文中的工作，不是画面类型。不要看到 `contrast` 就机械
生成左右分屏，也不要看到 `claim` 就自动生成金句卡。

### 3. 写观众认知差值

用两句话完成：

```text
before：观众在这一单元之前相信、期待或感觉什么？
after：这一单元结束后，观众必须改为理解、期待或感觉什么？
```

若 before 与 after 没有实质差异，它通常是上一 Beat 的语气延续、证明材料
或消化停顿，不应为了多一张图而发明新命题。

### 4. 选择表达策略

先选信息载体，再构图：

| 文案载荷 | 优先策略 | 常见错误 |
| --- | --- | --- |
| 可直接表演的人物动作或物体变化 | `literal_action` | 再加一个解释性隐喻 |
| 金句、定义、命名概念 | `text_statement` | 用猜谜符号替代准确文字 |
| 列表、对比、规则、递进关系 | `card_structure` | 把各项焊进一张复杂插画 |
| 流程、层级、因果系统 | `diagram_relation` | 用静态气氛图冒充关系 |
| 无直接可见动作的抽象关系 | `visual_metaphor` | 从一个名词随意联想道具 |
| 只需让上一变化沉淀 | `emotional_hold` | 强行换场或新增母题 |
| 一个动作需要准确文字辅助 | `hybrid` | 让图和卡重复说同一句话 |

只有 `visual_metaphor` 需要继续读取 `metaphor-method.md` 并通过五步动作链与
静音自检。抽象内容不等于必须隐喻化。

### 5. 压成一个可视命题

借鉴单幅编辑构图的压缩原则，每个 Beat 只保留一个 imageable relation：

```text
主体 + 物理动作/状态变化 + 必要对象 + 可见结果
```

可视命题不写画风、景别、镜头运动、版式或装饰。若一句话需要三个并列动作
才能成立，先判断它是 `card_structure` / `diagram_relation`，还是应按时间做
`sequential`，不要先堆进一张 scene。

### 6. 做连续性与回报保护

- 身份连续不等于场景、道具和构图连续。
- 每个被 carry 的人物、地点、道具或符号，都必须在当前逻辑单元中有职责。
- 临时隐喻默认不 carry；长期母题必须声明“引入 → 变化 → 回收”的生命周期。
- 不得提前表演后文才宣布的关键动作或揭示。未来台词中的 payoff 不能被前镜
  预支。
- 若终局是否定或消解某物，终帧不能继续依赖该物证明开放。

#### 建筑性容器母题单独拦截

“没有人会来 / 没有回应 / 被困住 / 自我设限”等句子不自动等于门、门洞、窗、房间、牢笼
或走廊。先问原文是否真的包含该物体或可观察的进出动作；若没有，`forbidden inference`
默认加入这些建筑/容器隐喻，并优先改用人物动作、状态变化或中文卡片。门只有在原文明确
授权时才可进入 `scene` 或 `continuity`，且必须声明生命周期；没有“引入 → 变化 → 回收”
就不能跨 Beat 携带。

## 草稿模板

在脑内、临时笔记或对话审核中使用；不要复制进 `beats.json`：

```text
source span:
literal claim:
rhetorical role:
relation to previous:
audience before:
audience after:
payload type:
representation strategy:
visual proposition:
required elements:
identity_carry:
active_elements:
retired_elements:
forbidden inference:
motif state:
```

`forbidden inference` 写当前文案没有授权、但模型很容易擅自补出的物件、动作或
场所。它不是通用负面 prompt；只保护本单元的语义边界。

## 映射到现有分镜字段

预检通过后只把结论映射到现有正式字段：

| 预检结论 | 正式落点 |
| --- | --- |
| audience after | `intent` |
| visual proposition 中的可观察变化 | `visual_event` |
| rhetorical role | `director.narrative_role` |
| 观众学到/感到的具体内容 | `director.information_role` |
| 表达策略与时间发生方式 | `director.unit_plan`、scene / props / cards 选型 |
| motif state 与必要 carry | `director.continuity` + `continuity_note`；默认只继承身份/语义，普通物件写入 `retired_elements` |

然后丢弃草稿。`visual_job`、composition、energy、镜头规格仍按导演系统的原有
顺序在初审后展开。

## 五个反向检查

1. **名词优先：** 是否因为文案出现一个名词，就把它变成了长期道具？
2. **动作矛盾：** 画面动作是否改变了原文含义，例如“承担”被画成“丢下”？
3. **回报预支：** 后文的起身、打开、揭示、消失是否已在前镜发生？
4. **策略错配：** 本该准确阅读的定义、列表或对比是否被画成猜谜插画？
5. **母题污染：** 当前画面是否只因上一镜出现过某物，就继续保留它？
6. **建筑偷换：** 是否把抽象缺席、孤独、限制或出口偷换成门/窗/房间/牢笼等现成寓言？

任一答案为“是”，先修文案解析或表达策略，不进入 Shot Bridge。
