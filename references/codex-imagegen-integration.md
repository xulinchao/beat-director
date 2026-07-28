# Codex Image-Gen Integration

Codex `image-gen` is the default `full-image` asset backend. It is an Agent tool, not a local executable and not an API that Node scripts can call.

```text
approved beats.json
  -> npm run assets:plan
  -> storyboard/image-jobs.json
  -> Codex image-gen executes jobs in order
  -> approved assets/characters/... and assets/scenes/... paths
  -> npm run assets verifies current input hashes
  -> existing HyperFrames builder and renderer
```

## Workflow Principles

The local implementation keeps the asset workflow deterministic:

- one project-level character pool;
- reusable character reference sheets before scene generation;
- one keyframe/full-image job per Beat;
- review-before-generation cost gate;
- stable output paths and job ids;
- input hashes and reference-image hashes for stale-asset detection;
- per-job status: `ready`, `waiting-for-reference`, `stale`, or `complete`;
- generated reports remain disposable projections of `beats.json`.

## Agent Execution Contract

After explicit approval:

1. Run `npm run assets:plan`.
2. Read `storyboard/image-jobs.json`.
3. Execute `character-reference` jobs before `full-image-scene` jobs.
4. For `operation: "edit-with-references"`, include every existing `reference_files` path in the image-gen call.
5. Save the image to the exact project-relative `output` path.
6. Regenerate jobs marked `stale`; skip jobs marked `complete`.
7. Run `npm run assets` to verify completion before build.

The job manifest is derived. Never hand-edit it; revise `beats.json`, regenerate the Chinese review, approve the new hash, and rerun the plan.

Adapter regression check:

```powershell
node scripts/codex-imagegen-compat-test.mjs
```
