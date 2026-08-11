import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const STORYBOARD_SCHEMA_VERSION = "1.1";
export const READABLE_STORYBOARD_SCHEMA_VERSIONS = new Set(["1.1"]);
export const PROJECT_MANIFEST_FILE = path.join("storyboard", "project.json");
export const BEAT_SOURCE_DIRECTORY = path.join("storyboard", "beats");
export const REVIEW_FILE = path.join("storyboard", "review.zh-CN.md");
export const PROMPTS_FILE = path.join("storyboard", "prompts.md");
export const COMPOSITION_PLAN_FILE = path.join("storyboard", "composition-plan.zh-CN.md");
export const APPROVAL_FILE = path.join("storyboard", "approval.json");
export const ASSET_MANIFEST_FILE = path.join("storyboard", "assets-manifest.json");

export function readText(file) {
  return fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

export function readJson(file) {
  return JSON.parse(readText(file));
}

export function writeText(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value, "utf8");
}

export function writeJson(file, value) {
  writeText(file, `${JSON.stringify(value, null, 2)}\n`);
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, stableValue(value[key])]),
    );
  }
  return value;
}

export function storyboardHash(storyboard) {
  const canonical = JSON.stringify(stableValue(storyboard));
  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function fileHash(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

export function shortHash(hash) {
  return String(hash || "").slice(0, 12);
}

export function workspacePaths(root = process.cwd()) {
  return {
    root,
    beats: path.join(root, "storyboard", "beats.json"),
    project: path.join(root, PROJECT_MANIFEST_FILE),
    beatSourceDirectory: path.join(root, BEAT_SOURCE_DIRECTORY),
    review: path.join(root, REVIEW_FILE),
    prompts: path.join(root, PROMPTS_FILE),
    compositionPlan: path.join(root, COMPOSITION_PLAN_FILE),
    approval: path.join(root, APPROVAL_FILE),
    assetManifest: path.join(root, ASSET_MANIFEST_FILE),
    html: path.join(root, "index.html"),
  };
}

function assertSourceTreeEntry(entry, index) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    throw new Error(`storyboard/project.json beat_files[${index}] must be an object`);
  }
  if (typeof entry.beat_id !== "string" || !entry.beat_id.trim()) {
    throw new Error(`storyboard/project.json beat_files[${index}].beat_id is required`);
  }
  if (typeof entry.file !== "string" || !entry.file.trim()) {
    throw new Error(`storyboard/project.json beat_files[${index}].file is required`);
  }
  if (path.isAbsolute(entry.file) || entry.file.split(/[\\/]+/).includes("..")) {
    throw new Error(`storyboard/project.json beat_files[${index}].file must stay inside storyboard/`);
  }
}

export function hasStoryboardSourceTree(root = process.cwd()) {
  return fs.existsSync(workspacePaths(root).project);
}

export function readStoryboard(root = process.cwd()) {
  const paths = workspacePaths(root);
  if (!hasStoryboardSourceTree(root)) return readJson(paths.beats);

  const project = readJson(paths.project);
  if (Array.isArray(project.beats)) {
    throw new Error("storyboard/project.json must not contain beats; use beat_files and storyboard/beats/*.json");
  }
  if (!Array.isArray(project.beat_files) || !project.beat_files.length) {
    throw new Error("storyboard/project.json must contain a non-empty beat_files array");
  }

  const seenIds = new Set();
  const beats = project.beat_files.map((entry, index) => {
    assertSourceTreeEntry(entry, index);
    if (seenIds.has(entry.beat_id)) {
      throw new Error(`storyboard/project.json repeats beat_files id: ${entry.beat_id}`);
    }
    seenIds.add(entry.beat_id);
    const file = path.resolve(path.dirname(paths.project), entry.file);
    const storyboardDirectory = path.resolve(path.dirname(paths.project));
    if (!file.startsWith(`${storyboardDirectory}${path.sep}`)) {
      throw new Error(`storyboard/project.json beat_files[${index}].file must stay inside storyboard/`);
    }
    if (!fs.existsSync(file)) throw new Error(`Beat source file is missing: ${path.relative(root, file)}`);
    const beat = readJson(file);
    if (beat.beat_id !== entry.beat_id) {
      throw new Error(`Beat source ${path.relative(root, file)} must declare beat_id ${entry.beat_id}`);
    }
    return beat;
  });

  const { beat_files: _beatFiles, ...projectFields } = project;
  return { ...projectFields, beats };
}

export function compileStoryboard(root = process.cwd()) {
  const paths = workspacePaths(root);
  const storyboard = readStoryboard(root);
  writeJson(paths.beats, storyboard);
  return { storyboard, path: paths.beats, sourceTree: hasStoryboardSourceTree(root) };
}

export function approvalStatus(root = process.cwd(), storyboard = null) {
  const paths = workspacePaths(root);
  const activeStoryboard = storyboard || readStoryboard(root);
  const currentHash = storyboardHash(activeStoryboard);
  if (!fs.existsSync(paths.approval)) {
    return { approved: false, reason: "missing", currentHash, paths };
  }

  const approval = readJson(paths.approval);
  if (approval.storyboard_sha256 !== currentHash) {
    return { approved: false, reason: "storyboard_changed", currentHash, approval, paths };
  }
  if (!fs.existsSync(paths.review)) {
    return { approved: false, reason: "review_missing", currentHash, approval, paths };
  }
  if (approval.review_sha256 !== fileHash(paths.review)) {
    return { approved: false, reason: "review_changed", currentHash, approval, paths };
  }
  return { approved: true, reason: "current", currentHash, approval, paths };
}

export function requireApproval(root = process.cwd(), storyboard = null) {
  const status = approvalStatus(root, storyboard);
  if (!status.approved) {
    const reasons = {
      missing: "approval.json is missing; review and approve the current storyboard first",
      storyboard_changed: "beats.json changed after approval; regenerate the review and approve again",
      review_missing: "review.zh-CN.md is missing; generate and review it first",
      review_changed: "review.zh-CN.md changed after approval; regenerate and approve again",
    };
    throw new Error(reasons[status.reason] || `storyboard approval is invalid: ${status.reason}`);
  }
  return status;
}
