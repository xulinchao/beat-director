# BeatDirector Repository Guidelines

> **人类阅读**：工作流见根目录 `SKILL.md`；中文参考见 `references/zh-CN/README.md`。  
> 本文档是 **Agent 执行契约**（英文便于与代码/Schema 对齐）；**不替代** Skill 正文。

## Product Contract

Preserve the gated pipeline:

```text
SRT/audio -> project manifest + beat sources -> compiled beats.json -> Chinese review -> explicit approval -> assets -> image acceptance -> HyperFrames -> validation/render
```

For source-tree workspaces, `storyboard/project.json` plus its ordered `storyboard/beats/*.json` files are canonical. `storyboard/beats.json` is their deterministic compatibility compilation. Legacy flat workspaces may keep `storyboard/beats.json` as their canonical source. Reviews, prompts, approval records, manifests, HTML, snapshots, and MP4 files are derived artifacts.

Every frame has one primary visual anchor and at most one secondary focus. Project rules override generic advice to add decorative elements.

Before the three director questions, argumentative or abstract copy needs a
scratch copy preflight (`references/zh-CN/copy-analysis.md`): rhetorical role,
audience before→after, representation strategy, one visual proposition, and
motif/payoff boundaries. This scratch pass adds no Schema fields or artifacts.

Director Occam spine (see `references/zh-CN/director-system.md`): **three questions**
(intent, layer order, continuity) → expand `visual_job` / `unit_plan` / shot bridge
before image generation → regenerate Chinese review → explicit approval → assets →
image acceptance. Beat `start`/`end` use absolute SRT time; support-layer `start` is
beat-local (`cue.start - beat.start`), while the scene starts at beat-local zero.
Layers (scene PNG, prop PNGs, cards) share one beat timeline. Do not revive archived
semantic-layer fields. Prefer fixing image plans over compensating in render.

Root gates (see `SKILL.md` 「根因门禁」 + `references/zh-CN/scene-layers.md`):
named concepts / lists / rules / contrast numbers → Chinese `cards[]`, never mute
symbol-only props; enclosed assets need real alpha plus ink-mass centering (cream fill
that fools opaque-bbox crop is reject); default prop enter `fade`, not `fade_scale`;
do not use permanent `layout` bias or `slow_push_in` to hide top-heavy art.

## Structure

- `src/core/`: renderer-neutral storyboard domain (`storyboard-hydrate` assembles Schema 1.1 defaults for compile/hash).
- `src/workflows/`: review and pipeline use cases.
- `src/visual-system/`: original presets, tokens, CSS bridge, aesthetic checks.
- `src/motion-system/`: five-phase motion grammar and deterministic GSAP compiler.
- `src/components/`: semantic video UI components.
- `src/adapters/`: imagegen, enclosed, and HyperFrames boundaries.
- `src/cli/`: public `beat-director` command.
- `scripts/`: stable compatibility entrypoints used by workspaces.
- `references/zh-CN/`: progressive-disclosure Skill knowledge (简体中文；Schema 字段名仍为英文).
- `references/`: English originals (fallback).
- `docs/`: user documentation and migration reports.
- `workspaces/`, `fixtures/`: ignored runtime and verified fixtures.

## Engineering Rules

- Use UTF-8 without BOM and two-space indentation.
- Use ESM and Node.js 20 or newer.
- Keep core modules deterministic and renderer-neutral.
- Semantic-layer experiment fields (`visual_argument`, `visual_logic`, `semantic_role` contracts, `scene_then_overlay` gates) are archived research only — see `docs/semantic-layer-experiment.zh-CN.md`. Do not add them to new formal storyboards or reintroduce them into the default path.
- Keep generated HTML synchronous, paused, seek-safe, and registered as `window.__timelines["main"]`.
- Do not animate layout properties when transforms suffice.
- Do not use unseeded randomness, clocks, async timeline creation, or infinite animation loops.
- Keep renderer paths project-relative.
- Require `schema_version: "1.1"` on every compiled storyboard/project manifest. Do not read or migrate Schema 1.0.
- Image prompts are compiled in Chinese labels via `buildShotPrompt()`; do not hand-edit `enclosed-jobs.json` prompts.

## Knowledge Upstreams

- OpenMontage is an AGPL-3.0 read-only reference. Never copy its source, prompts, styles, React components, or Python runtime. Record adopted concepts and independently implement them in JavaScript.
- video-shotcraft is an Apache-2.0 read-only reference for recipe-card organization and impact/hold motion grammar. Never vendor its Remotion demos as a HyperFrames plugin; distill into BeatDirector recipes and GSAP.
- Kinetic energy is a first-class director decision: `energy_direction` + `energy_band` (`references/zh-CN/energy-system.md`). Hydrate maps band into motion defaults; explicit `beat.motion` wins.
- Shot construction uses a bridge: `director.visual_job` owns narrative purpose;
  atomic `scene.composition` parameters own spatial grammar; boundary behavior
  owns how contours terminate (`references/zh-CN/shot-bridge.md`). Do not encode
  subjects, props, locations, themes, or reference-image motifs in core values.
  Named recipes remain optional bundles outside the Schema vocabulary.
- `composition.balance` is asset-internal mass only. Final stage rest pose is
  `beat.layout` + optical centering; card clearance uses occlusion motion, not
  balance→layout or balance→card-rail inference (`src/core/stage-placement.mjs`).
- BOX growth follows `references/zh-CN/recipe-intake.md` (one recipe per change set; docs → registry → unit test; no Remotion).
- All other external ideas follow `references/zh-CN/external-knowledge-intake.md`: case first, derived evidence before canonical state, one concept per change set, and no Core expansion without cross-case proof.
- Enclosed assets: after background removal, opaque-bounding-box center-crop back to 1:1 before acceptance. Card clearance uses occlusion motion from a centered rest layout.

## Commands

```powershell
npm.cmd run check:all
node src/cli/beat-director.mjs upstream-check --path I:\Project\Git\OpenMontage
```

From a workspace:

```powershell
npm run review
npm run approve
npm run assets:plan
npm run assets
npm run build
npm run validate
npm run check
npm run validate:visual
npm run render
```

Do not approve a real user storyboard on the user's behalf.
Approval authorizes generation for the current storyboard hash; it is not image
acceptance. Inspect generated primary and sequential assets before build. If
the assembled storyboard changes, regenerate the review and require approval again.
