import { resolveMode } from "../core/storyboard-hydrate.mjs";

export const ASSET_BACKENDS = Object.freeze({
  "full-image": "codex-imagegen",
  enclosed: "native",
});

const BACKEND_LOADERS = Object.freeze({
  "codex-imagegen": () => import("./imagegen/codex-imagegen-backend.mjs"),
  native: () => import("./enclosed/native-backend.mjs"),
});

export function resolveAssetBackend(storyboard) {
  const projectMode = resolveMode(storyboard?.mode);
  const beatModes = new Set((storyboard?.beats || []).map((beat) => resolveMode(beat.visual_mode, projectMode)));

  if (beatModes.size > 1 || (beatModes.size === 1 && !beatModes.has(projectMode))) {
    throw new Error("Pluggable asset backends require one visual mode per project; mixed per-beat routing is not supported");
  }

  const backend = ASSET_BACKENDS[projectMode];
  if (!backend) throw new Error(`No asset backend is registered for visual mode: ${projectMode}`);
  return { id: backend, mode: projectMode };
}

export async function loadAssetBackend(id) {
  const load = BACKEND_LOADERS[id];
  if (!load) throw new Error(`Unknown asset backend: ${id}`);
  const backend = await load();
  if (typeof backend.generateAssets !== "function") {
    throw new Error(`Asset backend ${id} does not export generateAssets(context)`);
  }
  return backend;
}
