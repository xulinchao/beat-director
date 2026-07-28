import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createCodexImageJobs } from "../src/adapters/imagegen/codex-imagegen-backend.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";

const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "codex-imagegen-adapter-"));
try {
  const storyboard = hydrateStoryboard({
    schema_version: "1.1",
    project_id: "codex-imagegen-compatibility",
    source: { srt_file: "storyboard/input.srt", audio_file: "audio.wav", audio_duration: 4 },
    canvas: { width: 1080, height: 1920, fps: 30 },
    canvas_rationale: "vertical test canvas for image-job routing",
    mode: "full-image",
    style_anchor: "clean editorial illustration",
    style_rationale: "keeps the adapter test deterministic",
    visual_system: {
      preset_id: "cinematic-narrative",
      rationale: "full-image compatibility fixture",
    },
    characters: { reader: "Chinese reader, navy linen robe, round glasses" },
    beats: [{
      beat_id: "beat_001",
      start: 0,
      end: 4,
      duration: 4,
      text: "Compatibility test.",
      intent: "Verify image jobs",
      visual_event: "The reader opens a book",
      visual_mode: "full-image",
      characters: ["reader"],
      scene: {
        type: "full_frame",
        description: "Reader opening a book",
        prompt: "Chinese reader opening an old book, no text",
        image_file: "assets/scenes/beat_001.png",
        image_source: "generated",
        fit: "cover",
      },
      props: [],
      cards: [],
      effects: [],
    }],
  });

  const first = createCodexImageJobs(temporaryRoot, storyboard);
  assert.deepEqual(first.jobs.map((job) => job.status), ["ready", "waiting-for-reference"]);

  fs.mkdirSync(path.join(temporaryRoot, "assets", "characters"), { recursive: true });
  fs.writeFileSync(path.join(temporaryRoot, "assets", "characters", "reader.png"), "character-v1");
  const second = createCodexImageJobs(temporaryRoot, storyboard, first);
  assert.deepEqual(second.jobs.map((job) => job.status), ["complete", "ready"]);

  fs.mkdirSync(path.join(temporaryRoot, "assets", "scenes"), { recursive: true });
  fs.writeFileSync(path.join(temporaryRoot, "assets", "scenes", "beat_001.png"), "scene-v1");
  const third = createCodexImageJobs(temporaryRoot, storyboard, second);
  assert.deepEqual(third.jobs.map((job) => job.status), ["complete", "complete"]);

  const revised = hydrateStoryboard({
    ...storyboard,
    beats: storyboard.beats.map((beat) => ({
      ...beat,
      scene: { ...beat.scene, prompt: "Chinese reader closing an old book, no text" },
    })),
  });
  const fourth = createCodexImageJobs(temporaryRoot, revised, third);
  assert.equal(fourth.jobs[1].status, "stale");
  console.log("OK Codex image-gen job ordering and stale-asset detection");
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
