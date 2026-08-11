# Storyboard Schema 1.1

新工作区以 `storyboard/project.json` 和其有序引用的 `storyboard/beats/*.json` 为唯一可编辑真源：项目清单保存项目级字段与 Beat 顺序，每个 Beat 文件保存一个完整 Beat。`storyboard/beats.json` 是由 `npm run storyboard:sync`（以及每个非 status 管线命令）确定性编译的兼容文件，不能手改。旧工作区可继续使用单个 `storyboard/beats.json`。审核 Markdown、prompt、批准记录、manifest、HTML、快照与 MP4 均为派生物。

## Source-tree project manifest

```json
{
  "schema_version": "1.1",
  "project_id": "project-name",
  "source": { "srt_file": "storyboard/srt-input.srt", "audio_file": "audio.mp3", "audio_duration": 39.105 },
  "canvas": { "width": 1440, "height": 1080, "fps": 30 },
  "mode": "enclosed",
  "style_anchor": "Short semantic style name",
  "style_rationale": "Why it fits this content and production constraint",
  "style_tradeoffs": ["What improves", "What is deliberately reduced"],
  "directing_plan": {},
  "visual_system": {},
  "beat_files": [
    { "beat_id": "beat_001", "file": "beats/beat_001.json" }
  ]
}
```

`beat_files` 顺序就是画面、SRT 覆盖、审核和哈希顺序；同一项目不得同时在项目清单写 `beats`。合成后的完整模型仍以 Schema 1.1 校验并参与批准哈希，所以只改一个 Beat 也会使全片批准失效，但定向复审可以只从该 Beat、相邻 Beat 和项目级节奏开始。

## 项目结构

```json
{
  "schema_version": "1.1",
  "project_id": "project-name",
  "source": {
    "srt_file": "storyboard/srt-input.srt",
    "audio_file": "audio.mp3",
    "audio_duration": 39.105
  },
  "canvas": { "width": 1440, "height": 1080, "fps": 30 },
  "canvas_rationale": "Why this platform and aspect were selected",
  "mode": "enclosed",
  "style_anchor": "Short semantic style name",
  "style_rationale": "Why it fits this content and production constraint",
  "style_tradeoffs": ["What improves", "What is deliberately reduced"],
  "directing_plan": {},
  "visual_system": {},
  "beats": []
}
```

不要静默默认 9:16 画布。须明确 canvas 与 rationale。

## Directing Plan

```json
{
  "opening_strategy": "What is visible in frame one and what changes first",
  "hero_beat_ids": ["beat_003"],
  "transition_vocabulary": ["cut", "crossfade"],
  "pacing_rules": {
    "first_visual_change_max_seconds": 2
  },
  "shot_bridge": {
    "enabled": true,
    "require_explicit": true,
    "max_signature_share": 0.4,
    "max_consecutive_signature": 2,
    "max_dimension_share": 0.75,
    "max_centered_share": 0.4,
    "max_centered_run": 2,
    "max_center_emblem_share": 0.2,
    "max_center_emblem_run": 1,
    "max_emblem_like_share": 0.4,
    "max_emblem_like_run": 2
  },
  "final_frame": "The exact relationship left visible at the end"
}
```

转场词汇表限制在两到三种。

`shot_bridge` 对旧版 Schema 1.1 项目可选。启用且
`require_explicit` 时，每个非 board Beat 须将 `director.visual_job`
桥接到一个抽象 `scene.composition` 计划。见 `references/shot-bridge.md`。

**不要**向新 Schema 1.1 项目添加以下已归档研究字段：

- `directing_plan.visual_argument`
- `beat.visual_logic` / `layer_plan` / `realization`
- `prop.semantic_role` 作为必填契约
- `scene_then_overlay` 门禁

它们不属于正式导演路径。归档：
`docs/semantic-layer-experiment.zh-CN.md`。若在研究 workspace 外重现，质量检查会发出警告。

## Visual System

存储已解析的项目快照，而非仅 preset ID：

```json
{
  "preset_id": "editorial-minimal",
  "theme_id": "neutral-editorial",
  "rationale": "Why this system was approved",
  "taste_profile": {
    "design_read": "Calm, credible editorial explainer",
    "visual_variance": 4,
    "motion_intensity": 4,
    "information_density": 6
  },
  "consistency_anchors": [],
  "identity_anchors": [
    "Project-specific character, cultural, product, or object identity that must survive every composition"
  ],
  "tokens": {
    "colors": {},
    "typography": {},
    "spacing": {},
    "shape": {},
    "texture": {},
    "motion": {}
  },
  "component_skin": "editorial",
  "transition_vocabulary": ["crossfade", "push_left"],
  "composition_rules": [],
  "anti_patterns": [],
  "quality_rules": []
}
```

可复用 preset 是输入。`beats.json` 中的已解析快照为 canonical。

`identity_anchors` 属于内容/风格边界，不属于 shot bridge。
它们在 bridge 保持无题材的同时保留项目特定身份。
对 enclosed 资产，调色板编译器将项目背景色视为视频画布涂料；
不得渲染到更小的图像矩形内。

`theme_id` 对旧版 Schema 1.1 项目可选。新主题项目将完整主题包解析进此快照；下游 build 步骤从不依赖可变注册表项。

## Beat 结构

```json
{
  "beat_id": "beat_001",
  "srt_indices": [1, 2],
  "start": 0,
  "end": 4.2,
  "duration": 4.2,
  "text": "Exact mapped narration.",
  "intent": "What the audience must understand.",
  "visual_event": "One observable action or state change.",
  "director": {
    "shot_size": "medium_close",
    "framing": "subject on left third",
    "camera_movement": "slow_push_in",
    "shot_intent": "Why this shot serves the line",
    "narrative_role": "hook",
    "information_role": "setup",
    "visual_job": "reveal",
    "unit_plan": "integrated",
    "continuity": "carry",
    "continuity_note": "Same desk spine; only the marked object changes",
    "hero_moment": true,
    "focus_transition": "reveal",
    "energy_direction": "slam",
    "energy_band": "high",
    "shot_spec": {
      "subject": "identity and disambiguation",
      "subject_motion": "ordered actions and interactions",
      "scene": "setting, time, dynamics; overlays excluded",
      "spatial_framing": "shot, position, depth, camera height",
      "camera": "speed, lens, angle, focus, steadiness, movement"
    }
  },
  "visual_mode": "enclosed",
  "scene": {
    "type": "micro_scene",
    "description": "Human-readable primary scene",
    "image_file": "assets/scenes/beat_001.png",
    "image_source": "generated",
    "prompt": "Scene-specific instruction",
    "fit": "contain",
    "composition": {
      "mass_count": "dual",
      "hierarchy": "primary-secondary",
      "spatial_relation": "nested",
      "flow": {
        "axis": "depth",
        "polarity": "divergent",
        "strength": 0.7
      },
      "balance": { "x": 0, "y": 0 },
      "depth": "layered",
      "negative_space": {
        "region": "around",
        "ratio": 0.25
      },
      "density": 0.5,
      "boundary": {
        "behavior": "closed"
      },
      "crop": "whole",
      "rationale": "Why the spatial parameters serve the visual job."
    }
  },
  "layout": { "anchor": "center", "scale": 0.55, "x": 0, "y": 0 },
  "props": [],
  "text_layers": [],
  "cards": [],
  "effects": [],
  "caption": { "enabled": false },
  "motion": {
    "mode": "layer",
    "enter": "fade_scale",
    "hold": "near_still",
    "exit": "none",
    "intensity": 0.12,
    "phases": {
      "enter": {},
      "hold": {},
      "emphasis": {},
      "exit": {},
      "handoff": {}
    }
  },
  "transition_in": { "type": "none", "duration": 0 }
}
```

### Text layers and reading surfaces

`text_layers[]` 用于镜头事件中的短句强调或主文案，而不是卡片：

```json
{
  "id": "no-one-comes",
  "role": "emphasis",
  "text": "没人来",
  "anchor": "top",
  "start": 0.7,
  "duration": 1.1,
  "motion": { "enter": "slap", "exit": "fade" }
}
```

可用 role 是 `emphasis` 和 `hero`。文字层必须声明舞台锚点；它可独立运动，整合生成的场景仍可静止。`cards[]` 只用于需要停下来阅读或检查的引用、定义、列表、对比、警告和证据。非 `takeover` 卡必须显式写 `anchor`，不会再默认落到右侧栏。

Hero Beat 须完整 `shot_spec`。普通 Beat 可省略。

每个 Beat 应在 `director` 上声明动能能量：

- `energy_direction`：`slam` | `reveal` | `build` | `breathe` | `flow` | `contrast`
- `energy_band`：`high` | `medium` | `low`

见 `references/energy-system.md`。字段存在后纳入审核 hash 面。

新项目每个非 board Beat 还应声明 Occam 导演脊柱
（`references/director-system.md`）：

- `unit_plan`：`integrated` | `sequential` — 意义在单帧成立或需分阶段单元
- `continuity`：`carry` | `transform` | `new` | `none` — 与上一 Beat 的关系
- `continuity_note`：链接不明显时的可选简短中/英备注

心理上默认 `integrated`，但 `carry`/`transform` 只用于当前动作仍作用于上一幕同一主体或物件的情况。
人物身份可以连续；道具、地点和背景默认不连续。谨慎使用 `sequential`。
这些字段首先是创作契约；启用 bridge 的项目在缺失时质量可能警告。

### Shot Bridge

桥接很薄。它将叙事目的与抽象构图语法分离：

```text
director.visual_job
  ↕
scene.composition
  = mass / hierarchy / relation / flow / balance / depth
  + negative space / density / boundary / crop
```

不要在构图词汇中编码主体、道具、地点、主题名、镜头运动或参考图母题。

- 叙事任务、原子维度、兼容性与扩展：
  `references/shot-bridge.md`。
- `authored-termination` 需要
  `scene.composition.boundary.termination_owner`。
- `frame-continuous` 仅在 `full-image` 有效。
- Board 场景不声明 scene composition 参数。
- 在 `directing_plan.shot_bridge.enabled=true` 之前，bridge 字段可选。
- bridge 激活时，其 composition 字段是唯一的布局
  权威。旧版 `director.framing` 与 `shot_spec.spatial_framing` 仍为
  可审核的语义备注，但不作为图像布局指令发出。
- 画布级 balance 与单侧 negative space 不能占同侧。
  `flow.axis: "none"` 需要 `flow.polarity: "none"` 且
  `flow.strength: 0`。

可选分阶段包装可使用 `boxes[]` 及 `recipe` id（如 `slam-stack`）。字段契约与回退展开：`references/box-recipes.md`。BOX 编译器落地前，将 recipe 展开为符合 timing 表的普通 `cards[]` + motion。

抽象 Beat 也可选声明 `metaphor_brief`，含 `abstract_concept`、`physical_action`、`system_object`、`performer_role`、`visible_result`。

## Modes

- `full-image`：`scene.type=full_frame`，默认 `fit=cover`，除非 `allow_letterbox=true`。
- `enclosed`：`scene.type=micro_scene`（需图像）或 `board`（动画/文字主导；`image_file` 可选）。
- `board`：不要求场景图；cards/BOX 拥有舞台。上限 ≤ 全片 1/3 Beat（`board_quota_exceeded`）。
- 卡片遮挡含 `takeover`（场景让位；卡片居中）。全片 ≤2 张 takeover 卡片。

## Schema Version

- 每个 `beats.json` 须声明 `"schema_version": "1.1"`。
- 不可读 Schema 1.0。打开为 BeatDirector 项目前须离线转换旧文件。
- 对完整规范化模型做 hash，使视觉、导演、UI 与 motion 变更使批准失效。
