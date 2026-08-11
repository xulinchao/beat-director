import fs from "node:fs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { readStoryboard, requireApproval, workspacePaths } from "../src/core/storyboard-io.mjs";
import { renderChineseReview } from "../src/workflows/storyboard-review.mjs";

const paths = workspacePaths(process.cwd());
const storyboard = hydrateStoryboard(readStoryboard(process.cwd()));
const status = requireApproval(process.cwd(), storyboard);
const currentReview = fs.readFileSync(paths.review, "utf8");
if (currentReview !== renderChineseReview(storyboard)) {
  throw new Error("review.zh-CN.md no longer matches the current compiler projection; regenerate the Chinese review and approve it again");
}
console.log(`OK approval ${status.currentHash.slice(0, 12)} (${status.approval.approved_at})`);
