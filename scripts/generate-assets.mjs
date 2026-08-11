import { loadAssetBackend, resolveAssetBackend } from "../src/adapters/asset-router.mjs";
import {
  readStoryboard,
  requireApproval,
  workspacePaths,
} from "../src/core/storyboard-io.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";

const workspaceRoot = process.cwd();
const dryRun = process.argv.includes("--dry-run");
const paths = workspacePaths(workspaceRoot);
const storyboard = hydrateStoryboard(readStoryboard(workspaceRoot));
requireApproval(workspaceRoot, storyboard);

const backend = resolveAssetBackend(storyboard);
const implementation = await loadAssetBackend(backend.id);
await implementation.generateAssets({ workspaceRoot, storyboard, dryRun });
