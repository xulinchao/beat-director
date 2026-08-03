# video-skills-toolkit 外部生产案例

## 来源边界

- 仓库：<https://github.com/liangdabiao/video-skills-toolkit>
- 阅读版本：`aa6b0478ed356c06572d6b2e7ccae705f252b291`
- 许可证：MIT
- 关系：L0 外部案例；不是运行时、模板依赖或持续跟踪的知识上游

只提炼跨风格生产原则。没有复制 Remotion 组件、prompt、固定主题、
供应商流程或 TypeScript 场景数据。

## Intake 记录

| 观察 | BD 已有覆盖 | 本地缺口 | 层级/状态 |
| --- | --- | --- | --- |
| 支持元素应绑定语义 cue，而非句子序号或固定延迟 | Beat 绝对时间 + layer beat-local `start` | 创作期文本→cue 辅助定位尚无确定性工具 | L1 `parked`；不得变成 runtime 文本匹配或 Schema 字段 |
| 重要概念出现前后应成对抽帧，检查“之前不存在、之后已出现” | `validate:visual` 已按 layer start 后抽样碰撞 | 没有围绕首现边界的成对证据 | L1 `trial`：`first-appearance-audit` |
| 高清渲染前先看低清 proof | build/validate/render 已分离 | 是否需要第三种正式 acceptance 尚无数据 | L2 `parked`；先把 proof 当派生产物 |
| 复杂 UI/过程镜头先写状态表与内容表 | `visual_job`、review 与 shot bridge | 缺少按需派生的复杂场景 production spec | L1 `parked`；不得进入 `beats.json` |

## 本次试点：首现前后审计

观察到的生产失败：支持层提前泄露，或在 cue 后仍未真正出现。

选择 L1，因为现有 canonical 时间契约已经充分；缺的是验证证据，不是导演字段。

新增：

- 从已有 cards/props `start` 派生 pre/post 时间；
- `validate:visual` 输出成对 PNG 与 JSON；
- 自动断言 pre 不可见、post 可见。

明确不新增：

- Schema 字段；
- approval 类型；
- 文本锚点运行时；
- Remotion 或供应商依赖；
- HyperFrames timeline 行为；
- prompt 词汇和固定风格。

回退/删除：删除派生 planner 及 validator 调用即可；现有 storyboard、审批、
资产和渲染产物无需迁移。

## 明确拒绝

- 把字幕、`demoData.ts` 或 Remotion `SCENES` 改成 BeatDirector canonical source；
- 固定 Studio、纸片或手绘风成为默认视觉系统；
- “画面始终运动”、固定场景数量等模板规则进入导演核心；
- vendor 其 Remotion 模板或供应商脚本。

