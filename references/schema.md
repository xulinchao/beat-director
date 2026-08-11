# beats.json Schema 1.1

`storyboard/beats.json` is the only editable source of truth. Review Markdown, prompts, approval, manifests, HTML, snapshots, and MP4 files are derived.

## Project Shape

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

Do not silently default the canvas to 9:16. Require an explicit canvas and rationale.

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

Limit transition vocabulary to two or three types.

`shot_bridge` is optional for legacy Schema 1.1 projects. When enabled with
`require_explicit`, every non-board Beat must bridge one `director.visual_job`
to one abstract `scene.composition` plan. See `references/shot-bridge.md`.

Do **not** add these archived research fields to new Schema 1.1 projects:

- `directing_plan.visual_argument`
- `beat.visual_logic` / `layer_plan` / `realization`
- `prop.semantic_role` as a required contract
- `scene_then_overlay` gates

They are not part of the formal directing path. Archive:
`docs/semantic-layer-experiment.zh-CN.md`. Quality checks emit warnings if they
reappear outside a research workspace.

## Visual System

Store the resolved project snapshot, not only a preset ID:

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

Reusable presets are inputs. The resolved snapshot in `beats.json` is canonical.

`identity_anchors` belong to the content/style boundary, not the shot bridge.
They preserve project-specific identity while the bridge remains subject-free.
For enclosed assets, the palette compiler treats the project background color
as video-canvas paint; it must not be rendered into a smaller image rectangle.

`theme_id` is optional for legacy Schema 1.1 projects. New themed projects resolve the full theme pack into this snapshot; downstream build steps never depend on a mutable registry entry.

## Beat Shape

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

Require complete `shot_spec` for Hero Beats. Keep it optional for ordinary Beats.

Every Beat should declare kinetic energy on `director`:

- `energy_direction`: `slam` | `reveal` | `build` | `breathe` | `flow` | `contrast`
- `energy_band`: `high` | `medium` | `low`

See `references/energy-system.md`. These fields are part of the review hash surface once present.

Every non-board Beat on new projects should also declare the Occam director spine
(`references/director-system.md`):

- `unit_plan`: `integrated` | `sequential` — whether meaning holds in one still or needs staged units
- `continuity`: `carry` | `transform` | `new` | `none` — relation to the previous Beat
- `continuity_note`: optional short Chinese/English note when the link is not obvious

Default mentally to `integrated`; use `carry`/`transform` only when the current action still acts on
the same subject or object from the previous Beat. Character identity may persist, but props, places,
and background do not persist by default. Use `sequential` sparingly.
These fields are authoring contract first; quality may warn when absent on bridged projects.

### Shot Bridge

The bridge is thin. It keeps narrative purpose independent from abstract
composition grammar:

```text
director.visual_job
  ↕
scene.composition
  = mass / hierarchy / relation / flow / balance / depth
  + negative space / density / boundary / crop
```

Do not encode subjects, props, locations, theme names, camera motion, or
reference-image motifs in composition vocabulary.

- Narrative jobs, atomic dimensions, compatibility, and extension:
  `references/shot-bridge.md`.
- `authored-termination` requires
  `scene.composition.boundary.termination_owner`.
- `frame-continuous` is valid only in `full-image`.
- Board scenes do not declare scene composition parameters.
- Bridge fields are optional until `directing_plan.shot_bridge.enabled=true`.
- When the bridge is active, its composition fields are the only layout
  authority. Legacy `director.framing` and `shot_spec.spatial_framing` remain
  reviewable semantic notes but are not emitted as image-layout instructions.
- Canvas-level balance and side-specific negative space cannot occupy the same
  side. `flow.axis: "none"` requires `flow.polarity: "none"` and
  `flow.strength: 0`.

Optional staged packaging may use `boxes[]` with a `recipe` id such as `slam-stack`. Field contract and fallback expansion: `references/box-recipes.md`. Until the BOX compiler lands, expand recipes into ordinary `cards[]` + motion that match the recipe timing table.

An abstract Beat may also declare an optional `metaphor_brief` with `abstract_concept`, `physical_action`, `system_object`, `performer_role`, and `visible_result`.

## Modes

- `full-image`: `scene.type=full_frame`, `fit=cover` unless `allow_letterbox=true`.
- `enclosed`: `scene.type=micro_scene` (image required) or `board` (animation/text-led; `image_file` optional).
- `board`: no required scene image; cards/BOX own the stage. Cap at ≤1/3 of beats (`board_quota_exceeded`).
- Card occlusion includes `takeover` (scene yields; card centers). Cap at ≤2 takeover cards per film.

## Schema Version

- Every `beats.json` must declare `"schema_version": "1.1"`.
- Schema 1.0 is not readable. Convert any old file offline before opening it as a BeatDirector project.
- Hash the complete normalized model so visual, director, UI, and motion changes invalidate approval.
