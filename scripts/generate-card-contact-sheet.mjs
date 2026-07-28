import fs from "node:fs";
import path from "node:path";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { readJson, workspacePaths } from "../src/core/storyboard-io.mjs";
import { renderCardContactSheet } from "../src/workflows/card-contact-sheet.mjs";

const root = process.cwd();
const storyboard = hydrateStoryboard(readJson(workspacePaths(root).beats));
const output = path.join(root, "snapshots", "cards-contact-sheet.html");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, renderCardContactSheet(storyboard.visual_system, {
  title: `${storyboard.project_id} 字卡主题接触表`,
}), "utf8");
console.log(`Wrote ${path.relative(root, output)}`);
