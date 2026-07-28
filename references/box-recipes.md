# BOX Recipes

BOX recipes are BeatDirector's **shot recipe cards for packaging containers**.

A BOX is an animated container that presents an idea with impact: text, image, number, or a simple curve. It is closer to a game UI “BOX” or a Shotcraft lens recipe than to a static label.

```text
energy_direction + energy_band  →  pick recipe
theme overlay / component_skin  →  how the box looks
recipe                          →  how the box hits, holds, and queues
```

Upstream distill only: [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) recipe-card shape (intent, energy, duration, pitfalls). Implement in BD schema + GSAP. Do not vendor Remotion demos.

## What This Is / Is Not

| Layer | Job | Example |
| --- | --- | --- |
| `cards[]` type | What structure to remember | `concept`, `list`, `contrast` |
| Theme skin | Material / opacity / corners | `cut-label`, `paper-slip` |
| BOX recipe | Kinetic packaging pattern | `slam-stack` |

- Prefer a BOX recipe when the beat needs **staged impact** (念头 → 欲望 → 本能), not one overloaded list dump.
- Keep using plain `cards[]` when a single durable board write is enough.
- Opacity / solidity follows theme readability. Recipes do not ban translucent skins.

Status today: **authoring contract + registry timings** (`src/motion-system/box-recipes.mjs`). Full `boxes[]` → GSAP compiler is separate. Until then, expand a recipe into ordinary `cards[]` + motion that match the timing table. Intake rules: `references/recipe-intake.md`.

## Decision Order

1. Set `director.energy_direction` and `director.energy_band` (`references/energy-system.md`).
2. Ask: does this beat need a container performance, or a single card?
3. If yes, pick one `recipe` from the catalog.
4. Fill `items` (≤5; prefer 3). Align each item to narration time.
5. Leave skin to the resolved theme. Do not invent a second visual system per recipe.

## Schema Fields (draft)

Optional per-beat array. Parallel to `cards[]`; may replace a stepwise card plan when used.

```json
{
  "boxes": [
    {
      "id": "box_desire_stack",
      "recipe": "slam-stack",
      "payload": "text",
      "anchor": "center",
      "x": 0,
      "y": 0,
      "width": 420,
      "occlusion_strategy": "shift_scene",
      "items": [
        {
          "id": "item_1",
          "kind": "text",
          "title": "念头",
          "lines": ["一个闪过的想法"],
          "at": 0.4
        },
        {
          "id": "item_2",
          "kind": "text",
          "title": "欲望",
          "lines": ["想抓住它"],
          "at": 1.6
        },
        {
          "id": "item_3",
          "kind": "text",
          "title": "本能",
          "lines": ["身体先动了"],
          "at": 2.8
        }
      ],
      "recipe_params": {
        "hold_after_hit": 0.55,
        "enter_duration": 0.28,
        "settle": true
      }
    }
  ]
}
```

### Field notes

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Stable id for HTML / timeline |
| `recipe` | yes | Catalog key, e.g. `slam-stack` |
| `payload` | yes | Dominant cargo: `text` \| `image` \| `number` \| `curve` |
| `items` | yes | Ordered payloads; each lands once |
| `items[].kind` | yes | Same enum as `payload`, or mixed when recipe allows |
| `items[].at` | yes | Seconds from beat start when this item hits |
| `items[].title` / `lines` | for text | Visible copy; no English meta labels |
| `items[].image_file` | for image | Project-relative asset |
| `items[].value` | for number | Display number / unit split later |
| `anchor` / `x` / `y` / `width` | no | Stage placement; default center teaching box |
| `occlusion_strategy` | no | Same vocabulary as cards |
| `recipe_params` | no | Overrides within the recipe's allowed knobs only |

Validation direction (when wired):

- `recipe` must be a known catalog id.
- Item count and `at` spacing must satisfy the recipe's min hold.
- `director.energy_direction` / `energy_band` should be compatible with the recipe's energy gate.

## Recipe Card Format

Every recipe in this file uses the same shape (Shotcraft-inspired, BD-owned):

```text
id / one-liner
when to use
energy gate (direction + band)
duration budget
item rules
timing table (GSAP-facing)
pitfalls
fallback expansion (until compiler exists)
```

---

## Catalog

### `slam-stack`

**One-liner:** Peer ideas slam in one by one; each hit holds; the previous item softens so the new one owns the stage.

**When to use:**

- Narration enumerates 2–5 peer concepts that must be understood in sequence (念头 / 欲望 / 本能).
- Energy is impact or staged build, not a calm quote reveal.
- A single `list` card would feel like a dump; separate beats would break the spoken chain.

**Energy gate:**

| Compatible | Prefer |
| --- | --- |
| `energy_direction`: `slam` or `build` | `slam` for punchy teaching; `build` when accumulation matters more than shock |
| `energy_band`: `medium` or `high` | `high` only if this is a film peak; otherwise `medium` |

Do not use for `breathe` bridges or long `quote` reading.

**Duration budget (inside one beat):**

| Phase | Typical |
| --- | --- |
| Enter per item | 0.22–0.32s (`power4.out` or firm scale settle) |
| Hold after each hit | ≥0.45s medium / ≥0.60s high before next item starts |
| Soften previous | 0.20–0.30s overlap into the next enter (opacity/scale down, not exit-off) |
| Final hold | ≥0.70s after the last item lands |
| Total for 3 items | often 3.0–5.0s of beat time; do not crush into <2.2s |

**Item rules:**

- Prefer **3** items; allow 2 or 5; avoid 4 when possible (odd-count rule).
- Each item is one memory unit: short title + ≤2 lines.
- Default payload `text`. `number` allowed as title-scale digits. `image` only if the image is the concept mark, not a second scene.
- Keep one shared stage slot (usually center or right rail). Do not teleport each item to a new corner.

**Timing table (compiler target):**

| Step | Action |
| --- | --- |
| `at[i]` | Item `i` enters with slap/scale (from ~1.12 → 1.0) |
| `at[i] + enter` | Optional 1–2 frame settle |
| until `at[i+1] - 0.05` | True readable hold; no competing prop entrance |
| near `at[i+1]` | Item `i` deemphasizes (e.g. opacity → 0.35–0.55, scale → 0.92) while `i+1` slams |
| after last | Hold; exit only with beat handoff |

Map to five phases at beat level: repeated mini-enters live inside `hold` / `emphasis`; beat `enter` still establishes the micro-scene first.

**Pitfalls:**

- Machine-gun: next item starts before hold finishes → teaching becomes noise.
- All items visible at full weight together → weight budget broken (see `energy-rhythm.md`).
- Using `slam-stack` twice as the hero move in one short film → second hit feels weaker; demote the second to a quiet list.
- Static `layout.x` bias to “make room” → use `occlusion_strategy` motion instead.
- English meta on items (`01 / instinct`) → forbidden on visible faces.

**Fallback expansion (until BOX compiler exists):**

Emit N mini `cards[]` (usually `concept`), same anchor, staggered `start` = each `items[].at`, `motion.enter = slap`, and set scene `occlusion_strategy` once for the group. Keep copy and hold timings identical to this recipe.

**Shotcraft cousins (concepts only):** `slam-entrance-moves`, `list-stack-press` (weight on land), montage “hold after punch”. Not a 1:1 port.

---

## Choosing A Recipe

| Beat need | Start with |
| --- | --- |
| Peer terms slam in sequence | `slam-stack` |
| Single named idea, one hit | plain `cards[]` + `slap` (no BOX yet) |
| Calm definition / quote | plain `cards[]` + `reveal` |
| X vs Y coexistence | plain `contrast` card plan (future: `versus-hold` recipe) |

Add new recipes to this catalog before inventing one-off timeline code. New recipes need: energy gate, hold budget, pitfalls, and a fallback expansion.

## Related

- `references/energy-system.md` — direction + band before recipe pick
- `references/energy-rhythm.md` — digest windows and weight budget
- `references/cards.md` — structure types and skins
- `references/motion-system.md` — five-phase compiler contract
- `docs/upstreams/video-shotcraft.zh-CN.md` — upstream boundary
