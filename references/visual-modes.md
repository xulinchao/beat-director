# Visual Modes

Choose one project-level mode unless the user explicitly asks for mixed modes. Both modes are first-class outputs from the same beat timeline.

Core distinction:

```text
full-image = camera motion over a complete frame
enclosed = layer motion over a staged micro-scene
```

Use `enclosed` as the only standard mode name. Legacy `micro-scene` and `micro_scene` inputs may be read for compatibility, but new builders, validators, and exporters should normalize them before making decisions.

## Full-Image Mode

Use when the script needs cinematic scenes, places, environmental storytelling, emotional atmosphere, or fast one-image-per-beat production.

Structure:

```text
BG: hidden or fallback canvas
Scene: one full-frame image that covers the canvas
Props/Cards: optional overlays, used sparingly
Subtitle: external by default
Motion: camera movement such as slow push, pan, drift, or parallax-lite
```

Image target: 1440x1080 for 4:3 output, or the project canvas aspect. Source images may be larger and cropped with `cover`.

Rules:

- The image should be a complete readable shot: subject, space, atmosphere, and visual context are inside the frame.
- Use `fit: "cover"` by default; avoid letterboxing unless the user explicitly wants a framed/image-board look.
- HyperFrames should animate the virtual camera, not individual painted objects, unless layered assets are also provided.
- Cards and props are optional overlays; they should not fight the full-frame image.
- Full-image mode is best for quick finished videos and strong atmosphere, but less editable than enclosed mode.

## Enclosed Composition Mode

Use by default for commentary, philosophy, explainers, book-note narration, and videos that will later use props, symbols, text cards, and motion.

Structure:

```text
BG: visible stage, usually pure white in the smoke loop
Scene: timing authority
  micro_scene: one 1:1 main visual anchor
  props: optional visual explanation elements
  cards: optional concept/contrast/quote packaging
  effects: optional atmospheric or emphasis layer
Subtitle: external by default
Motion: object/layer movement such as fade, scale, float, or card reveal
```

Image target: 1024x1024 or larger square. Prefer transparent PNG. If the image model cannot produce alpha, generate on pure white background for removal, then run background removal.

Each independently generated image actor gets its own asset: one micro-scene
PNG and one PNG per prop. Cards/effects are normally DOM/component layers, not
PNG requirements. For cue-staged props, use beat-local
`start = cue.start - beat.start`.

### Enclosed asset pipeline (mandatory)

```text
generate square art
→ remove background to real alpha PNG (rembg or equivalent)
→ reject cream/paper solid fill mistaken for “transparent”
→ opaque-bounding-box center-crop back onto a 1:1 square
→ verify ink-mass center ≈ canvas center (not only alpha bbox)
→ update scene.collision_rect from the new alpha bbox
→ pass enclosed alpha gate (corners clear, enough transparent area, edges not opaque)
```

Hard rules:

- **Square canvas ≠ subject centered.** Removal only makes alpha; it does not re-center the subject.
- After removal, compute the opaque bounding box, place that cluster in the middle of a fresh 1:1 canvas with controlled negative space (subject typically ~48–68% of the square), and rewrite `collision_rect`.
- **Real alpha:** cream/paper/theme solid fill covering the square is not a valid enclosed asset. Solid fill makes the alpha bbox ≈ full canvas, so optical centering still leaves ink in the upper half — the asset root of “overall too high”.
- **Ink-mass center:** estimate on non-background pixels; must sit near canvas center. Ink hugging top/corners → reject; re-crop or regenerate. Do not hide with permanent `layout.y`.
- Do not ship a cutout that is bottom-heavy, side-biased, or hugging one edge while the opposite side is empty.
- Keep the file 1:1. Do not change aspect ratio to “fix” framing.

### Enclosed layout vs cards

- Default `layout` for an unopposed micro-scene: `anchor: "center"`, `x: 0`, `y: 0`.
- When a card needs room, keep the **initial** scene centered. Use occlusion motion (`shift_scene`, `split_stage`, `deemphasize_scene`, `handoff_hide`) so the scene moves or yields as the card enters.
- Do **not** use a permanent negative `layout.x` as the normal way to clear cards. Static bias makes the whole beat look off-center before the card appears.

Composition rules:

- One primary visual anchor and at most one secondary focus.
- The primary may be wide, directional, separated, or deliberately off-center
  when `scene.composition` records the stage geometry.
- Preserve enough transparent breathing room for authored contours to finish;
  do not enforce a mechanical equal margin when the declared spatial relation
  and boundary behavior explain the shape.
- For cutout-ready character assets, allow only two or three faint horizontal ink brush grounding marks under the feet. This gives the character visual weight without creating a full floor.
- Do not add circle backdrops, paper texture, vignette, frames, full floors, cast shadows, or scenic backgrounds to micro-scene cutouts.
- No full indoor/street/nature panorama.
- No dense second scene inside the micro-scene.
- Props and cards explain the narration; they do not become a second background.
- Hard terminations are allowed only when
  `boundary.behavior: "authored-termination"` declares their semantic owner.
  Reject unrelated contours terminating together on one shared x/y line.

### Baseline composition contract (auto-injected)

**Mode layer** (style-agnostic — every enclosed scene via `buildShotPrompt`):

- **Whole shapes only** — no limb / hand / arm truncated by the frame or entering from off-screen. Render the whole figure, or use no character and let the prop/action carry the beat.
- **Intentional authored contour** — no opaque rectangle, hard crop boundary,
  or shared vertical/horizontal termination that exposes the hidden asset
  canvas.
- **Authored hard terminations are valid** — their semantic owner must be
  declared and their geometry must distinguish them from an asset crop.
- **One primary anchor, at most one secondary focus** — abstract mass,
  hierarchy, relation, and negative-space parameters organize attention
  without introducing a second full background.

Legacy storyboards without bridge fields retain the conservative centered
closed-cluster prompt. New projects should enable `directing_plan.shot_bridge`
and declare the abstract composition grammar from `references/shot-bridge.md`.

**Theme layer** (style-specific — from `visual_system.asset_generation.enclosed`):

| Field | Job | Example |
| --- | --- | --- |
| `edge_language` | How edges should look in this approved look | cut-paper die-cut / dry-brush ink / editorial fine-line |
| `material_language` | Material consistency across pieces | one paper language / one ink-wash / restrained editorial |

Do **not** put "die-cut paper" into the mode baseline — that belongs only to cut-paper themes. Ink and editorial packs inject their own edge/material lines.

Why the split: Bridge chooses the *stage geometry*; boundary behavior decides
how visible contours terminate; theme decides how the material feels
(paper/ink/line). Truncated limbs remain a universal mode failure. Quality
gates include `prompt_silhouette_contract_missing`, `prompt_truncated_limb`,
and the `shot_bridge_*` family.

## Mode Selection

If the user does not specify a mode, **always default to `enclosed`**. Use `full-image` only when the
user explicitly says “full-image / full-page / full-bleed scene / cinematic environment-led”, or when
an already-approved storyboard explicitly selects a full-image recipe. Topic type, style recommendation,
place-based subject matter, or the model's own aesthetic judgment must not override this default.

## Export Mapping

```text
full-image -> Codex image-gen jobs -> HyperFrames image clip + camera motion
enclosed   -> native micro-scene assets -> HyperFrames layered DOM + simple keyframes
```

Both routes converge before composition. HyperFrames remains the single timing and render backend.
