# Advanced Rhythm

Base energy decisions live in `references/energy-system.md`.  
These rules separate “technically moving” from “feels cut by a human.”

Distilled from V1 `advanced-rhythm` and video-shotcraft hold/energy-budget practice. Reimplemented as BeatDirector review language — not a Remotion or V1 HTML workflow.

## A. Expectation Grammar

### 1. Set up, then break

After two similar soft entrances, the third may slam. After several slaps, one hard still reads as a peak.

Rule of thumb: every 4–5 beats, change entrance family or energy band once on purpose.

### 2. Odd counts land better

Prefer 3 or 5 peer items over 4. If the source has four peers, split `1+3` or `3+1` across beats instead of one flat four-stack.

### 3. Visual weight conservation

Every on-screen element has weight. When a heavy element enters, another must lighten (fade, shrink, shift aside, leave).

Approx weights:

| Element | Weight |
| --- | --- |
| Large type / high-band slam card | heavy |
| High-saturation accent | heavy |
| Micro-scene at rest | medium |
| Small prop / quiet label | light |
| Empty stage / paper BG | light |

Same moment: ≤ 2 heavy elements. Hook and climax may drop to **1**.

## B. Time Budgets

### 4. Cognitive digest window

After information density rises, give stillness. Density ↑ → digest ↑.

| Change | Suggested stillness after impact |
| --- | --- |
| New concept | 0.5–1.0s |
| Number / KPI | 1.0–1.5s |
| Logic turn | 1.5–2.0s |
| Emotional punch | 2.0–3.0s |

This is why hard teaching moments go still, and soft bridges should keep flowing.

### 5. Duration contrast

Adjacent beats of nearly equal length feel mechanical.

Prefer intentional spread (example bands, not hard law):

- Punch / hook: ~2–4s
- Normal: ~4–7s
- Digest / quote: ~8–14s when narration supports it

Aim for noticeable duration contrast across neighbors (≥ ~30% when the audio allows). Quality already warns when three neighbors are nearly identical.

### 6. Density conservation

The eye cannot stay tense forever. Alternate tension and release across the piece:

```text
hook high → setup mid/low → turn high → proof mid with breathe → climax rare high + long hold → close mid/low
```

### 7. Golden pause slots

In a short piece, true long pauses (>2s with almost no visual change) are rare and expensive. Prefer them for:

1. Just after the hook lands
2. Just after the climax line
3. Just before a closing call / aftertaste

Elsewhere, avoid dead freezes longer than ~1.5s unless `energy.direction` is explicitly `breathe` and the narration is empty of new structure.

### 8. Hold/rest frame budget (Shotcraft bias)

When planning motion, **reserve rest first**:

- After a high-band impact: hold from `energy.hold_after_s` (often ≥ 0.7–1.0s)
- After a batch of support-layer motion: ≥ 0.5s true rest
- Opening hero action: give the primary scene time to exist before teaching layers pile on

Bias: too fast always returns for rework; too slow almost never does.

## C. Motion Continuity

### 9. Direction inertia

If the previous layer entered from the left, the next competing entrance should not suddenly come from the right without a centered transition beat.

To change direction: insert a center scale/fade bridge.

### 10. Fast in, slow out

Natural motion is asymmetric:

- Enter: `power3.out` / `power4.out`
- Exit: `.in` family

Do not exit with a snappy `.out` that feels cut off.

### 11. Same screen slot cannot fire twice in a row

Do not place two consecutive heavy card arrivals in the exact same anchor pocket. Alternate center / rail / yield, or change occlusion strategy so the eye clears the previous read.

## D. Narrative Economy

### 12. Not every line deserves a visual event

External captions carry verbatim speech. HyperFrames carry feeling and durable structure.

Use `breathe` or micro-scene-only for bridges so climax beats keep their energy budget.

### 13. Bookend for closure

Reuse one early visual token (number, question shape, color temperature) near the end. Closure is an energy move, not decoration.

## Troubleshooting

| Problem | Check rules |
| --- | --- |
| Feels flat | 1, 5, 6, energy curve |
| Viewer cannot keep up | 4, 8, 9, build hold-per-item |
| Motion feels wrong | 3, 10, 11 |
| Structure mushy | 2, 12, 13 |
| Machine-gun cards | energy `build`/`slam` + rule 8 |

## Related

- `references/energy-system.md` — direction / band / hold_after
- `references/rhythm.md` — Beat grouping from SRT
- `references/motion-system.md` — five-phase GSAP contract
- `src/core/storyboard-quality.mjs` — automated duration / motion repetition warnings
