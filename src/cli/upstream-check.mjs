import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(moduleDir, "..", "upstreams", "openmontage.json");

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function git(checkout, args) {
  const result = spawnSync("git", ["-C", checkout, ...args], { encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `git ${args.join(" ")} failed`);
  return result.stdout.trim();
}

export function checkOpenMontage(checkout) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const absolute = path.resolve(checkout);
  if (!fs.existsSync(path.join(absolute, ".git"))) {
    throw new Error(`OpenMontage checkout is not a Git repository: ${absolute}`);
  }
  const currentCommit = git(absolute, ["rev-parse", "HEAD"]);
  const files = manifest.selected_files.map((relative) => {
    const file = path.join(absolute, relative);
    return {
      path: relative,
      present: fs.existsSync(file),
      sha256: fs.existsSync(file) ? sha256(file) : null,
    };
  });
  return {
    upstream: manifest.name,
    relationship: manifest.relationship,
    license: manifest.license,
    checkout: absolute,
    pinned_commit: manifest.pinned_commit,
    current_commit: currentCommit,
    matches_pin: currentCommit === manifest.pinned_commit,
    selected_files: files,
    missing_files: files.filter((item) => !item.present).map((item) => item.path),
    copied_files: 0,
  };
}
