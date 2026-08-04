import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const VISUAL_AUDIT_CACHE_VERSION = "2";

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
  }
  return value;
}

export function visualAuditHash(value) {
  return crypto.createHash("sha256").update(JSON.stringify(stable(value)), "utf8").digest("hex");
}

function fileDigest(file) {
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) return null;
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function beatAssetDigests(root, beat) {
  const files = [
    beat.scene?.image_file,
    ...(beat.props || []).map((item) => item.image_file),
  ].filter(Boolean);
  return Object.fromEntries(files.map((file) => [String(file).replace(/\\/g, "/"), fileDigest(path.resolve(root, file))]));
}

export function visualAuditRuntimeHash(repositoryRoot) {
  const files = [
    "scripts/validate-visual.mjs",
    "src/motion-system/hyperframes-timeline.mjs",
    "src/components/hyperframes-layers.mjs",
    "src/visual-system/hyperframes-style.mjs",
    "src/workflows/scene-rest-audit.mjs",
    "src/workflows/keyword-sync-audit.mjs",
    "src/workflows/transition-boundary-audit.mjs",
  ];
  return visualAuditHash({
    cache_version: VISUAL_AUDIT_CACHE_VERSION,
    files: Object.fromEntries(files.map((file) => [file, fileDigest(path.join(repositoryRoot, file))])),
  });
}

function artifactsExist(root, artifacts = []) {
  return artifacts.length > 0 && artifacts.every((file) => fs.existsSync(path.resolve(root, file)));
}

export function planVisualAuditCache({
  root,
  storyboard,
  runtimeHash,
  scenePlan = [],
  keywordPlan = [],
  appearancePlan = [],
  transitionPlan = [],
  previous = null,
} = {}) {
  const prior = previous?.version === VISUAL_AUDIT_CACHE_VERSION && previous.runtime_sha256 === runtimeHash
    ? previous
    : { beats: {}, transitions: {} };
  const beatEntries = {};
  const hitBeatIds = [];
  for (const beat of storyboard?.beats || []) {
    const beatId = beat.beat_id;
    const key = visualAuditHash({
      runtime_sha256: runtimeHash,
      canvas: storyboard.canvas,
      source: storyboard.source,
      visual_system: storyboard.visual_system,
      beat,
      assets: beatAssetDigests(root, beat),
      scene_plan: scenePlan.filter((item) => item.beat_id === beatId),
      keyword_plan: keywordPlan.filter((item) => item.beat_id === beatId),
      appearance_plan: appearancePlan.filter((item) => item.beat_id === beatId),
    });
    const old = prior.beats?.[beatId];
    const hit = old?.key === key && artifactsExist(root, old.artifacts);
    beatEntries[beatId] = { key, hit, artifacts: hit ? old.artifacts : [] };
    if (hit) hitBeatIds.push(beatId);
  }
  const transitionEntries = {};
  const hitTransitionIds = [];
  for (const audit of transitionPlan) {
    const key = visualAuditHash({
      runtime_sha256: runtimeHash,
      audit,
      previous_beat_key: beatEntries[audit.previous_beat_id]?.key,
      beat_key: beatEntries[audit.beat_id]?.key,
    });
    const old = prior.transitions?.[audit.audit_id];
    const hit = old?.key === key && artifactsExist(root, old.artifacts);
    transitionEntries[audit.audit_id] = { key, hit, artifacts: hit ? old.artifacts : [] };
    if (hit) hitTransitionIds.push(audit.audit_id);
  }
  return {
    version: VISUAL_AUDIT_CACHE_VERSION,
    runtime_sha256: runtimeHash,
    beats: beatEntries,
    transitions: transitionEntries,
    hit_beat_ids: hitBeatIds,
    miss_beat_ids: Object.keys(beatEntries).filter((id) => !hitBeatIds.includes(id)),
    hit_transition_ids: hitTransitionIds,
    miss_transition_ids: Object.keys(transitionEntries).filter((id) => !hitTransitionIds.includes(id)),
  };
}

export function finalizeVisualAuditCache(plan, { storyboardHash = "", sceneRestAudits = [], keywordAudits = [], appearanceAudits = [], transitionAudits = [] } = {}) {
  const beats = {};
  for (const [beatId, entry] of Object.entries(plan.beats || {})) {
    const scene = sceneRestAudits.filter((item) => item.beat_id === beatId).flatMap((item) => [item.snapshot]);
    const keywords = keywordAudits.filter((item) => item.beat_id === beatId).flatMap((item) => [item.pre?.snapshot, item.post?.snapshot]);
    const appearances = appearanceAudits.filter((item) => item.beat_id === beatId).flatMap((item) => [item.pre?.snapshot, item.post?.snapshot]);
    beats[beatId] = { key: entry.key, artifacts: [...scene, ...keywords, ...appearances].filter(Boolean) };
  }
  const transitions = {};
  for (const [auditId, entry] of Object.entries(plan.transitions || {})) {
    const audit = transitionAudits.find((item) => item.audit_id === auditId);
    transitions[auditId] = { key: entry.key, artifacts: [audit?.before?.snapshot, audit?.after?.snapshot].filter(Boolean) };
  }
  return {
    version: VISUAL_AUDIT_CACHE_VERSION,
    runtime_sha256: plan.runtime_sha256,
    storyboard_sha256: String(storyboardHash || ""),
    beats,
    transitions,
  };
}
