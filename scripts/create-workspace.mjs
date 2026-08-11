import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.dirname(scriptRoot);
const args = process.argv.slice(2);
const projectName = args[0];

function option(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}

if (!projectName || !/^[a-z0-9][a-z0-9-]*$/.test(projectName)) {
  throw new Error("Usage: node scripts/create-workspace.mjs <lowercase-kebab-name> --srt <file.srt> --audio <audio-file>");
}

const srtInput = option("--srt");
const audioInput = option("--audio");
if (!srtInput || !audioInput) throw new Error("Both --srt and --audio are required");

const srtSource = path.resolve(srtInput);
const audioSource = path.resolve(audioInput);
if (!fs.existsSync(srtSource)) throw new Error(`SRT file does not exist: ${srtSource}`);
if (!fs.existsSync(audioSource)) throw new Error(`Audio file does not exist: ${audioSource}`);

const workspaceBase = option("--workspace-root")
  ? path.resolve(option("--workspace-root"))
  : path.join(repositoryRoot, "workspaces");
const workspaceRoot = path.join(workspaceBase, projectName);
if (fs.existsSync(workspaceRoot)) throw new Error(`Workspace already exists: ${workspaceRoot}`);

const audioName = `audio${path.extname(audioSource).toLowerCase() || ".bin"}`;
for (const directory of [
  "storyboard",
  "storyboard/beats",
  "assets/scenes",
  "assets/characters",
  "assets/props",
  "assets/cards",
  "assets/effects",
  "snapshots",
  "output",
]) {
  fs.mkdirSync(path.join(workspaceRoot, directory), { recursive: true });
}

fs.copyFileSync(srtSource, path.join(workspaceRoot, "storyboard", "srt-input.srt"));
fs.copyFileSync(audioSource, path.join(workspaceRoot, audioName));

const packageJson = {
  name: projectName,
  private: true,
  type: "module",
  dependencies: {
    gsap: "3.14.2",
  },
  devDependencies: {
    hyperframes: "0.7.68",
  },
  scripts: {
    status: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} status`,
    "storyboard:sync": `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "compile-storyboard.mjs")).replaceAll("\\", "/"))}`,
    review: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} review`,
    approve: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} approve`,
    "assets:plan": `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} assets-plan`,
    assets: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} assets`,
    build: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} build`,
    validate: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} validate`,
    "validate:visual": `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} visual`,
    "cards:preview": `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} cards`,
    check: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} check`,
    render: `node ${JSON.stringify(path.relative(workspaceRoot, path.join(repositoryRoot, "scripts", "pipeline.mjs")).replaceAll("\\", "/"))} render`,
  },
};
fs.writeFileSync(path.join(workspaceRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");

const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", audioSource], { encoding: "utf8" });
const duration = Number(probe.stdout?.trim());

console.log(`Created ${workspaceRoot}`);
console.log(`SRT: storyboard/srt-input.srt`);
console.log(`Audio: ${audioName}`);
console.log(`Audio duration: ${Number.isFinite(duration) ? duration.toFixed(3) : "unavailable; verify before writing beats.json"}`);
console.log("Next: author storyboard/project.json and storyboard/beats/*.json, then run npm run review.");
