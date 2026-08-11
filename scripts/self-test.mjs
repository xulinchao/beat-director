import assert from "node:assert/strict";
import { renderHyperframesTimeline } from "../src/motion-system/hyperframes-timeline.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { analyzeStoryboardQuality } from "../src/core/storyboard-quality.mjs";
import { renderChineseReview, renderPrompts } from "../src/workflows/storyboard-review.mjs";
import { renderBeatClip } from "../src/adapters/hyperframes/clips.mjs";
import { resolveAssetBackend } from "../src/adapters/asset-router.mjs";
import { createCodexImageJobs } from "../src/adapters/imagegen/codex-imagegen-backend.mjs";

const storyboard = hydrateStoryboard({
  schema_version: "1.1",
  project_id: "self-test",
  source: {
    srt_file: "storyboard/srt-input.srt",
    audio_file: "audio.wav",
    audio_duration: 12,
  },
  canvas: { width: 1080, height: 1920, fps: 30 },
  canvas_rationale: "vertical mobile delivery",
  mode: "enclosed",
  style_anchor: "neutral test style",
  style_rationale: "keeps the test deterministic",
  style_tradeoffs: ["not decorative"],
  visual_system: {
    theme_id: "neutral-editorial",
    rationale: "self-test uses a stable theme pack",
  },
  beats: [{
    beat_id: "beat_001",
    srt_indices: [1],
    start: 0,
    end: 4,
    duration: 4,
    text: "测试口播",
    intent: "验证确定性投影",
    visual_event: "主场景进入后保持",
    director: {
      shot_size: "medium",
      framing: "centered",
      camera_movement: "static",
      shot_intent: "verify the reviewed scene contract",
      narrative_role: "evidence",
      information_role: "show deterministic output",
      hero_moment: false,
    },
    visual_mode: "enclosed",
    scene: {
      type: "micro_scene",
      description: "测试场景",
      image_file: "assets/scenes/beat_001.png",
      image_source: "generated",
      prompt: "test scene",
      fit: "contain",
      collision_rect: { x: 0.2, y: 0.1, w: 0.6, h: 0.8 },
    },
    layout: { anchor: "center", scale: 0.6, x: 0, y: 0 },
    props: [],
    cards: [],
    effects: [],
    caption: { enabled: true },
    transition_in: { type: "none", duration: 0 },
  }],
});

assert.equal(storyboard.beats[0].motion.mode, "static");
assert.deepEqual(storyboard.beats[0].caption.motion, { enter: "fade", exit: "fade" });

const reviewA = renderChineseReview(storyboard);
const reviewB = renderChineseReview(storyboard);
assert.equal(reviewA, reviewB);
assert.match(reviewA, /中文分镜审核版/);
assert.match(reviewA, /字幕：.*开启/);
assert.match(reviewA, /风格选择理由：.*keeps the test deterministic/);
assert.equal(analyzeStoryboardQuality(storyboard).blocking, false);
assert.equal(renderPrompts(storyboard), renderPrompts(storyboard));

const beat = {
  ...storyboard.beats[0],
  beat_id: "beat_002",
  start: 5,
  end: 8,
  duration: 3,
  transition_in: { type: "crossfade", duration: 0.3 },
};
const clip = renderBeatClip(beat, "enclosed", 1, 3, 10, 12);
assert.match(clip, /data-start="4\.7"/);
assert.match(clip, /data-render-end="10"/);
assert.match(clip, /data-duration="5\.3"/);
assert.match(clip, /data-content-center-x="50"/);
assert.match(clip, /width:75%/);

const timeline = renderHyperframesTimeline();
assert.match(timeline, /gsap\.timeline\(\{ paused: true \}\)/);
assert.match(timeline, /window\.__timelines\["main"\] = tl/);
assert.match(timeline, /effectiveEnter = "none"/);

assert.deepEqual(resolveAssetBackend(storyboard), { id: "native", mode: "enclosed" });
const fullImageStoryboard = hydrateStoryboard({
  ...storyboard,
  mode: "full-image",
  characters: { reader: "consistent reader in a dark blue robe" },
  beats: storyboard.beats.map((item) => ({
    ...item,
    visual_mode: "full-image",
    characters: ["reader"],
    scene: { ...item.scene, type: "full_frame" },
  })),
});
assert.deepEqual(resolveAssetBackend(fullImageStoryboard), { id: "codex-imagegen", mode: "full-image" });
const imageJobs = createCodexImageJobs(process.cwd(), fullImageStoryboard);
assert.equal(imageJobs.backend, "codex-imagegen");
assert.deepEqual(imageJobs.execution_order, ["character-reference", "full-image-scene"]);
assert.equal(imageJobs.jobs[0].output, "assets/characters/reader.png");
assert.deepEqual(imageJobs.jobs[1].reference_files, ["assets/characters/reader.png"]);
assert.match(imageJobs.jobs[1].prompt, /Identity lock/);

console.log("OK deterministic storyboard projections, backend routing, and clip timing");
