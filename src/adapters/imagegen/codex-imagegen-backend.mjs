import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { storyboardHash, writeJson } from "../../core/storyboard-io.mjs";
import { buildShotPrompt } from "../../core/shot-prompt-builder.mjs";
import { isHanddrawnIntegratedPage } from "../../visual-system/handdrawn-page-recipe.mjs";

const JOBS_FILE = path.join("storyboard", "image-jobs.json");

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
  }
  return value;
}

function inputHash(value) {
  return crypto.createHash("sha256").update(JSON.stringify(stableValue(value)), "utf8").digest("hex");
}

function characterPool(storyboard) {
  return storyboard.characters && typeof storyboard.characters === "object" ? storyboard.characters : {};
}

function characterDescription(spec) {
  if (typeof spec === "string") return spec.trim();
  return String(spec?.description || "").trim();
}

function characterReference(name, spec) {
  if (spec && typeof spec === "object" && spec.image) return String(spec.image);
  return `assets/characters/${name}.png`;
}

function previousSceneReference(storyboard, index) {
  if (!isHanddrawnIntegratedPage(storyboard.visual_system)) return null;
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    const scene = storyboard.beats?.[cursor]?.scene;
    if (scene?.type === "full_frame" && scene.image_file) return scene.image_file;
  }
  return null;
}

function referenceHashes(workspaceRoot, references) {
  return Object.fromEntries(references.map((file) => {
    const target = path.join(workspaceRoot, file);
    return [file, fs.existsSync(target)
      ? crypto.createHash("sha256").update(fs.readFileSync(target)).digest("hex")
      : null];
  }));
}

function jobStatus(workspaceRoot, output, references, inputSha256, previousJob) {
  const outputExists = fs.existsSync(path.join(workspaceRoot, output));
  if (outputExists && previousJob?.input_sha256 === inputSha256) return "complete";
  if (outputExists) return "stale";
  if (references.some((file) => !fs.existsSync(path.join(workspaceRoot, file)))) return "waiting-for-reference";
  return "ready";
}

function makeJob(workspaceRoot, value, previousJobs) {
  const core = {
    job_id: value.job_id,
    kind: value.kind,
    beat_id: value.beat_id || null,
    character_id: value.character_id || null,
    output: value.output,
    reference_files: value.reference_files || [],
    reference_sha256: referenceHashes(workspaceRoot, value.reference_files || []),
    prompt: value.prompt,
    aspect_ratio: value.aspect_ratio,
  };
  const inputSha256 = inputHash(core);
  return {
    ...core,
    tool: "codex-image-gen",
    operation: core.reference_files.length ? "edit-with-references" : "generate",
    input_sha256: inputSha256,
    status: jobStatus(workspaceRoot, core.output, core.reference_files, inputSha256, previousJobs.get(core.job_id)),
  };
}

export function createCodexImageJobs(workspaceRoot, storyboard, previousManifest = null) {
  const pool = characterPool(storyboard);
  const referencedCharacters = new Set(
    (storyboard.beats || []).flatMap((beat) => Array.isArray(beat.characters) ? beat.characters : []),
  );
  const aspectRatio = `${storyboard.canvas?.width || 1080}:${storyboard.canvas?.height || 1920}`;
  const jobs = [];
  const styleReferences = Array.isArray(storyboard.visual_system?.reference_files)
    ? storyboard.visual_system.reference_files
    : [];
  const previousJobs = new Map((previousManifest?.jobs || []).map((job) => [job.job_id, job]));

  for (const name of [...referencedCharacters].sort()) {
    const spec = pool[name];
    const description = characterDescription(spec);
    if (!description || (spec && typeof spec === "object" && spec.image)) continue;
    const output = characterReference(name, spec);
    jobs.push(makeJob(workspaceRoot, {
      job_id: `character-${name}`,
      kind: "character-reference",
      character_id: name,
      output,
      reference_files: styleReferences,
      aspect_ratio: "1:1",
      prompt: [
        `Create a reusable character reference sheet for ${name}.`,
        `Identity: ${description}`,
        `Approved style: ${storyboard.visual_system?.visual_language?.short_style_anchor || storyboard.style_anchor}`,
        ...(storyboard.visual_system?.consistency_anchors || []).map((anchor) => `Consistency: ${anchor}`),
        "Show a consistent face, hair, clothing, proportions, and color palette from front, three-quarter, and side views.",
        "Plain neutral background. No captions, labels, watermarks, borders, or readable text.",
      ].join("\n"),
    }, previousJobs));
  }

  for (const [index, beat] of (storyboard.beats || []).entries()) {
    if (beat.scene?.type === "board") continue;
    if (beat.scene?.image_source !== "generated" || !beat.scene?.image_file) continue;
    const names = Array.isArray(beat.characters) ? beat.characters : [];
    const continuityReference = previousSceneReference(storyboard, index);
    const references = [
      ...styleReferences,
      ...names.map((name) => characterReference(name, pool[name])),
      ...(continuityReference ? [continuityReference] : []),
    ];
    const identities = names
      .map((name) => `${name}: ${characterDescription(pool[name])}`)
      .filter((value) => !value.endsWith(": "));
    jobs.push(makeJob(workspaceRoot, {
      job_id: `scene-${beat.beat_id}`,
      kind: "full-image-scene",
      beat_id: beat.beat_id,
      output: beat.scene.image_file,
      reference_files: references,
      aspect_ratio: aspectRatio,
      prompt: [
        buildShotPrompt(beat, storyboard),
        identities.length ? `Identity lock:\n${identities.join("\n")}` : null,
        continuityReference
          ? "Continuity reference: use the previous scene only for the established drawing hand, character proportions, palette, and material behavior; do not copy its composition, pose, or prop arrangement."
          : null,
        `Compose a complete ${aspectRatio} frame suitable for cover cropping.`,
        "Preserve the supplied character identity exactly when references are present.",
        "No captions, labels, watermarks, UI, borders, or readable text.",
      ].filter(Boolean).join("\n"),
    }, previousJobs));
  }

  return {
    schema_version: "codex-image-jobs-v1",
    backend: "codex-imagegen",
    project_id: storyboard.project_id,
    storyboard_sha256: storyboardHash(storyboard),
    execution_order: ["character-reference", "full-image-scene"],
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
  const manifest = createCodexImageJobs(workspaceRoot, storyboard, previousManifest);
  writeJson(manifestPath, manifest);
  const pending = manifest.jobs.filter((job) => job.status !== "complete");
  console.log(`Asset backend: codex-imagegen (${dryRun ? "plan" : "verify"})`);
  console.log(`Image jobs: ${manifest.jobs.length} total, ${pending.length} pending (${JOBS_FILE.replaceAll("\\", "/")})`);

  if (!dryRun && pending.length) {
    throw new Error(
      `${pending.length} Codex image-gen job(s) are pending. `
      + `The active Codex agent must execute ${JOBS_FILE.replaceAll("\\", "/")} in order, save each output, then rerun npm run assets.`,
    );
  }
  return { generated: 0, pending: pending.length, manifestPath };
}
