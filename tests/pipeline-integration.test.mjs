import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(script, args, cwd) {
  const result = spawnSync(process.execPath, [path.join(repositoryRoot, script), ...args], {
    cwd,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, `${script} failed:\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

function writeSilentWav(file, duration = 2, sampleRate = 8000) {
  const samples = Math.floor(duration * sampleRate);
  const dataSize = samples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  fs.writeFileSync(file, buffer);
}

function storyboard(projectId, mode) {
  const full = mode === "full-image";
  const beats = [0, 1].map((start, index) => ({
    beat_id: `beat_${String(index + 1).padStart(3, "0")}`,
    srt_indices: [index + 1],
    start,
    end: start + 1,
    duration: 1,
    text: index === 0 ? "第一句测试。" : "第二句测试。",
    intent: index === 0 ? "建立视觉钩子" : "完成解释",
    visual_event: index === 0 ? "人物抬头并展示信封" : "信封在画面中打开",
    director: {
      shot_size: index === 0 ? "medium_close" : "close",
      framing: index === 0 ? "主体位于左三分之一" : "信封占据画面中心",
      camera_movement: index === 0 ? "slow_push_in" : "locked",
      shot_intent: index === 0 ? "立即建立动作" : "让结果清楚",
      narrative_role: index === 0 ? "hook" : "payoff",
      information_role: index === 0 ? "setup" : "explain",
      continuity: index === 0 ? "none" : "carry",
      continuity_note: index === 0 ? "冷开场" : "同一只信封从展示延续到打开",
      hero_moment: index === 0,
      focus_transition: index === 0 ? "reveal" : "switch",
      ...(index === 0 ? {
        shot_spec: {
          subject: "一名讲述者和一只红色信封",
          subject_motion: "讲述者抬头并把信封举到胸前",
          scene: full ? "完整室内环境，柔和侧光" : "透明背景微场景，无完整环境",
          spatial_framing: "中近景，人物左三分之一，信封为次焦点",
          camera: "平视，轻微推近，浅景深",
        },
      } : {}),
    },
    visual_mode: mode,
    scene: {
      type: full ? "full_frame" : "micro_scene",
      description: index === 0 ? "讲述者展示信封" : "信封打开",
      image_file: `assets/scenes/beat_${String(index + 1).padStart(3, "0")}.svg`,
      image_source: "manual",
      prompt: index === 0 ? "Narrator presents a red envelope" : "Red envelope opens",
      fit: full ? "cover" : "contain",
      collision_rect: { x: 0.2, y: 0.15, w: 0.6, h: 0.7 },
    },
    layout: { anchor: "center", scale: full ? 1 : 0.56, x: 0, y: 0 },
    props: [],
    cards: !full && index === 0 ? [
      {
        id: "summary",
        type: "concept",
        title: "测试结论",
        lines: ["测试"],
        start: 0.1,
        duration: 0.8,
        anchor: "right",
        occlusion_strategy: "deemphasize_scene",
      },
    ] : [],
    effects: [],
    caption: { enabled: false, motion: { enter: "fade", exit: "fade" } },
    transition_in: index === 0 ? { type: "none", duration: 0 } : { type: "crossfade", duration: 0.2 },
  }));
  return {
    schema_version: "1.1",
    project_id: projectId,
    source: { srt_file: "storyboard/srt-input.srt", audio_file: "audio.wav", audio_duration: 2 },
    canvas: { width: 1440, height: 1080, fps: 30 },
    canvas_rationale: "测试明确选择 4:3 横屏，验证不会默认改成 9:16。",
    mode,
    style_anchor: full ? "克制的电影叙事" : "现代编辑式知识口播",
    style_rationale: full ? "完整环境负责情绪和动作。" : "微场景负责解释，并保留卡片空间。",
    style_tradeoffs: ["优先结构正确，不追求最终美术精修"],
    visual_system: {
      preset_id: full ? "cinematic-narrative" : "editorial-minimal",
      rationale: full ? "全图需要覆盖画布并保持镜头气氛。" : "编辑式布局适合概念解释。",
    },
    directing_plan: {
      opening_strategy: "首帧立即出现人物和信封动作",
      hero_beat_ids: ["beat_001"],
      transition_vocabulary: ["crossfade"],
      pacing_rules: { first_visual_change_max_seconds: 2 },
      final_frame: "打开的信封稳定停留",
    },
    beats,
  };
}

function writeAssets(workspace) {
  for (const id of ["beat_001", "beat_002"]) {
    fs.writeFileSync(
      path.join(workspace, "assets", "scenes", `${id}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1080"><rect width="1440" height="1080" fill="#315C4C"/><circle cx="720" cy="540" r="180" fill="#C56B3E"/></svg>`,
      "utf8",
    );
  }
}

for (const mode of ["full-image", "enclosed"]) {
  test(`temporary ${mode} pipeline reaches validated HyperFrames HTML`, () => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), `beat-director-${mode}-`));
    const srt = path.join(temp, "input.srt");
    const audio = path.join(temp, "input.wav");
    fs.writeFileSync(srt, "1\n00:00:00,000 --> 00:00:01,000\n第一句测试。\n\n2\n00:00:01,000 --> 00:00:02,000\n第二句测试。\n", "utf8");
    writeSilentWav(audio);
    run("scripts/create-workspace.mjs", [
      `${mode}-test`,
      "--srt", srt,
      "--audio", audio,
      "--workspace-root", temp,
    ], repositoryRoot);
    const workspace = path.join(temp, `${mode}-test`);
    fs.writeFileSync(
      path.join(workspace, "storyboard", "beats.json"),
      `${JSON.stringify(storyboard(`${mode}-test`, mode), null, 2)}\n`,
      "utf8",
    );
    writeAssets(workspace);
    for (const command of ["review", "approve", "assets", "build", "validate"]) {
      run("scripts/pipeline.mjs", [command], workspace);
    }
    const html = fs.readFileSync(path.join(workspace, "index.html"), "utf8");
    assert.match(html, /data-composition-id="main"/);
    assert.match(html, /data-visual-preset=/);
    assert.match(html, /window\.__timelines\["main"\] = tl/);
    assert.match(html, /object-fit: cover/);
    const hyperframesCli = process.env.BEAT_DIRECTOR_HYPERFRAMES_CLI;
    if (hyperframesCli) {
      const gsapPath = process.env.BEAT_DIRECTOR_GSAP_PATH;
      if (gsapPath) {
        const nodeModules = path.join(workspace, "node_modules");
        const target = path.join(nodeModules, "gsap");
        fs.mkdirSync(nodeModules, { recursive: true });
        try {
          fs.symlinkSync(gsapPath, target, "junction");
        } catch {
          fs.cpSync(gsapPath, target, { recursive: true });
        }
      }
      const check = spawnSync(process.execPath, [hyperframesCli, "check"], {
        cwd: workspace,
        encoding: "utf8",
      });
      assert.equal(check.status, 0, `HyperFrames check failed:\n${check.stdout}\n${check.stderr}`);
    }
  });
}
