import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildShotPrompt } from "../../core/shot-prompt-builder.mjs";
import {
  assessCompositionAdherence,
  inspectImageAsset,
} from "../../core/asset-quality.mjs";
import { storyboardHash, writeJson } from "../../core/storyboard-io.mjs";

const JOBS_FILE = path.join("storyboard", "enclosed-jobs.json");

function stableHash(value) {
  const stable = (item) => Array.isArray(item)
    ? item.map(stable)
    : item && typeof item === "object"
      ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, stable(item[key])]))
      : item;
  return crypto.createHash("sha256").update(JSON.stringify(stable(value)), "utf8").digest("hex");
}

function assetStatus(workspaceRoot, core, previousJob) {
  const target = path.join(workspaceRoot, core.output);
  if (!fs.existsSync(target)) return "ready";
  if (previousJob?.input_sha256 !== core.input_sha256) return "stale";
  const inspection = inspectImageAsset(target, "enclosed");
  if (!inspection.ok) return "needs-background-removal";
  // Composition adherence is review debt (warnings), not an asset blocker.
  // Opaque-bbox center-crop recenters the cluster, so balance / canvas-level
  // negative-space declarations often cannot survive as pixel gates.
  if (core.composition) assessCompositionAdherence(inspection, core.composition);
  return "complete";
}

function makeJob(workspaceRoot, value, previousJobs) {
  const core = {
    job_id: value.job_id,
    kind: value.kind,
    beat_id: value.beat_id,
    layer_id: value.layer_id || null,
    output: value.output,
    prompt: value.prompt,
    composition: value.composition || null,
    aspect_ratio: "1:1",
    background_processing: {
      strategy: "remove_alpha",
      required_output: "transparent-png",
      fallback: "fail",
    },
  };
  core.input_sha256 = stableHash(core);
  return {
    ...core,
    tool: "agent-image-generator",
    status: assetStatus(workspaceRoot, core, previousJobs.get(core.job_id)),
  };
}

export function createEnclosedJobs(workspaceRoot, storyboard, previousManifest = null) {
  const previousJobs = new Map((previousManifest?.jobs || []).map((job) => [job.job_id, job]));
  const jobs = [];
  for (const beat of storyboard.beats || []) {
    // board has no scene PNG, but props/cards still need asset jobs.
    if (beat.scene?.type !== "board"
      && beat.scene?.image_source === "generated"
      && beat.scene?.image_file) {
      jobs.push(makeJob(workspaceRoot, {
        job_id: `scene-${beat.beat_id}`,
        kind: "enclosed-scene",
        beat_id: beat.beat_id,
        output: beat.scene.image_file,
        prompt: buildShotPrompt(beat, storyboard),
        composition: beat.scene.composition,
      }, previousJobs));
    }
    for (const prop of beat.props || []) {
      if (prop.image_source !== "generated") continue;
      const language = storyboard.visual_system?.visual_language || {};
      const anchors = storyboard.visual_system?.consistency_anchors || [];
      const identity = storyboard.visual_system?.identity_anchors || [];
      jobs.push(makeJob(workspaceRoot, {
        job_id: `prop-${beat.beat_id}-${prop.id}`,
        kind: "enclosed-prop",
        beat_id: beat.beat_id,
        layer_id: prop.id,
        output: prop.image_file,
        prompt: [
          `为 ${beat.beat_id} 创作一个体量克制的孤立支撑道具。`,
          `角色：${prop.role || prop.serves || "支撑主视觉事件"}。`,
          prop.description ? `外观：${prop.description}。` : "",
          `项目风格：${language.short_style_anchor || storyboard.style_anchor}。`,
          language.palette_discipline ? `色板：${language.palette_discipline}。` : "",
          language.line_and_shape ? `线条与形状语言：${language.line_and_shape}。` : "",
          language.texture ? `纹理：${language.texture}。` : "",
          language.lighting ? `光照：${language.lighting}。` : "",
          anchors.length ? `一致性锚点：${anchors.join("；")}。` : "",
          identity.length ? `身份锚点：${identity.join("；")}。` : "",
          "必须与主场景保持相同材质、色板、边缘语言与浮雕厚度。",
          "透明 PNG；一个闭合支撑物件团块约占素材画布 35-55%；保持可辨识但不要做成第二主图或小图标；禁止文字、画框或完整环境。",
        ].filter(Boolean).join("\n"),
      }, previousJobs));
    }
  }
  return {
    schema_version: "enclosed-image-jobs-v1",
    backend: "native",
    project_id: storyboard.project_id,
    storyboard_sha256: storyboardHash(storyboard),
    execution_order: ["enclosed-scene", "enclosed-prop", "background-removal", "alpha-gate"],
    jobs,
  };
}

export function generateAssets({ workspaceRoot, storyboard, dryRun }) {
  const manifestPath = path.join(workspaceRoot, JOBS_FILE);
  let previousManifest = null;
  if (fs.existsSync(manifestPath)) {
    try {
      previousManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch {
      previousManifest = null;
    }
  }
  const manifest = createEnclosedJobs(workspaceRoot, storyboard, previousManifest);
  writeJson(manifestPath, manifest);
  const pending = manifest.jobs.filter((job) => job.status !== "complete");
  console.log(`Asset backend: native enclosed (${dryRun ? "plan" : "verify"})`);
  console.log(`Enclosed jobs: ${manifest.jobs.length} total, ${pending.length} pending (${JOBS_FILE.replaceAll("\\", "/")})`);
  if (!dryRun && pending.length) {
    const removal = pending.filter((job) => job.status === "needs-background-removal").length;
    const composition = pending.filter((job) => job.status === "needs-composition-review").length;
    throw new Error(
      `${pending.length} enclosed asset job(s) are pending`
      + `${removal ? `; ${removal} require background removal` : ""}`
      + `${composition ? `; ${composition} fail composition adherence` : ""}. `
      + `Generate the declared outputs, remove backgrounds to real alpha PNG, then rerun npm run assets.`,
    );
  }
  return { generated: 0, pending: pending.length, manifestPath };
}
