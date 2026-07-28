# Rhythm

Use SRT lines as timed source material, not as storyboard units.

## Unit Hierarchy

```text
video -> Dramatic Beat -> SRT cue
```

- Dramatic Beat: the smallest audience-understanding or emotion change. One Beat becomes one Scene and one primary HyperFrames clip.
- SRT cue: timing and exact narration wording. One or more adjacent cues may belong to one Beat.

## Default Beat Length

- 2-3s: acceptable for hook, pause, or punchline.
- 3-8s: normal.
- 8-10s: acceptable for quote or concept.
- Over 10s: split unless the audio line is unusually dense and visually stable.

## New Beat Triggers

Start a new beat when one of these changes:

- Topic changes.
- Emotion changes.
- Subject or visual anchor changes.
- The text introduces a contrast: but, however, not X but Y.
- The text names a concept, quote, or memorable line.
- There is a strong pause.
- Current beat has passed 5s and the next line is not tightly connected.

Do not split only because a subtitle cue ends, a sentence contains a comma, or another image could be generated. Every Beat must state one intent and one observable `visual_event`.

## Short Script Rule

For scripts under 60s, skip Act-level planning. Group directly into 5-9 beats.

## Long Script Rule

Keep the same Beat rule for long scripts. The current compiler always emits one composition; do not invent Act/Scene files or a split plan that the compiler cannot execute. If long-form splitting is implemented later, add it as a separate compiled extension.
