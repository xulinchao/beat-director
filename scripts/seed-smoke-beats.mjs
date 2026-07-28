import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { writeJson } from "../src/core/storyboard-io.mjs";
import { defaultCompositionPlan } from "../src/core/shot-bridge.mjs";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const workspaceRoot = path.join(repoRoot, "workspaces", "zh-pipeline-smoke");

const raw = {
  schema_version: "1.1",
  project_id: "zh-pipeline-smoke",
  source: {
    srt_file: "storyboard/srt-input.srt",
    audio_file: "audio.mp3",
    audio_duration: 63.556,
  },
  canvas: { width: 1440, height: 1080, fps: 30 },
  canvas_rationale: "流程烟测横屏画布",
  mode: "enclosed",
  style_anchor: "现代编辑式知识口播",
  style_rationale: "烟测工作区，验证中文评审与提示词编译",
  style_tradeoffs: ["减少装饰"],
  visual_system: {
    theme_id: "neutral-editorial",
    rationale: "烟测用稳定编辑主题",
  },
  directing_plan: {
    shot_bridge: { enabled: true },
    opening_strategy: "hook",
    hero_beat_ids: ["beat_001"],
    transition_vocabulary: ["fade"],
    pacing_rules: {},
    final_frame: "",
  },
  beats: [
    {
      beat_id: "beat_001",
      srt_indices: [1],
      start: 0,
      end: 1.5,
      duration: 1.5,
      text: "你有没有这样的体验",
      intent: "抛出共情问题",
      visual_event: "脑海中左右两股声音对峙",
      director: {
        visual_job: "introduce",
        unit_plan: "integrated",
        continuity: "new",
        shot_size: "medium",
        framing: "居中构图",
        camera_movement: "locked",
        shot_intent: "让观众立刻代入",
        narrative_role: "hook",
        information_role: "question",
        hero_moment: true,
        shot_spec: {
          subject: "简化的头脑剪影",
          subject_motion: "两股声音在脑中对峙",
          scene: "抽象头脑内的辩论感",
          spatial_framing: "中景",
          camera: "锁定机位",
        },
      },
      scene: {
        type: "micro_scene",
        fit: "contain",
        image_source: "generated",
        image_file: "assets/scenes/beat_001.png",
        description: "头脑内左右辩论",
        prompt: "抽象头脑剪影，左右两股声音对峙",
        composition: defaultCompositionPlan("introduce"),
      },
      layout: { anchor: "center", scale: 0.55, x: 0, y: 0 },
      props: [],
      cards: [],
      effects: [],
      caption: { enabled: false },
      transition_in: { type: "none", duration: 0 },
    },
    {
      beat_id: "beat_002",
      srt_indices: [2],
      start: 1.733,
      end: 4.133,
      duration: 2.4,
      text: "睡前脑子里像开了场辩论赛",
      intent: "强化睡前脑内辩论",
      visual_event: "睡前床上脑内小型辩论台亮起",
      director: {
        visual_job: "conflict",
        unit_plan: "integrated",
        continuity: "transform",
        shot_size: "medium",
        framing: "略偏上",
        camera_movement: "locked",
        shot_intent: "把抽象体验具象化",
        narrative_role: "evidence",
        information_role: "metaphor",
        hero_moment: false,
        shot_spec: {
          subject: "床上的人形剪影与脑内辩论台",
          subject_motion: "辩论台在脑中亮起",
          scene: "睡前脑内辩论",
          spatial_framing: "中景略俯",
          camera: "锁定机位",
        },
      },
      scene: {
        type: "micro_scene",
        fit: "contain",
        image_source: "generated",
        image_file: "assets/scenes/beat_002.png",
        description: "睡前脑内辩论赛",
        prompt: "睡前床上剪影，脑内小型辩论台",
        composition: defaultCompositionPlan("conflict", { variation: 1 }),
      },
      layout: { anchor: "center", scale: 0.55, x: 0, y: 0 },
      props: [],
      cards: [],
      effects: [],
      caption: { enabled: false },
      transition_in: { type: "crossfade", duration: 0.3 },
    },
  ],
};

if (!fs.existsSync(workspaceRoot)) {
  throw new Error(`Workspace missing: ${workspaceRoot}. Run create-workspace first.`);
}

writeJson(path.join(workspaceRoot, "storyboard", "beats.json"), hydrateStoryboard(raw));
console.log(`Wrote ${path.join(workspaceRoot, "storyboard", "beats.json")}`);
