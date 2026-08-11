import path from "node:path";
import { createAssetManifest } from "../src/core/asset-manifest.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { readJson, readStoryboard, requireApproval, workspacePaths, writeJson } from "../src/core/storyboard-io.mjs";

const root = process.cwd();
const paths = workspacePaths(root);
const storyboard = hydrateStoryboard(readStoryboard(root));
requireApproval(root, storyboard);

const manifest = createAssetManifest(root, storyboard);
writeJson(paths.assetManifest, manifest);

console.log(`Wrote ${path.relative(root, paths.assetManifest)} with ${manifest.assets.length} asset(s)`);
