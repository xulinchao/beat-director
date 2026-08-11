import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { approvalStatus, hasStoryboardSourceTree, readJson, readStoryboard, workspacePaths } from "../src/core/storyboard-io.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { resolveAssetBackend } from "../src/adapters/asset-router.mjs";
import { renderChineseReview } from "../src/workflows/storyboard-review.mjs";

const root = process.cwd();
const command = process.argv[2] || "status";
const scriptRoot = path.dirname(fileURLToPath(import.meta.url));
const paths = workspacePaths(root);

function runNode(script, args = []) {
  const result = spawnSync(process.execPath, [path.join(scriptRoot, script), ...args], {
    cwd: root,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status || 1);
}

function runHyperframes(args) {
  const cliPath = path.join(root, "node_modules", "hyperframes", "bin", "hyperframes.mjs");
  if (!fs.existsSync(cliPath)) {
    console.error("HyperFrames CLI is not installed in this workspace. Run npm install before check/render.");
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: root,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.status !== 0) {
    if (result.error) console.error(result.error.message);
    console.error(`HyperFrames ${args[0] || "command"} failed.`);
    process.exit(result.status || 1);
  }
}

function requireWorkspace() {
  if (!fs.existsSync(paths.beats) && !hasStoryboardSourceTree(root)) {
    throw new Error("Run this command from a workspace containing storyboard/project.json or storyboard/beats.json");
  }
}

function showStatus() {
  requireWorkspace();
  const storyboard = hydrateStoryboard(readStoryboard(root));
  const status = approvalStatus(root, storyboard);
  const reviewPresent = fs.existsSync(paths.review);
  const reviewCurrent = reviewPresent
    && fs.readFileSync(paths.review, "utf8") === renderChineseReview(storyboard);
  const backend = resolveAssetBackend(storyboard);
  const missingAssets = [];
  for (const beat of storyboard.beats || []) {
    const assets = [beat.scene?.image_file, ...(beat.props || []).map((item) => item.image_file)].filter(Boolean);
    for (const asset of assets) if (!fs.existsSync(path.join(root, asset))) missingAssets.push(asset);
  }
  const assetManifest = fs.existsSync(paths.assetManifest) ? readJson(paths.assetManifest) : null;
  const assetsStatus = missingAssets.length
    ? `${missingAssets.length} missing`
    : !assetManifest
      ? "untracked"
      : assetManifest.storyboard_sha256 !== status.currentHash
        ? "stale (storyboard_changed)"
        : "complete";
  const htmlStatus = !fs.existsSync(paths.html)
    ? "missing"
    : fs.readFileSync(paths.html, "utf8").includes(`data-storyboard-sha256="${status.currentHash}"`)
      ? "current"
      : "stale (storyboard_changed)";
  console.log(`Storyboard: ${(storyboard.beats || []).length} beat(s), hash ${status.currentHash.slice(0, 12)}`);
  console.log(`Review: ${!reviewPresent ? "missing" : reviewCurrent ? "current" : "stale (compiler_changed)"}`);
  console.log(`Approval: ${status.approved && reviewCurrent ? "current" : !status.approved ? status.reason : "stale (review_compiler_changed)"}`);
  console.log(`Asset backend: ${backend.id} (${backend.mode})`);
  console.log(`Assets: ${assetsStatus}`);
  console.log(`HTML: ${htmlStatus}`);
}

requireWorkspace();

if (command !== "status") runNode("compile-storyboard.mjs");

if (command === "review") {
  runNode("validate-storyboard.mjs", ["--allow-missing-assets"]);
  runNode("generate-review.mjs");
} else if (command === "approve") {
  runNode("validate-storyboard.mjs", ["--allow-missing-assets"]);
  runNode("approve-storyboard.mjs");
} else if (command === "assets-plan") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs", ["--allow-missing-assets"]);
  runNode("generate-assets.mjs", ["--dry-run"]);
} else if (command === "assets") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs", ["--allow-missing-assets"]);
  runNode("generate-assets.mjs");
} else if (command === "build") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs");
  runNode("validate-assets.mjs");
  runNode("generate-asset-manifest.mjs");
  runNode("build-hyperframes.mjs");
  runNode("validate-artifacts.mjs");
} else if (command === "validate") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs");
  runNode("validate-assets.mjs");
  runNode("validate-artifacts.mjs");
} else if (command === "visual") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs");
  runNode("validate-assets.mjs");
  runNode("validate-artifacts.mjs");
  runNode("validate-visual.mjs");
} else if (command === "cards") {
  runNode("validate-storyboard.mjs", ["--allow-missing-assets"]);
  runNode("generate-card-contact-sheet.mjs");
} else if (command === "check") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs");
  runNode("validate-assets.mjs");
  runNode("validate-artifacts.mjs");
  runHyperframes(["check"]);
} else if (command === "render") {
  runNode("validate-approval.mjs");
  runNode("validate-storyboard.mjs");
  runNode("validate-assets.mjs");
  runNode("generate-asset-manifest.mjs");
  runNode("build-hyperframes.mjs");
  runNode("validate-artifacts.mjs");
  runHyperframes(["check"]);
  runNode("validate-visual.mjs");
  fs.mkdirSync(path.join(root, "output"), { recursive: true });
  runHyperframes(["render", "-o", "output/video.mp4"]);
} else if (command === "status") {
  showStatus();
} else {
  console.error("Usage: node pipeline.mjs <status|review|approve|assets-plan|assets|build|validate|visual|cards|check|render>");
  process.exit(2);
}
