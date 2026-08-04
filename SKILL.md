---
name: beat-director
description: >-
  当用户提供口播 SRT/音频并要求制作 beats.json 分镜、生成 full-image/enclosed 资产，
  或用 HyperFrames/GSAP 合成视频时使用。按 Beat 分幕和幕内分层编排，经过中文审核、
  用户明确批准、生成后图片验收再出片；不把生成式视频当主动画，不做 PPT 翻页。
---

# BeatDirector

## 核心契约

`storyboard/beats.json` 是唯一真源。保持以下门控顺序：

```text
SRT/音频 → beats.json → 中文 review → 用户明确批准当前哈希
→ assets → 人眼验图 → build → validate → validate:visual → render
```

不要代用户批准。批准只授权当前 storyboard 哈希生成资产，不代表图片验收；修改 `beats.json` 后必须重新 review 并取得新批准。

每帧只有一个主视觉锚点，最多一个次要焦点。微场景、独立道具和卡片各自成层、共享同一 Beat 时间轴；卡片表达结构，不充当逐句字幕。字幕默认保留为外部 SRT。

## 执行流程

```powershell
node scripts/create-workspace.mjs <名> --srt <srt> --audio <音频>
cd workspaces/<名>
npm install
```

| 阶段 | 命令/动作 | 停止条件 |
|---|---|---|
| 初稿 | 编辑 `storyboard/beats.json` | Schema 1.1 骨架与“三问”完整 |
| 中文审核 | `npm run review` | 用户尚未明确批准时停止生成 |
| 出图前展开 | 补 `visual_job`、`unit_plan`、continuity、composition、能量带，再次 review | 审核仍有阻塞项时停止 |
| 批准 | 用户明确授权后运行 `npm run approve` | 不得替用户作决定 |
| 资产 | `npm run assets:plan` → `npm run assets` | 每张主图和 sequential 单元未验收时停止 build |
| 合成 | `npm run build` → `npm run validate` → `npm run validate:visual` | 先看稳定帧、关键词和转场 contact sheet |
| 出片 | `npm run render` | 视觉问题未修复时停止 |

不要手改派生的 prompts、jobs、manifest、HTML、snapshot 或 report；修改 canonical storyboard 后重新生成。

## 写分镜只先答三问

1. 这一幕让观众懂什么？写 `intent` 和一个可观察的 `visual_event`。
2. 谁先谁后、各怎么动？按 cue 写 `scene`、`props[]`、`cards[]` 的时间与 motion。
3. 下一幕延续、变化还是换场？写 `director.continuity` 和 `transition_in`。

第一轮不要填满导演字段。初审通过后、最终批准前再展开：

```text
visual_job → unit_plan → continuity → scene.composition → energy → shot details
```

Beat 的 `start/end` 使用绝对 SRT 时间；支持层 `start` 使用 Beat 内相对时间：`cue.start - beat.start`。`scene` 从 Beat 内零秒开始。

默认主镜头不超过 6 秒。一个 Beat 只完成一个小意思；需要按口播逐个遇见的图像单元使用多张 enclosed PNG 和错开的层时间，不把它们焊成一张无法独立动画的图。

## 按需读取中文参考

索引：`references/zh-CN/README.md`。只读当前阶段需要的文件：

| 任务 | 读取 |
|---|---|
| 新建/纠正字段 | `schema.md` |
| 分幕、三问、连续性 | `director-system.md`；卡住时再读 `rhythm.md` |
| 风格与主题 | `style-recommendation.md`、`theme-contract.md` |
| 图层、卡片、遮挡 | `scene-layers.md`、`cards.md`、`attention-relay.md` |
| full-image / enclosed 与出图 | `visual-modes.md`、`shot-bridge.md`、`codex-imagegen-integration.md` |
| 数字、列表、对比或其他语义动画 | 对应 `*-recipes.md`；不要先扫完整目录 |
| 合成后审片 | `visual-audit.md` |
| 修改核心代码 | `recipe-intake.md` 与相关工程参考；完成后运行 `npm.cmd run check:all` |

普通视频制作不要求运行仓库开发检查；`npm.cmd run check:all` 仅用于核心代码修改、提交前和发布验收。

## 禁止

- 代用户 `approve`，或用旧批准继续生成已修改 storyboard。
- 未明确要求就烧录字幕，或把 `cards` 当逐行字幕。
- 未指定就套固定画风、上一期外观、Remotion 模板或手绘/ZINE 样式。
- 一句 SRT 换一张完整背景，做成 PPT 翻页。
- 第一版填满 composition 或全部 `visual_job` 细则。
- 把绝对 cue 时间直接写进支持层 `start`。
- 用生成式视频替代确定性 GSAP 主时间轴。
- 用渲染补丁掩盖错误的图像计划、遗漏图层或未验收资产。
