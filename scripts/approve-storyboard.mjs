import fs from "node:fs";
import path from "node:path";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { renderChineseReview } from "../src/workflows/storyboard-review.mjs";
import { fileHash, readStoryboard, storyboardHash, workspacePaths, writeJson } from "../src/core/storyboard-io.mjs";

const root = process.cwd();
const paths = workspacePaths(root);
const storyboard = hydrateStoryboard(readStoryboard(root));
const sourceHash = storyboardHash(storyboard);

if (!fs.existsSync(paths.review)) {
  throw new Error("storyboard/review.zh-CN.md is missing; run the review command before approval");
}

const review = fs.readFileSync(paths.review, "utf8");
if (review !== renderChineseReview(storyboard)) {
  throw new Error("review.zh-CN.md is stale; regenerate it and review the new version before approval");
}

writeJson(paths.approval, {
  schema_version: "approval-v1",
  storyboard_sha256: sourceHash,
  review_file: "storyboard/review.zh-CN.md",
  review_sha256: fileHash(paths.review),
  approved_at: new Date().toISOString(),
  approved_by: "user",
});

console.log(`Approved beats.json ${sourceHash.slice(0, 12)} in ${path.relative(root, paths.approval)}`);
