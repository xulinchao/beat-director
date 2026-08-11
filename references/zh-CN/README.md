# BeatDirector 参考文档（简体中文）

`references/zh-CN/` 是 `references/` 英文知识库的平行中文版。文件名与英文版一致；JSON 字段名、枚举值、路径与代码标识符保持英文。

## 目录

| 文件 | 简介 |
| --- | --- |
| [copy-analysis.md](./copy-analysis.md) | 文案论证、观众认知差值、表达策略与可视命题预检 |
| [rhythm.md](./rhythm.md) | 从 SRT 划分 Dramatic Beat 的节奏与时长规则 |
| [director-system.md](./director-system.md) | Occam 导演脊柱：proposition、unit_plan、continuity 与验收顺序 |
| [visual-system.md](./visual-system.md) | Preset、token 与组件皮肤的项目级视觉系统 |
| [style-recommendation.md](./style-recommendation.md) | 题材中立的风格分析与 `visual_system` 推荐流程 |
| [semantic-directing.md](./semantic-directing.md) | 整段口播的语义单元、视觉载体、静帧优先与卡片决策 |
| [schema.md](./schema.md) | `beats.json` Schema 1.1 完整字段契约 |
| [shot-bridge.md](./shot-bridge.md) | `visual_job` 与 `scene.composition` 的薄桥接与构图语法 |
| [energy-system.md](./energy-system.md) | 六向动能（`energy_direction` + `energy_band`）与 motion 映射 |
| [energy-rhythm.md](./energy-rhythm.md) | 全片能量节奏：消化窗口、重量预算与黄金静帧 |
| [motion-system.md](./motion-system.md) | 五阶段动效契约与 HyperFrames/GSAP 编译规则 |
| [metaphor-method.md](./metaphor-method.md) | 可演隐喻五步 brief、门禁与静音自检 |
| [scene-layers.md](./scene-layers.md) | enclosed 场景层、支持层选型硬门禁与舞台防漂移 |
| [cards.md](./cards.md) | 卡片类型、文案、遮挡、动效表与验收清单 |
| [visual-modes.md](./visual-modes.md) | `full-image` / `enclosed`、整页插画的非裁切白边，以及真透明、墨迹重心验收 |
| [theme-contract.md](./theme-contract.md) | 图片、背景、卡片、文字与道具共享的主题色彩职责 |
| [attention-relay.md](./attention-relay.md) | 幕内唯一主运动焦点、静态次焦点与确定性交棒规则 |
| [number-recipes.md](./number-recipes.md) | 数值增长、单位错时、百分比进度与后续数字 Recipe 边界 |
| [list-recipes.md](./list-recipes.md) | 集合列表与逐步列表的选择、逐项强调和弱化规则 |
| [contrast-recipes.md](./contrast-recipes.md) | A/B 顺序接棒、左右或上下分区与结论落定规则 |
| [semantic-recipes.md](./semantic-recipes.md) | 流程、因果、聚合、分散、筛选、层级、转折、金句与问题 Recipe |
| [visual-audit.md](./visual-audit.md) | 稳定帧、关键词/转场前后帧、独立审核包与增量缓存 |
| [box-recipes.md](./box-recipes.md) | BOX 分阶段包装 recipe 目录（如 `slam-stack`） |
| [recipe-intake.md](./recipe-intake.md) | 从 Shotcraft Gallery 纳入新 recipe 的反漂移协议 |
| [external-knowledge-intake.md](./external-knowledge-intake.md) | 外部案例、验证器、可选工作流与极少数 Core 纳入的总门禁 |
| [codex-imagegen-integration.md](./codex-imagegen-integration.md) | Codex `image-gen` 作为 full-image 资产后端的工作流 |
| [advanced-rhythm.md](./advanced-rhythm.md) | 高级节奏法则：预期、时间预算与叙事经济 |

## 阅读顺序建议

**默认先读根目录 `SKILL.md`。** 首次创建或纠正 `beats.json` 时，再读
`schema.md` 的顶层与 Beat 骨架；其他文档仅在对应阶段卡住时打开：

| 阶段 | 读 |
|------|-----|
| 观点/哲理/解释型文案 | `copy-analysis.md` |
| 分幕 + 三问 | `director-system.md`（精简节） |
| 填字段 | `schema.md` |
| 层编排 | `scene-layers.md`（选型硬门禁）、`cards.md`、`metaphor-method.md` |
| 出图 | `visual-modes.md`（真透明与墨迹重心）、`shot-bridge.md` |

进阶（非默认）：`energy-system.md`、`motion-system.md`、`box-recipes.md` 等见上表目录。

旧版长链（勿作默认路径）：

```text
rhythm → director-system → schema → shot-bridge → energy-system → …
```

英文原版见 `references/` 根目录。
