# Copy Analysis: From Argument to Visual Proposition

Run this as scratch reasoning before authoring `beats.json`. It adds no Schema
fields, creates no second source of truth, and does not decide the number of
scene, prop, or card layers.

The goal is to prove what a passage does in the argument before deciding what
the viewer should see. Never jump directly from narration nouns to props,
locations, or persistent motifs.

## Six-pass preflight

1. **Recover logical units.** SRT cues are timing evidence, not shots. Group
   adjacent cues around complete claims and discourse operators such as but,
   because, therefore, rather than, more importantly, and finally. A connector
   alone is not a Beat.
2. **Label the rhetorical job.** Choose one primary role: `setup`, `claim`,
   `objection`, `evidence`, `cause`, `contrast`, `escalation`, `reframe`,
   `instruction`, or `payoff`. The role describes the sentence's job in the
   argument, not a layout preset.
3. **Write the audience delta.** State what the audience believes, expects, or
   feels before the unit and what must change after it. No material delta often
   means the line belongs to the previous Beat or is a deliberate hold.
4. **Choose a representation strategy.** Use `literal_action` for visible
   action, `text_statement` for exact claims and definitions, `card_structure`
   for lists/contrasts/rules, `diagram_relation` for systems, `visual_metaphor`
   only for an abstract relation that passes the metaphor gate,
   `emotional_hold` for digestion, or `hybrid` for one action plus necessary
   exact text.
5. **Compress to one imageable relation.** Write: subject + physical action or
   state change + necessary object + visible result. Do not include style,
   camera, layout, or decoration.
6. **Protect continuity and payoff.** Identity continuity does not imply
   setting or prop continuity. Every carried element needs a current semantic
   duty. Do not perform a later reveal or decisive action early. A recurring
   motif needs an introduce-transform-resolve lifecycle.

## Scratch template

Do not copy this block into `beats.json`:

```text
source span:
literal claim:
rhetorical role:
relation to previous:
audience before:
audience after:
payload type:
representation strategy:
visual proposition:
required elements:
identity_carry:
active_elements:
retired_elements:
forbidden inference:
motif state:
```

Map only the approved conclusions into existing fields:

- audience after -> `intent`
- observable change in the visual proposition -> `visual_event`
- rhetorical role -> `director.narrative_role`
- learned/felt payload -> `director.information_role`
- representation and temporal behavior -> `unit_plan` plus scene/props/cards
- justified motif carry -> `continuity` and `continuity_note`; default ordinary props/places to `retired_elements`

Discard the scratch pass, then expand `visual_job`, composition, energy, and
shot details in the existing director order.

Before Shot Bridge, reject noun-first props, actions that contradict the copy,
early payoff theft, symbol riddles for exact information, and motifs carried
only because they appeared in the previous shot.
