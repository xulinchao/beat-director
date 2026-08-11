import path from "node:path";
import { compileStoryboard } from "../src/core/storyboard-io.mjs";

const root = process.cwd();
const result = compileStoryboard(root);
const source = result.sourceTree ? "storyboard/project.json + storyboard/beats/*.json" : "storyboard/beats.json";
console.log(`Compiled ${path.relative(root, result.path)} from ${source} (${(result.storyboard.beats || []).length} beat(s))`);
