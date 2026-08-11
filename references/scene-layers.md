# Scene Layers

Use this model for enclosed-composition videos.

```text
BG (global only)
  Scene (one play / one beat stage)
    primary visual (one understanding unit)
      ← usually one micro_scene PNG (unit_plan: integrated)
      ← rarely N peer cast images staged in time (unit_plan: sequential; case-by-case)
    props / abstract symbols (optional accents)
    text cards / quote cards (optional accents)
    effects (optional accents)
Subtitle track (optional; default external editing app)
```

One sentence:

```text
Scene = stage; primary visual = actor of understanding; support layers = makeup, not skeleton.
```

Editing analogy:

```text
primary visual = visual A-roll
props / symbols / cards / effects = visual B-roll accents
```

Use the analogy as a boundary rule, not as a new layer hierarchy. Visual B-roll exists only to support the A-roll: it clarifies attention, memory, emotion, relationship, rhythm, or context. If it starts carrying a separate story, it is no longer support — fix `unit_plan` / proposition first (`references/director-system.md`).

Directing may change which members are needed and when attention moves, but must not change this hierarchy. Every frame has one primary anchor and at most one secondary focus. For `sequential` unit plans, the primary anchor is whoever is currently entering; landed peers may remain as established stage context.

Beat `start`/`end` use absolute SRT time. Support-layer `start` is beat-local:
`layer.start = cue.start - beat.start`. The scene begins at beat-local zero and
has no layer-level `start`.

## Members

| Member | Is | Is Not |
| --- | --- | --- |
| BG | One 1440x1080 paper surface: color + texture | Storytelling or a second scene |
| Scene | Timing and layout authority | A single full JPG |
| Micro-scene | The main actor: person/object + action | The whole scene or full environment |
| Props/symbols | Optional visual reinforcement: a sign, marker, arrow, question mark, accent object, or abstract cue | A required object slot or a second set |
| Text cards | Durable structure packaging: concept, definition, quote, contrast, question, list, evidence, principle, warning, closing, or note | Line-by-line subtitles |
| Subtitle | External caption layer by default | Required HyperFrames text |

## Decision Order

1. Lock proposition, `visual_job`, `unit_plan`, and continuity (`references/director-system.md`).
2. Choose the primary visual: one integrated micro-scene, or (rare) sequential peer units.
3. Decide whether any support layer is necessary. First ask what the viewer may miss without reinforcement — not what would look fancier.
4. Choose the lightest support layer that solves that information problem. Default is none.
5. Place support layers around the anchor. Character identity may persist, but scene environment and ordinary props retire at the end of a Beat by default; reintroduce them only when the next sentence or action needs them.
6. Choose a card occlusion strategy when cards are present: `orbit`, `handoff_hide`, `takeover`, `deemphasize_scene`, `shift_scene`, `callout`, or `split_stage`.
7. When the beat has **no** micro-scene image and typography owns the shot, set `scene.type: "board"` (still under `visual_mode: enclosed`).
8. Name the focus order; keep one primary anchor and at most one secondary focus.
9. Verify BG + primary visual still works if support layers are removed.

## Support Layer Rules

Use support layers only when they clarify the beat. Do not fill `props[]` just because the schema has a `props` field. Accents must not rescue a failed mute/de-copy test.

- `props[]`: optional transparent visual helpers such as a question mark, arrow, marker, accent object, historical symbol, diagram cue, or simple object. They must not contain text and must not become a second setting. Ordinary objects do not persist across Beats unless the current action still directly acts on them; recurring characters may reuse identity assets.
- `cards[]`: solid HTML/CSS text packaging for remembered structures. Allowed card families are defined in `references/cards.md`. They should enter after the micro-scene is readable and should not cover the face, hands, or primary action unless the beat deliberately uses `handoff_hide`, `deemphasize_scene`, or `shift_scene`.
- `effects[]`: ambient emphasis such as `glow` or `mist`. Effects should make attention easier, not create a new subject.

## Support Choice

Pick the support layer by information need, not by habit.

| Need | Prefer | Avoid |
| --- | --- | --- |
| Emotion needs emphasis, such as doubt, surprise, pressure, or hesitation | Micro-scene acting plus a light symbol/effect, such as a large animated question mark or pulse | Extra object props that do not change meaning |
| Viewer needs to remember a concept, list, contrast, quote, or rule | Card or card stack | Symbol-only props that force guessing |
| Viewer needs direction, causality, or relationship | Arrow, connector, highlight, timeline marker, or local motion | A decorative object unrelated to the relation |
| Viewer needs atmosphere only | Effect, color, or subtle background treatment | A prop that becomes a second anchor |
| Micro-scene already communicates the beat clearly | No support layer | Adding props/cards for visual busyness |

### Hard selection gates (root cause)

Sudden props that “mean nothing” are almost always the wrong support layer, not a layout bug.

1. **Named concept / list / rule / definition / contrast numbers** → must use `cards[]` with visible text. Never mute symbol-only props (scroll ≠ discipline, camera ≠ filmmakers, gears ≠ deep logic).
2. **`job: memory`** (or `serves: audience_takeaway` while the VO names a term) → same beat needs a readable card; symbol-only prop is a review blocker.
3. **Real props** only when the VO noun is a concrete object/cast the viewer can recognize muted.
4. **Mute test**: with audio off, if the viewer cannot say in ~1s what the layer adds → fail. Do not paper over with side slots or arrows.
5. Prop enter defaults to `fade`, not `fade_scale`. Do not `slow_push_in` / enter-scale the scene when top headroom is thin.

Every support layer may declare a `job`:

- `attention`
- `memory`
- `emotion`
- `relationship`
- `rhythm`
- `context`

If a layer has no job, it should be treated as suspicious during review.

Every support layer should also declare `serves`: the A-roll information point it supports. Good values are short semantic targets such as `primary_anchor`, `audience_takeaway`, `visible_beats.relationship`, `visible_beats.judgment`, `final_still`, or a concrete phrase from the beat. If `job` says what viewer operation the layer performs, `serves` says which part of the A-roll it helps.

Default focus order:

```text
micro-scene first -> light symbol/effect if needed -> card text last
```

If a support layer can be removed and the beat no longer has a primary visual idea, the support layer is doing too much. If a support layer can be removed and nothing changes for the viewer, remove it.

## Stage Regions

Do not place micro-scenes by arbitrary pixel nudging. First choose a stage region, then center the primary anchor inside that region.

| Topology | Micro-Scene Region | Card Region |
| --- | --- | --- |
| no card | full canvas center | none |
| card right | left 58-64% of canvas | right 30-34% of canvas |
| card left | right 58-64% of canvas | left 30-34% of canvas |
| split_stage | each side owns a fixed region | opposite side owns a fixed region |
| handoff_hide | micro-scene may start centered, then dim or hide | card may own center during handoff |

Within its region, the micro-scene should look centered and intentional. Whitespace belongs to the composition plan, not to accidental `x` offsets.

For bridge-enabled projects, “centered” means optically intentional inside the
declared stage, not that every asset must become a symmetric center emblem.
`scene.composition` controls perceptual mass, hierarchy, spatial relation,
flow, balance, depth, and negative space without prescribing scene content.
Its boundary behavior must still prevent the hidden asset rectangle from
becoming visible. See `references/shot-bridge.md`.

## Stage anti-drift gates

`composition.balance` / `negative_space` do **not** become final stage coordinates.
Enclosed assets are usually geometrically centered after opaque-bbox center-crop.
Clearance for the next action must be authored on the stage layer.

| Rule | Severity |
| --- | --- |
| Every prop needs explicit `layout` / `x` / `y` / `anchor` | missing → stacks on primary → **blocking** |
| enclosed `layout.scale` | ≤0.62 alone; ≤0.58 with props/side cards; hard cap 0.70 |
| Directional `negative_space` | must have a prop/card consumer, else warn |
| `\|balance\|≥0.25` with props while layout stays centered | warn: do not fix stage with balance alone |
| Side cards | avoid bare `orbit` on large primaries; prefer clearance strategies |
| Prop generation mass | ~35–55% of asset canvas, not 75–90% |
| Named concept via mute symbol-only prop | **blocking**: use text card or redraw into primary |
| Large permanent `layout` bias with no side card/real prop slot | warn: center first; clearance via occlusion |
| Cream solid fill / ink hugging top-corners past alpha bbox | **reject asset**: real alpha + ink-mass center (`visual-modes.md`) |
| Named concept via mute symbol-only prop | **blocking**: use a text card or redraw into the micro-scene |
| Large permanent `layout.x` / `layout.y` with no side card / real prop slot | warn: center first; clear space with occlusion |
| Cream solid fill / ink hugging top or corners that still passes alpha bbox | **reject asset**: real alpha + ink-mass center (`visual-modes.md`) |

Machine checks live in `analyzeStoryboardQuality()`; Chinese review headers include a stage-layout acceptance section.

## Card Occlusion

Cards are allowed to become the secondary focus, but they must not accidentally cover the primary action.

Use one of these strategies:

- `orbit`: card sits around the micro-scene in surrounding whitespace.
- `handoff_hide`: micro-scene exits or hides while the card becomes the teaching board.
- `deemphasize_scene`: micro-scene fades or softens while the card is read.
- `shift_scene`: micro-scene scales or moves aside before the card enters.
- `callout`: small tag points to part of the micro-scene.
- `split_stage`: one side is reserved for the micro-scene and one side for the card.

If a card overlaps a face or hands in snapshot review, it fails unless the selected strategy explicitly hides or deemphasizes the micro-scene first.
