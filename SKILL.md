---
name: beat-director
description: >-
  当用户提供口播 SRT/音频并要求制作 beats.json 分镜、生成 full-image/enclosed 资产，
  或用 HyperFrames/GSAP 合成视频时使用。按 Beat 分幕和幕内分层编排，经过中文审核、
  用户明确批准、生成后图片验收再出片；不把生成式视频当主动画，不做 PPT 翻页。
---

# BeatDirector

## 第一性原理

**分层，是为了让每个演员各自能动。**

| 演员 | 载体 | 为何单独一层 |
|------|------|----------------|
| 微场景 | `scene`（`micro_scene` PNG） | 情境/主图：切、淡、缩放、不动 |
| 人/物/符号 | `props[]` 每项一张 PNG | 猴、猪、箭头各自动画、各 `start` |
| 字/卡 | `cards[]` | 概念/对比等 **结构包装**（≠ 口播字幕） |
| 强调 | `effects[]` | 少用 |

若焊在一张图里，只能整图动 → 失去剪辑式演绎。动画走 **分层 + 确定性 GSAP**；即梦/gbro 仅可选垫片。

**字幕默认交给剪映**（SRT 外挂）。除非用户 **明确要求** 片内烧字幕，否则不要在 HyperFrames 里加字幕轨或把 `cards` 当逐行字幕。

**画风跟文案走。** 根据题材/语气/受众推荐 `visual_system`（见 `style-recommendation.md`），写入 `beats.json`。用户 **主动指定** 风格时锁定该选择；不要默认套上一期或固定剪纸风。

---

## 流水线（门控，勿跳）

```text
SRT/音频 → beats.json 初稿 → review/修订循环 → 用户明确 approve → assets → 人眼验图 → build → validate → validate:visual → render → MP4
```

```powershell
node scripts/create-workspace.mjs <名> --srt <srt> --audio <音频>
cd workspaces/<名>
npm install
```

| 步 | 命令 | 要点 |
|----|------|------|
| 写初稿 | 编辑 `storyboard/beats.json` | 先满足 Schema 骨架，再答下方「三问」 |
| 计划评审 | `npm run review` | 读中文评审与 `prompts.md`；每次改 `beats.json` 都重跑 |
| 出图前展开 | 编辑 `beats.json` → 再 `npm run review` | 补 `visual_job`、`unit_plan`、composition、能量带；以最后一版审核为准 |
| 审批生成 | `npm run approve` | **用户明确批准当前哈希**；这是生成许可，不是图片验收 |
| 资产计划 | `npm run assets:plan` | 检查当前批准方案会生成哪些资产 |
| 出图 | `npm run assets` | prompt 由 `buildShotPrompt()` 编译 |
| 图片验收 | 逐张主图 / sequential 单元 | 同一方案不合格可重生成；若改 `beats.json`，回到 review → approve |
| 组装 | `npm run build` → `validate` → `validate:visual` → `render` | 先看稳定帧接触表，再承担完整渲染成本 |

`beats.json` 是唯一真源。勿手改 `enclosed-jobs.json` 里的 prompt。批准后修改
`beats.json` 会使批准失效；不得靠旧 `approval.json` 继续生成或构建。

出图 prompt 必须短而有主次，固定按 `风格 → 主体 → 动作 → 场景 → 目的 → 细节`
排列；构图、材质、输出和禁止项归入末尾“细节”，不得在主体内容之前铺陈长契约。
同一信息只写一次。enclosed 统一写成“纯白底生成源图，后处理为透明 PNG”，执行脚本
不得再次追加居中、留白或白底提示，以免覆盖 `scene.composition`。单条超过 1400 字符
视为过长警告，应先删重复和低优先级描述，不得删主体动作或构图边界硬约束。
全局 `identity_anchors` 只用于验收已点名角色的一致性，不得把其中罗列的角色名原样
注入每个镜头；否则模型会把未出场角色误当主体。提示词必须明确“不添加未提及人物”。

---

## 场景 = Beat = 一幕

文案像小说 **分幕**。一幕讲完一个小意思，再切下一幕。

- **一幕可跨多句 SRT**（讲清「一层」即可一幕，不必一行 SRT 一 Beat）。
- **一幕 = 一块舞台 + 一条时间轴**：微场景、道具、卡都在这条轴上编排。
- **幕间**：`transition_in`（直切 / 淡入淡出按需）。
- **全片时间**：Beat 的 `start` / `end` 使用 SRT 的绝对时间。
- **幕内时间**：`props[]` / `cards[]` / `effects[]` 的 `start` 是 Beat 内相对秒数：
  `layer.start = cue.start - beat.start`。`scene` 从 Beat 的 0 秒开始，没有层级 `start`。
- `motion` 决定各层怎么动；层的 `start + duration` 不得超过 Beat `duration`。

**编排 = 导演排表：**

```text
串行：start 错开（先图后字、先猴后猪…）
并行：start 相近（同框）
切换：上一层退场、下一层进场 = 剪辑里的切或叠化（motion 预设），不是 PPT 换整页背景
```

**数量关系**：N 个场景 = N 个 Beat；第一幕之后通常有 N−1 次幕间交接。
N 由语义与节奏决定，不设固定目标。
默认任何主镜头不得超过 6 秒。先按语义边界拆 Beat；不得仅用缓慢推拉、漂移或呼吸动画掩盖长时间单画面停留。
复杂时可在 6 秒内一幕多图、多道具、多卡；超过上限则拆成新的主镜头。

默认 **enclosed**（白底舞台 + 抠图 PNG）。对比构图在 **出图时** 排好；舞台默认近中心。

---

## 写 `beats.json`：导演决定只答三问

首次新建或纠正 `beats.json` 时，先读 `references/zh-CN/schema.md` 的顶层与 Beat
骨架。三问只限制第一轮的**导演决定**，不是允许省略 Schema 必填字段。

最低结构检查：

- 顶层显式写 `schema_version: "1.1"`，并提供 `project_id`、`source`、`canvas`、
  `mode`、风格决定与 `beats[]`。
- 每个 Beat 写连续 `beat_id`、绝对 `start/end`、`duration`、`srt_indices`、
  原始 `text`、`intent`、`visual_event`、`scene` 和支持层数组。
- 资产生成前可先填项目相对的预期 `image_file` 路径；review 允许资产尚不存在。
- hydrate 会补运动、层数组、scene type、转场等运行时默认；**不会替你决定**
  `visual_job`、`unit_plan` 或 `scene.composition`。

第一轮按三问形成可评审初稿；计划通过后、最终批准前，再展开
`visual_job`、`unit_plan`、composition、能量带并重新 `npm run review`。

| # | 问题 | 写哪里 |
|---|------|--------|
| 1 | 这一幕让观众懂什么？ | `intent`、`visual_event` |
| 2 | 按 cue，谁先谁后、各怎么动？ | `scene` + `props[]` / `cards[]` 的 Beat 内 `start`、`motion` |
| 3 | 下一幕接着演还是换场？ | `director.continuity`、`transition_in` |

**资产规则：** 每个需要独立生成、独立动画的图像演员 = **一张 enclosed PNG**：
微场景一张、每个 prop 各一张并各自抠图。cards/effects 通常由 HTML/CSS/组件实现，
不要求 PNG；`board` 镜不要求场景图。常出镜角色可跨 Beat 复用 `image_file`。

**关系图：** 左猴右猪同框 → 一张 `integrated` 微场景。按 cue 依次点名 →
多个 `props[]`，各 `start` 写为对应 cue 相对本 Beat 起点的秒数。

---

## 渐进文档

索引：`references/zh-CN/README.md`

| 时机 | 读 |
|------|-----|
| 首次创建或纠正 `beats.json` | `schema.md` 的顶层与 Beat 骨架 |
| 从 SRT 分幕卡住 | `rhythm.md` |
| 画风选择卡住 | `style-recommendation.md` |
| 层与遮挡卡住 | `scene-layers.md`、`cards.md` |
| enclosed / full-image 选择卡住 | `visual-modes.md` |
| 出图前补构图 | `shot-bridge.md` |

默认 **不读** 12 步导演清单、能量节奏全文、recipe 目录。

---

## 禁止

- 代用户 `approve`
- 未要求就加片内字幕 / 把 `cards` 当逐行字幕（字幕 → 剪映）
- 未指定就套固定画风 / 沿用上一期外观（画风 → 跟当前文案）
- 一句 SRT 换一整张新背景（PPT）
- 第一版填满 composition / 14 visual_job
- 把全片绝对 cue 时间直接写进层的 Beat 内 `start`
- 把卡/道具当「点缀」而漏掉文案需要的层
- 用生成式视频替代 GSAP 时间轴当主路径
- 纯烧字幕当本分镜交付
