import fs from "node:fs";
import path from "node:path";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { readJson, readStoryboard, requireApproval, storyboardHash, workspacePaths } from "../src/core/storyboard-io.mjs";
import { renderBeatClip } from "../src/adapters/hyperframes/clips.mjs";
import { renderHyperframesDocument } from "../src/adapters/hyperframes/document.mjs";

const root = process.cwd();
const paths = workspacePaths(root);
const beatsPath = paths.beats;
const outputPath = path.join(root, "index.html");

const storyboard = hydrateStoryboard(readStoryboard(root));
const beats = storyboard.beats || [];

if (!beats.length) {
  throw new Error("storyboard/beats.json has no beats");
}
if (storyboard.composition_plan?.strategy && storyboard.composition_plan.strategy !== "single") {
  throw new Error("Only composition_plan.strategy=single is executable in the current builder; do not declare scene/act splitting until its compiler exists");
}

requireApproval(root, storyboard);

const canvas = storyboard.canvas || { width: 1440, height: 1080 };
const duration = Math.max(storyboard.source?.audio_duration || 0, beats.at(-1)?.end || 0);
const audioFile = storyboard.source?.audio_file || "audio.mp3";
const sourceHash = storyboardHash(storyboard);
const assetManifest = readJson(paths.assetManifest);
const assetQualityByPath = new Map(
  (assetManifest.assets || []).map((asset) => [asset.path, asset.quality || null]),
);
const clips = beats.map((beat, index) => renderBeatClip(
  beat,
  storyboard.mode,
  index,
  beats.length,
  beats[index + 1]?.start,
  duration,
  storyboard.visual_system,
  assetQualityByPath.get(beat.scene?.image_file) || null,
)).join("\n\n");
const html = renderHyperframesDocument({
  storyboard,
  clips,
  canvas,
  duration,
  audioFile,
  sourceHash,
});

fs.writeFileSync(outputPath, html, "utf8");
console.log(`Wrote ${path.relative(root, outputPath)} from approved beats.json (${sourceHash.slice(0, 12)})`);
