import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import test from "node:test";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { compileStoryboard, readJson, readStoryboard, storyboardHash } from "../src/core/storyboard-io.mjs";
import { analyzePromptSet, buildShotPrompt } from "../src/core/shot-prompt-builder.mjs";
import {
  assessCompositionAdherence,
  inspectPng,
  validateStoryboardAssets,
} from "../src/core/asset-quality.mjs";
import { analyzeStoryboardQuality } from "../src/core/storyboard-quality.mjs";
import { propHasExplicitStageSlot } from "../src/core/stage-placement.mjs";
import {
  BOUNDARY_BEHAVIORS,
  CROP_POLICIES,
  FLOW_AXES,
  HIERARCHY_MODES,
  MASS_COUNTS,
  SPATIAL_RELATIONS,
  analyzeCompositionSequence,
  centerEmblemRisk,
  compositionDistance,
  compositionSignature,
  defaultCompositionPlan,
  listVisualJobs,
  planStoryboardCompositions,
  recommendCompositionPlans,
  selectDiverseCompositionSamples,
  validateShotBridge,
} from "../src/core/shot-bridge.mjs";
import { renderHyperframesStyles } from "../src/visual-system/hyperframes-style.mjs";
import { listVisualPresets, resolveVisualSystem } from "../src/visual-system/presets.mjs";
import { listThemePacks } from "../src/visual-system/theme-packs.mjs";
import { listStyleProfiles, styleProfile } from "../src/visual-system/style-registry.mjs";
import { compileThemePrompt, resolveThemeContract } from "../src/visual-system/theme-contract.mjs";
import { visualSystemToCssVariables } from "../src/visual-system/style-bridge.mjs";
import { recommendStyle } from "../src/workflows/style-recommendation.mjs";
import { renderChineseBeatReview, renderChineseReview } from "../src/workflows/storyboard-review.mjs";
import { planFirstAppearanceAudit } from "../src/workflows/first-appearance-audit.mjs";
import { planSceneRestAudit, renderSceneRestContactSheet } from "../src/workflows/scene-rest-audit.mjs";
import { planKeywordSyncAudit, renderKeywordContactSheet } from "../src/workflows/keyword-sync-audit.mjs";
import { buildVisualReviewPackage, renderVisualReviewInstructions } from "../src/workflows/visual-review-package.mjs";
import { planTransitionBoundaryAudit, renderTransitionContactSheet } from "../src/workflows/transition-boundary-audit.mjs";
import { finalizeVisualAuditCache, planVisualAuditCache, visualAuditHash } from "../src/workflows/visual-audit-cache.mjs";
import { createEnclosedJobs } from "../src/adapters/enclosed/native-backend.mjs";
import { createCodexImageJobs } from "../src/adapters/imagegen/codex-imagegen-backend.mjs";
import { ENERGY_BAND_MOTION } from "../src/motion-system/energy-defaults.mjs";
import {
  CARD_BAND_TIMING,
  cardEnterSpan,
  cardMinGap,
  cardMotionDefaults,
  LINE_CHOREO,
} from "../src/motion-system/card-motion-table.mjs";
import { renderHyperframesTimeline } from "../src/motion-system/hyperframes-timeline.mjs";
import { planAttentionRelay } from "../src/motion-system/attention-relay.mjs";
import {
  getNumberRecipe,
  listNumberRecipeIds,
  numberRecipeTiming,
  resolveNumberRecipe,
} from "../src/motion-system/number-recipes.mjs";
import {
  getListRecipe,
  listListRecipeIds,
  listRecipeTiming,
  listSequenceEnterSpan,
  resolveListRecipe,
} from "../src/motion-system/list-recipes.mjs";
import {
  contrastRecipeTiming,
  contrastSequenceEnterSpan,
  getContrastRecipe,
  listContrastRecipeIds,
  resolveContrastRecipe,
} from "../src/motion-system/contrast-recipes.mjs";
import {
  getSemanticRecipe,
  listSemanticRecipeIds,
  resolveSemanticRecipe,
  semanticRecipeEnterSpan,
  semanticRecipeSchedule,
} from "../src/motion-system/semantic-recipes.mjs";
import {
  fitCardWidth,
  shouldMarkCardLines,
  renderCardLayer,
  renderPropLayer,
  renderTextLayer,
  resolveCardDensity,
  resolveCardPaperMotif,
  resolveCardStageLayout,
} from "../src/components/hyperframes-layers.mjs";
import { renderBeatClip } from "../src/adapters/hyperframes/clips.mjs";
import { getBoxRecipe, listBoxRecipeIds, slamStackMinGap } from "../src/motion-system/box-recipes.mjs";
import {
  applyMotionRecipe,
  getMotionRecipe,
  listMotionRecipeIds,
  recommendMotionRecipe,
  resolveMotionRecipe,
} from "../src/motion-system/motion-library.mjs";

function sampleStoryboard() {
  return {
    schema_version: "1.1",
    project_id: "compat",
    source: { srt_file: "storyboard/srt-input.srt", audio_file: "audio.wav", audio_duration: 2 },
    canvas: { width: 1440, height: 1080, fps: 30 },
    canvas_rationale: "横屏知识视频，由用户明确选择。",
    mode: "enclosed",
    style_anchor: "现代编辑式知识口播",
    style_rationale: "强调可读性和稳定产出。",
    style_tradeoffs: ["减少装饰"],
    beats: [
      {
        beat_id: "beat_001",
        srt_indices: [1],
        start: 0,
        end: 2,
        duration: 2,
        text: "测试",
        intent: "说明兼容性",
        visual_event: "人物举起一张卡片",
        director: {
          shot_size: "medium",
          framing: "主体居中",
          camera_movement: "locked",
          shot_intent: "让动作清楚",
          narrative_role: "hook",
          information_role: "explain",
          hero_moment: true,
          shot_spec: {
            subject: "一名讲述者",
            subject_motion: "举起卡片",
            scene: "简洁阅读空间",
            spatial_framing: "中景，主体居中",
            camera: "固定机位，平视",
          },
        },
        scene: {
          type: "micro_scene",
          fit: "contain",
          image_source: "manual",
          image_file: "assets/scenes/beat_001.svg",
          description: "讲述者举起卡片",
          prompt: "A narrator raises a card",
        },
        layout: { anchor: "center", scale: 0.55, x: 0, y: 0 },
        props: [],
        cards: [],
        effects: [],
        caption: { enabled: false },
      },
    ],
  };
}

function writeRgbaPng(file, width, height, alpha, color = () => [40, 50, 60]) {
  const signature = Buffer.from("89504e470d0a1a0a", "hex");
  const chunk = (type, data) => {
    const output = Buffer.alloc(12 + data.length);
    output.writeUInt32BE(data.length, 0);
    output.write(type, 4, 4, "ascii");
    data.copy(output, 8);
    return output;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const rows = [];
  for (let y = 0; y < height; y += 1) {
    const row = Buffer.alloc(1 + width * 4);
    for (let x = 0; x < width; x += 1) {
      const offset = 1 + x * 4;
      const rgb = color(x, y);
      row[offset] = rgb[0];
      row[offset + 1] = rgb[1];
      row[offset + 2] = rgb[2];
      row[offset + 3] = alpha(x, y);
    }
    rows.push(row);
  }
  fs.writeFileSync(file, Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]));
}

test("schema 1.1 hydrates without mutating the input", () => {
  const raw = sampleStoryboard();
  const normalized = hydrateStoryboard(raw);
  assert.equal(raw.schema_version, "1.1");
  assert.equal(normalized.schema_version, "1.1");
  assert.equal(normalized.mode, "enclosed");
  assert.equal(normalized.visual_system.preset_id, "editorial-minimal");
  assert.deepEqual(normalized.directing_plan.hero_beat_ids, ["beat_001"]);
  assert.deepEqual(Object.keys(normalized.beats[0].motion.phases), ["enter", "hold", "emphasis", "exit", "handoff"]);
  assert.equal(normalized.beats[0].scene.composition, undefined);
});

test("first-appearance audit derives paired frames without adding schema state", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 6;
  raw.beats[0].end = 6;
  raw.beats[0].duration = 6;
  raw.beats[0].cards = [{
    id: "key-concept",
    type: "concept",
    start: 2,
    duration: 2,
    lines: ["关键概念"],
  }];
  raw.beats[0].props = [{
    id: "support-arrow",
    type: "symbol",
    start: 0.5,
    duration: 1,
    image_file: "assets/props/arrow.png",
  }, {
    id: "present-at-cut",
    type: "symbol",
    start: 0,
    duration: 1,
    image_file: "assets/props/present.png",
  }];
  raw.beats[0].effects = [{ id: "decorative-glow", start: 3, duration: 1 }];
  const before = structuredClone(raw);

  const audits = planFirstAppearanceAudit(hydrateStoryboard(raw));

  assert.deepEqual(raw, before);
  assert.equal(audits.length, 2);
  assert.deepEqual(audits.map((audit) => audit.layer_kind), ["card", "prop"]);
  assert.deepEqual(audits.map((audit) => audit.layer_id), ["key-concept", "support-arrow"]);
  assert.deepEqual(audits[0], {
    audit_id: "beat_001:card:key-concept",
    beat_id: "beat_001",
    layer_kind: "card",
    layer_id: "key-concept",
    layer_index: 0,
    dom_id: "beat_001-key-concept",
    local_start: 2,
    absolute_start: 2,
    pre_time: 1,
    post_time: 2.5,
    expected: { pre: "absent", post: "present" },
    file_stem: "beat_001-card-1-key-concept",
  });
  assert.equal(audits[1].pre_time, 0);
  assert.equal(audits[1].post_time, 1);
  assert.equal("appearance_audit" in raw.beats[0], false);
});

test("first-appearance audit keeps short-lived post samples inside the layer window", () => {
  const raw = sampleStoryboard();
  raw.beats[0].cards = [{
    id: "flash-card",
    type: "concept",
    start: 1,
    duration: 0.2,
    lines: ["短暂出现"],
  }];
  const [audit] = planFirstAppearanceAudit(hydrateStoryboard(raw));
  assert.ok(audit.post_time > audit.absolute_start);
  assert.ok(audit.post_time < 1.2);
});

test("energy_band seeds motion defaults and author motion wins", () => {
  const high = sampleStoryboard();
  high.beats[0].director.energy_direction = "slam";
  high.beats[0].director.energy_band = "high";
  const highHydrated = hydrateStoryboard(high).beats[0];
  assert.equal(highHydrated.motion.intensity, ENERGY_BAND_MOTION.high.intensity);
  assert.equal(highHydrated.motion.enter_duration, Number((ENERGY_BAND_MOTION.high.enter_duration * 0.85).toFixed(3)));
  assert.equal(highHydrated.motion.enter_ease, ENERGY_BAND_MOTION.high.enter_ease);

  const overridden = sampleStoryboard();
  overridden.beats[0].director.energy_direction = "slam";
  overridden.beats[0].director.energy_band = "high";
  overridden.beats[0].motion = { intensity: 0.05, enter_duration: 0.9, enter_ease: "sine.out" };
  const forced = hydrateStoryboard(overridden).beats[0];
  assert.equal(forced.motion.intensity, 0.05);
  assert.equal(forced.motion.enter_duration, 0.9);
  assert.equal(forced.motion.enter_ease, "sine.out");

  const withCard = sampleStoryboard();
  withCard.beats[0].director.energy_direction = "slam";
  withCard.beats[0].director.energy_band = "high";
  withCard.beats[0].cards = [{ id: "c1", type: "concept", title: "念头", lines: ["闪过"], start: 0.2, duration: 1.2 }];
  const card = hydrateStoryboard(withCard).beats[0].cards[0];
  assert.equal(card.motion.enter, "slap");
});

test("card motion table maps sentence job to choreography and band to numbers", () => {
  // 默认整卡入场；逐条是显式 opt-in
  assert.equal(cardMotionDefaults("quote", { energy_band: "medium" }).enter, "reveal");
  assert.equal(cardMotionDefaults("list", { energy_band: "medium" }).enter, "reveal");
  assert.equal(cardMotionDefaults("contrast", {}).enter, "reveal");
  assert.equal(cardMotionDefaults("question", {}).enter, "fade");
  assert.equal(cardMotionDefaults("concept", {}).enter, "reveal");
  // 砸只发生在 high+slam（或 slam 方向的 warning）
  assert.equal(cardMotionDefaults("quote", { energy_direction: "slam", energy_band: "high" }).enter, "slap");
  assert.equal(cardMotionDefaults("quote", { energy_direction: "slam", energy_band: "medium" }).enter, "reveal");
  assert.equal(cardMotionDefaults("warning", { energy_direction: "slam", energy_band: "medium" }).enter, "slap");
  // 力度选参数
  assert.equal(cardMotionDefaults("quote", { energy_band: "high" }).stagger, CARD_BAND_TIMING.high.stagger);
  assert.equal(cardMotionDefaults("quote", { energy_band: "low" }).hold_after, CARD_BAND_TIMING.low.hold_after);

  // hydrate 接入：类型给动作，作者手写覆盖（含 stepwise opt-in）
  const raw = sampleStoryboard();
  raw.beats[0].director.energy_band = "medium";
  raw.beats[0].cards = [
    { id: "c_list", type: "list", lines: ["一", "二", "三"], start: 0, duration: 2 },
    { id: "c_step", type: "list", lines: ["一", "二"], start: 0, duration: 2, motion: { enter: "stagger_list" } },
  ];
  const cards = hydrateStoryboard(raw).beats[0].cards;
  assert.equal(cards[0].motion.enter, "reveal");
  assert.equal(cards[0].motion.stagger, CARD_BAND_TIMING.medium.stagger);
  assert.equal(cards[1].motion.enter, "stagger_list");

  // 入场跨度与最小间隔（opt-in rise_lines）的口算校验
  const quote = { lines: ["一", "二", "三"], motion: { enter: "rise_lines", stagger: 0.34 } };
  assert.equal(
    cardEnterSpan(quote, "medium"),
    Number((LINE_CHOREO.lead_in + LINE_CHOREO.line_duration + 0.34 * 2).toFixed(3)),
  );
  assert.equal(cardMinGap(quote, "medium"), Number((cardEnterSpan(quote, "medium") + 1.0).toFixed(3)));

  // 时间轴编译器仍保留这两个词汇供 opt-in，且整卡路径带动效注释/标题
  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /rise_lines/);
  assert.match(timeline, /stagger_list/);
  assert.match(timeline, /line-mark/);
  assert.match(timeline, /conceptStrip/);
  assert.match(timeline, /definitionCorners/);
  assert.match(timeline, /quoteMarks/);
  assert.match(timeline, /contrastPanels/);
  assert.match(timeline, /warningIcon/);
  assert.match(timeline, /principleCompass/);
  assert.match(timeline, /principleRule/);
  assert.match(timeline, /closingRules/);
  assert.match(timeline, /\{ x: -18 \}/);
});

test("collection cards auto-mark and widen instead of clipping single-line copy", () => {
  assert.equal(shouldMarkCardLines({ type: "list" }, ["a", "b"]), false);
  assert.equal(shouldMarkCardLines({ type: "list", markers: true }, ["a", "b"]), true);
  assert.equal(shouldMarkCardLines({ type: "closing" }, ["a", "b"]), false);
  const wide = fitCardWidth({ type: "quote" }, ["耳目口鼻皆无知识", "全靠心做主人"]);
  assert.ok(wide >= 400, `expected quote auto-fit width >= 400, got ${wide}`);
  const closing = fitCardWidth({ type: "closing", width: 280 }, ["心＝马背上的猴子", "骑手＝元神三藏"]);
  assert.ok(closing >= 400, `expected closing widen beyond 280, got ${closing}`);
  assert.ok(fitCardWidth({ type: "list" }, ["a", "b"]) >= 440);
  assert.ok(fitCardWidth({ type: "contrast" }, ["a", "b"]) >= 380);
  assert.ok(fitCardWidth({ type: "warning" }, ["a", "b"]) >= 500);
  assert.ok(fitCardWidth({ type: "principle", variant: "statement" }, ["a", "b"]) >= 920);
  assert.ok(fitCardWidth({ type: "principle" }, ["平时不说话", "唯有他知道方向"]) >= 400);
  assert.equal(resolveCardDensity({ type: "contrast" }, ["再刷5分钟", "赶紧睡"]), "compact");
  assert.equal(resolveCardDensity({ type: "quote" }, ["一条明显超过常规长度且必须完整保留的引用原文"]), "expanded");
  const html = renderCardLayer({
    id: "c1",
    type: "list",
    title: "角色",
    lines: ["心肺＝猴子", "肝肾＝猪", "脾胃＝和事佬"],
    start: 0,
    duration: 2,
    width: 280,
  }, { beat_id: "beat_x", duration: 2 });
  assert.match(html, /pc-list-row/);
  assert.match(html, /data-card-decoration="stamp"/);
  const quoteHtml = renderCardLayer({
    id: "q1",
    type: "quote",
    title: "对照",
    lines: ["耳目口鼻皆无知识", "全靠心做主人"],
    start: 0,
    duration: 2,
  }, { beat_id: "beat_q", duration: 2 });
  assert.match(quoteHtml, /text-card quote/);
  assert.match(quoteHtml, /width:(\d+)px/);
  assert.ok(Number(quoteHtml.match(/width:(\d+)px/)[1]) >= 400);
  assert.match(quoteHtml, /data-card-motif="monkey"/);
  assert.match(quoteHtml, /pc-quote-mark top/);
  assert.match(quoteHtml, /pc-quote-mark bottom/);
  assert.match(quoteHtml, /pc-quote-corner/);
  assert.doesNotMatch(quoteHtml, /card-paper-ornament/);
  const ceremonialHtml = renderCardLayer({
    id: "q2",
    type: "quote",
    title: "对照",
    lines: ["耳目口鼻皆无知识"],
    start: 0,
    duration: 2,
  }, { beat_id: "beat_q2", duration: 2 }, null, {
    ceremonialFrame: "assets/decor/frame-ornate.png",
  });
  assert.doesNotMatch(ceremonialHtml, /is-ceremonial/);
  assert.doesNotMatch(ceremonialHtml, /card-ceremonial-frame/);
  assert.doesNotMatch(ceremonialHtml, /assets\/decor\/frame-ornate\.png/);
  assert.doesNotMatch(ceremonialHtml, /card-paper-ornament/);
  const contrastHtml = renderCardLayer({
    id: "compare",
    type: "contrast",
    title: "对比",
    lines: ["A", "B"],
    anchor: "right",
    start: 0,
    duration: 2,
  }, { beat_id: "beat_compare", duration: 2 });
  assert.match(contrastHtml, /pc-contrast-panel left/);
  assert.match(contrastHtml, /pc-contrast-panel right/);
  assert.match(contrastHtml, /density-compact/);
  assert.match(contrastHtml, /data-card-density="compact"/);
  assert.match(contrastHtml, /right:calc\(var\(--bd-safe-x\) \+ 84px\)/);
  assert.match(contrastHtml, /data-card-line-index="1"/);
  const bottomHtml = renderCardLayer({
    id: "bottom-safe",
    type: "concept",
    lines: ["safe"],
    anchor: "bottom",
    start: 0,
    duration: 2,
  }, { beat_id: "beat_bottom", duration: 2 });
  assert.match(bottomHtml, /right:calc\(var\(--bd-safe-x\) - 0px\)/);
  assert.match(bottomHtml, /top:calc\(54% \+ 0px\)/);
  assert.match(bottomHtml, /translate:0 -50%/);
  const principleHtml = renderCardLayer({
    id: "direction",
    type: "principle",
    lines: ["平时不说话", "唯有他知道方向"],
    start: 0,
    duration: 2,
  }, { beat_id: "beat_direction", duration: 2 });
  assert.match(principleHtml, /pc-principle-heading/);
  assert.match(principleHtml, /pc-principle-compass/);
  assert.match(principleHtml, /pc-principle-rule/);
  assert.match(principleHtml, /方向准则/);
  assert.doesNotMatch(principleHtml, /card-paper-ornament/);
  assert.equal(resolveCardPaperMotif({ id: "cast", lines: ["猴子", "八戒", "沙僧"] }), "troupe");
  assert.equal(resolveCardPaperMotif({ id: "rider", lines: ["骑手＝元神三藏"] }), "monk");
  assert.equal(resolveCardPaperMotif({ type: "closing", lines: ["心＝猴子", "骑手＝元神三藏"] }), "monk");
});

test("takeover centers and widens; relay stacks same-anchor cards", () => {
  const takeoverWidth = fitCardWidth(
    { type: "quote", occlusion_strategy: "takeover" },
    ["耳目口鼻皆无知识", "全靠心做主人"],
  );
  assert.ok(takeoverWidth >= 920, `expected takeover width >= 920, got ${takeoverWidth}`);
  const html = renderCardLayer({
    id: "q1",
    type: "quote",
    title: "原文",
    lines: ["耳目口鼻皆无知识"],
    occlusion_strategy: "takeover",
    start: 0,
    duration: 2,
  }, { beat_id: "beat_q", duration: 2 }, {
    anchor: "center", x: 0, y: 0, slotIndex: 0, slotCount: 1, relay: false, takeover: true,
  });
  assert.match(html, /is-takeover/);
  assert.match(html, /data-card-occlusion="takeover"/);
  assert.match(html, /data-card-anchor="center"/);

  const layouts = resolveCardStageLayout([
    { id: "a", type: "warning", lines: ["编理由"], anchor: "right", start: 1.0, duration: 4 },
    { id: "b", type: "warning", lines: ["编借口"], anchor: "right", start: 2.6, duration: 3 },
    { id: "c", type: "warning", lines: ["明天再开始"], anchor: "right", start: 4.2, duration: 2 },
  ]);
  assert.equal(layouts.get("a").relay, true);
  assert.equal(layouts.get("b").slotIndex, 1);
  assert.equal(layouts.get("a").y, -118);
  assert.equal(layouts.get("b").y, 0);
  assert.equal(layouts.get("c").y, 118);

  const opposite = resolveCardStageLayout([
    { id: "opposite", type: "contrast", lines: ["a"], start: 0, duration: 2 },
  ], {
    scene: { composition: { balance: { x: 0.4, y: 0 } } },
  });
  // Card rails are stage topology — composition.balance must not flip the default.
  assert.equal(opposite.get("opposite").anchor, "center");

  const authoredLeft = resolveCardStageLayout([
    { id: "left", type: "contrast", lines: ["a"], anchor: "left", start: 0, duration: 2 },
  ], {
    scene: { composition: { balance: { x: 0.4, y: 0 } } },
  });
  assert.equal(authoredLeft.get("left").anchor, "left");

  const wideProp = renderPropLayer({
    id: "result",
    image_file: "result.svg",
    anchor: "right",
    width: 480,
    start: 0,
    duration: 2,
  }, {
    beat_id: "beat_prop",
    duration: 2,
    scene: {
      composition: {
        balance: { x: 0.4, y: 0 },
        flow: { axis: "horizontal" },
        spatial_relation: "sequential",
      },
    },
  });
  assert.doesNotMatch(wideProp, /data-semantic-role=/);
  assert.match(wideProp, /left:calc\(76% \+ 0px\)/);
  assert.match(wideProp, /margin-left:-240px/);
  assert.match(wideProp, /width:480px/);
  assert.doesNotMatch(wideProp, /\+ 140px/);

  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /takeover/);
  assert.match(timeline, /cardRelay/);
  assert.match(timeline, /prevEnd > layerStart/);
  assert.match(timeline, /orbitCardIsVertical/);
  assert.match(timeline, /orbitShiftY = orbitCardOnTop \? 320 : 0/);
  assert.match(timeline, /x: layoutX, y: layoutY, scale: 1/);
});

test("scene-rest audit samples settled frames before transitions and honors authored snapshots", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 4;
  raw.beats[0].end = 2;
  raw.beats[0].duration = 2;
  raw.beats[0].cards = [{
    id: "late-card",
    type: "concept",
    lines: ["稳定后检查"],
    start: 0.8,
    duration: 1.1,
  }];
  raw.beats.push({
    ...structuredClone(raw.beats[0]),
    beat_id: "beat_002",
    start: 2,
    end: 4,
    duration: 2,
    srt_indices: [2],
    cards: [],
    transition_in: { type: "crossfade", duration: 0.3 },
    export: { snapshot_at: 3.25 },
  });
  const storyboard = hydrateStoryboard(raw);
  const plan = planSceneRestAudit(storyboard);
  assert.equal(plan.length, 2);
  assert.equal(plan[0].source, "derived");
  assert.ok(plan[0].time >= 1.2, `expected late card to settle before rest frame, got ${plan[0].time}`);
  assert.ok(plan[0].time <= 1.667, `expected rest frame before outgoing transition, got ${plan[0].time}`);
  assert.equal(plan[1].source, "authored");
  assert.equal(plan[1].time, 3.25);
  assert.equal(plan[1].frame, Math.round(3.25 * storyboard.canvas.fps));
  assert.match(plan[0].file_name, /^001-beat_001-rest\.png$/);

  const html = renderSceneRestContactSheet([
    { ...plan[0], data_url: "data:image/png;base64,AAAA" },
  ], storyboard.canvas);
  assert.match(html, /每幕稳定帧/);
  assert.match(html, /beat_001/);
  assert.match(html, /data:image\/png;base64,AAAA/);
  assert.match(html, /grid-template-columns: repeat\(4, 320px\)/);
});

test("transition-boundary audit samples only carry and transform cuts", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 6;
  const template = raw.beats[0];
  raw.beats = [0, 2, 4].map((start, index) => ({
    ...structuredClone(template),
    beat_id: `beat_00${index + 1}`,
    start,
    end: start + 2,
    duration: 2,
    director: {
      ...structuredClone(template.director),
      continuity: index === 0 ? "none" : index === 1 ? "carry" : "transform",
      continuity_note: index === 1 ? "保留桌面骨架" : "便签变成路径",
    },
    transition_in: index === 0 ? { type: "none", duration: 0 } : { type: "crossfade", duration: 0.3 },
  }));
  const plan = planTransitionBoundaryAudit(hydrateStoryboard(raw));
  assert.equal(plan.length, 2);
  assert.equal(plan[0].continuity, "carry");
  assert.equal(plan[1].continuity, "transform");
  assert.ok(plan[0].before_time < plan[0].boundary_time);
  assert.ok(plan[0].after_time > plan[0].boundary_time);
  assert.match(plan[1].human_check, /可见变化/);
  const html = renderTransitionContactSheet([{
    ...plan[0],
    before: { data_url: "data:image/png;base64,BEFORE" },
    after: { data_url: "data:image/png;base64,AFTER" },
  }], raw.canvas);
  assert.match(html, /carry \/ transform 转场边界/);
  assert.match(html, /保留桌面骨架/);
  assert.match(html, /base64,BEFORE/);
});

test("visual audit cache reuses unchanged beats and invalidates only the edited beat", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "beat-director-audit-cache-"));
  fs.writeFileSync(path.join(temp, "beat-1.png"), "one");
  fs.writeFileSync(path.join(temp, "beat-2.png"), "two");
  const raw = sampleStoryboard();
  raw.source.audio_duration = 4;
  raw.beats = [0, 2].map((start, index) => ({
    ...structuredClone(raw.beats[0]),
    beat_id: `beat_00${index + 1}`,
    start,
    end: start + 2,
    duration: 2,
  }));
  const storyboard = hydrateStoryboard(raw);
  const scenePlan = planSceneRestAudit(storyboard);
  const first = planVisualAuditCache({ root: temp, storyboard, runtimeHash: "runtime-a", scenePlan });
  assert.deepEqual(first.miss_beat_ids, ["beat_001", "beat_002"]);
  const previous = finalizeVisualAuditCache(first, {
    storyboardHash: "board-a",
    sceneRestAudits: [
      { beat_id: "beat_001", snapshot: "beat-1.png" },
      { beat_id: "beat_002", snapshot: "beat-2.png" },
    ],
  });
  const second = planVisualAuditCache({ root: temp, storyboard, runtimeHash: "runtime-a", scenePlan, previous });
  assert.deepEqual(second.hit_beat_ids, ["beat_001", "beat_002"]);
  const changed = structuredClone(storyboard);
  changed.beats[1].intent = "修改第二幕";
  const partial = planVisualAuditCache({ root: temp, storyboard: changed, runtimeHash: "runtime-a", scenePlan: planSceneRestAudit(changed), previous });
  assert.deepEqual(partial.hit_beat_ids, ["beat_001"]);
  assert.deepEqual(partial.miss_beat_ids, ["beat_002"]);
  const invalidated = planVisualAuditCache({ root: temp, storyboard, runtimeHash: "runtime-b", scenePlan, previous });
  assert.equal(invalidated.hit_beat_ids.length, 0);
  assert.equal(visualAuditHash({ b: 2, a: 1 }), visualAuditHash({ a: 1, b: 2 }));
});

test("keyword-sync audit derives internal Recipe beats without new Schema fields", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 6;
  raw.beats[0].end = 6;
  raw.beats[0].duration = 6;
  raw.beats[0].text = "效率提升32%，先收集、再筛选、最后执行；不是只追求产量，而是为创造留白。";
  raw.beats[0].director = { energy_band: "medium", visual_job: "compare" };
  raw.beats[0].cards = [
    {
      id: "metric",
      type: "evidence",
      variant: "number",
      title: "效率提升",
      lines: ["32%", "每周节省 8 小时"],
      start: 0,
      duration: 2,
    },
    {
      id: "steps",
      type: "list",
      variant: "sequence",
      title: "三个步骤",
      lines: ["先收集", "再筛选", "最后执行"],
      start: 2,
      duration: 2,
    },
    {
      id: "tradeoff",
      type: "contrast",
      title: "主动取舍",
      lines: ["只追求产量", "为创造留白"],
      start: 4,
      duration: 2,
    },
  ];
  const plan = planKeywordSyncAudit(hydrateStoryboard(raw));
  const kinds = plan.map((audit) => audit.target_kind);
  assert.ok(kinds.includes("number"));
  assert.ok(kinds.includes("unit"));
  assert.equal(kinds.filter((kind) => kind === "list-item").length, 3);
  assert.equal(kinds.filter((kind) => kind === "contrast-side").length, 2);
  assert.ok(kinds.includes("conclusion"));
  const number = plan.find((audit) => audit.target_kind === "number");
  assert.equal(number.expected.pre, "not-final");
  assert.equal(number.expected.text_mode, "equals");
  assert.equal(number.expected.text, "32");
  const secondListItem = plan.find((audit) => audit.target_kind === "list-item" && audit.target_index === 1);
  assert.ok(secondListItem.pre_time < secondListItem.source_time);
  assert.ok(secondListItem.post_time > secondListItem.source_time);
  assert.equal(secondListItem.source_phrase, "再筛选");
  assert.equal(secondListItem.source_timing.basis, "beat-text-character-estimate");
  assert.ok(secondListItem.source_time > 0 && secondListItem.source_time < 6);
  assert.notEqual(secondListItem.source_time, secondListItem.absolute_start);
  assert.match(secondListItem.selector, /data-card-line-index/);

  const sample = {
    ...secondListItem,
    pre: { data_url: "data:image/png;base64,PRE" },
    post: { data_url: "data:image/png;base64,POST" },
  };
  const html = renderKeywordContactSheet([sample], raw.canvas);
  assert.match(html, /关键词同步前后帧/);
  assert.match(html, /再筛选/);
  assert.match(html, /base64,PRE/);
  assert.match(html, /grid-template-columns: repeat\(2, 670px\)/);
});

test("visual review package gives an independent reviewer evidence and a strict finding contract", () => {
  const raw = sampleStoryboard();
  raw.beats[0].director.visual_job = "explain";
  const reviewPackage = buildVisualReviewPackage({
    storyboard: hydrateStoryboard(raw),
    storyboardHash: "abc123",
    sceneRestAudits: [{ beat_id: "beat_001", beat_index: 0, time: 1.2, snapshot: "snapshots/scene-rest/abc/001.png" }],
    keywordAudits: [{
      audit_id: "beat_001:card:summary:title:0",
      beat_id: "beat_001",
      text: "测试",
      target_kind: "title",
      source_time: 0.8,
      absolute_start: 0.9,
      source_timing: { basis: "beat-text-character-estimate" },
      pre: { snapshot: "snapshots/keyword/pre.png" },
      post: { snapshot: "snapshots/keyword/post.png" },
    }],
    appearanceAudits: [{}],
    technicalIssues: [{ level: "warning", code: "card_overlap" }],
    artifacts: {
      scene_contact_sheet: "snapshots/scene-rest-contact-sheet.png",
      keyword_contact_sheet: "snapshots/keyword-contact-sheet.png",
      technical_report: "snapshots/visual-collisions.json",
    },
  });
  assert.equal(reviewPackage.package_version, "1.0");
  assert.equal(reviewPackage.independence_contract.do_not_approve_storyboard, true);
  assert.equal(reviewPackage.scene_reviews[0].visual_job, "explain");
  assert.equal(reviewPackage.keyword_reviews[0].timing_basis, "beat-text-character-estimate");
  assert.ok(reviewPackage.finding_contract.categories.includes("accidental_occlusion"));
  const markdown = renderVisualReviewInstructions(reviewPackage);
  assert.match(markdown, /只根据合成后的截图和技术报告/);
  assert.match(markdown, /不要修改或批准/);
  assert.match(markdown, /scene-rest-contact-sheet\.png/);
  assert.match(markdown, /accidental_occlusion/);
  assert.match(markdown, /合理且有叙事目的的重叠可以保留/);
});

test("attention relay derives one primary motion window without schema state", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 5;
  raw.beats[0].end = 5;
  raw.beats[0].duration = 5;
  raw.beats[0].director.visual_job = "process";
  raw.beats[0].director.energy_band = "medium";
  raw.beats[0].motion = { hold: "slow_push_in", intensity: 0.28 };
  raw.beats[0].props = [{
    id: "tool",
    type: "symbol",
    image_file: "assets/props/tool.png",
    start: 0.8,
    duration: 3,
    motion: { enter: "fade_scale", enter_duration: 0.6 },
  }];
  raw.beats[0].cards = [{
    id: "result",
    type: "concept",
    lines: ["结果"],
    start: 1,
    duration: 3,
  }];
  const beat = hydrateStoryboard(raw).beats[0];
  const before = structuredClone(beat);
  const plan = planAttentionRelay(beat);

  assert.deepEqual(beat, before);
  assert.equal("focus_owner" in beat, false);
  assert.equal(plan.plan_version, "1");
  assert.equal(plan.scene.effective_hold, "near_still");
  assert.equal(plan.scene.effective_intensity, 0.08);
  assert.deepEqual(plan.windows.map((window) => window.owner_ids[0]), ["tool", "result"]);
  assert.equal(plan.windows[0].end, 1);
  assert.equal(plan.windows[0].overlap_resolved, true);
  assert.equal(plan.windows[0].scene_state, "deemphasized");
  assert.ok(plan.issues.some((issue) => issue.code === "attention_motion_window_truncated"));
  const clip = renderBeatClip(beat, "enclosed", 0, 1, null, 5, hydrateStoryboard(raw).visual_system);
  const timeline = renderHyperframesTimeline();
  assert.match(clip, /data-attention-relay=/);
  assert.match(clip, /&quot;plan_version&quot;:&quot;1&quot;/);
  assert.match(timeline, /attentionByDomId/);
  assert.match(timeline, /attentionStatic/);
  assert.match(timeline, /effective_hold/);
  assert.match(timeline, /forcedSettleAt/);
});

test("attention relay demotes simultaneous entrants and groups an authored cast", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 4;
  raw.beats[0].end = 4;
  raw.beats[0].duration = 4;
  raw.beats[0].props = [{
    id: "icon",
    image_file: "assets/props/icon.png",
    start: 1,
    duration: 2,
  }];
  raw.beats[0].cards = [{
    id: "label",
    type: "concept",
    lines: ["标签"],
    start: 1,
    duration: 2,
  }];
  const simultaneous = planAttentionRelay(hydrateStoryboard(raw).beats[0]);
  assert.equal(simultaneous.windows.find((window) => window.owner_ids[0] === "label").mode, "primary-motion");
  assert.equal(simultaneous.windows.find((window) => window.owner_ids[0] === "icon").mode, "secondary-static");
  assert.ok(simultaneous.issues.some((issue) => issue.code === "attention_simultaneous_entry_demoted"));

  raw.beats[0].scene.type = "board";
  raw.beats[0].scene.image_file = undefined;
  raw.beats[0].cards = [];
  raw.beats[0].props = [
    { id: "a", serves: "cast", image_file: "a.png", start: 0.6, duration: 2 },
    { id: "b", serves: "cast", image_file: "b.png", start: 0.6, duration: 2 },
  ];
  const ensemble = planAttentionRelay(hydrateStoryboard(raw).beats[0]);
  assert.deepEqual(ensemble.windows[0].owner_ids, ["a", "b"]);
  assert.equal(ensemble.windows[1].mode, "ensemble-member");
  assert.ok(!ensemble.issues.some((issue) => issue.code === "attention_simultaneous_entry_demoted"));
});

test("attention relay blocks authored scene keyframes from competing with support action", () => {
  const raw = sampleStoryboard();
  raw.beats[0].motion = {
    keyframes: [{ at: 0.8, duration: 0.6, x: 80, scale: 1.08 }],
  };
  raw.beats[0].props = [{
    id: "action",
    image_file: "action.png",
    start: 0.9,
    duration: 1,
  }];
  const storyboard = hydrateStoryboard(raw);
  const plan = planAttentionRelay(storyboard.beats[0]);
  assert.equal(plan.scene.suppress_keyframes, true);
  assert.ok(plan.issues.some((issue) => issue.code === "attention_scene_keyframes_conflict" && issue.severity === "error"));
  const quality = analyzeStoryboardQuality(storyboard);
  assert.equal(quality.blocking, true);
  assert.ok(quality.issues.some((issue) => issue.code === "attention_scene_keyframes_conflict"));

  raw.beats[0].motion.keyframes = [{ at: 0.1, duration: 0.3, x: 40, scale: 1.03 }];
  const sequential = planAttentionRelay(hydrateStoryboard(raw).beats[0]);
  assert.equal(sequential.scene.suppress_keyframes, false);
  assert.ok(!sequential.issues.some((issue) => issue.code === "attention_scene_keyframes_conflict"));
});

test("scene entrance establishes its visual anchor on the exact first frame", () => {
  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /tl\.set\(img, fromVars, entranceStart\)/);
  assert.match(timeline, /tl\.to\(img, toVars, entranceStart\)/);
  assert.match(timeline, /if \(!enclosed\) \{/);
  assert.doesNotMatch(timeline, /tl\.fromTo\(img, fromVars, toVars, entranceStart\)/);
});

test("authored scene keyframes compile into seek-safe GSAP poses", () => {
  const storyboard = hydrateStoryboard(sampleStoryboard());
  const beat = storyboard.beats[0];
  beat.motion.keyframes = [
    { at: 0.6, duration: 0.7, x: 64, y: 8, scale: 1.04, ease: "power2.inOut" },
    { at: 1.8, duration: 0.6, x: -48, y: 36, scale: 1.12, ease: "power3.out" },
  ];
  const clip = renderBeatClip(beat, "enclosed", 0, 1, null, 2, storyboard.visual_system);
  const timeline = renderHyperframesTimeline();
  assert.match(clip, /data-motion-keyframes=/);
  assert.match(clip, /&quot;at&quot;:0\.6/);
  assert.match(timeline, /JSON\.parse\(img\.dataset\.motionKeyframes/);
  assert.match(timeline, /tl\.to\(img, vars, beatStart \+ at\)/);
});

test("board scene compiles without image and skips asset jobs", () => {
  const raw = sampleStoryboard();
  raw.beats[0].scene = {
    type: "board",
    description: "字卡舞台：无微场景图",
  };
  raw.beats[0].cards = [{
    id: "board_card",
    type: "quote",
    title: "原文",
    lines: ["测试"],
    occlusion_strategy: "takeover",
    start: 0.2,
    duration: 1.5,
  }];
  const hydrated = hydrateStoryboard(raw);
  assert.equal(hydrated.beats[0].scene.type, "board");
  assert.equal(hydrated.beats[0].motion.mode, "static");
  const clip = renderBeatClip(hydrated.beats[0], "enclosed", 0, 1, null, 2);
  assert.match(clip, /board-stage/);
  assert.match(clip, /board-clip/);
  assert.doesNotMatch(clip, /<img/);
  const jobs = createEnclosedJobs(os.tmpdir(), hydrated);
  assert.equal(jobs.jobs.filter((job) => job.kind === "enclosed-scene").length, 0);
  const prompts = analyzePromptSet(hydrated).prompts;
  assert.equal(prompts.length, 0);
});

test("enclosed scene centers measured alpha mass without erasing internal composition", () => {
  const storyboard = hydrateStoryboard(sampleStoryboard());
  const beat = storyboard.beats[0];
  const clip = renderBeatClip(
    beat,
    "enclosed",
    0,
    1,
    null,
    2,
    storyboard.visual_system,
    {
      opaque_bbox: { x: 0.08, y: 0.12, w: 0.62, h: 0.46 },
      alpha_centroid: { x: -0.34, y: -0.22 },
    },
  );
  assert.match(clip, /data-stage-placement="visual-center"/);
  assert.match(clip, /class="primary-scene-motion"/);
  assert.match(clip, /data-content-center-x="33"/);
  assert.match(clip, /data-content-center-y="39"/);
  assert.match(clip, /translate:-33% -39%/);
  assert.match(clip, /width:88\./);
});

test("authored collision rectangle overrides measured alpha geometry", () => {
  const storyboard = hydrateStoryboard(sampleStoryboard());
  const beat = storyboard.beats[0];
  beat.scene.collision_rect = { x: 0.2, y: 0.1, w: 0.5, h: 0.6 };
  const clip = renderBeatClip(
    beat,
    "enclosed",
    0,
    1,
    null,
    2,
    storyboard.visual_system,
    {
      opaque_bbox: { x: 0.05, y: 0.05, w: 0.9, h: 0.9 },
      alpha_centroid: { x: -0.6, y: 0.6 },
    },
  );
  assert.match(clip, /data-content-center-x="45"/);
  assert.match(clip, /data-content-center-y="40"/);
});

test("enclosed stage rest pose ignores composition.balance", () => {
  const storyboard = hydrateStoryboard(sampleStoryboard());
  const beat = storyboard.beats[0];
  beat.scene.composition = {
    mass_count: "single",
    hierarchy: "single-dominant",
    spatial_relation: "clustered",
    flow: { axis: "none", polarity: "none", strength: 0 },
    balance: { x: 0.4, y: -0.3 },
    depth: "flat",
    negative_space: { region: "around", ratio: 0.25 },
    density: 0.5,
    boundary: { behavior: "closed" },
    crop: "whole",
  };
  beat.layout = { anchor: "center", scale: 0.5, x: 0, y: 0 };
  const clip = renderBeatClip(beat, "enclosed", 0, 1, null, 2, storyboard.visual_system, {
    opaque_bbox: { x: 0.2, y: 0.2, w: 0.5, h: 0.5 },
    alpha_centroid: { x: 0, y: 0 },
  });
  assert.match(clip, /data-layout-x="0"/);
  assert.match(clip, /data-layout-y="0"/);
  assert.match(clip, /data-stage-placement="visual-center"/);
});

test("quality warns when permanent layout bias has no stage consumer", () => {
  const raw = sampleStoryboard();
  raw.beats[0].layout = { anchor: "center", scale: 0.5, x: 80, y: -60 };
  raw.beats[0].cards = [];
  raw.beats[0].props = [];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "layout_stage_bias_without_consumer"));

  raw.beats[0].cards = [{
    id: "side",
    type: "concept",
    lines: ["记忆点"],
    anchor: "right",
    occlusion_strategy: "shift_scene",
    start: 0.2,
    duration: 1.5,
  }];
  const withConsumer = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(!withConsumer.issues.some((issue) => issue.code === "layout_stage_bias_without_consumer"));
});

test("quality blocks props without explicit stage slots and oversized micro-scene scale", () => {
  const raw = sampleStoryboard();
  raw.beats[0].layout = { anchor: "center", scale: 0.62, x: 0, y: 0 };
  raw.beats[0].scene.composition = {
    mass_count: "dual",
    hierarchy: "primary-secondary",
    spatial_relation: "separated",
    flow: { axis: "horizontal", polarity: "unidirectional", strength: 0.5 },
    balance: { x: -0.4, y: 0 },
    depth: "flat",
    negative_space: { region: "right", ratio: 0.28 },
    density: 0.5,
    boundary: { behavior: "closed" },
    crop: "whole",
  };
  raw.beats[0].props = [{
    id: "next-action",
    image_file: "assets/props/next.png",
    start: 0.8,
    duration: 1,
    width: 520,
  }];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "prop_missing_stage_slot" && issue.severity === "error"));
  assert.ok(quality.issues.some((issue) => issue.code === "micro_scene_scale_too_large" && issue.severity === "error"));
  assert.ok(quality.issues.some((issue) => issue.code === "prop_width_too_large"));
  assert.ok(quality.issues.some((issue) => issue.code === "balance_ignored_with_support_layers"));
  assert.equal(quality.blocking, true);

  raw.beats[0].layout.scale = 0.5;
  raw.beats[0].props[0].layout = { anchor: "right", x: 0.32, y: 0.1 };
  raw.beats[0].props[0].width = 220;
  const fixed = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(!fixed.issues.some((issue) => issue.code === "prop_missing_stage_slot"));
  assert.ok(!fixed.issues.some((issue) => issue.code === "micro_scene_scale_too_large" && issue.severity === "error"));
  assert.ok(!fixed.issues.some((issue) => issue.code === "balance_ignored_with_support_layers"));
});

test("prop stage-slot gate rejects scale-only and invalid anchors", () => {
  assert.equal(propHasExplicitStageSlot({ layout: { scale: 0.5 } }), false);
  assert.equal(propHasExplicitStageSlot({ layout: { anchor: "not-an-anchor" } }), false);
  assert.equal(propHasExplicitStageSlot({ layout: { anchor: "right" } }), true);
  assert.equal(propHasExplicitStageSlot({ x: 0, y: 0 }), true);
});

test("prop default entrance is fade", () => {
  const html = renderPropLayer({ id: "support", image_file: "assets/prop.png" }, sampleStoryboard().beats[0]);
  assert.match(html, /data-layer-enter="fade"/);
  assert.doesNotMatch(html, /data-layer-enter="fade_scale"/);
});

test("chinese review surfaces stage layout acceptance section", () => {
  const raw = sampleStoryboard();
  raw.beats[0].props = [{
    id: "floating",
    image_file: "assets/props/a.png",
    start: 0.5,
    duration: 1,
  }];
  raw.beats[0].layout = { anchor: "center", scale: 0.6, x: 0, y: 0 };
  const markdown = renderChineseReview(hydrateStoryboard(raw));
  assert.match(markdown, /舞台布局验收/);
  assert.match(markdown, /prop_missing_stage_slot|道具未声明舞台槽位/);
});

test("staged cast props can accumulate as one board ensemble", () => {
  const raw = sampleStoryboard();
  raw.beats[0].scene = { type: "board", description: "三角色依次入场并最终同屏" };
  raw.beats[0].props = [
    { id: "monkey", image_file: "assets/monkey.png", start: 0, duration: 2, serves: "cast" },
    { id: "pig", image_file: "assets/pig.png", start: 0.7, duration: 1.3, serves: "cast" },
    { id: "monk", image_file: "assets/monk.png", start: 1.4, duration: 0.6, serves: "cast" },
  ];
  const ensemble = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(!ensemble.issues.some((issue) => issue.code === "secondary_focus_overlap"));

  raw.beats[0].props[2].serves = "context";
  const ungrouped = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(ungrouped.issues.some((issue) => issue.code === "secondary_focus_overlap"));
});

test("quality warns when takeover or board quotas are exceeded", () => {
  const raw = sampleStoryboard();
  raw.beats = Array.from({ length: 6 }, (_, index) => ({
    ...structuredClone(raw.beats[0]),
    beat_id: `beat_${String(index + 1).padStart(3, "0")}`,
    start: index * 2,
    end: index * 2 + 2,
    duration: 2,
    director: {
      ...raw.beats[0].director,
      energy_direction: "reveal",
      energy_band: "medium",
      hero_moment: false,
    },
    cards: [{
      id: `c${index}`,
      type: "quote",
      lines: ["一句"],
      occlusion_strategy: "takeover",
      start: 0.2,
      duration: 1.5,
    }],
    scene: index < 3
      ? { ...raw.beats[0].scene, type: "board", description: "board", prompt: undefined, image_file: undefined, image_source: undefined, fit: undefined }
      : raw.beats[0].scene,
  }));
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "takeover_quota_exceeded"));
  assert.ok(quality.issues.some((issue) => issue.code === "board_quota_exceeded"));
});

test("card pacing quality warns on machine-gun entrances and missing landing rest", () => {
  const raw = sampleStoryboard();
  raw.beats[0].duration = 3;
  raw.beats[0].end = 3;
  raw.beats[0].director.energy_band = "medium";
  raw.beats[0].cards = [
    { id: "c1", type: "concept", title: "一", lines: ["一"], start: 0, duration: 3 },
    { id: "c2", type: "concept", title: "二", lines: ["二"], start: 0.5, duration: 1.0 },
  ];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "card_gap_too_tight"));
  assert.ok(quality.issues.some((issue) => issue.code === "card_landing_no_rest"));

  const calm = sampleStoryboard();
  calm.beats[0].duration = 6;
  calm.beats[0].end = 6;
  calm.beats[0].director.energy_band = "medium";
  calm.beats[0].cards = [
    { id: "c1", type: "concept", title: "一", lines: ["一"], start: 0, duration: 6 },
    { id: "c2", type: "concept", title: "二", lines: ["二"], start: 2.2, duration: 3.8 },
  ];
  const calmQuality = analyzeStoryboardQuality(hydrateStoryboard(calm));
  assert.ok(!calmQuality.issues.some((issue) => issue.code === "card_gap_too_tight"));
  assert.ok(!calmQuality.issues.some((issue) => issue.code === "card_landing_no_rest"));
});

test("card quality protects horizontal safe margins", () => {
  const raw = sampleStoryboard();
  raw.beats[0].cards = [{
    id: "edge_card",
    type: "warning",
    title: "结果",
    lines: ["本事大・脾气大", "猴子做主"],
    anchor: "right",
    x: 180,
    start: 0,
    duration: 2,
  }];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "card_safe_margin_breached"));

  raw.beats[0].cards[0].x = 0;
  const safeQuality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(!safeQuality.issues.some((issue) => issue.code === "card_safe_margin_breached"));
});

test("slam-stack recipe registry matches intake contract", () => {
  assert.deepEqual(listBoxRecipeIds(), ["slam-stack"]);
  const recipe = getBoxRecipe("slam-stack");
  assert.ok(recipe);
  assert.ok(recipe.energy_directions.includes("slam"));
  assert.equal(slamStackMinGap("medium"), Number((0.28 + 0.45).toFixed(3)));
  assert.equal(slamStackMinGap("high"), Number((0.28 + 0.6).toFixed(3)));
});

test("quality warns when energy fields are missing on longer boards", () => {
  const raw = sampleStoryboard();
  raw.beats = [0, 1, 2].map((index) => {
    const beat = structuredClone(raw.beats[0]);
    beat.beat_id = `beat_00${index + 1}`;
    beat.director = { ...beat.director, hero_moment: index === 0 };
    delete beat.director.energy_direction;
    delete beat.director.energy_band;
    return beat;
  });
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "energy_fields_missing"));
});

test("quality blocks primary shots longer than the configured duration limit", () => {
  const raw = sampleStoryboard();
  raw.directing_plan = {
    ...(raw.directing_plan || {}),
    pacing_rules: {
      maximum_beat_seconds: 6,
    },
  };
  raw.beats[0].duration = 6.2;
  raw.beats[0].end = raw.beats[0].start + 6.2;
  raw.beats[0].motion = {
    ...raw.beats[0].motion,
    hold: "slow_push_in",
  };

  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  const issue = quality.issues.find((item) => item.code === "beat_duration_exceeds_limit");
  assert.ok(issue);
  assert.equal(issue.severity, "error");
  assert.equal(quality.blocking, true);

  raw.beats[0].duration = 6;
  raw.beats[0].end = raw.beats[0].start + 6;
  const atLimit = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(!atLimit.issues.some((item) => item.code === "beat_duration_exceeds_limit"));
});

test("visual-system changes invalidate the canonical storyboard hash", () => {
  const normalized = hydrateStoryboard(sampleStoryboard());
  const first = storyboardHash(normalized);
  const changed = structuredClone(normalized);
  changed.visual_system.tokens.colors.accent = "#AA5533";
  assert.notEqual(storyboardHash(changed), first);
});

test("archived semantic-layer fields warn instead of driving the formal path", () => {
  const raw = sampleStoryboard();
  raw.directing_plan = {
    ...(raw.directing_plan || {}),
    visual_argument: {
      enabled: true,
      require_explicit: true,
    },
  };
  raw.beats[0].visual_logic = {
    cognitive_job: "process",
    visual_anchor: "subject",
    visible_verb: "moves",
    state_before: "a",
    state_after: "b",
  };
  raw.beats[0].props = [{
    id: "overlay",
    image_file: "assets/overlay.svg",
    semantic_role: "consequence",
    start: 0.2,
    duration: 1.5,
    layout: { anchor: "right", x: 0.28, y: 0 },
  }];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "visual_argument_archived"));
  assert.ok(quality.issues.some((issue) => issue.code === "visual_logic_archived"));
  assert.ok(quality.issues.some((issue) => issue.code === "semantic_role_archived"));
  assert.equal(quality.blocking, false);
  assert.doesNotMatch(buildShotPrompt(raw.beats[0], hydrateStoryboard(raw)), /Cognitive job:/);
  assert.doesNotMatch(renderChineseReview(hydrateStoryboard(raw)), /高层视觉论证/);
});

test("bridged projects warn when unit_plan or continuity is missing", () => {
  const raw = sampleStoryboard();
  raw.directing_plan = {
    shot_bridge: { enabled: true, require_explicit: false },
  };
  raw.beats[0].director.visual_job = "introduce";
  raw.beats.push({
    ...raw.beats[0],
    beat_id: "beat_002",
    start: 2,
    end: 4,
    duration: 2,
    director: {
      ...raw.beats[0].director,
      visual_job: "compare",
      unit_plan: "integrated",
      continuity: "carry",
      continuity_note: "same subject",
    },
  });
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "unit_plan_missing"));
  assert.ok(quality.issues.some((issue) => issue.code === "continuity_missing"));
  const review = renderChineseReview(hydrateStoryboard({
    ...raw,
    beats: [{
      ...raw.beats[1],
    }],
  }));
  assert.match(review, /出图单位：[^\n]*integrated/);
  assert.match(review, /跨镜连续：[^\n]*carry/);
});

test("shot prompt contains five executable layers and approved visual direction", () => {
  const storyboard = hydrateStoryboard(sampleStoryboard());
  const prompt = buildShotPrompt(storyboard.beats[0], storyboard);
  for (const label of ["风格：", "主体：", "动作：", "场景：", "目的：", "细节："]) {
    assert.match(prompt, new RegExp(label));
  }
  const positions = ["风格：", "主体：", "动作：", "场景：", "目的：", "细节："]
    .map((label) => prompt.indexOf(label));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  assert.ok(prompt.length < 1400, `prompt should stay compact, got ${prompt.length} chars`);
});

test("shot bridge exposes content-free atomic composition dimensions", () => {
  assert.equal(listVisualJobs().length, 14);
  assert.deepEqual([...MASS_COUNTS], ["single", "dual", "multiple"]);
  assert.ok(HIERARCHY_MODES.has("primary-secondary"));
  assert.ok(SPATIAL_RELATIONS.has("sequential"));
  assert.ok(FLOW_AXES.has("depth"));
  assert.deepEqual(
    [...BOUNDARY_BEHAVIORS],
    ["closed", "authored-termination", "dissipative", "frame-continuous"],
  );
  assert.deepEqual([...CROP_POLICIES], ["whole", "intentional-partial", "frame-fill"]);
  const bridgeSource = fs.readFileSync(path.join(process.cwd(), "src", "core", "shot-bridge.mjs"), "utf8");
  assert.doesNotMatch(
    bridgeSource,
    /\b(desk|cabinet|machine|tabletop|bench|road|wall|tree|ruler)\b/i,
  );

  const first = recommendCompositionPlans({
    visual_job: "process",
    mode: "enclosed",
    previous_compositions: [],
  });
  const next = recommendCompositionPlans({
    visual_job: "process",
    mode: "enclosed",
    previous_compositions: [first[0].composition],
  });
  assert.equal(first.length, 3);
  assert.notEqual(next[0].signature, first[0].signature);
  assert.equal(compositionSignature(first[0].composition), first[0].signature);
  assert.equal(defaultCompositionPlan("process").crop, "whole");
  for (const visualJob of listVisualJobs()) {
    for (const candidate of recommendCompositionPlans({ visual_job: visualJob, limit: 6 })) {
      const issues = validateShotBridge({
        beat_id: `test_${visualJob}`,
        director: { visual_job: visualJob },
        visual_mode: "enclosed",
        scene: {
          type: "micro_scene",
          composition: candidate.composition,
        },
      }, { mode: "enclosed" });
      assert.ok(!issues.some((issue) => issue.severity === "error"), `${visualJob} emitted an invalid candidate`);
    }
  }
});

test("shot bridge compiles abstract grammar without reference-image subject leakage", () => {
  const raw = sampleStoryboard();
  raw.directing_plan = {
    shot_bridge: {
      enabled: true,
      require_explicit: true,
      max_signature_share: 1,
      max_consecutive_signature: 2,
      max_dimension_share: 1,
    },
  };
  raw.beats[0].director.visual_job = "classify";
  raw.beats[0].scene.prompt = "Legacy style baseline. Closed floating cluster. Subject: declared scene payload only.";
  raw.beats[0].scene.composition = {
    mass_count: "multiple",
    hierarchy: "progressive",
    spatial_relation: "sequential",
    flow: {
      axis: "vertical",
      polarity: "unidirectional",
      strength: 0.7,
    },
    balance: {
      x: 0.35,
      y: 0,
    },
    depth: "flat",
    negative_space: {
      region: "left",
      ratio: 0.25,
    },
    density: 0.65,
    boundary: {
      behavior: "authored-termination",
      termination_owner: "the declared primary contour",
    },
    crop: "whole",
    rationale: "The perceptual order must remain explicit.",
  };
  const storyboard = hydrateStoryboard(raw);
  const beat = storyboard.beats[0];
  const prompt = buildShotPrompt(beat, storyboard);
  assert.deepEqual(validateShotBridge(beat, storyboard), []);
  assert.match(prompt, /视觉任务：classify/);
  assert.match(prompt, /构图语法：视觉质量 多个/);
  assert.match(prompt, /有意终止归属：the declared primary contour/);
  assert.match(prompt, /共享的竖线或横线/);
  assert.match(prompt, /不要强行居中徽章/);
  assert.match(prompt, /构图权威：/);
  assert.match(prompt, /主体外透明/);
  assert.doesNotMatch(prompt, /^空间取景：/m);
  assert.doesNotMatch(prompt, /一个完整闭合团块浮在方形中央/);
  assert.doesNotMatch(prompt, /Legacy style baseline|Closed floating cluster/);
  assert.match(prompt, /场景专属指令：declared scene payload only/);
  assert.doesNotMatch(
    prompt,
    /\b(desk|cabinet|machine|tabletop|map|bench|road|wall|tree|ruler|bridge)\b/i,
  );
  assert.ok(!analyzeStoryboardQuality(storyboard).issues.some((issue) => issue.code.startsWith("shot_bridge_")));

  raw.beats[0].scene.prompt = "Common instruction leaking the next scene.\nStage focus: current scene only.";
  const focusedStoryboard = hydrateStoryboard(raw);
  const focusedPrompt = buildShotPrompt(focusedStoryboard.beats[0], focusedStoryboard);
  assert.match(focusedPrompt, /场景专属指令：current scene only/);
  assert.doesNotMatch(focusedPrompt, /leaking the next scene/);
});

test("shot bridge blocks unexplained authored terminations and missing explicit decisions", () => {
  const raw = sampleStoryboard();
  raw.beats[0].director.visual_job = "process";
  raw.beats[0].scene.composition = {
    ...defaultCompositionPlan("process"),
    boundary: {
      behavior: "authored-termination",
    },
  };
  const storyboard = hydrateStoryboard(raw);
  assert.ok(validateShotBridge(storyboard.beats[0], storyboard)
    .some((issue) => issue.code === "shot_bridge_termination_owner_missing" && issue.severity === "error"));

  const missing = sampleStoryboard();
  missing.directing_plan = {
    shot_bridge: {
      enabled: true,
      require_explicit: true,
    },
  };
  const quality = analyzeStoryboardQuality(hydrateStoryboard(missing));
  assert.ok(quality.issues.some((issue) => issue.code === "shot_bridge_missing" && issue.severity === "error"));
});

test("shot bridge rejects competing canvas space and motionless strength", () => {
  const raw = sampleStoryboard();
  raw.beats[0].director.visual_job = "introduce";
  raw.beats[0].scene.composition = {
    ...defaultCompositionPlan("introduce"),
    balance: { x: 0.4, y: 0 },
    negative_space: { region: "right", ratio: 0.25 },
    flow: { axis: "none", polarity: "none", strength: 0.6 },
  };
  const storyboard = hydrateStoryboard(raw);
  const issues = validateShotBridge(storyboard.beats[0], storyboard);
  assert.ok(issues.some((issue) => issue.code === "shot_bridge_balance_negative_conflict"));
  assert.ok(issues.some((issue) => issue.code === "shot_bridge_flow_strength_conflict"));
  for (const visualJob of listVisualJobs()) {
    for (const candidate of recommendCompositionPlans({ visual_job: visualJob, limit: 10 })) {
      assert.ok(!validateShotBridge({
        beat_id: `candidate_${visualJob}`,
        visual_mode: "enclosed",
        director: { visual_job: visualJob },
        scene: { type: "micro_scene", composition: candidate.composition },
      }, { mode: "enclosed" }).some((issue) => issue.severity === "error"));
    }
  }
});

test("composition sequence planner controls repetition and selects diverse samples", () => {
  const base = sampleStoryboard().beats[0];
  const jobs = ["introduce", "conflict", "process", "reflect", "conclude", "compare"];
  const storyboard = {
    ...sampleStoryboard(),
    beats: jobs.map((visualJob, index) => ({
      ...structuredClone(base),
      beat_id: `beat_${String(index + 1).padStart(3, "0")}`,
      director: {
        ...structuredClone(base.director),
        visual_job: visualJob,
      },
      scene: {
        ...structuredClone(base.scene),
        type: "micro_scene",
      },
      cards: index === 2 ? [{ id: "test-card", anchor: "right" }] : [],
      transition_in: {
        type: index === 0 ? "none" : index % 2 ? "cut" : "crossfade",
        duration: index === 0 ? 0 : 0.2,
      },
    })),
  };
  const planned = planStoryboardCompositions(storyboard, {
    candidate_limit: 8,
    beam_width: 24,
    sample_limit: 5,
  });
  assert.deepEqual(planned.issues, []);
  assert.equal(planned.plans.length, jobs.length);
  assert.equal(planned.samples.length, 5);
  assert.ok(planned.metrics.max_centered_run <= 2);
  assert.ok(planned.metrics.average_adjacent_distance > 0);
  assert.deepEqual(
    planStoryboardCompositions(storyboard, {
      candidate_limit: 8,
      beam_width: 24,
      sample_limit: 5,
    }),
    planned,
  );

  const samples = selectDiverseCompositionSamples(planned.plans, 5);
  assert.equal(new Set(samples.map((sample) => sample.beat_id)).size, 5);
  assert.equal(compositionDistance(planned.plans[0].composition, planned.plans[0].composition), 0);
  assert.ok(centerEmblemRisk(defaultCompositionPlan("introduce")).high);
  assert.equal(analyzeCompositionSequence(planned.plans).beat_count, jobs.length);
});

test("visual presets are original, complete, and compile to CSS variables", () => {
  assert.deepEqual(listVisualPresets().map((item) => item.preset_id), [
    "editorial-minimal",
    "paper-explainer",
    "cinematic-narrative",
  ]);
  const storyboard = hydrateStoryboard(sampleStoryboard());
  const css = renderHyperframesStyles({
    canvas: storyboard.canvas,
    background: storyboard.visual_system.tokens.colors.background,
    visualSystem: resolveVisualSystem(storyboard),
  });
  assert.match(css, /--bd-accent:/);
  assert.match(css, /\.text-card/);
  assert.match(css, /object-fit: cover/);
  assert.match(css, /\.prop-layer\s*\{/);
  assert.match(css, /max-width: none/);
  assert.match(css, /\.text-card\.list \.pc-list-row/);
  assert.match(css, /\.pc-contrast-panel\.left/);
  assert.match(css, /writing-mode: vertical-rl/);
  assert.match(css, /\.text-card\.closing \.card-title/);
  assert.match(css, /\.pc-definition-corner/);
  assert.match(css, /\.pc-quote-mark/);
  assert.match(css, /\.pc-warning-scallop/);
  assert.match(css, /data-card-variant="statement"/);
  assert.match(css, /font-size: 72px/);
  assert.match(css, /\.pc-closing-star/);
  assert.doesNotMatch(css, /data-semantic-role/);
  const fontCss = renderHyperframesStyles({
    canvas: storyboard.canvas,
    background: storyboard.visual_system.tokens.colors.background,
    visualSystem: {
      ...resolveVisualSystem(storyboard),
      font_assets: [{ family: "SimHei", file: "assets/fonts/simhei.ttf" }],
    },
  });
  assert.match(fontCss, /format\("truetype"\)/);
  assert.match(fontCss, /--bd-font-body: "SimHei", sans-serif/);
});

test("number-reveal recipe registry and safe resolver keep Schema 1.1 stable", () => {
  assert.deepEqual(listNumberRecipeIds(), ["number-reveal"]);
  assert.equal(getNumberRecipe("number-reveal").max_decimals, 3);
  assert.deepEqual(numberRecipeTiming("high"), {
    count_duration: 0.5,
    unit_delay: 0.1,
    settle_duration: 0.18,
    progress_duration: 0.5,
  });
  const resolved = resolveNumberRecipe({
    type: "evidence",
    variant: "number",
    title: "效率提升",
    lines: ["32%", "每周节省 8 小时"],
  }, { energy_band: "medium" });
  assert.deepEqual(resolved, {
    recipe_id: "number-reveal",
    value: 32,
    decimals: 0,
    unit: "%",
    label: "效率提升",
    explanation: ["每周节省 8 小时"],
    progress_ratio: 0.32,
    timing: {
      count_duration: 0.7,
      unit_delay: 0.13,
      settle_duration: 0.22,
      progress_duration: 0.7,
    },
  });
  assert.equal(resolveNumberRecipe({ type: "concept", lines: ["2024 年发布"] }), null);
  assert.equal(resolveNumberRecipe({ type: "evidence", lines: ["报告覆盖 2024 人"] }), null);
  assert.equal(resolveNumberRecipe({ type: "evidence", lines: ["2024年"] }), null);
  assert.equal(resolveNumberRecipe({ type: "evidence", lines: ["3.5倍"] }).value, 3.5);

  const card = {
    id: "growth",
    type: "evidence",
    variant: "number",
    title: "效率提升",
    lines: ["32%", "每周节省 8 小时"],
    start: 0.8,
    duration: 2.8,
    occlusion_strategy: "deemphasize_scene",
    motion: { enter: "reveal", enter_duration: 0.42, exit: "fade" },
  };
  const html = renderCardLayer(card, {
    beat_id: "beat_metric",
    duration: 4,
    director: { energy_band: "medium" },
  });
  assert.match(html, /is-number-recipe/);
  assert.match(html, /data-number-recipe="number-reveal"/);
  assert.match(html, /data-number-value="32"/);
  assert.match(html, /class="bd-number-value">0</);
  assert.match(html, /class="bd-number-unit">%</);
  assert.match(html, /bd-number-progress-fill/);
  assert.doesNotMatch(html, /No\.027/);
  assert.equal(cardEnterSpan(card, "medium"), 1.1);

  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /numberRecipe === "number-reveal"/);
  assert.match(timeline, /formatMetricValue/);
  assert.ok(timeline.includes("replace(/\\B(?=(\\d{3})+(?!\\d))/g"));
  assert.match(timeline, /numberState/);
  assert.match(timeline, /scaleX: progressRatio/);
  const css = renderHyperframesStyles({
    canvas: { width: 1440, height: 1080 },
    background: "#F4F1EA",
    visualSystem: resolveVisualSystem(sampleStoryboard()),
  });
  assert.match(css, /\.bd-number-value/);
  assert.match(css, /var\(--bd-accent-primary\)/);
  assert.match(css, /\.bd-number-unit/);
});

test("invalid explicit number recipe is a blocking quality issue", () => {
  const raw = sampleStoryboard();
  raw.beats[0].cards = [{
    id: "broken-number",
    type: "evidence",
    variant: "number",
    lines: ["大幅提升"],
    start: 0.5,
    duration: 1.4,
  }];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.equal(quality.blocking, true);
  assert.ok(quality.issues.some((issue) => issue.code === "number_recipe_value_invalid"));
});

test("list-sequence registry distinguishes stepwise lists from collection lists", () => {
  assert.deepEqual(listListRecipeIds(), ["list-sequence"]);
  assert.equal(getListRecipe("list-sequence").max_items, 6);
  assert.deepEqual(listRecipeTiming("medium"), {
    item_enter: 0.3,
    item_gap: 0.5,
    previous_dim: 0.22,
    final_hold: 1,
  });
  const sequence = {
    type: "list",
    variant: "sequence",
    lines: ["先收集", "再筛选", "最后执行"],
  };
  assert.deepEqual(resolveListRecipe(sequence, { energy_band: "medium" }).items, sequence.lines);
  assert.equal(listSequenceEnterSpan(sequence, "medium"), 1.48);
  assert.equal(resolveListRecipe({ type: "list", lines: sequence.lines }), null);
  assert.equal(resolveListRecipe({ type: "list", variant: "sequence", lines: ["只有一项"] }), null);
  const card = {
    id: "steps",
    type: "list",
    variant: "sequence",
    title: "三个步骤",
    lines: sequence.lines,
    start: 0.6,
    duration: 3,
    motion: { enter: "reveal", enter_duration: 0.42, exit: "fade" },
  };
  const html = renderCardLayer(card, {
    beat_id: "beat_steps",
    duration: 4,
    director: { energy_band: "medium" },
  });
  assert.match(html, /is-list-sequence/);
  assert.match(html, /data-list-recipe="list-sequence"/);
  assert.match(html, /data-list-item-gap="0\.5"/);
  assert.equal(cardEnterSpan(card, "medium"), 1.48);
  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /listRecipe === "list-sequence"/);
  assert.match(timeline, /listPreviousDim/);
  assert.match(timeline, /color: "var\(--bd-accent-primary\)"/);
});

test("invalid list-sequence item count blocks quality without changing collection lists", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 5;
  raw.beats[0].end = 5;
  raw.beats[0].duration = 5;
  raw.beats[0].cards = [{
    id: "too-many",
    type: "list",
    variant: "sequence",
    lines: ["一", "二", "三", "四", "五", "六", "七"],
    start: 0.5,
    duration: 4,
  }];
  const invalid = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.equal(invalid.blocking, true);
  assert.ok(invalid.issues.some((issue) => issue.code === "list_sequence_items_invalid"));

  delete raw.beats[0].cards[0].variant;
  const collection = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(!collection.issues.some((issue) => issue.code === "list_sequence_items_invalid"));
});

test("contrast-sequence stages A/B focus and supports horizontal or vertical splits", () => {
  assert.deepEqual(listContrastRecipeIds(), ["contrast-sequence"]);
  assert.equal(getContrastRecipe("contrast-sequence").vertical_variants.includes("top-bottom"), true);
  assert.deepEqual(contrastRecipeTiming("high"), {
    divider_enter: 0.18,
    side_enter: 0.24,
    side_gap: 0.42,
    previous_dim: 0.18,
    conclusion_enter: 0.22,
  });
  const card = {
    id: "tradeoff",
    type: "contrast",
    title: "真正的平衡是主动取舍",
    lines: ["只追求产量", "为创造留出空间"],
    start: 0.5,
    duration: 3,
    motion: { enter: "reveal", enter_duration: 0.42, exit: "fade" },
  };
  const plan = resolveContrastRecipe(card, { energy_band: "medium" });
  assert.equal(plan.recipe_id, "contrast-sequence");
  assert.equal(plan.layout, "left-right");
  assert.deepEqual(plan.sides, card.lines);
  assert.equal(plan.conclusion, card.title);
  assert.equal(contrastSequenceEnterSpan(card, "medium"), 1.468);
  assert.equal(cardEnterSpan(card, "medium"), 1.468);
  assert.equal(resolveContrastRecipe({ ...card, variant: "top-bottom" }).layout, "top-bottom");
  assert.equal(resolveContrastRecipe({ type: "contrast", lines: ["只有一侧"] }), null);

  const html = renderCardLayer(card, {
    beat_id: "beat_tradeoff",
    duration: 4,
    director: { energy_band: "medium" },
  });
  assert.match(html, /is-contrast-sequence/);
  assert.match(html, /data-contrast-recipe="contrast-sequence"/);
  assert.match(html, /data-contrast-layout="left-right"/);
  assert.match(html, /bd-contrast-divider/);
  assert.match(html, /bd-contrast-accent/);
  assert.match(html, /bd-contrast-conclusion/);

  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /contrastRecipe === "contrast-sequence"/);
  assert.match(timeline, /contrastPreviousDim/);
  assert.match(timeline, /secondSideAt/);
  assert.match(timeline, /contrastConclusion/);
  const css = renderHyperframesStyles({
    canvas: { width: 1440, height: 1080 },
    background: "#F4F1EA",
    visualSystem: resolveVisualSystem(sampleStoryboard()),
  });
  assert.match(css, /\.text-card\.is-contrast-sequence/);
  assert.match(css, /var\(--bd-accent-primary\)/);
  assert.match(css, /data-contrast-layout="top-bottom"/);
});

test("incomplete contrast card is a blocking quality issue", () => {
  const raw = sampleStoryboard();
  raw.beats[0].cards = [{
    id: "one-sided",
    type: "contrast",
    lines: ["只展示 A"],
    start: 0.5,
    duration: 1.4,
  }];
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.equal(quality.blocking, true);
  assert.ok(quality.issues.some((issue) => issue.code === "contrast_recipe_sides_invalid"));
});

test("semantic recipe suite registers and renders nine deterministic relation grammars", () => {
  assert.deepEqual(listSemanticRecipeIds(), [
    "process-flow", "cause-effect", "converge-center", "diverge-branches", "filter-pass",
    "hierarchy-expand", "turn-reframe", "quote-emphasis", "question-hold",
  ]);
  const cards = [
    { id: "process", type: "list", variant: "process-flow", title: "流程", lines: ["收集", "筛选", "执行"] },
    { id: "cause", type: "concept", variant: "cause-effect", title: "因果", lines: ["持续打断", "注意力下降"] },
    { id: "converge", type: "concept", variant: "converge-center", title: "共同结论", lines: ["数据", "经验", "反馈"] },
    { id: "diverge", type: "concept", variant: "diverge-branches", title: "时间", lines: ["会议", "消息", "返工"] },
    { id: "filter", type: "list", variant: "filter-pass", title: "筛选", lines: ["想法 A", "想法 B", "保留 B"] },
    { id: "hierarchy", type: "list", variant: "hierarchy-expand", title: "系统", lines: ["策略", "流程", "动作"] },
    { id: "turn", type: "principle", variant: "turn-reframe", title: "真正的转折", lines: ["忙就是高效", "留白才有创造"] },
    { id: "quote", type: "quote", variant: "quote-emphasis", lines: ["稳定生产", "也要保护创造"] },
    { id: "question", type: "question", title: "你把时间留给了什么？", lines: [] },
  ].map((card) => ({ ...card, start: 0.2, duration: 4.5, motion: { enter: "reveal", exit: "fade" } }));

  for (const card of cards) {
    const plan = resolveSemanticRecipe(card, { energy_band: "medium" });
    assert.ok(plan, card.id);
    assert.ok(getSemanticRecipe(plan.recipe_id));
    assert.ok(semanticRecipeEnterSpan(card, { energy_band: "medium" }) > 0.8);
    const html = renderCardLayer(card, { beat_id: `beat_${card.id}`, duration: 5, director: { energy_band: "medium" } });
    assert.match(html, new RegExp(`data-semantic-recipe="${plan.recipe_id}"`));
    assert.match(html, /data-semantic-item-starts="[\d.,]+"/);
    assert.match(html, /is-semantic-recipe/);
    assert.match(html, /data-semantic-item="0"/);
  }
  assert.equal(resolveSemanticRecipe({ type: "list", lines: ["一", "二"] }, { visual_job: "process" }).recipe_id, "process-flow");
  assert.equal(resolveSemanticRecipe({ type: "concept", lines: ["原因", "结果"] }, { visual_job: "cause_effect" }).recipe_id, "cause-effect");
  assert.equal(resolveSemanticRecipe({ type: "question", title: "为什么？" }, {}).recipe_id, "question-hold");

  const timeline = renderHyperframesTimeline();
  assert.match(timeline, /semanticRecipe === "converge-center"/);
  assert.match(timeline, /semanticRecipe === "filter-pass"/);
  assert.match(timeline, /semanticRecipe === "turn-reframe"/);
  assert.match(timeline, /semanticRecipe === "question-hold"/);
  const css = renderHyperframesStyles({
    canvas: { width: 1440, height: 1080 },
    background: "#F4F1EA",
    visualSystem: resolveVisualSystem(sampleStoryboard()),
  });
  assert.match(css, /\.bd-process-track/);
  assert.match(css, /\.bd-filter-gate/);
  assert.match(css, /\.bd-question-aperture/);
  assert.match(css, /var\(--bd-accent-primary\)/);
});

test("invalid semantic recipe structure blocks quality and valid items join keyword audit", () => {
  const raw = sampleStoryboard();
  raw.source.audio_duration = 5;
  raw.beats[0].end = 5;
  raw.beats[0].duration = 5;
  raw.beats[0].text = "数据、经验和反馈最终汇成共同结论。";
  raw.beats[0].cards = [{
    id: "converge",
    type: "concept",
    variant: "converge-center",
    lines: ["数据", "经验", "反馈"],
    start: 0.2,
    duration: 4.5,
  }];
  const invalid = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.equal(invalid.blocking, true);
  assert.ok(invalid.issues.some((issue) => issue.code === "semantic_recipe_structure_invalid"));
  raw.beats[0].cards[0].title = "共同结论";
  const storyboard = hydrateStoryboard(raw);
  const schedule = semanticRecipeSchedule(storyboard.beats[0].cards[0], storyboard.beats[0].director, storyboard.beats[0]);
  assert.equal(schedule.item_starts.length, 3);
  assert.ok(schedule.item_starts[0] < schedule.item_starts[1]);
  assert.ok(schedule.item_starts[1] < schedule.item_starts[2]);
  assert.ok(schedule.title_start > schedule.item_starts[2]);
  const valid = analyzeStoryboardQuality(storyboard);
  assert.ok(!valid.issues.some((issue) => issue.code === "semantic_recipe_structure_invalid"));
  const keywords = planKeywordSyncAudit(storyboard);
  assert.equal(keywords.filter((audit) => audit.target_kind === "semantic-converge-center").length, 2);
  assert.ok(keywords.some((audit) => audit.target_kind === "conclusion" && audit.text === "共同结论"));
});

test("theme contract gives prompts and every component skin one semantic palette", () => {
  const raw = sampleStoryboard();
  raw.visual_system = {
    theme_id: "cut-paper-narrative",
    rationale: "验证主题契约不依赖组件局部色板。",
  };
  const storyboard = hydrateStoryboard(raw);
  const contract = resolveThemeContract(storyboard.visual_system);
  assert.equal(contract.contract_version, "1");
  assert.deepEqual(contract.policy, {
    accent_strategy: "single-primary",
    accent_usage: "active-focus-and-key-relation-only",
    semantic_exceptions: ["danger"],
    natural_recognition_colors: "preserve",
  });
  assert.equal(contract.roles.background, "#EFE9DC");
  assert.equal(contract.roles.surface, "#F8F3E8");
  assert.equal(contract.roles.ink, "#16212E");
  assert.equal(contract.roles.structure, "#1D2B3A");
  assert.equal(contract.roles.accent, "#C4382B");
  assert.equal(contract.roles.danger, "#B07A22");
  assert.match(contract.roles.surface_muted, /^#[0-9A-F]{6}$/);
  assert.match(contract.roles.border, /^#[0-9A-F]{6}$/);
  assert.match(contract.roles.accent_soft, /^#[0-9A-F]{6}$/);

  const variables = visualSystemToCssVariables(storyboard.visual_system);
  assert.equal(variables["--bd-canvas"], contract.roles.background);
  assert.equal(variables["--bd-accent-primary"], contract.roles.accent);
  assert.equal(variables["--bd-semantic-danger"], contract.roles.danger);
  assert.equal(variables["--bd-accent"], contract.roles.accent);

  const prompt = compileThemePrompt(storyboard.visual_system);
  assert.match(prompt, /主强调色 #C4382B/);
  assert.match(prompt, /全片只使用一个主强调色/);
  assert.match(prompt, /人物肤色与物体固有识别色可以保留/);

  const css = renderHyperframesStyles({
    canvas: storyboard.canvas,
    background: contract.roles.background,
    visualSystem: storyboard.visual_system,
  });
  assert.match(css, /--pc-primary: var\(--bd-accent-primary\)/);
  assert.match(css, /--pc-card: var\(--bd-surface-role\)/);
  assert.doesNotMatch(css, /--pc-primary:\s*#[0-9A-F]{6}/i);
});

test("style recommendation is topic-neutral and resolves theme packs", () => {
  const psychology = recommendStyle("焦虑时，大脑像关不掉的投影仪，把过去反复播放。");
  const technology = recommendStyle("AI 系统通过数据和算法提升团队流程效率，报告显示节省 32%。");
  assert.equal(psychology.recommended_theme_id, "ink-paper-contemplative");
  assert.equal(technology.recommended_theme_id, "neutral-editorial");
  assert.equal(listThemePacks().length, 5);
  assert.equal(listStyleProfiles().length, 5);
  const sparse = styleProfile("sparse-paper-editorial");
  assert.equal(sparse.directing.scene_priority, "type-and-anchor");
  assert.match(sparse.directing.text_roles.reading_surface, /阅读/);

  const assertion = recommendStyle("真正困难的不是开始，而是承认没有人会替你完成。");
  assert.equal(assertion.recommended_theme_id, "sparse-paper-editorial");
  assert.equal(assertion.directing.text_roles.emphasis.includes("动作回声"), true);

  const raw = sampleStoryboard();
  raw.visual_system = {
    theme_id: "cut-paper-narrative",
    rationale: "寓言式动作关系适合剪纸轮廓。",
  };
  const resolved = hydrateStoryboard(raw);
  assert.equal(resolved.visual_system.theme_id, "cut-paper-narrative");
  assert.ok(resolved.visual_system.consistency_anchors.length >= 3);
  assert.equal(resolved.visual_system.overlay_styles.family, "cut-label");
  assert.equal(resolved.visual_system.overlay_styles.ceremonial_frame, "assets/decor/frame-ornate.png");
  // Theme tokens must override the editorial-minimal green palette so cards match the scene.
  assert.equal(resolved.visual_system.tokens.colors.primary, "#1D2B3A");
  assert.equal(resolved.visual_system.tokens.colors.accent, "#C4382B");
  assert.equal(resolved.visual_system.tokens.shape.radius, 0);
});

test("kinetic emphasis text is a layer, not a default card rail", () => {
  const raw = sampleStoryboard();
  raw.beats[0].text_layers = [{
    id: "no-one-comes",
    role: "emphasis",
    text: "NO ONE COMES",
    anchor: "top",
    start: 0.7,
    duration: 1.1,
    motion: { enter: "slap", exit: "fade" },
  }];
  const beat = hydrateStoryboard(raw).beats[0];
  const html = renderTextLayer(beat.text_layers[0], beat);
  assert.match(html, /kinetic-text text-role-emphasis/);
  assert.match(html, /data-layer-kind="text"/);
  assert.match(html, /NO ONE COMES/);
  assert.doesNotMatch(html, /text-card/);
  const relay = planAttentionRelay(beat);
  assert.equal(relay.windows[0].owner_kind, "text");
});

test("source-tree storyboard keeps global planning separate from ordered beat sources", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "beat-director-source-tree-"));
  const storyboardDirectory = path.join(root, "storyboard");
  const beatsDirectory = path.join(storyboardDirectory, "beats");
  fs.mkdirSync(beatsDirectory, { recursive: true });
  const source = sampleStoryboard();
  const { beats, ...project } = source;
  project.beat_files = beats.map((beat) => ({
    beat_id: beat.beat_id,
    file: `beats/${beat.beat_id}.json`,
  }));
  fs.writeFileSync(path.join(storyboardDirectory, "project.json"), `${JSON.stringify(project, null, 2)}\n`, "utf8");
  for (const beat of beats) {
    fs.writeFileSync(path.join(beatsDirectory, `${beat.beat_id}.json`), `${JSON.stringify(beat, null, 2)}\n`, "utf8");
  }

  const assembled = readStoryboard(root);
  assert.deepEqual(assembled, source);
  const compiled = compileStoryboard(root);
  assert.equal(compiled.sourceTree, true);
  assert.deepEqual(readJson(compiled.path), source);
  assert.equal(storyboardHash(assembled), storyboardHash(source));
});

test("targeted review keeps a beat edit scoped to its direct neighborhood", () => {
  const raw = sampleStoryboard();
  raw.beats.push({
    ...structuredClone(raw.beats[0]),
    beat_id: "beat_002",
    srt_indices: [2],
    start: 2,
    end: 4,
    duration: 2,
    text: "NEXT BEAT",
    transition_in: { type: "cut", duration: 0 },
  });
  const review = renderChineseBeatReview(hydrateStoryboard(raw), "beat_002");
  assert.match(review, /目标 Beat：\*\* beat_002/);
  assert.match(review, /beat_001 → beat_002/);
  assert.match(review, /NEXT BEAT/);
});

test("handdrawn integrated page recipe keeps one coherent full-image mother plate", () => {
  const raw = sampleStoryboard();
  raw.mode = "full-image";
  raw.visual_system = {
    theme_id: "handdrawn-integrated-page",
    rationale: "需要同一张手绘母图承载人物、道具和环境线索。",
  };
  raw.beats[0].visual_mode = "full-image";
  raw.beats[0].scene.type = "full_frame";
  raw.beats[0].scene.fit = "cover";
  const storyboard = hydrateStoryboard(raw);
  const prompt = buildShotPrompt(storyboard.beats[0], storyboard);
  assert.match(prompt, /整页手绘母图配方/);
  assert.match(prompt, /同一位画者/);
  assert.match(prompt, /不要生成可拆分的贴纸/);
  assert.equal(analyzeStoryboardQuality(storyboard).issues.some((issue) => issue.code === "handdrawn_page_mode_conflict"), false);

  raw.mode = "enclosed";
  raw.beats[0].visual_mode = "enclosed";
  raw.beats[0].scene.type = "micro_scene";
  raw.beats[0].scene.fit = "contain";
  const conflict = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(conflict.issues.some((issue) => issue.code === "handdrawn_page_mode_conflict" && issue.severity === "error"));
});

test("layered enclosed recipe keeps one-action whitespace while preserving text layers", () => {
  const raw = sampleStoryboard();
  raw.visual_system = {
    theme_id: "neutral-editorial",
    rationale: "测试留白单动作构图支线。",
    asset_generation: {
      recipe_id: "handdrawn-layered-enclosed",
      layered_enclosed: {
        subject_coverage: "70–82%",
        negative_space: "主体周围保留大块连续未填白区",
      },
    },
  };
  raw.beats[0].props = [];
  const storyboard = hydrateStoryboard(raw);
  const prompt = buildShotPrompt(storyboard.beats[0], storyboard);
  assert.match(prompt, /留白单动作配方/);
  assert.match(prompt, /只表达一个可见动作/);
  assert.match(prompt, /caption\/cards 层/);
  assert.doesNotMatch(prompt, /^细节：/m);
  assert.match(renderChineseReview(storyboard), /构图配方.*handdrawn-layered-enclosed/);
  assert.equal(analyzeStoryboardQuality(storyboard).issues.some((issue) => issue.code === "handdrawn_layered_page_mode_conflict"), false);
});

test("layered enclosed continuity does not carry unauthorized architectural motifs", () => {
  const raw = sampleStoryboard();
  raw.visual_system = {
    theme_id: "neutral-editorial",
    rationale: "测试场景隔离门禁。",
    asset_generation: {
      recipe_id: "handdrawn-layered-enclosed",
      layered_enclosed: { subject_coverage: "70–82%" },
    },
  };
  raw.beats.push(
    {
      ...raw.beats[0],
      beat_id: "beat_002",
      srt_indices: [2],
      start: 2,
      end: 4,
      duration: 2,
      text: "继续理解这句话。",
      visual_event: "人物望向同一扇门洞",
      scene: { ...raw.beats[0].scene, description: "人物拿着书坐在椅子前望向门洞" },
      director: { ...raw.beats[0].director, continuity: "carry", continuity_note: "延续门洞" },
    },
    {
      ...raw.beats[0],
      beat_id: "beat_003",
      srt_indices: [3],
      start: 4,
      end: 6,
      duration: 2,
      text: "然后停下来。",
      visual_event: "人物仍站在门框前",
      scene: { ...raw.beats[0].scene, description: "门框和空房间仍在背景" },
      director: { ...raw.beats[0].director, continuity: "transform", continuity_note: "门框继续存在" },
    },
  );
  const storyboard = hydrateStoryboard(raw);
  const issue = analyzeStoryboardQuality(storyboard).issues.find(
    (item) => item.code === "recurring_container_without_copy",
  );
  assert.ok(issue);
  assert.equal(issue.severity, "error");
  assert.match(issue.message, /建筑\/容器母题/);
  assert.ok(analyzeStoryboardQuality(storyboard).issues.some(
    (item) => item.code === "handdrawn_layered_scene_object_overload" && item.beat_id === "beat_002",
  ));
});

test("handdrawn image jobs use the previous full-frame image for continuity only", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "beat-director-handdrawn-jobs-"));
  const raw = sampleStoryboard();
  raw.mode = "full-image";
  raw.visual_system = {
    theme_id: "handdrawn-integrated-page",
    rationale: "测试整页手绘连续性引用。",
  };
  raw.beats[0].visual_mode = "full-image";
  raw.beats[0].scene.type = "full_frame";
  raw.beats[0].scene.fit = "cover";
  raw.beats[0].scene.image_source = "generated";
  raw.beats[0].scene.image_file = "assets/scenes/beat_001.png";
  raw.beats.push({
    ...raw.beats[0],
    beat_id: "beat_002",
    start: 2,
    end: 4,
    duration: 2,
    scene: { ...raw.beats[0].scene, image_file: "assets/scenes/beat_002.png" },
  });
  const storyboard = hydrateStoryboard(raw);
  const manifest = createCodexImageJobs(root, storyboard);
  assert.equal(manifest.jobs.length, 2);
  assert.deepEqual(manifest.jobs[0].reference_files, []);
  assert.ok(manifest.jobs[1].reference_files.includes("assets/scenes/beat_001.png"));
  assert.match(manifest.jobs[1].prompt, /只继承身份、笔触、比例、色板和材质/);
});

test("motion library exposes reusable recipes with restraint metadata", () => {
  assert.ok(listMotionRecipeIds().length >= 14);
  assert.ok(getMotionRecipe("typewriter-reveal").avoid_when.length > 0);
  assert.equal(getMotionRecipe("stamp-pop").restraint.max_per_beat, 1);

  const card = applyMotionRecipe({ id: "key-point", type: "principle" }, "stamp-pop");
  assert.equal(card.variant, "motion:stamp-pop");
  assert.equal(resolveMotionRecipe(card, { energy_band: "high" }).effect, "stamp");
  assert.equal(resolveMotionRecipe({ variant: "motion:not-real" }, {}), null);
  assert.equal(recommendMotionRecipe({ type: "warning" }, {}), "stamp-pop");
  assert.equal(recommendMotionRecipe({ type: "list", lines: ["一", "二", "三"] }, { visual_job: "process" }), "cascade-lines");
});

test("motion library compiles an explicit card recipe without changing the schema fields", () => {
  const raw = sampleStoryboard();
  raw.beats[0].cards = [{
    id: "typed",
    type: "definition",
    variant: "motion:typewriter-reveal",
    lines: ["先显示这一行", "再显示这一行"],
    start: 0.2,
    duration: 1.2,
    motion: { enter: "fade", exit: "fade" },
  }];
  const storyboard = hydrateStoryboard(raw);
  const html = renderCardLayer(storyboard.beats[0].cards[0], storyboard.beats[0], {
    anchor: "right",
    x: 0,
    y: 0,
    slotIndex: 0,
    slotCount: 1,
    relay: false,
    takeover: false,
  });
  assert.match(html, /data-motion-recipe="typewriter-reveal"/);
  assert.match(html, /is-motion-typewriter-reveal/);
  assert.match(renderHyperframesTimeline(), /motionRecipe = layer\.dataset\.motionRecipe/);
  assert.equal(analyzeStoryboardQuality(storyboard).issues.some((issue) => issue.code === "motion_recipe_unknown"), false);
});

test("motion library rejects unknown recipes and enforces the film restraint budget", () => {
  const raw = sampleStoryboard();
  raw.beats[0].cards = [{ id: "bad", type: "concept", variant: "motion:nope", lines: ["x"] }];
  const unknown = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(unknown.issues.some((issue) => issue.code === "motion_recipe_unknown" && issue.severity === "error"));

  raw.beats[0].cards = Array.from({ length: 4 }, (_, index) => ({
    id: `quote-${index}`,
    type: "quote",
    variant: "motion:quote-breath",
    lines: [String(index)],
    start: index * 0.1,
  }));
  const budget = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(budget.issues.some((issue) => issue.code === "motion_recipe_beat_budget"));
  assert.ok(budget.issues.some((issue) => issue.code === "motion_recipe_film_budget"));
});

test("dual prompt compiler preserves theme while enforcing mode grammar", () => {
  const raw = sampleStoryboard();
  raw.visual_system = {
    theme_id: "neutral-editorial",
    rationale: "使用中性编辑插画验证双模式编译。",
    identity_anchors: ["甲角色、乙角色保持固定造型，不得互换。"],
  };
  const enclosed = hydrateStoryboard(raw);
  const enclosedPrompt = buildShotPrompt(enclosed.beats[0], enclosed);
  assert.match(enclosedPrompt, /风格：/);
  assert.match(enclosedPrompt, /主题色契约：/);
  assert.match(enclosedPrompt, /身份只服从主体与场景明确点名的角色/);
  assert.doesNotMatch(enclosedPrompt, /甲角色|乙角色/);
  assert.match(enclosedPrompt, /纯白 #FFFFFF 背景/);
  assert.match(enclosedPrompt, /透明 PNG/);
  assert.equal(analyzePromptSet(enclosed).blocking, false);

  raw.mode = "full-image";
  raw.beats[0].visual_mode = "full-image";
  raw.beats[0].scene.type = "full_frame";
  raw.beats[0].scene.fit = "cover";
  const full = hydrateStoryboard(raw);
  const fullPrompt = buildShotPrompt(full.beats[0], full);
  assert.match(fullPrompt, /满幅场景图|环境主导画面/);
  assert.doesNotMatch(fullPrompt, /1:1 透明 PNG/);
});

test("enclosed alpha gate rejects opaque PNG and accepts clean transparent edges", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "beat-director-alpha-"));
  const clean = path.join(root, "clean.png");
  const opaque = path.join(root, "opaque.png");
  const cream = path.join(root, "cream-fill.png");
  const offCenter = path.join(root, "off-center.png");
  writeRgbaPng(clean, 10, 10, (x, y) => x >= 3 && x <= 6 && y >= 3 && y <= 6 ? 255 : 0);
  writeRgbaPng(opaque, 10, 10, () => 255);
  writeRgbaPng(
    cream,
    10,
    10,
    (x, y) => x >= 1 && x <= 8 && y >= 1 && y <= 8 ? 255 : 0,
    (x, y) => x >= 4 && x <= 5 && y >= 4 && y <= 5 ? [30, 40, 50] : [242, 232, 210],
  );
  writeRgbaPng(offCenter, 10, 10, (x, y) => x >= 1 && x <= 3 && y >= 3 && y <= 6 ? 255 : 0);
  assert.equal(inspectPng(clean).ok, true);
  assert.deepEqual(inspectPng(clean).alpha_centroid, { x: 0, y: 0 });
  assert.equal(inspectPng(opaque).ok, false);
  assert.equal(inspectPng(cream).pale_fill_suspected, true);
  assert.equal(inspectPng(cream).ok, false);
  assert.equal(inspectPng(offCenter).ink_mass_centered, false);
  assert.equal(inspectPng(offCenter).ok, false);
  assert.deepEqual(
    assessCompositionAdherence(inspectPng(clean), {
      balance: { x: 0, y: 0 },
      negative_space: { region: "around", ratio: 0.25 },
      boundary: { behavior: "closed" },
      crop: "whole",
    }),
    [],
  );

  const storyboard = hydrateStoryboard(sampleStoryboard());
  storyboard.beats[0].scene.image_file = "clean.png";
  assert.equal(validateStoryboardAssets(root, storyboard).blocking, false);
  storyboard.beats[0].scene.image_file = "opaque.png";
  assert.equal(validateStoryboardAssets(root, storyboard).blocking, true);
});

test("enclosed backend creates deterministic image and alpha-processing jobs", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "beat-director-enclosed-jobs-"));
  const raw = sampleStoryboard();
  raw.visual_system = { theme_id: "neutral-editorial", rationale: "测试任务清单。" };
  raw.beats[0].scene.image_source = "generated";
  raw.beats[0].scene.image_file = "assets/scenes/beat_001.png";
  const storyboard = hydrateStoryboard(raw);
  const first = createEnclosedJobs(root, storyboard);
  const second = createEnclosedJobs(root, storyboard, first);
  assert.equal(first.jobs.length, 1);
  assert.equal(first.jobs[0].status, "ready");
  assert.equal(first.jobs[0].background_processing.required_output, "transparent-png");
  assert.equal(first.jobs[0].input_sha256, second.jobs[0].input_sha256);
});

test("enclosed backend records composition debt without blocking centered transparent assets", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "beat-director-enclosed-composition-"));
  const raw = sampleStoryboard();
  raw.visual_system = { theme_id: "neutral-editorial", rationale: "测试构图反向验收。" };
  raw.beats[0].director.visual_job = "compare";
  raw.beats[0].scene.composition = {
    ...defaultCompositionPlan("compare"),
    balance: { x: -0.4, y: 0 },
    negative_space: { region: "right", ratio: 0.25 },
  };
  raw.beats[0].scene.image_source = "generated";
  raw.beats[0].scene.image_file = "assets/scenes/beat_001.png";
  const storyboard = hydrateStoryboard(raw);
  const first = createEnclosedJobs(root, storyboard);
  const target = path.join(root, raw.beats[0].scene.image_file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  writeRgbaPng(target, 20, 20, (x, y) => x >= 8 && x <= 15 && y >= 6 && y <= 13 ? 255 : 0);
  const compositionIssues = assessCompositionAdherence(
    inspectPng(target),
    storyboard.beats[0].scene.composition,
  );
  assert.ok(compositionIssues.some((issue) => issue.code === "asset_balance_mismatch"));
  const checked = createEnclosedJobs(root, storyboard, first);
  assert.equal(checked.jobs[0].status, "complete");
});

test("metaphor brief quality gate requires a physical visible action", () => {
  const raw = sampleStoryboard();
  raw.beats[0].metaphor_brief = {
    abstract_concept: "认知过滤",
    physical_action: "展示",
    system_object: "筛网",
    performer_role: "控制者",
    visible_result: "不同声音被挡住",
  };
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.ok(quality.issues.some((issue) => issue.code === "metaphor_action_not_physical"));
});

test("quality gate blocks an incomplete hero shot", () => {
  const raw = sampleStoryboard();
  delete raw.beats[0].director.shot_spec.camera;
  const quality = analyzeStoryboardQuality(hydrateStoryboard(raw));
  assert.equal(quality.blocking, true);
  assert.ok(quality.issues.some((issue) => issue.code === "hero_shot_spec_incomplete"));
});
