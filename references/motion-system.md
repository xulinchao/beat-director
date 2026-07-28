# Motion System

Choose kinetic intent first: `references/energy-system.md` (`energy_direction` + `energy_band`). Film-level timing: `references/energy-rhythm.md`.

Then express every primary animation with five phases:

```text
enter -> hold -> emphasis -> exit -> handoff
```

Energy selects **how hard and how long** each phase feels. Phases remain the compiler contract.

## Phase Roles

- `enter`: establish the primary visual.
- `hold`: maintain readable life without stealing attention.
- `emphasis`: highlight one planned moment.
- `exit`: final Beat only unless explicitly required.
- `handoff`: the next transition owns the outgoing Scene.

## Timing

- Offset the first entrance slightly instead of beginning every motion at exactly zero.
- Make exits shorter than entrances.
- Keep a UI stagger sequence under 500ms.
- Vary duration and easing by narrative weight.
- Limit the project to two or three transition families.

## Easing

- Entrances: `power3.out`, `power4.out`, or calm `sine.out`.
- Exits: `.in`.
- Moves between states: `.inOut`.
- Use linear motion only when mechanically or temporally justified.
- Do not use bounce, elastic, or strong overshoot unless the approved style is explicitly playful.

## HyperFrames Contract

- Build one paused timeline synchronously.
- Register `window.__timelines["main"]`.
- Use `data-duration` as composition duration.
- Keep all loops finite.
- Do not use clocks, unseeded randomness, async construction, or standalone render-critical GSAP tweens.
- Prefer transforms and opacity; do not animate layout properties.
- Prefer explicit `fromTo` states.
- Keep Scene transitions and internal entrances from applying the same transform twice.
