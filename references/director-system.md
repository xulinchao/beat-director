# Director System

For argumentative, philosophical, or explanatory copy, first run the scratch
preflight in `copy-analysis.md`. It clarifies rhetorical role, audience delta,
representation strategy, one visual proposition, and motif boundaries. It adds
no Schema fields and decides no layer counts; map its conclusions into the
decision order below.

Occam core for `SRT → satisfactory images`. Downstream assemble/render stays a black box once images are right.

```text
Beat → proposition → visual_job → unit_plan (合/分) → continuity → thin bridge
→ final review → approve current hash → assets → image acceptance
```

Cards, props, energy, and motion are **accents or later defaults**. They must not invent the story after the image plan is wrong.

## Decision Order

1. **State the audience-understanding change** (`intent`) and one observable `visual_event`.
2. **Mute / de-copy test:** if captions and rail cards were gone, would the still (or the timed sequence of stills) still roughly communicate the job? If no, rewrite the proposition before styling.
3. **Name `director.visual_job`** (compare, classify, process, conflict, …).
4. **Choose `director.unit_plan`** — the only fork that decides how many image units to generate:
   - `integrated` — meaning holds in one simultaneous still (relation, duel, diagram).
   - `sequential` — meaning requires staged appearance over time (naming cast members one by one). Freeze unit count and roles **before** prompts.
5. **Declare continuity with the previous Beat** (`director.continuity` + short note): `carry` | `transform` | `new` | `none`.
   Continuity primarily carries character identity, visual grammar, and argument state; it does not
   automatically carry the previous scene's props, place, or background. Use `carry` / `transform`
   only when the current Beat still acts on the same subject or object.
6. **Bridge** the job to abstract `scene.composition` + boundary (`references/shot-bridge.md`). Bridge owns in-asset spatial grammar and anti-repetition only — not unit_plan, not stage `layout`, not subject matter.
7. **Select one primary visual anchor** (the integrated cluster, or the currently entering sequential unit). At most one secondary focus per frame.
8. **Accents last:** props / cards / effects only if removing them still leaves the proposition intact. Prefer empty support layers.
9. **Energy** (`energy_direction` + `energy_band`) after the image plan exists (`references/energy-system.md`).
10. Shot size, framing, camera, cut reason. Enclosed rest pose near `layout x:0,y:0`; clear cards with occlusion, not permanent layout hang.
11. Mark Hero Beats; complete `shot_spec` for each Hero.
12. Describe the final still (and, for `sequential`, the end state after all units have landed).

Do not create layers first and invent a reason afterward. Do not pick card motion before energy. Do not pick composition because a theme skin looks attractive.

Do not revive the archived semantic-layer Schema
(`visual_argument` / `visual_logic` / `layer_plan` / `realization` /
`scene_then_overlay`). Research only: `docs/semantic-layer-experiment.zh-CN.md`.

## Unit Plan (合 / 分)

Criterion = **how meaning happens in time**, not “what looks more important.”

| Choose | When | Image consequence |
| --- | --- | --- |
| `integrated` | A single still already holds the relation | One primary scene (group OK **inside** one PNG); prompt must state left/center/right or other structure |
| `sequential` | Viewers must meet units in order to understand | N peer image units designed up front; stagger in time; do not bake all into one PNG then hope to split |

Self-check: delete the timeline and keep only one still — is the meaning still there? Yes → `integrated`. No → `sequential`.

`sequential` is for rare teaching beats (cast roll-call, stepwise classify). Default remains `integrated`. Case-by-case stage choreography is allowed; do not invent a second Schema empire for it.

## Continuity

Each Beat after the first should answer: what meaning must return, not what object remains on stage?

- `carry` — identity or argument relation continues, and the current copy still needs the same subject/object
- `transform` — the current copy directly changes that same subject/object in a visible way
- `new` — intentional reset (topic/emotion break)
- `none` — a cold open or an explicitly independent scene

If character identity and argument relation remain clear, many `new` Beats do not make the cut feel
disconnected. What must be avoided is keeping the same door, room, furniture, or prop in frame merely
as continuity glue.

### Scene isolation and element lifecycle

For each Beat, record in the scratch copy preflight:

```text
identity_carry: character identity / visual grammar allowed to persist
active_elements: subjects and objects required by the current sentence
retired_elements: props / places that leave after this Beat
forbidden_inference: objects, places, and metaphors not authorized by the copy
```

Default `retired_elements` includes the previous scene's props and place. An object may cross Beats
only when all three conditions hold:

1. The current copy names it or the current action cannot happen without it;
2. `continuity_note` states what changes on that same object;
3. It is not merely filling negative space as a background motif.

If any condition fails, change the scene or remove the object. Characters may persist; props and places
may not persist by inertia.

## Proposition Quality

Replace subjective language with visible causes. Convert “高级、震撼、唯美、史诗” into lighting, lens, scale, position, movement, color, texture, and duration.

Prefer concrete thematic objects over distant stock metaphors unless `metaphor_brief` is deliberate (`references/metaphor-method.md`).

## Opening

Frame one must already contain meaningful visual information. For short-form work, create a new visual event within two to three seconds. A long first Beat is acceptable only when it contains staged internal change.

## Hero Beats

Use a small number of memorable frames:

- opening image
- core reveal
- strongest proof or emotional turn
- final image

For every Hero Beat, complete:

- Subject
- Subject motion
- Scene
- Spatial framing
- Camera

## Focus Transition

Use:

- `none`
- `reveal`
- `disappear`
- `switch`
- `alternate`

Describe how focus changes: cut, pan, rack focus, occlusion, light reveal, or handoff.

## Rhythm

- Avoid three consecutive identical shot sizes.
- Avoid three consecutive near-identical durations.
- Protect a strong look or action; do not overcut it.
- Use stillness after motion as contrast.
- Restrict the transition vocabulary.

## Overlays (accents)

Cards, captions, labels, and HUD elements are overlays. They polish memory and finish; they are **not** the skeleton.

- Default: Scene establishes → optional card writes a remembered structure on the rail.
- `occlusion_strategy: "takeover"` — quote/closing owns the frame; scene nearly exits (≤2 per film).
- Same-anchor staggered mini-cards — relay stack with previous items softened.
- `scene.type: "board"` — no scene image; the board **is** the shot (≤1/3 of beats).

If the Beat only works when the card is present, the proposition or unit_plan is wrong — fix the image plan first.

## Image Acceptance (before celebrating render)

For each generated primary (and each sequential unit):

1. Does it serve this Beat’s `visual_job` and `visual_event`?
2. Does `integrated` structure read without captions? Does `sequential` order match narration?
3. Does continuity with the previous Beat remain recognizable when required?
4. Is the approved style anchor intact (not a new aesthetic island)?

Fail → regenerate the same approved plan, or revise `beats.json`; never hand-edit
derived prompt artifacts. Do not “fix” understanding in HyperFrames alone.
Regenerating the same plan does not require a new approval. Changing `beats.json`
requires a regenerated Chinese review and explicit approval of the new hash
before asset generation.
