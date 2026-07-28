import { validateStoryboardAssets } from "../src/core/asset-quality.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { readJson, workspacePaths } from "../src/core/storyboard-io.mjs";

const root = process.cwd();
const storyboard = hydrateStoryboard(readJson(workspacePaths(root).beats));
const result = validateStoryboardAssets(root, storyboard);

for (const issue of result.issues) {
  const label = issue.severity === "error" ? "FAIL" : "WARN";
  console.error(`${label} ${issue.code}: ${issue.owner} (${issue.file})${issue.message ? ` — ${issue.message}` : ""}`);
}

if (result.blocking) process.exit(1);
console.log(`OK asset quality for ${(storyboard.beats || []).length} beat(s)`);
