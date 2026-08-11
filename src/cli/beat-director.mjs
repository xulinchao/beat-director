#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkOpenMontage } from "./upstream-check.mjs";
import { recommendStyle } from "../workflows/style-recommendation.mjs";
import { renderChineseBeatReview } from "../workflows/storyboard-review.mjs";
import { hydrateStoryboard } from "../core/storyboard-hydrate.mjs";
import {
  planStoryboardCompositions,
  recommendCompositionPlans,
} from "../core/shot-bridge.mjs";
import { readStoryboard } from "../core/storyboard-io.mjs";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(moduleDir, "..", "..");
const rawArgs = process.argv.slice(2);
const command = rawArgs[0] || "help";
const args = rawArgs.slice(1);

function value(name, fallback = null) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}

function withoutOption(name) {
  const index = args.indexOf(name);
  if (index < 0) return [...args];
  return args.filter((_, itemIndex) => itemIndex !== index && itemIndex !== index + 1);
}

function runNode(script, scriptArgs, cwd) {
  const result = spawnSync(process.execPath, [path.join(repositoryRoot, script), ...scriptArgs], {
    cwd,
    encoding: "utf8",
    stdio: "inherit",
  });
  process.exit(result.status ?? 1);
}

function help() {
  console.log(`BeatDirector

Usage:
  beat-director create <project> --srt <file.srt> --audio <audio>
  beat-director <status|review|approve|assets-plan|assets|build|validate|cards|check|render> [--workspace <dir>]
  beat-director recommend-style --srt <file.srt> [--theme <theme-id>]
  beat-director recommend-composition --job <visual-job> [--mode enclosed] [--previous <signature,signature>]
  beat-director plan-compositions [--workspace <dir>] [--samples 5]
  beat-director review-beat --beat <beat_id> [--workspace <dir>]
  beat-director sync [--workspace <dir>]
  beat-director upstream-check [--path <OpenMontage checkout>] [--json]
`);
}

if (command === "help" || command === "--help" || command === "-h") {
  help();
} else if (command === "create") {
  runNode("scripts/create-workspace.mjs", args, repositoryRoot);
} else if (command === "recommend-style") {
  const srtFile = value("--srt");
  if (!srtFile) throw new Error("Provide --srt <file.srt>");
  const source = fs.readFileSync(path.resolve(srtFile), "utf8");
  const result = recommendStyle(source, { theme_id: value("--theme") });
  console.log(JSON.stringify(result, null, 2));
} else if (command === "recommend-composition") {
  const visualJob = value("--job");
  if (!visualJob) throw new Error("Provide --job <visual-job>");
  const result = recommendCompositionPlans({
    visual_job: visualJob,
    mode: value("--mode", "enclosed"),
    scene_type: value("--scene-type", "micro_scene"),
    previous_compositions: String(value("--previous", ""))
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    limit: Number(value("--limit", 3)),
  });
  console.log(JSON.stringify(result, null, 2));
} else if (command === "plan-compositions") {
  const workspace = path.resolve(value("--workspace", process.cwd()));
  const storyboard = hydrateStoryboard(readStoryboard(workspace));
  const result = planStoryboardCompositions(storyboard, {
    candidate_limit: Number(value("--candidates", 12)),
    beam_width: Number(value("--beam-width", 48)),
    sample_limit: Number(value("--samples", 5)),
  });
  console.log(JSON.stringify(result, null, 2));
} else if (command === "review-beat") {
  const beatId = value("--beat");
  if (!beatId) throw new Error("Provide --beat <beat_id>");
  const workspace = path.resolve(value("--workspace", process.cwd()));
  console.log(renderChineseBeatReview(hydrateStoryboard(readStoryboard(workspace)), beatId));
} else if (command === "upstream-check") {
  const localDefault = String.raw`I:\Project\Git\OpenMontage`;
  const fallback = fs.existsSync(localDefault) ? localDefault : null;
  const checkout = value("--path", process.env.BEAT_DIRECTOR_OPENMONTAGE_PATH || fallback);
  if (!checkout) throw new Error("Provide --path or BEAT_DIRECTOR_OPENMONTAGE_PATH");
  const result = checkOpenMontage(checkout);
  if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`OpenMontage: ${result.current_commit}`);
    console.log(`Pinned: ${result.pinned_commit} (${result.matches_pin ? "match" : "different"})`);
    console.log(`Selected files: ${result.selected_files.length - result.missing_files.length}/${result.selected_files.length} present`);
    console.log("Copied files: 0 (read-only reference)");
  }
} else if (command === "sync") {
  const workspace = path.resolve(value("--workspace", process.cwd()));
  runNode("scripts/compile-storyboard.mjs", [], workspace);
} else if (new Set(["status", "review", "approve", "assets-plan", "assets", "build", "validate", "cards", "check", "render"]).has(command)) {
  const workspace = path.resolve(value("--workspace", process.cwd()));
  const pipelineArgs = withoutOption("--workspace");
  runNode("scripts/pipeline.mjs", [command, ...pipelineArgs], workspace);
} else {
  help();
  process.exitCode = 2;
}
