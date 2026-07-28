# Recipe Intake Protocol

How to grow BOX / motion recipes from Shotcraft Gallery **without engineering drift**.

Goal: stable feel, small catalog, every new recipe locked by docs + code constants + tests.

## When To Look At Gallery

After style/theme is locked (`visual_system` / theme pack), and after `energy_direction` + `energy_band` are set for the beat:

```text
need staged packaging?
  no  → plain cards[] is enough
  yes → check local catalog (box-recipes.md + src/motion-system/box-recipes.mjs)
        missing? → optional Gallery browse for cousins
        match intent? → distill into ONE new BD recipe
```

Do **not** scan all 106 Shotcraft cards on every project. Browse only when local catalog cannot express the hit.

Gallery: https://vincentwei1021.github.io/video-shotcraft/

## Hard Rules (anti-drift)

1. **Port parameters, never vendor runtime.** No Remotion import, no runtime adapter for Shotcraft. But the numbers must come from source: Shotcraft is Apache-2.0, so translating tuned values into GSAP is allowed and expected.
2. **Read the exact demo source before claiming an intake.** The recipe card gives semantics; the demo TSX holds the tuned truth (eases, frame ratios, known-pitfall parameters). Convert frames → seconds (30fps), `Easing.in(quad)` → `power2.in`, etc. Record the source card + demo file path in the recipe doc. Reading only the markdown card is **not** a completed distillation.
3. **One recipe per change set** unless the user explicitly asks for a batch.
4. **Docs before code.** Add the recipe card to `references/box-recipes.md` first (energy gate, hold budget, pitfalls, fallback).
5. **Registry next.** Add timing constants to `src/motion-system/box-recipes.mjs` (ids + holds + enters). Magic numbers must not live only in Agent prose.
6. **Test before claim.** Unit test asserts registry numbers and energy gates. `npm test` must pass.
7. **Compiler later.** Do not expand HyperFrames timeline for a recipe until the registry + docs + test exist. Until then, fallback = expand to `cards[]` per the recipe card.
8. **Cousin note only.** Record Shotcraft names as “cousins (parameters ported, no code dependency)” — not dependencies.
9. **Catalog freeze default.** Prefer reuse `slam-stack` / plain cards. New recipes need a named teaching gap they solve.

## Test Ladder (required)

| Step | What | Pass criteria |
| --- | --- | --- |
| T0 Docs | `box-recipes.md` entry complete | energy gate, duration, pitfalls, fallback |
| T1 Registry | `box-recipes.mjs` constants | id listed; holds/enters numeric |
| T2 Unit | `tests/core.test.mjs` (or dedicated) | asserts registry + energy→motion mapping |
| T3 Self-check | `npm.cmd run check:all` | green |
| T4 Optional smoke | temp workspace **one beat only** | review shows energy; build HTML; no full film required |

Stop after T3 for most intakes. T4 only when validating a new kinetic feel against HyperFrames seek.

## Energy Path (already in compiler)

`director.energy_band` / `energy_direction` → `motionDefaultsFromEnergy` inside `hydrateBeat` → `motion.intensity` / enter timing.

Author `beat.motion.*` always wins over energy defaults.

Quality warnings:

- missing energy on ≥3-beat boards
- more than 3 `high`+`slam` peaks

## BOX Path (staged)

```text
today:   docs + registry + card fallback
next:    boxes[] hydrate validation
later:   GSAP compiler for slam-stack item gaps
```

Do not implement a second animation system outside `motion-system/` + HyperFrames adapters.

## Intake Checklist (copy into PR / session note)

```text
[ ] Style/theme already approved for the project
[ ] Energy fields named for the target beat
[ ] Local catalog checked first
[ ] Gallery cousin named (or "none — original")
[ ] box-recipes.md updated
[ ] box-recipes.mjs updated
[ ] unit test added/updated
[ ] check:all green
[ ] No Remotion / no vendor path
[ ] Fallback expansion written for Agent use
```

## Reject These Drifts

- Adding recipes “because Gallery has them”
- Encoding Shotcraft frame counts as required HF behavior without BD hold semantics
- Per-workspace one-off GSAP that never enters the registry
- Growing adapters for foreign runtimes
