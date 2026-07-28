import fs from "node:fs";
import path from "node:path";
import { fileHash, storyboardHash } from "./storyboard-io.mjs";
import { inspectImageAsset } from "./asset-quality.mjs";

export function createAssetManifest(root, storyboard) {
  const entries = new Map();

  function addAsset(assetPath, kind, owner, source, mode) {
    if (!assetPath) return;
    const absolute = path.join(root, assetPath);
    if (!fs.existsSync(absolute)) throw new Error(`asset is missing: ${assetPath}`);
    const current = entries.get(assetPath) || {
      path: assetPath,
      kind,
      source: source || "unspecified",
      owners: [],
      sha256: fileHash(absolute),
      bytes: fs.statSync(absolute).size,
      quality: inspectImageAsset(absolute, mode),
    };
    current.owners.push(owner);
    entries.set(assetPath, current);
  }

  for (const beat of storyboard.beats || []) {
    const mode = beat.visual_mode || storyboard.mode;
    if (beat.scene?.type !== "board") {
      addAsset(beat.scene?.image_file, "scene", beat.beat_id, beat.scene?.image_source, mode);
    }
    for (const prop of beat.props || []) {
      addAsset(prop.image_file, "prop", `${beat.beat_id}:${prop.id}`, prop.image_source, mode);
    }
  }

  return {
    schema_version: "asset-manifest-v2",
    storyboard_sha256: storyboardHash(storyboard),
    assets: [...entries.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0),
  };
}
