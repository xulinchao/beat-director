# Energy System

BeatDirector's animation spine. Semantics say **what** to remember; energy says **how hard it hits** and how long to hold.

Upstream distill (read-only concepts, independently reimplemented):

- V1 `energy-to-visual`: six kinetic directions.
- [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft): `能量: 高|中|低` on recipe cards, impact + hold budgets, one technique as hero once, whole-film energy curve.

Do not import Remotion demos. Map energy → BD motion phases + card/support motion, then compile with GSAP.

```text
narration function → energy_direction + energy_band
→ enter / hold / emphasis choices
→ BOX recipe when staged packaging is needed (`references/box-recipes.md`)
```

## Required Decision Per Beat

Before writing `motion` or cards, set both:

| Field | Where | Values |
| --- | --- | --- |
| `director.energy_direction` | per beat | `slam` `reveal` `build` `breathe` `flow` `contrast` |
| `director.energy_band` | per beat | `high` `medium` `low` |

`motion.intensity` (0–1) is the numeric amplitude for the compiler. Prefer:

| Band | Typical `motion.intensity` | Feel |
| --- | --- | --- |
| `low` | 0.04–0.10 | Premium calm; small travel; little overshoot |
| `medium` | 0.10–0.22 | Clear teaching motion; readable slap |
| `high` | 0.22–0.40 | Impact, push-aside, score-slam weight |

**Compiler path:** `hydrateBeat` applies `motionDefaultsFromEnergy` so band/direction seed `intensity`, `enter_duration`, and ease. Card entrances are seeded separately by the card motion table (`card_type` × band, `src/motion-system/card-motion-table.mjs`). Explicit `beat.motion.*` / `card.motion.*` always overrides.

Hydrate applies band (and light direction nudges) as **defaults** via `src/motion-system/energy-defaults.mjs`. Explicit `beat.motion.*` always wins. Missing energy on multi-beat boards is a quality warning.

Same semantic type can take different energy. A number can be `slam` ("100× faster") or `flow` ("13 years → now"). Judge by the line's **job in the film**, not POS tags.

## Six Directions

### `slam` — 冲击↓

**Body feel:** Something lands with weight. Viewer flinches or braces.

**Triggers:** Challenge questions, shocking numbers, climax lines, hard turns after setup.

**Visual / motion:**

- One dominant element; leave ≥40% empty when possible.
- Enter fast (`power4.out` / ease-in for a true "drop", not ease-out "place").
- **Hold after impact** ≥0.6s for medium teaching cards; ≥1.0s for film climax / brand lockup (Shotcraft R1 spirit).
- Optional tiny settle (scale 1.08→1.0). Do not bounce unless taste allows playfulness.

**Phase map:** short enter → long hold → optional emphasis flash → soft handoff.

**Shotcraft cousins (concepts only):** `slam-entrance-moves`, `cel-flash-stomp`, `drop-blackout-slam`.

### `reveal` — 揭示→

**Body feel:** Answer appears; curtain lifts; satisfaction.

**Triggers:** Naming ("it is called X"), definition landing, metaphor payoff, first book/author title.

**Visual / motion:** Slower enter (0.5–0.8s), blur/mask/draw-in, quieter background. Authority without slap.

**Phase map:** patient enter → clear hold → light emphasis on the named term.

### `build` — 积累↑

**Body feel:** One more, then one more; expectation of continuation.

**Triggers:** First/second/third, steps, evidence stack, timeline milestones.

**Visual / motion:** Staggered arrivals; previous item softens or compresses when the next lands (weight transfer). Align each entrance to the spoken item. Never dump the whole stack at once.

**Phase map:** repeated mini enters inside one beat; each mini-hit needs a short hold (≥0.35s) before the next.

**Shotcraft cousins:** `list-stack-press` (stack press = weight), `domino-cascade` (causal chain, ≤3 levels).

### `breathe` — 呼吸○

**Body feel:** Digestion, wait, soft bridge.

**Triggers:** Transitions, setup lines, "now let's…", content that need not be memorized as structure.

**Visual / motion:** Float/fade; micro-scene or BG carries life; little or no card. Prefer low band.

**Phase map:** soft enter → near_still hold → no emphasis.

### `flow` — 流动~

**Body feel:** Direction and continuity, not isolated hits.

**Triggers:** History, migration, trend, because→therefore when the path matters more than the punch.

**Visual / motion:** Slide, push, grow-along-time, old-out / new-in sharing direction. Animation duration tracks narration length; avoid instantaneous pops.

**Phase map:** continuous hold motion (`slow_pan_*`, gentle drift) may dominate; enter is secondary.

### `contrast` — 对比⇄

**Body feel:** Tension between two co-present ideas.

**Triggers:** X vs Y, not X but Y, past vs now, false vs true.

**Visual / motion:** Show A, hold; then B (stronger hold); keep both readable near the final still. Do not slam both in together.

**Phase map:** enter A → hold → enter B as emphasis → dual hold.

## Energy Curve (Whole Film)

Distilled from Shotcraft storyboard practice:

```text
low / medium open → alternate medium teaching with short highs → breathe between punches → peak near climax → settle for close
```

Rules:

- Full-film **high `slam`** moments: usually ≤2–3. Three identical heavy hits cancel each other.
- After any high impact, budget a **true still** (no competing entrance) before the next competing layer.
- Prefer "too slow" over "machine gun". History from Shotcraft: feedback almost always asks to slow/hold, almost never to speed up.

Project taste dial `visual_system.taste_profile.motion_intensity` sets the **ceiling** for how often `high` may appear; it does not replace per-beat direction.

## Mapping To Existing BD Motion

| Energy | Prefer `motion.enter` | Prefer `motion.hold` | Card motion |
| --- | --- | --- | --- |
| `slam` | `fade_scale` / firm scale settle | `near_still` | `slap` only at `high` band (see card table) |
| `reveal` | `fade` / soft scale | `near_still` | whole-card `reveal` |
| `build` | short fades | `near_still` between items | whole-card `reveal` (collection); opt-in `stagger_list` only for stepwise |
| `breathe` | `fade` | `gentle_float` / `near_still` | often no card |
| `flow` | directional slide if available | `slow_pan_*` / push | light rail text |
| `contrast` | sequential reveals | `near_still` | whole-card `reveal` / paired rows |

**Card entrances are chosen by the card table, not by energy alone:** `card_type` picks the move ("what is this sentence doing"), `energy_band` picks the numbers (durations, line cadence, landing rest). See `references/cards.md` and `src/motion-system/card-motion-table.mjs`. Explicit `card.motion.*` always wins.

Five phases remain mandatory (`enter → hold → emphasis → exit → handoff`). Energy chooses **weights and timings inside those phases**, not a second timeline system.

## Agent Checklist

1. Name `energy_direction` and `energy_band` for the beat.
2. Confirm the direction matches the line's film function (not only keywords).
3. Budget hold after impact before queuing the next card/prop.
4. Check the last 3–4 beats: avoid flat medium forever and avoid slam spam.
5. Only then pick card type / occlusion / GSAP params.

Details for film-level timing laws: `references/energy-rhythm.md`.
