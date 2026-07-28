# Card System

Cards are not decoration — and they are not the skeleton either. A card is the HyperFrames equivalent of a teacher writing a durable structure on the board after the scene already carries the understanding change (`references/director-system.md`).

Before adding a card, ask:

```text
Does this sentence contain a structure the audience must remember?
```

If the answer is no, do not add a card. Use the micro-scene, a prop, a small callout, an effect, or external subtitles instead.

## When To Use Cards

Use a card when the narration names, compares, quotes, enumerates, or asks something that should remain in memory after the line passes.

Good card triggers:

- A named concept appears.
- A definition or rule is introduced.
- Two sides are contrasted.
- A quote or original text must be preserved.
- A method has steps.
- A diagnostic label or warning is named.
- A question should make the viewer pause.
- The ending needs one durable aftertaste.

Avoid cards for:

- Pure transition phrases.
- Emotional adjectives already visible in the micro-scene.
- Line-by-line subtitles.
- Text that only repeats what the image already explains.
- Extra keywords that would create more than one secondary focus.

## Card Types

Use the smallest card type that explains the structure.

| Type | Use When | Shape |
| --- | --- | --- |
| `concept` | A memorable named idea appears. | Short title + one strong phrase. |
| `definition` | The beat explains what a term means. | Term + concise definition line. |
| `quote` | Original text, book quote, or aphorism must be preserved. | Solid quote card, larger body, calm entrance. |
| `contrast` | The beat says X vs Y, not X but Y, true vs false. | Two rows, two columns, or paired cards. |
| `question` | The beat asks the viewer to judge or pause. | Question mark energy, sparse lines. |
| `list` | The beat gives steps, criteria, or a sequence. | Numberless stacked lines or staggered mini-cards. |
| `evidence` | A concrete example supports an argument. | Label + proof phrase, secondary to the micro-scene. |
| `principle` | The beat names a reusable rule. | Rule title + one sentence. |
| `warning` | The beat diagnoses a trap, error, or danger. | Strong label + short consequence. |
| `closing` | The ending needs a remembered aftertaste. | Large quiet phrase, minimal label. |
| `note` | Only use as a fallback when no stricter type fits. | Small marginal note. |

Do not use English meta labels such as `01 / doubt`, `concept`, or `closing` on the visible card. Visible labels should be Chinese or the source language, such as `概念`, `原文`, `分辨`, `自问`, `收束`.

## Card Style

Card structure and card visual skin are different decisions.

- Card **type** answers “what structure is remembered?”
- Card **skin** answers “what material is the packaging?” and must follow the approved theme:
  - `visual_system.overlay_styles.family` such as `cut-label`, `paper-slip`, `editorial-rail`
  - `visual_system.component_skin` such as `editorial`, `paper`, `cinematic`
- Do not let an old default card skin override `style_anchor` or the resolved theme snapshot.
- **Opacity / solidity follows the approved theme and stage**, not a global ban. Some looks need opaque paper; some need soft or translucent packaging. The gate is **readable on this BG under this taste**, not "always solid" or "never translucent".
- Visible labels stay Chinese (or source language). No English meta such as `concept` / `01 / doubt`.
- Card motion defaults come from the **card motion table** (`card_type` picks the move, `energy_band` picks the numbers). See "Motion Patterns" below and `src/motion-system/card-motion-table.mjs`.

Theme-aligned skins today:

| Theme family | Look |
| --- | --- |
| `cut-label` | **Rail cards**: four-corner die-cut sheet; two offset backing papers; cinnabar title chip; square paper bar; sparse filled paper-cut corner stamps (猴 / 猪 / 沙僧 / 三藏 / 取经团) plus a thin L-rail and coin seal. **Ceremonial cards** (`takeover` / `quote` / `closing`): rectangular paper sheet + theme `ceremonial_frame` ornate border (workspace asset). Do not stack stamps and full frame on the same card. Theme tokens must share the scene palette (深蓝黑 / 米白 / 朱红 / 赭黄) |
| `paper-slip` | Quiet paper note with a thin ink rule |
| `editorial-rail` | Left structural rail; magazine-like |

Theme packs may override a subset of `base_preset` tokens (`colors` / `shape` / `texture`) so the card packaging and the scene art share one material language. Do not leave a theme declaring a palette in `visual_language.palette_discipline` while CSS still inherits an unrelated preset (e.g. editorial green on a cut-paper film).

If the packaging must hit with weight (three separate terms slamming in sequence), prefer a BOX recipe such as `slam-stack` (`references/box-recipes.md`), or fall back to separate short cards / staggered mini-cards. Give each arrival a hold before the next.

## Card Copy Rules

- Prefer 1-3 visible lines. **Each line is one horizontal memory unit** (left → right, done).
- **Do not wrap a single thought onto a second line by default.** Wrapping forces up-down re-reading, looks blocky, and fights card animation.
- If a line is too long for a narrow rail: **widen the card to fit** (compiler auto-fits) or **shorten / split into two memory lines** — never clip glyphs with `overflow`, and do not soft-wrap one sentence.
- Occlusion is a **stage problem**, not a typography problem: keep the line single, then clear the scene with `shift_scene` / `split_stage` / `deemphasize_scene` / `handoff_hide`.
- Wrap is a last-resort exception for **unbreakable source quotes** (`type: quote`) that cannot be shortened without losing the original wording.
- A concept card should be short enough to read in under one second.
- A contrast card must show the whole comparison, not only one side.
- A list / contrast / evidence / warning collection card does **not** auto-add ①②③ — those marks look cheap on cut-paper boards. Use layout (title chip, paired keys, spacing) for structure; set `markers: true` only when ordinals are a deliberate teaching device.
- **Quote / source text** (`type: quote`): centered citation board — title and lines centered, single-line nowrap per `lines[]` entry, auto-widen to fit. Do not soft-wrap mid-phrase ("耳目口鼻皆无" / "知识"). Closing cards share the centered board feel.
- A list card is usually a **collection**: whole card shell enters, then **in-card typography** (title → all lines as one group → bar). Do not default to item-by-item content stagger.

## Structure-Specific Handling

Some narration shapes are not ordinary cards. They require a layout decision before copywriting:

| Narration Shape | Trigger | Preferred Card Plan | Motion |
| --- | --- | --- | --- |
| Enumeration (collection) | Peer items remembered as one set (cast, roles, excuses) | One list card; each item a **single-line** row; no auto ①②③ | Default **whole-card** shell, then in-card group typography. **Not** each row alone. |
| Quote / original text | Book line, aphorism, source wording | `type: quote` centered citation board; one thought per `lines[]` row; width fits | Whole-card shell → centered lines rise as a group. |
| Enumeration (stepwise) | Viewer must process A then B then C in order, or each item expands later | Staggered mini-cards **or** one card with explicit `motion.enter: "stagger_list"` | Opt-in only. Never the silent default for `list`. |
| Contrast | "not X but Y", "X vs Y" | Paired rows or A/B card; each side one line | Whole-card enter; both sides visible in the final still. |
| Left/right duel | Narration says 左边…右边… / 一个说…一个说… and the scene is already a dual stage | **Two** mini-cards on opposite anchors, timed to each voice; optional third center question after both land. Do **not** pack both voices into one right-rail stack — that fights the spoken geometry. | Staggered `slap` / `reveal` per side; keep scene as the duel stage (`orbit` / light `deemphasize`), not a single `split_stage` rail. |
| Steps / sequence | "first, then, finally" | Numbered-feeling mini-cards without English meta labels | Reveal each step when spoken — only then use stagger. |
| Definition | Term named then explained | Term + one short single-line explanation | Whole-card `reveal`. |
| Warning / diagnosis | Trap or failure mode | One warning card; short single-line consequence | Firm `reveal` or rare `slap`. |

If a list has three durable concepts, do not choose layout by count alone. Use the smallest form that matches the director job: one stacked card for a single remembered set, separate mini-cards for staged cognition, paired cards for comparison, or no card when the micro-scene/symbol already carries the list.

## Occlusion Strategies

Cards must not cover the micro-scene face, hands, or primary action unless the beat deliberately hands attention away from the micro-scene.

Choose exactly one strategy per carded beat:

| Strategy | Use When | Behavior |
| --- | --- | --- |
| `orbit` | Default. The micro-scene remains the main actor. | Place card around the micro-scene in surrounding whitespace. |
| `handoff_hide` | The card is the main teaching moment. | Micro-scene exits or hides before the card appears, then returns if needed. |
| `takeover` | Original quote / closing must **own the stage** — not share a side rail. | Scene nearly exits (opacity ~8%, scale down); card centers and enlarges as the primary board. Quota ≤2 per film. |
| `deemphasize_scene` | The card should be read while the scene stays emotionally present. | Micro-scene fades to 35-65% opacity or soft blur; card becomes secondary focus. |
| `shift_scene` | The scene is too large but should remain visible. | **Animate** the centered micro-scene aside (or scale down) as the card enters; restore after. |
| `callout` | Only a small label is needed. | Use a small card or tag with a leader line near the relevant object. |
| `split_stage` | A longer explanation must share the screen. | Animate a shared split: scene yields space while the card takes the teaching rail. |

### Stage ownership (who is the protagonist)

Every carded beat chooses one attention pattern:

| Pattern | When | How |
| --- | --- | --- |
| Side rail | Scene is still the actor; card is a memory aid | `orbit` / `shift_scene` / `split_stage` |
| 交棒 takeover | Source quote or closing must be read full-screen | `occlusion_strategy: "takeover"` + center anchor |
| 接力 relay | Viewers must process A → B → C in order | Multiple mini-cards, **same anchor**, staggered `start`; compiler stacks slots and softens previous items |
| Board beat | No micro-scene image; typography/BOX is the shot | `scene.type: "board"` (≤1/3 of the film) |

Relay rule: do not put three peer lines in one card if the director job is stepwise cognition. Emit N short cards with the same `anchor`, leave `y` unset (compiler auto-stacks), and keep gaps ≥ `cardMinGap` for the energy band.

Layout rule with cards:

- Keep scene `layout.x/y` at the centered resting pose (`0` / `0` unless the director explicitly wants a fixed offset).
- Card clearance is a **motion handoff**, not a permanent scene bias.
- Prefer right-rail cards; **width auto-fits the longest single-line unit** (often 280–480px on `1440×1080`), above the caption-safe bottom band. Do not force a narrow rail that clips or mid-wraps copy.

Avoid putting a large card over a face and calling it `orbit`. If `orbit` cannot fit, use `shift_scene`, `deemphasize_scene`, or `handoff_hide`.

## Focus Order

Default order:

```text
micro-scene establishes -> prop/effect clarifies -> card writes the remembered structure
```

For card-led teaching beats:

```text
micro-scene establishes -> micro-scene dims/hides/shifts -> card becomes the board -> optional return to micro-scene
```

Never introduce prop, effect, and card at the same instant. Queue them so the viewer knows where to look.

## Motion Patterns

Use motion to make attention legible, not to decorate.

**The card motion table is the default chooser** (`src/motion-system/card-motion-table.mjs`, applied by hydrate; explicit `card.motion.*` always wins):

| What the sentence is doing | Card types | Default enter |
| --- | --- | --- |
| Names / defines / warns / closes / quotes / lists / contrasts | most types | `reveal` — whole card shell, then **in-card typography** as one group |
| Asks / floats | `question`, `note` | `fade` |
| Heavy verdict | any type at `high` band + `slam` (or `slam` + `warning`) | `slap` — budget ≤ 2–3 per film |
| Stepwise cognition (opt-in only) | any, via explicit `motion.enter` | `stagger_list` or `rise_lines` |

**Whole-card ≠ dead text.** After the shell lands, title / lines / bar still animate — lines move **together** (stagger 0). Shell appears first as an empty board, then typography fills it (CSS starts title/lines at opacity 0).

**Do not default enumerations to item-by-item content stagger or auto ①②③.** Collection lists enter as one card; structure comes from title chip, pair keys, and spacing. Set `markers: true` only when ordinals are intentional.

`energy_band` picks the numbers (`CARD_BAND_TIMING`):

| Band | enter_duration | line stagger (opt-in only) | hold_after landing |
| --- | --- | --- | --- |
| `low` | 0.55s | 0.42s | 0.8s |
| `medium` | 0.42s | 0.34s | 1.0s |
| `high` | 0.30s | 0.26s | **1.5s** (heavy hits need double rest) |

Hard pacing rules (quality-checked as `card_gap_too_tight` / `card_landing_no_rest`):

- **Hold after landing**: after a card settles, nothing competes for `hold_after` seconds.
- **Landing near beat end is a bug**: the last card must have `hold_after` of readable stillness before its visible window closes.
- `bar`: a horizontal rule expands after the card lands (in-card expression for whole-card enters).
- `settle`: tiny scale-down/return after a slap to give weight.

Avoid bounce, elastic, or exaggerated back-ease motion on the card shell. A good card feels placed, not tossed. (`stagger_list` items may carry a mild `back.out` settle — only when that enter is explicitly chosen.)

## Acceptance Checklist

- The card exists because the beat contains a remembered structure.
- The selected type is the smallest accurate type.
- The visible copy is not subtitle duplication.
- The card enters after the micro-scene is readable unless using `handoff_hide`.
- The card does not cover the face, hands, or primary action.
- The beat still has one primary anchor and at most one secondary focus.
- Removing the card leaves the micro-scene emotionally readable; keeping the card makes the idea easier to remember.
