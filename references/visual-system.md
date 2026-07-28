# Visual System

BeatDirector resolves a reusable preset into a project-level snapshot stored in `beats.json`.

## Presets

- `editorial-minimal`: modern book notes and knowledge narration.
- `paper-explainer`: literature, classical text, and reading content.
- `cinematic-narrative`: full-image atmosphere and place-led narration.

Presets are original BeatDirector starting points. Modify the resolved snapshot during review when necessary.

## Tokens

Use tokens for:

- color
- typography
- spacing
- shape
- texture
- motion

Never hard-code a new card color or font inside one Beat when a token can express it.

## Component Skin

Card semantics and visual skin are separate:

```text
contrast data + editorial skin
contrast data + paper skin
contrast data + cinematic skin
```

The meaning stays stable while the skin changes.

## Quality Gates

- Body/background contrast must reach WCAG AA.
- Video body text must be at least 28px unless justified.
- Use one primary anchor and at most one secondary focus.
- Avoid simultaneous support layers that compete for focus.
- Keep full-image scenes cover-cropped.
- Center an unopposed enclosed micro-scene in its assigned region.
- Record the style rationale and tradeoffs.

Generic advice to add many decorations does not override this project's focus hierarchy.
