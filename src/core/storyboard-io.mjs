import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const STORYBOARD_SCHEMA_VERSION = "1.1";
export const READABLE_STORYBOARD_SCHEMA_VERSIONS = new Set(["1.1"]);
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
    review: path.join(root, REVIEW_FILE),
    prompts: path.join(root, PROMPTS_FILE),
    compositionPlan: path.join(root, COMPOSITION_PLAN_FILE),
    approval: path.join(root, APPROVAL_FILE),
    assetManifest: path.join(root, ASSET_MANIFEST_FILE),
    html: path.join(root, "index.html"),
  };
}

export function approvalStatus(root = process.cwd(), storyboard = null) {
  const paths = workspacePaths(root);
  const activeStoryboard = storyboard || readJson(paths.beats);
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
