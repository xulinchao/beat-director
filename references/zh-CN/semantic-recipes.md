# 语义关系 Recipe

本套件用现有 `cards[]`、`card.variant`、`director.visual_job` 和主题 token 表达九类跨风格关系，不增加 Schema 1.1 字段。显式 `variant` 始终优先；只有语义足够安全时才从 `visual_job` 或 `card.type` 推导。

当前状态：九类第一版均已注册、编译并通过 9 Beat 合成验收；它们是跨风格关系语法，不是固定美术模板。后续只根据真实生产案例修正布局与节奏。

共同纪律：容器先建立，关系随后出现，文字按口播顺序进入；每次只有一个主要运动焦点，已讲项目弱化，结论最后落定。所有颜色只消费 `surface / ink / border / accent` 等主题角色。

| 语义 | Recipe ID / variant | 建议卡片 | 最小结构 | 视觉语法 |
|---|---|---|---|---|
| 流程 | `process-flow` | `list` | 2–6 条步骤 | 节点逐项进入，路径逐段连接，当前节点高亮 |
| 因果 | `cause-effect` | `concept` | 2–4 条，第一条为原因 | 原因 → 连接触发 → 结果响应 |
| 聚合 | `converge-center` | `concept` | 2–6 个来源 + title 结论 | 来源错时汇入中心，中心最后落定 |
| 分散 | `diverge-branches` | `concept` | title 源 + 2–5 个方向 | 中心先建立，路径向外展开，分支逐项出现 |
| 筛选 | `filter-pass` | `list` | 2–6 条，最后一条为保留结果 | 输入 → 筛选门 → 淘汰弱化 → 结果通过 |
| 层级 | `hierarchy-expand` | `list` | title 父级 + 2–5 个子级 | 外层先建立，子级逐层展开并保持归属 |
| 转折 | `turn-reframe` | `concept` | 恰好两条观点 | 原观点成立 → 暂停/让位 → 新观点反向进入 |
| 金句 | `quote-emphasis` | `quote` | 1–3 个短语 | 短语分段进入，强调线最后建立，保留阅读时间 |
| 问题 | `question-hold` | `question` | title 或 1–3 行问题 | 舞台让位，问题容器与文字进入，终帧保持未解决状态 |

## 推导边界

- `visual_job: process` + `type: list` 可安全推导 `process-flow`。
- `visual_job: cause_effect` 可安全推导 `cause-effect`。
- `visual_job: accumulate` 可安全推导 `converge-center`。
- `visual_job: question` 或 `type: question` 可安全推导 `question-hold`。
- 分散、筛选、层级、转折和金句存在较强导演取舍，默认要求显式 variant，避免把普通列表或引用误判成关系动画。

## 不适用

- 只是并列信息：普通 card 或 `list-sequence`，不要冒充流程/因果。
- 只是 A/B 比较：`contrast-sequence`，不要用转折代替对比。
- 只有一个元素却声明聚合/分散/层级：结构不成立，应阻塞。
- 金句超过三段或单段过长：先压缩文案，不靠缩小字号塞入。
- 问号图标不能替代真实问题文案。

## 验收

`validate:visual` 应为所有 `.card-line` 生成关键词前后帧，并在稳定帧检查文字边界。流程/因果/转折必须确认后项未提前；聚合/分散/筛选/层级检查关系方向和最终结构；金句与问题检查阅读停留与主视图让位。

编译器与关键词审核共享同一份按 `beat.text` 推导的时间表，因此修改口播顺序后会同步改变元素出现时间；找不到原短语时才退回能量带的确定性节拍。相同 storyboard 再次审片会直接命中 Beat 缓存，不启动 Chromium。
