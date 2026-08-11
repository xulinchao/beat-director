import path from "node:path";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { readStoryboard, storyboardHash, workspacePaths, writeText } from "../src/core/storyboard-io.mjs";
import { renderChineseReview, renderPrompts } from "../src/workflows/storyboard-review.mjs";
import { renderCompositionPlanReport } from "../src/workflows/composition-plan-report.mjs";

const root = process.cwd();
const paths = workspacePaths(root);
const storyboard = hydrateStoryboard(readStoryboard(root));

writeText(paths.review, renderChineseReview(storyboard));
writeText(paths.prompts, renderPrompts(storyboard));
if (storyboard.directing_plan?.shot_bridge?.enabled) {
  writeText(paths.compositionPlan, renderCompositionPlanReport(storyboard));
}

const outputs = [paths.review, paths.prompts];
if (storyboard.directing_plan?.shot_bridge?.enabled) outputs.push(paths.compositionPlan);
console.log(`Wrote ${outputs.map((file) => path.relative(root, file)).join(", ")} from beats.json (${storyboardHash(storyboard).slice(0, 12)})`);
