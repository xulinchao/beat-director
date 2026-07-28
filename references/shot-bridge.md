# Shot Bridge

The Shot Bridge is a **thin** adapter: it separates audience intent from
in-asset spatial composition without encoding subjects, props, locations,
themes, or reference-image motifs in the core vocabulary.

It does **not** own: `unit_plan` (how many image units), cross-beat continuity,
final stage `layout`, cards/props, or style. Those live in
`references/director-system.md` and the rest of Schema 1.1.

```text
content payload ───────────────────────────────┐
                                               ↓ bind
visual job → perceptual requirements → composition grammar → prompt
                                               ↑
                          mode and quality constraints
```

The bridge has two independent sides:

- `director.visual_job`: the audience-understanding operation.
- `scene.composition`: a renderer-neutral set of spatial parameters.

Content remains in narration, intent, `metaphor_brief`, `visual_event`,
`shot_spec`, and scene description. Style remains in `visual_system`. Motion
remains in the motion system. Unit count and continuity remain director fields.

## Project Opt-In

```json
{
  "directing_plan": {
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
    }
  }
}
```

Legacy Schema 1.1 projects may omit `shot_bridge`. When explicit decisions are
required, every non-board Beat needs both `director.visual_job` and
`scene.composition`.

## Visual Jobs

Visual jobs are perceptual verbs, not shot templates:

`introduce`, `reveal`, `compare`, `conflict`, `classify`, `process`,
`transform`, `accumulate`, `cause_effect`, `inspect`, `question`, `resolve`,
`reflect`, `conclude`.

Each job resolves to preferred values on the abstract composition dimensions.
These preferences guide recommendation and create warnings; they never inject
subject matter.

## Atomic Composition Grammar

### Perceptual mass

- `mass_count`: `single` | `dual` | `multiple`
- `hierarchy`: `single-dominant` | `primary-secondary` | `balanced` |
  `progressive` | `distributed`

A perceptual mass is a readable visual unit. It is not an object count.

### Spatial organization

- `spatial_relation`: `clustered` | `separated` | `overlapped` | `enclosing` |
  `nested` | `sequential`
- `flow.axis`: `none` | `horizontal` | `vertical` | `diagonal` | `radial` |
  `depth`
- `flow.polarity`: `none` | `unidirectional` | `bidirectional` | `convergent` |
  `divergent` | `cyclic`
- `flow.strength`: number from `0` to `1`

When `flow.axis` is `none`, both `flow.polarity` and `flow.strength` must be
`none` and `0`. A declared direction must not use `polarity: "none"`.

### Balance, depth, and density

- `balance.x`: `-1` to `1`
- `balance.y`: `-1` to `1`
- `depth`: `flat` | `layered` | `deep`
- `density`: number from `0` to `1`
- `negative_space.region`: `none` | `left` | `right` | `top` | `bottom` |
  `center` | `between` | `around`
- `negative_space.ratio`: number from `0` to `0.8`

`balance` is the alpha-weighted visual center of the complete subject on the
asset canvas. A side-specific `negative_space.region` is canvas-level empty
space, not an internal hole. Therefore the declared balance and canvas-level
negative space cannot occupy the same side. Use `nested`, `enclosing`, or
another spatial relation when the intended void is inside a subject.

Asset balance is an internal composition decision, not an unconditional
instruction to offset the complete asset on the final video stage. The
HyperFrames adapter measures the accepted PNG's alpha centroid and opaque
bounding box, then places that visible subject at the Beat's stage anchor.
Authored `layout.x` / `layout.y`, card occlusion strategies, props, or a
declared handoff may subsequently move the complete subject when another
visual consumer actually uses the space. Without such a consumer, transparent
padding must not leave the visible subject hanging above or beside an empty
stage.

Responsibility split (enforced):

| Layer | Owns | Must not own |
| --- | --- | --- |
| `scene.composition.balance` | Alpha-weighted mass inside the asset / prompt | Final stage `left/top`, card default rails |
| `beat.layout` | Stage rest pose (`x/y/anchor/scale`) | Asset-internal mass |
| Occlusion / props | Temporary clearance and support topology | Permanent decorative hang |

Default card rail is `right` unless the author sets `card.anchor`. Do not infer
card side from `composition.balance`. Prefer clearing side cards with
`shift_scene` / `split_stage` / `deemphasize_scene` while keeping layout rest
pose near `x:0,y:0`.

### Boundary and crop

- `boundary.behavior`: `closed` | `authored-termination` | `dissipative` |
  `frame-continuous`
- `boundary.termination_owner`: required only for `authored-termination`
- `crop`: `whole` | `intentional-partial` | `frame-fill`

Boundary behavior describes how visible geometry ends:

- `closed`: authored contours finish inside the asset.
- `authored-termination`: a hard termination has a declared semantic owner.
- `dissipative`: continuity decreases before reaching the asset boundary.
- `frame-continuous`: the image and approved video frame share one boundary.

Enclosed assets require `crop: "whole"` and cannot use
`frame-continuous`. Full-image scenes cannot use the enclosed `whole` policy.

## Beat Shape

```json
{
  "director": {
    "visual_job": "compare"
  },
  "scene": {
    "composition": {
      "mass_count": "dual",
      "hierarchy": "balanced",
      "spatial_relation": "separated",
      "flow": {
        "axis": "horizontal",
        "polarity": "bidirectional",
        "strength": 0.75
      },
      "balance": {
        "x": 0,
        "y": 0
      },
      "depth": "flat",
      "negative_space": {
        "region": "between",
        "ratio": 0.25
      },
      "density": 0.5,
      "boundary": {
        "behavior": "closed"
      },
      "crop": "whole",
      "rationale": "Why these parameters serve the perceptual job."
    }
  }
}
```

This example contains only composition grammar. Actual subject matter comes
from the Beat content payload at prompt-binding time.

## Recommendation

`recommendCompositionPlans()` generates deterministic parameter combinations
from a visual-job profile. It scores perceptual fit and penalizes previously
used composition signatures.

A recommendation is a candidate, not an approval. It never edits
`beats.json`.

The canonical signature buckets continuous values before measuring repetition:

```text
mass | hierarchy | relation | flow | balance | depth |
negative-space | density | boundary | crop
```

Whole-film quality checks cover:

- dominant exact signature share;
- consecutive identical signatures;
- long-term stagnation of individual dimensions.

## Sequence Planning

`planStoryboardCompositions()` plans non-board Beats together with a
deterministic beam search. It does not mutate the storyboard.

The sequence score combines:

- visual-job fit;
- adjacent composition distance;
- transition distance target;
- card-side clearance;
- repeated signature penalties;
- consecutive centered-balance penalties;
- consecutive center-emblem-risk penalties.

`compositionDistance()` measures normalized difference across every atomic
dimension. A value near zero means visually similar spatial grammar; a larger
value means a stronger structural change.

`centerEmblemRisk()` combines centered balance, mass structure, hierarchy,
relation, flow, negative space, depth, and boundary behavior. Centering alone
is never a failure. Risk rises only when several emblem-like signals coincide.
It also reports `emblem_like` separately, because moving a closed sticker away
from center does not stop it from looking like a badge.

`analyzeCompositionSequence()` reports:

- centered share and longest centered run;
- high center-emblem-risk share and run;
- emblem-like structural share and run, including off-center stickers;
- dominant signature share;
- average and minimum adjacent distance;
- dominant share for each major dimension.

`selectDiverseCompositionSamples()` uses farthest-point sampling over
composition distance. It selects a small validation set from the actual
sequence rather than requiring fixed shot archetypes.

Generated enclosed PNGs are checked back against the declared plan using the
alpha-weighted centroid, opaque bounding box, edge clearance, and side-specific
canvas space. This check cannot infer narrative meaning, but it catches the
common failure where the prompt says left/right and the generated subject
returns to the center.

## Core Versus Recipes

Human-friendly names may package several dimensions into an optional recipe.
A recipe is not a Schema enum and must not appear as a subject-bearing prompt
contract.

```text
core grammar: stable, abstract, renderer-neutral
recipe: optional named parameter bundle
fixture: concrete test or reference annotation
scene payload: actual Beat content
```

Adding a recipe never adds a new core dimension. Add a dimension only when it
is independently observable, independently variable, and cannot be represented
by existing parameters.

## Reference Isolation

Reference images may be used only to:

- annotate spatial parameters;
- test boundary acceptance;
- compare composition signatures;
- verify prompt and render regressions.

Reference subjects, props, locations, and stylistic motifs must never become
core enum values, recommendation priors, or generic prompt nouns.

## Prompt Contract

The bridge compiler emits operational geometry:

- perceptual mass count and hierarchy;
- spatial relationship;
- flow axis, polarity, and strength;
- balance, depth, density, and negative space;
- boundary and crop behavior.

It does not emit implementation examples. The scene payload is appended later
by the prompt builder.

## Extension Test

Before adding a core value, verify:

1. It describes geometry or attention rather than subject matter.
2. It is independent from theme, camera, and motion.
3. Two Beats with unrelated content can use the same value.
4. Changing it creates an observable composition difference.
5. Existing values cannot express the same decision.

If any condition fails, keep the concept in a recipe, fixture, or scene
payload instead of the core bridge.
