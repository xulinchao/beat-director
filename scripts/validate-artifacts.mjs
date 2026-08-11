import fs from "node:fs";
import { createAssetManifest } from "../src/core/asset-manifest.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { renderChineseReview, renderPrompts } from "../src/workflows/storyboard-review.mjs";
import { renderCompositionPlanReport } from "../src/workflows/composition-plan-report.mjs";
import { readJson, readStoryboard, readText, requireApproval, storyboardHash, workspacePaths } from "../src/core/storyboard-io.mjs";
import { renderBeatClip } from "../src/adapters/hyperframes/clips.mjs";
import { renderHyperframesDocument } from "../src/adapters/hyperframes/document.mjs";

const root = process.cwd();
const paths = workspacePaths(root);
let warningCount = 0;

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exitCode = 1;
}

function warn(message) {
  warningCount += 1;
  console.warn(`WARN ${message}`);
}

function attrsFromTag(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([:\w-]+)\s*=\s*"([^"]*)"/g)) attrs[match[1]] = match[2];
  return attrs;
}

function hasClass(attrs, className) {
  return (attrs.class || "").split(/\s+/).includes(className);
}

function findBeatClips(source) {
  const clips = [];
  const starts = [...source.matchAll(/<div\b[^>]*\bid="beat_\d+"[^>]*>/g)];
  for (const [index, match] of starts.entries()) {
    const divAttrs = attrsFromTag(match[0]);
    if (!hasClass(divAttrs, "clip")) continue;
    const nextStart = starts[index + 1]?.index ?? source.length;
    const block = source.slice(match.index, nextStart);
    const images = [...block.matchAll(/<img\b[^>]*>/g)].map((item) => attrsFromTag(item[0]));
    const primaryImage = images.find((attrs) => hasClass(attrs, "primary-scene"));
    const sceneNodes = [...block.matchAll(/<(?:div|img)\b[^>]*>/g)].map((item) => attrsFromTag(item[0]));
    const primary = sceneNodes.find((attrs) => hasClass(attrs, "primary-scene-motion"))
      || sceneNodes.find((attrs) => hasClass(attrs, "primary-scene"))
      || primaryImage;
    clips.push({
      attrs: divAttrs,
      image: primaryImage?.src || "",
      primary,
      propCount: images.filter((attrs) => hasClass(attrs, "prop-layer")).length,
      cardCount: [...block.matchAll(/class="[^"]*\btext-card\b[^"]*"/g)].length,
      effectCount: [...block.matchAll(/class="[^"]*\beffect-layer\b[^"]*"/g)].length,
      captionCount: [...block.matchAll(/class="[^"]*\bcaption-layer\b[^"]*"/g)].length,
      layers: [...block.matchAll(/<(?:div|img)\b[^>]*\bclass="[^"]*\bsupport-layer\b[^"]*"[^>]*>/g)].map((item) => attrsFromTag(item[0])),
    });
  }
  return clips;
}

function findRoot(source) {
  for (const match of source.matchAll(/<div\b[^>]*>/g)) {
    const attrs = attrsFromTag(match[0]);
    if (attrs["data-composition-id"] === "main") return attrs;
  }
  return null;
}

function findAudio(source) {
  for (const match of source.matchAll(/<audio\b[^>]*>/g)) {
    const attrs = attrsFromTag(match[0]);
    if (hasClass(attrs, "clip")) return attrs;
  }
  return null;
}

const storyboard = hydrateStoryboard(readStoryboard(root));
const requiredArtifacts = [["review", paths.review], ["prompts", paths.prompts], ["asset manifest", paths.assetManifest], ["HTML", paths.html]];
if (storyboard.directing_plan?.shot_bridge?.enabled) {
  requiredArtifacts.push(["composition plan", paths.compositionPlan]);
}
for (const [label, file] of requiredArtifacts) {
  if (!fs.existsSync(file)) fail(`${label} artifact is missing`);
}
if (process.exitCode) process.exit(1);

const beats = storyboard.beats || [];
const sourceHash = storyboardHash(storyboard);
const assetManifest = readJson(paths.assetManifest);

try {
  requireApproval(root, storyboard);
} catch (error) {
  fail(error.message);
}

if (process.exitCode) process.exit(1);

const review = readText(paths.review);
const prompts = readText(paths.prompts);
const compositionPlan = storyboard.directing_plan?.shot_bridge?.enabled
  ? readText(paths.compositionPlan)
  : null;
const html = readText(paths.html);
const expectedReview = renderChineseReview(storyboard);
const expectedPrompts = renderPrompts(storyboard);
const expectedCompositionPlan = storyboard.directing_plan?.shot_bridge?.enabled
  ? renderCompositionPlanReport(storyboard)
  : null;
const expectedManifest = createAssetManifest(root, storyboard);
const assetQualityByPath = new Map(
  (expectedManifest.assets || []).map((asset) => [asset.path, asset.quality || null]),
);
const canvas = storyboard.canvas || { width: 1440, height: 1080 };
const expectedDuration = Math.max(Number(storyboard.source?.audio_duration || 0), Number(beats.at(-1)?.end || 0));
const expectedClips = beats.map((beat, index) => renderBeatClip(
  beat,
  storyboard.mode,
  index,
  beats.length,
  beats[index + 1]?.start,
  expectedDuration,
  storyboard.visual_system,
  assetQualityByPath.get(beat.scene?.image_file) || null,
)).join("\n\n");
const expectedHtml = renderHyperframesDocument({
  storyboard,
  clips: expectedClips,
  canvas,
  duration: expectedDuration,
  audioFile: storyboard.source.audio_file,
  sourceHash,
});
const clips = findBeatClips(html);
const rootAttrs = findRoot(html);
const audio = findAudio(html);
const reviewBeatCount = [...review.matchAll(/^##\s+beat_\d+/gim)].length;
const promptBeatCount = [...prompts.matchAll(/^##\s+BEAT_\d+/gim)].length;

if (review !== expectedReview) fail("review.zh-CN.md is not the deterministic projection of beats.json");
if (prompts !== expectedPrompts) fail("prompts.md is not the deterministic projection of beats.json");
if (expectedCompositionPlan != null && compositionPlan !== expectedCompositionPlan) {
  fail("composition-plan.zh-CN.md is not the deterministic projection of beats.json");
}
if (JSON.stringify(assetManifest) !== JSON.stringify(expectedManifest)) fail("assets-manifest.json is not the complete current projection of beats.json and asset files");
const stripStudioIds = (value) => value.replace(/\sdata-hf-id="[^"]*"/g, "");
if (stripStudioIds(html) !== stripStudioIds(expectedHtml)) fail("index.html is not the current deterministic build of beats.json");
if (reviewBeatCount !== beats.length) fail(`review.zh-CN.md has ${reviewBeatCount} beats, expected ${beats.length}`);
if (promptBeatCount !== beats.length) fail(`prompts.md has ${promptBeatCount} beats, expected ${beats.length}`);
if (clips.length !== beats.length) fail(`index.html has ${clips.length} clips, expected ${beats.length}`);
if (!rootAttrs) fail("index.html has no main composition root");
if (rootAttrs?.["data-storyboard-sha256"] !== sourceHash) fail("index.html was not built from the approved beats.json");
if (html.includes("\uFEFF")) warn("index.html contains an embedded BOM character");

if (!audio) {
  fail("index.html has no audio clip");
} else {
  for (const attr of ["id", "src", "data-start", "data-duration", "data-track-index"]) {
    if (!audio[attr]) fail(`audio clip missing ${attr}`);
  }
  if (audio.src !== storyboard.source.audio_file) fail("audio clip path does not match source.audio_file");
}

for (const [index, beat] of beats.entries()) {
  const clip = clips[index];
  if (!clip) continue;
  const transitionDuration = index === 0 ? 0 : Number(beat.transition_in.duration || 0);
  const expectedStart = Math.max(0, beat.start - transitionDuration);
  const expectedRenderEnd = index < beats.length - 1 ? Number(beats[index + 1].start) : expectedDuration;
  const expectedClipDuration = expectedRenderEnd - expectedStart;
  const attrs = clip.attrs;

  if (attrs.id !== beat.beat_id) fail(`${beat.beat_id} clip id mismatch: ${attrs.id}`);
  if (Math.abs(Number(attrs["data-start"]) - expectedStart) > 0.01) fail(`${beat.beat_id} render start mismatch`);
  if (Math.abs(Number(attrs["data-duration"]) - expectedClipDuration) > 0.01) fail(`${beat.beat_id} render duration mismatch`);
  if (Math.abs(Number(attrs["data-render-end"]) - expectedRenderEnd) > 0.01) fail(`${beat.beat_id} render end mismatch`);
  if (Math.abs(Number(attrs["data-beat-start"]) - beat.start) > 0.01) fail(`${beat.beat_id} narration start mismatch`);
  if (Math.abs(Number(attrs["data-beat-end"]) - beat.end) > 0.01) fail(`${beat.beat_id} narration end mismatch`);
  if (attrs["data-transition-in"] !== beat.transition_in.type) fail(`${beat.beat_id} transition type mismatch`);
  if (clip.image !== (beat.scene.image_file || "")) fail(`${beat.beat_id} clip image mismatch`);
  if (clip.propCount !== beat.props.length) fail(`${beat.beat_id} prop layer count mismatch`);
  if (clip.cardCount !== beat.cards.length) fail(`${beat.beat_id} card layer count mismatch`);
  if (clip.effectCount !== beat.effects.length) fail(`${beat.beat_id} effect layer count mismatch`);
  if (clip.captionCount !== (beat.caption.enabled ? 1 : 0)) fail(`${beat.beat_id} caption layer count mismatch`);

  for (const field of ["data-motion-mode", "data-motion-enter", "data-motion-hold", "data-motion-exit", "data-motion-intensity"]) {
    if (clip.primary?.[field] == null) fail(`${beat.beat_id} primary scene missing ${field}`);
  }
  for (const [layerIndex, layer] of clip.layers.entries()) {
    for (const field of ["data-layer-start", "data-layer-duration", "data-layer-enter", "data-layer-exit"]) {
      if (layer[field] == null) fail(`${beat.beat_id} support layer[${layerIndex}] missing ${field}`);
    }
  }
}

const rootDuration = Number(rootAttrs?.["data-duration"]);
const expectedRootDuration = expectedDuration;
if (Math.abs(rootDuration - expectedRootDuration) > 0.05) fail(`root duration ${rootDuration}s does not match expected ${expectedRootDuration}s`);

if (!process.exitCode) {
  const suffix = warningCount ? `, ${warningCount} warning(s)` : "";
  console.log(`OK artifacts ${beats.length} reviewed beats, ${clips.length} clips, hash ${sourceHash.slice(0, 12)}${suffix}`);
}
