---
name: beat-director
description: >-
  当用户提供口播 SRT/音频并要求制作 beats.json 分镜、默认生成 enclosed 资产（仅用户明确要求时使用 full-image），
  或用 HyperFrames/GSAP 合成视频时使用。按 Beat 分幕和幕内分层编排，经过中文审核、
  用户明确批准、生成后图片验收再出片；不把生成式视频当主动画，不做 PPT 翻页。
---

# BeatDirector

## 核心契约

新项目的真源是 `storyboard/project.json` 加有序的 `storyboard/beats/*.json`；
`storyboard/beats.json` 是确定性编译出的兼容文件。旧工作区可继续以单个
`storyboard/beats.json` 为真源。保持以下门控顺序：

```text
SRT/音频 → 项目清单 + Beat 源文件 → 编译 beats.json → 中文 review → 用户明确批准当前哈希
→ assets → 人眼验图 → build → validate → validate:visual → render
```

不要代用户批准。批准只授权当前 storyboard 哈希生成资产，不代表图片验收；修改任一项目清单或 Beat 源文件后必须重新 review 并取得新批准。

每帧只有一个主视觉锚点，最多一个次要焦点。微场景、独立道具、动态文字和卡片各自成层、共享同一 Beat 时间轴；卡片是停读/检查的容器，不充当逐句字幕。字幕默认保留为外部 SRT。

连续性默认继承人物身份、笔触/材质和论证状态，不继承上一幕的道具、地点或背景排列。
分层设计继续保留；“分层”不等于“每层都要长期存在”。

### 减法规则（默认路径）

分镜只展开会改变画面或时间的字段。`visual_job`、`unit_plan`、`composition` 和 energy 不是填表任务，只有在它们改变叙事目的、层级顺序或动作节奏时才补充。

- 每帧先定一个主视觉锚点；默认 0–1 个道具。文案明确要求对比、因果或转化时，可增加第二个有职责的道具；其余删掉或交给 cards。
- 不把“门、房间、出口、墙”当抽象缺席的默认答案。文案点名的道路、石头、植物、书等可以出现一次，但必须在后续转化、退出或被新的动作取代。
- 同一讲述者项目先声明一个项目级 `character_id` 与角色参考表，再生成场景；跨 Beat 固定脸型、发型、服装、身材比例、线条和色板，不能只写“同一个人”。
- 文字层只承载概念、列表、规则、对比和结论；具体可观察动作与具体隐喻仍由 scene/props 表达。

## 执行流程

```powershell
node scripts/create-workspace.mjs <名> --srt <srt> --audio <音频>
cd workspaces/<名>
npm install
```

| 阶段 | 命令/动作 | 停止条件 |
|---|---|---|
| 初稿 | 编辑 `storyboard/project.json` 与 `storyboard/beats/*.json` | Schema 1.1 骨架与“三问”完整 |
| 中文审核 | `npm run review` | 用户尚未明确批准时停止生成 |
| 出图前展开 | 补 `visual_job`、`unit_plan`、continuity、composition、能量带，再次 review | 审核仍有阻塞项时停止 |
| 批准 | 用户明确授权后运行 `npm run approve` | 不得替用户作决定 |
| 资产 | `npm run assets:plan` → `npm run assets` | 每张主图和 sequential 单元未验收时停止 build |
| 合成 | `npm run build` → `npm run validate` → `npm run validate:visual` | 先看稳定帧、关键词和转场 contact sheet |
| 出片 | `npm run render` | 视觉问题未修复时停止 |

不要手改派生的 `beats.json`、prompts、jobs、manifest、HTML、snapshot 或 report；修改真源 storyboard 后重新生成。

## 写分镜前先审文案

先读 `references/zh-CN/semantic-directing.md`：先对整段口播做语义/修辞预检，再选择全屏、整合微场景、动态文字或阅读面。SRT 保持精确时钟；不要按每一条 SRT 的字面意思机械切图。

遇到观点、哲理、知识解释、递进论证或抽象口播，先按
`references/zh-CN/copy-analysis.md` 做一次不落盘的文案预检：

1. 按完整主张和论证连接词整理 cue，不按字幕行机械切图。
2. 写清修辞职责，以及观众从 before 到 after 的认知变化。
3. 在动作、准确文字、结构卡、图示、隐喻、停顿之间先选表达策略。
4. 将当前单元压成一个可视关系，并列出文案未授权的 `forbidden inference`。
5. 检查临时道具是否被错误 carry，以及后文 payoff 是否被提前表演。
6. 为本 Beat 写出 `identity_carry`、`active_elements`、`retired_elements`；默认清空上一幕的普通道具和场所。

预检不是新 Schema 或审批产物。只把结论映射到现有 `intent`、
`visual_event`、叙事/信息职责、`unit_plan` 与 continuity，再进入三问。

## 写分镜只先答三问

1. 这一幕让观众懂什么？写 `intent` 和一个可观察的 `visual_event`。
2. 谁先谁后、各怎么动？按 cue 写 `scene`、`props[]`、`cards[]` 的时间与 motion。
3. 下一幕继承的是身份/意义还是同一物件？只有当前动作仍直接作用于同一物件时才写 `carry` / `transform`，否则写 `new` 或 `none`，并在 `transition_in` 中换场。

第一轮不要填满导演字段。初审通过后、最终批准前再展开：

```text
visual_job → unit_plan → continuity → scene.composition → energy → shot details
```

Beat 的 `start/end` 使用绝对 SRT 时间；支持层 `start` 使用 Beat 内相对时间：`cue.start - beat.start`。`scene` 从 Beat 内零秒开始。

默认主镜头不超过 6 秒。一个 Beat 只完成一个小意思；需要按口播逐个遇见的图像单元使用多张 enclosed PNG 和错开的层时间，不把它们焊成一张无法独立动画的图。

## 反默认母题：不要把抽象缺席画成“门”

“门 / 门洞 / 门框 / 窗 / 走廊 / 房间 / 牢笼”属于高风险的建筑性容器母题。它们很容易把
“没有人会来”“没有外部回应”“自我设限”等抽象判断偷换成固定寓言，造成整条视频的视觉
疲劳。除非原文明确出现该物体，或文案确实描述了一个可观察的进出动作，否则不得把它们
作为 scene、长期 props 或连续性身份；也不得因为上一镜使用过它们就 carry 到下一镜。

抽象口播的默认优先级是：

1. 先用人物的真实动作、姿态或物体状态变化（`literal_action`）；
2. 需要准确理解的判断、定义、名单、对比和递进，用中文 `cards[]` / `diagram_relation`；
3. 只有无法直接表演且经过静音自检仍然可读时，才使用一次性的 `visual_metaphor`。

每个 Beat 在临时文案预检中必须写 `motif state` 和 `forbidden inference`。若没有原文授权，
默认把“门、窗、框、房间、牢笼、走廊、钥匙、出口”等建筑/容器隐喻列入禁止推断。长期母题
必须同时写明“引入 → 变化 → 回收”生命周期；没有生命周期就不允许进入 `continuity`。

审查时执行母题预算：默认零个长期符号母题；整条视频最多一个非字面母题，且不得在连续
两个以上 Beat 中仅作为背景重复出现。发现同一门/框/房间在多个 Beat 里重复，先回到文案解析
改成动作或卡片，不得靠换颜色、换角度或加门的动画继续保留。

## 根因门禁（先锁选型与验图，再用舞台）

成片「突兀 / 偏上 / 放大顶穿」多数不是渲坏了，而是分镜选型或资产几何错了。按下面顺序修，禁止用永久 `layout` 偏置或放大动画掩盖。

### 1. 支持层：概念用卡，不猜谜

| 口播要观众记住什么 | 用什么 | 禁止 |
|---|---|---|
| 命名概念、名单、规则、对比数字、定义 | `cards[]`（中文可见文案） | 无字符号 prop 冒充「自律 / 现代创作者 / 深层逻辑」 |
| 具体可指认物体/角色入场（真道具） | `props[]` enclosed PNG | 与口播名词对不上的装饰物 |
| 主图已说清 | 无支持层 | 为热闹填 `props[]` |

文字表达不是“每句字幕烧进图里”这一种选择：短判断/金句可直接用 `cards[]` 的 quote/statement
动效；名单、规则、对比、递进用 list/contrast/semantic card recipe；当文字本身就是镜头主角
时使用 `scene.type: "board"`。不要为准确文案再造一个猜谜道具。

静音自检：关掉口播只看图，若仍不知该层在说什么 → 改卡或重画进主场景，不要加箭头/侧槽硬解释。细则：`scene-layers.md`、`metaphor-method.md`、`cards.md`。

### 2. 资产：真透明 + 墨迹重心

enclosed 验收不只看 alpha 外框：

- 抠图后必须是**真透明底**，不得把奶油/宣纸实底当「透明」。
- opaque-bbox center-crop 后，**墨迹（非底色）重心**须接近画布中心；墨团贴角/贴顶 → 拒收并重出或重裁。
- 正方形画布居中 ≠ 主体看起来居中；奶油底填满方块会骗过 alpha 门禁。

细则：`visual-modes.md` Enclosed 资产管线。

### 3. 舞台与运动：先居中，少补偿

- 无侧卡/无真道具槽时：场景默认 `layout` 光学居中（`x:0`，仅在头顶余量不足时用小幅正 `y` 下移）。
- 需要给卡腾位：用遮挡策略（`callout` / `split_stage` / `deemphasize_scene` 等），不要长期 `layout.x` 空挂。
- prop 入场默认 `fade`，不要默认 `fade_scale`；顶边余量不足时禁止 `slow_push_in` / 入场放大。
- 改图计划优先于改渲染。

细则：`scene-layers.md` 舞台防漂移、`motion-system.md`。

### 4. 构图：enclosed 场景必须完整收在画布内

本项目的手绘 enclosed 默认是**一张完整、可读的微场景**，不是由半截人物、散落道具和背景线拼出的舞台。每个按语义拆分后的完整句子 / Beat，先生成一张只承载当前意思的场景；不要机械地把一条任意 SRT 行当成一张图。

| 画面意图 | 选型 | 构图与验收 |
| --- | --- | --- |
| 当前 Beat 的人物、动作和少量环境线索要读成一幅手绘场景 | 一个 integrated `enclosed` `micro_scene` | 只画当前句真正需要的人和道具；主体群约占插画区 55–72%，未填充白色围绕主体保留。默认中景/广角；仅情绪反应允许完整的中近景。 |
| 角色 / 道具必须按口播分别出现，或文字结构需要独立阅读 | `enclosed` + 独立 `props[]` / `cards[]` | 每个 PNG 仍须是完整闭合轮廓；文字概念交给中文 card，不能以散落符号 prop 代替。 |

enclosed 安全边界是硬门禁：

- 人、手、脚、道具、建筑边、树枝、雨线、运动线以及任何不透明或半透明绘制痕迹，距资产画布四边都必须至少 **8%**；绝不能触边、越界、由画外伸入或被画布截断。
- 主体要占住自己的插画区；留白围绕动作和关系呼吸，不是把很小的人物放在空白中心。生成源图可用纯白底，但抠图后未填充区必须成为真透明。
- 只保留当前 Beat 必需的少量环境线索。不要用地平线、矩形底板、装饰边框、投影或长直分割线把白纸切碎。
- 每条可见轮廓都必须属于主体或局部环境，并在安全边界内完整结束或自然消散；禁止多条无关线在同一条水平/垂直线上突然截断。
- 验收同时检查 alpha 外框和墨迹/非底色边界；任一边距小于 8% 即拒收重出或重裁。不得用 `layout`、放大/缩小、`cover`、推镜或遮罩来掩盖越界。

`scene.composition.negative_space` 只负责资产内部空间语法；若最终舞台确实要给卡片腾侧边，必须由 card、prop 或遮挡策略实际消费。不要从 `composition.balance` 推导最终舞台位置。细则：`shot-bridge.md`、`visual-modes.md`。

## 按需读取中文参考

索引：`references/zh-CN/README.md`。只读当前阶段需要的文件：

| 任务 | 读取 |
|---|---|
| 观点/哲理/解释型文案解析 | `copy-analysis.md`；先做论证、认知差值与表达策略预检 |
| 新建/纠正字段 | `schema.md` |
| 分幕、三问、连续性 | `director-system.md`；卡住时再读 `rhythm.md` |
| 风格与主题 | `style-recommendation.md`、`theme-contract.md` |
| 图层、卡片、遮挡 | `scene-layers.md`（支持层选型 + 舞台防漂移）、`cards.md`、`attention-relay.md` |
| 隐喻是否可读 | `metaphor-method.md`（静音自检） |
| full-image / enclosed 与出图 | `visual-modes.md`（真透明与墨迹重心）、`shot-bridge.md`、`codex-imagegen-integration.md` |
| 数字、列表、对比或其他语义动画 | 对应 `*-recipes.md`；不要先扫完整目录 |
| 合成后审片 | `visual-audit.md` |
| 修改核心代码 | `recipe-intake.md` 与相关工程参考；完成后运行 `npm.cmd run check:all` |

普通视频制作不要求运行仓库开发检查；`npm.cmd run check:all` 仅用于核心代码修改、提交前和发布验收。

## 禁止

- 代用户 `approve`，或用旧批准继续生成已修改 storyboard。
- 未明确要求就烧录字幕，或把 `cards` 当逐行字幕。
- 用无字符号 prop 承担「记住概念 / 名单 / 规则」；此类必须用中文卡。
- 把奶油实底 PNG 当 enclosed 合格资产，或用永久 `layout` / 放大动画掩盖偏上、贴顶、猜谜道具。
- 未指定就套固定画风、上一期外观、Remotion 模板或手绘/ZINE 样式。
- 一句 SRT 换一张完整背景，做成 PPT 翻页。
- 第一版填满 composition 或全部 `visual_job` 细则。
- 把绝对 cue 时间直接写进支持层 `start`。
- 用生成式视频替代确定性 GSAP 主时间轴。
- 用渲染补丁掩盖错误的图像计划、遗漏图层或未验收资产。

## 动效库优先于再设计

创建新镜头或 `cards[]` 时，优先从动效库选择已有 Recipe，不要直接重新设计一个新的 `fade/reveal`。动效库不改 Schema 1.1，在 card 现有的 `variant` 字段中使用 `motion:<recipe-id>`，例如 `motion:typewriter-reveal`。

使用顺序：

1. 根据卡片类型、`visual_job`、能量带查找 `recommendMotionRecipe()`。
2. 只有动效有实际意图（入场、突出、连续、过程）时，才执行 `applyMotionRecipe(card, recipeId)`。
3. 查看 Recipe 的 `avoid_when` 与 `restraint`；同一 Beat 不要叠加多个强调效果。
4. 在中文审核中显示动效名称；`validate` 不允许不存在的动效名称。

完整目录与动效时序示例请读 `references/zh-CN/motion-library.md`。只有动效库不覆盖意图时才定义新 Recipe，并按文档、注册表、测试的顺序接入。
