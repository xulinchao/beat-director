# External Knowledge Intake

Use external projects as evidence, not as an automatic feature backlog. An
external idea starts outside BeatDirector and moves inward only when the
outermost sufficient layer cannot solve a demonstrated local gap.

## Intake layers

| Layer | Purpose | Allowed output |
| --- | --- | --- |
| L0 Case | Preserve observations and counterexamples | `docs/cases/` note only |
| L1 Evidence | Test an existing BeatDirector contract | fixture, report, warning, validator |
| L2 Optional behavior | Package a proven but non-universal technique | workflow or recipe with fallback |
| L3 Core | Express an irreducible renderer-neutral decision | Schema/core change; exceptional |

Default to L0. Stop at the first layer that closes the gap.

## Required questions

Before code changes, record:

1. What BeatDirector failure does the source expose?
2. Can the current model already express the correct result?
3. Can a case, fixture, report, or warning close the gap?
4. Is the principle independent of subject, style, provider, and renderer?
5. Which module owns it, and which modules must remain unchanged?
6. What new state, fields, commands, dependencies, and documentation does it add?
7. Can it be removed without migrating canonical storyboards?

## Hard rules

1. **One concept per change set.** A source may contain many good ideas; intake still proceeds one demonstrated gap at a time.
2. **No Core by default.** A new Core value needs observable independence, renderer neutrality, failure of the existing vocabulary, and evidence from at least three materially different content/style cases.
3. **Derived before canonical.** Prefer reports, validators, authoring helpers, fixtures, and recipes over new `beats.json` fields.
4. **No foreign runtime.** Do not vendor or adapt an external renderer, provider, template system, prompt library, or framework unless the product contract is explicitly changed by the user.
5. **Evidence before compiler.** Reproduce the local gap in a fixture or report, then add the smallest deterministic rule that catches or resolves it.
6. **Fallback and removal are mandatory.** Optional behavior must have a plain existing-model fallback and a deletion path.
7. **State the complexity delta.** Every intake note lists what is added and, equally importantly, what is not added.

## Status vocabulary

- `observed`: recorded, not evaluated.
- `candidate`: a possible local gap has been named.
- `trial`: a bounded fixture/validator/workflow experiment exists.
- `adopted`: evidence and tests justify the selected layer.
- `parked`: useful, but current evidence or complexity budget is insufficient.
- `rejected`: conflicts with the product contract or duplicates existing behavior.
- `archived`: historical research, not part of the default path.

## Intake record

```text
Source and pinned revision:
Observed production failure:
Existing BeatDirector coverage:
Named local gap:
Selected layer (L0-L3):
Evidence/fixtures:
Added:
Not added:
Fallback:
Removal path:
Status:
```

Specialized protocols such as `recipe-intake.md` remain in force after this
general gate. Passing L0/L1 never grants permission to expand Schema or runtime.

