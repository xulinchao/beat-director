import { shortHash, storyboardHash } from "../core/storyboard-io.mjs";
import { analyzeStoryboardQuality } from "../core/storyboard-quality.mjs";
import { buildShotPrompt } from "../core/shot-prompt-builder.mjs";
import { resolveShotBridge } from "../core/shot-bridge.mjs";

function inline(value, fallback = "—") {
  const text = Array.isArray(value) ? value.join("、") : String(value ?? "");
  return text.trim().replace(/\r?\n/g, " ").replace(/\|/g, "\\|") || fallback;
}

function seconds(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toFixed(3).replace(/\.?0+$/, "")}s` : "—";
}

function sceneCardFor(storyboard, beat) {
  if (!beat.scene_card_id) return null;
  return (storyboard.scene_cards || []).find((card) => card.scene_id === beat.scene_card_id) || null;
}

function directorValue(storyboard, beat, field) {
  return beat.director?.[field] ?? sceneCardFor(storyboard, beat)?.[field];
}

function layerRows(beat) {
  const rows = [];
  for (const prop of beat.props || []) {
    rows.push(`| 道具 | ${inline(prop.id)} | ${inline(prop.role || prop.image_file)} | ${seconds(prop.start || 0)}–${seconds((prop.start || 0) + (prop.duration || beat.duration))} | ${inline(prop.motion?.enter || "fade")} / ${inline(prop.motion?.exit || "fade")} |`);
  }
  for (const card of beat.cards || []) {
    const copy = [card.title, ...(card.lines || []), card.text].filter(Boolean).join("｜");
    rows.push(`| 文字卡 | ${inline(card.id)} | ${inline(copy)} | ${seconds(card.start || 0)}–${seconds((card.start || 0) + (card.duration || beat.duration))} | ${inline(card.motion?.enter || "reveal")} / ${inline(card.motion?.exit || "fade")} |`);
  }
  for (const textLayer of beat.text_layers || []) {
    rows.push(`| 动态文字 | ${inline(textLayer.id)} | ${inline(`${textLayer.role}: ${textLayer.text}`)} | ${seconds(textLayer.start || 0)}–${seconds((textLayer.start || 0) + (textLayer.duration || beat.duration))} | ${inline(textLayer.motion?.enter || "reveal")} / ${inline(textLayer.motion?.exit || "fade")} |`);
  }
  for (const effect of beat.effects || []) {
    rows.push(`| 效果 | ${inline(effect.id)} | ${inline(`${effect.type || "effect"} → ${effect.target || "scene"}`)} | ${seconds(effect.start || 0)}–${seconds((effect.start || 0) + (effect.duration || beat.duration))} | ${inline(effect.motion?.enter || "fade")} / ${inline(effect.motion?.exit || "fade")} |`);
  }
  if (beat.caption?.enabled) {
    rows.push(`| 字幕 | ${inline(`${beat.beat_id}-caption`)} | ${inline(beat.caption.text || beat.text)} | ${seconds(0)}–${seconds(beat.duration)} | ${inline(beat.caption.motion?.enter || "fade")} / ${inline(beat.caption.motion?.exit || "fade")} |`);
  }
  return rows.length ? rows.join("\n") : "| — | — | 无辅助图层 | — | — |";
}

function renderBeat(storyboard, beat, index) {
  const scene = beat.scene || {};
  const layout = beat.layout || {};
  const motion = beat.motion || {};
  const transition = beat.transition_in || { type: index === 0 ? "none" : "crossfade", duration: index === 0 ? 0 : 0.32 };
  const intent = beat.intent || beat.narrative?.proposition || beat.summary;
  const visualEvent = beat.visual_event || beat.director?.visual_event || beat.directing?.visual_event || scene.description;
  const primary = directorValue(storyboard, beat, "primary_visual_anchor") || beat.director?.hierarchy?.primary_anchor || beat.visual_hierarchy?.primary_anchor;
  const finalStill = directorValue(storyboard, beat, "final_still");
  const shotSize = directorValue(storyboard, beat, "shot_size");
  const framing = directorValue(storyboard, beat, "framing");
  const cameraMovement = directorValue(storyboard, beat, "camera_movement");
  const shotIntent = directorValue(storyboard, beat, "shot_intent");
  const narrativeRole = directorValue(storyboard, beat, "narrative_role");
  const informationRole = directorValue(storyboard, beat, "information_role");
  const heroMoment = directorValue(storyboard, beat, "hero_moment");
  const shotSpec = beat.director?.shot_spec || {};
  const focusTransition = beat.director?.focus_transition || "none";
  const phases = motion.phases || {};
  const metaphor = beat.metaphor_brief || {};
  const bridge = resolveShotBridge(beat, storyboard);
  const composition = bridge?.composition || {};
  const flow = composition.flow || {};
  const balance = composition.balance || {};
  const negative = composition.negative_space || {};
  const boundary = composition.boundary || {};
  const bridgeLines = bridge
    ? `
- **镜头桥接：** 感知任务=${inline(bridge.visual_job)}；视觉质量=${inline(composition.mass_count)}；层级=${inline(composition.hierarchy)}；关系=${inline(composition.spatial_relation)}
- **空间语法：** flow=${inline(flow.axis)}/${inline(flow.polarity)}/${inline(flow.strength)}；balance=${inline(balance.x)},${inline(balance.y)}；depth=${inline(composition.depth)}；density=${inline(composition.density)}
- **留白与边界：** negative_space=${inline(negative.region)}/${inline(negative.ratio)}；boundary=${inline(boundary.behavior)}；crop=${inline(composition.crop)}${boundary.termination_owner ? `；终止边界归属=${inline(boundary.termination_owner)}` : ""}
- **桥接理由：** ${inline(composition.rationale)}`
    : "";

  return `## ${beat.beat_id}｜${seconds(beat.start)}–${seconds(beat.end)}

### 口播与意图

- **SRT 行：** ${inline(beat.srt_indices)}
- **口播文字：** ${inline(beat.text)}
- **字幕：** ${beat.caption?.enabled ? `开启（${inline(beat.caption.text || beat.text)}）` : "关闭"}
- **本 Beat 任务：** ${inline(intent)}
- **可见变化：** ${inline(visualEvent)}
- **出图单位：** ${inline(beat.director?.unit_plan || "未声明（默认按 integrated 理解）")}
- **跨镜连续：** ${inline(beat.director?.continuity || "未声明")}${beat.director?.continuity_note ? `（${inline(beat.director.continuity_note)}）` : ""}
- **隐喻链：** ${metaphor.abstract_concept
    ? `${inline(metaphor.abstract_concept)} → ${inline(metaphor.physical_action)} → ${inline(metaphor.system_object)} → ${inline(metaphor.performer_role)} → ${inline(metaphor.visible_result)}`
    : "未使用；本镜以直接叙事表达"}

### 场景

- **模式：** ${inline(beat.visual_mode || storyboard.mode)}${scene.type === "board" ? " · board 动画镜" : ""}${bridgeLines}
- **主视觉：** ${inline(primary || scene.description)}
- **素材：** ${scene.type === "board" ? "无场景图（board）" : `${inline(scene.image_file)}（${inline(scene.image_source || "未填写")}）`}
- **编译后绘图提示：** ${scene.type === "board" ? "board 镜跳过出图" : inline(buildShotPrompt(beat, storyboard))}
- **布局：** anchor=${inline(layout.anchor || "center")}，scale=${inline(layout.scale ?? 1)}，x=${inline(layout.x ?? 0)}，y=${inline(layout.y ?? 0)}
- **景别与构图：** ${inline(shotSize)}；${inline(framing)}
- **镜头运动：** ${inline(cameraMovement)}
- **采用这个镜头的理由：** ${inline(shotIntent)}
- **叙事/信息职责：** ${inline(narrativeRole)}；${inline(informationRole)}
- **动画能量：** 方向=${inline(directorValue(storyboard, beat, "energy_direction") || beat.director?.energy_direction || "未声明")}；强度带=${inline(directorValue(storyboard, beat, "energy_band") || beat.director?.energy_band || "未声明")}
- **视觉高潮镜头：** ${heroMoment === true ? "是" : heroMoment === false ? "否" : "未声明"}
- **主体交接：** ${inline(focusTransition)}
- **五维镜头规格：** 主体=${inline(shotSpec.subject)}；动作=${inline(shotSpec.subject_motion)}；场景=${inline(shotSpec.scene)}；空间=${inline(shotSpec.spatial_framing)}；摄影机=${inline(shotSpec.camera)}

### 文字、道具与效果

| 类型 | ID | 内容/职责 | Beat 内时间 | 入场/退场 |
| --- | --- | --- | --- | --- |
${layerRows(beat)}

### 动画与转场

- **主场景动画：** mode=${inline(motion.mode || "static")}；enter=${inline(motion.enter || "fade")}；hold=${inline(motion.hold || "none")}；exit=${inline(motion.exit || "none")}；intensity=${inline(motion.intensity ?? 0)}
- **五阶段运动语法：** enter=${inline(phases.enter?.preset)}；hold=${inline(phases.hold?.preset)}；emphasis=${inline(phases.emphasis?.preset)}；exit=${inline(phases.exit?.preset)}；handoff=${inline(phases.handoff?.preset)}
- **入场时长：** ${seconds(motion.enter_duration ?? 0.4)}；**最终退场时长：** ${seconds(motion.exit_duration ?? 0.35)}
- **进入本 Beat 的转场：** ${inline(transition.type)}，${seconds(transition.duration || 0)}
- **最终停帧：** ${inline(finalStill)}
`;
}

function layoutAuditLines(quality) {
  const layoutCodes = new Set([
    "prop_missing_stage_slot",
    "micro_scene_scale_too_large",
    "negative_space_without_consumer",
    "balance_ignored_with_support_layers",
    "prop_width_too_large",
    "card_side_without_clearance",
    "layout_stage_bias_without_consumer",
  ]);
  const layoutIssues = (quality.issues || []).filter((issue) => layoutCodes.has(issue.code));
  if (!layoutIssues.length) {
    return [
      "- **舞台布局验收：** 通过",
      "- **规则：** composition.balance / negative_space 只服务生图资产内质量；给下一动作腾位必须写 prop.layout 或侧卡清场策略；enclosed scale 建议 ≤0.62（有支撑层 ≤0.58）。",
    ].join("\n");
  }
  const lines = layoutIssues.map((issue) =>
    `  - ${issue.severity === "error" ? "⛔" : "⚠"} ${issue.beat_id ? `${inline(issue.beat_id)}：` : ""}${inline(issue.message)}`);
  return [
    `- **舞台布局验收：** ${layoutIssues.some((issue) => issue.severity === "error") ? "存在阻断项" : "需要修订"}`,
    "- **规则：** composition.balance 不会变成舞台留白；缺 prop 槽位或 scale 过大时不得批准出图。",
    ...lines,
  ].join("\n");
}

export function renderChineseReview(storyboard) {
  const hash = storyboardHash(storyboard);
  const beats = storyboard.beats || [];
  const duration = Math.max(Number(storyboard.source?.audio_duration || 0), Number(beats.at(-1)?.end || 0));
  const quality = analyzeStoryboardQuality(storyboard);
  const qualityLines = quality.issues.length
    ? quality.issues.map((issue) => `  - ${issue.severity === "error" ? "⛔" : "⚠"} ${issue.beat_id ? `${inline(issue.beat_id)}：` : ""}${inline(issue.message)}`).join("\n")
    : "  - 通过";
  const visual = storyboard.visual_system || {};
  const taste = visual.taste_profile || {};
  const directing = storyboard.directing_plan || {};
  const bridgeConfig = directing.shot_bridge;
  const bridgeHeader = bridgeConfig
    ? `- **镜头桥接系统：** ${bridgeConfig.enabled ? "启用" : "关闭"}；逐镜显式=${bridgeConfig.require_explicit === false ? "否" : "是"}；同签名占比上限=${inline(bridgeConfig.max_signature_share ?? 0.4)}；连续上限=${inline(bridgeConfig.max_consecutive_signature ?? 2)}；单维度占比上限=${inline(bridgeConfig.max_dimension_share ?? 0.75)}；居中占比上限=${inline(bridgeConfig.max_centered_share ?? 0.4)}；居中连续上限=${inline(bridgeConfig.max_centered_run ?? 2)}；徽章结构占比上限=${inline(bridgeConfig.max_emblem_like_share ?? 0.4)}；徽章结构连续上限=${inline(bridgeConfig.max_emblem_like_run ?? 2)}
`
    : "";
  const header = `# 中文分镜审核版

> 本文件由 \`storyboard/beats.json\` 自动生成，只供阅读审核，不是第二份真源。

- **StoryBoard SHA-256：** \`${hash}\`
- **短哈希：** \`${shortHash(hash)}\`
- **项目：** ${inline(storyboard.project_id)}
- **总时长：** ${seconds(duration)}
- **画布：** ${inline(storyboard.canvas?.width)}×${inline(storyboard.canvas?.height)} @ ${inline(storyboard.canvas?.fps)}fps
- **发布平台/画布理由：** ${inline(storyboard.canvas_rationale || "未记录，不能视为已确认")}
- **视觉模式：** ${inline(storyboard.mode)}
- **风格方案：** ${inline(storyboard.style_anchor || "尚未指定")}
- **风格选择理由：** ${inline(storyboard.style_rationale || "未记录，不能视为已确认")}
- **风格代价：** ${inline(storyboard.style_tradeoffs || "未记录")}
- **视觉系统：** ${inline(visual.preset_id)}（${inline(visual.label)}）
- **主题包：** ${inline(visual.theme_id || "未选择")}（${inline(visual.theme_label || visual.label)}）
- **构图配方：** ${inline(visual.asset_generation?.recipe_id || "默认分层")}
- **熟悉参考标签：** ${inline(visual.familiar_references || "无；Prompt 使用通用视觉描述")}
- **视觉系统理由：** ${inline(visual.rationale || "未记录，不能视为已确认")}
- **Design Read：** ${inline(taste.design_read || "未记录")}
- **Taste 旋钮：** 视觉方差=${inline(taste.visual_variance)}；运动强度=${inline(taste.motion_intensity)}；信息密度=${inline(taste.information_density)}
- **跨镜一致性锚：** ${inline(visual.consistency_anchors || "未记录")}
- **人物身份锚：** ${inline(visual.identity_anchors || "未记录")}
- **构图纪律：** ${inline(visual.composition_rules)}
- **美术禁止项：** ${inline(visual.anti_patterns)}
- **开场策略：** ${inline(directing.opening_strategy || "未记录")}
${bridgeHeader}- **Hero Beats：** ${inline(directing.hero_beat_ids)}
- **转场词汇：** ${inline(directing.transition_vocabulary)}
- **最终定格：** ${inline(directing.final_frame || "未记录")}
- **Beat 数：** ${beats.length}
- **镜头质量预检：** ${quality.status === "pass" ? "通过" : quality.blocking ? "存在阻断项" : "需要修订"}
${qualityLines}
${layoutAuditLines(quality)}

---

`;
  return `${header}${beats.map((beat, index) => renderBeat(storyboard, beat, index)).join("\n---\n\n")}`;
}

export function renderChineseBeatReview(storyboard, beatId) {
  const beats = storyboard.beats || [];
  const index = beats.findIndex((beat) => beat.beat_id === beatId);
  if (index < 0) throw new Error(`Unknown beat: ${beatId}`);
  const hash = storyboardHash(storyboard);
  const start = Math.max(0, index - 1);
  const end = Math.min(beats.length, index + 2);
  const scope = beats.slice(start, end);
  return `# 定向分镜审阅\n\n- **目标 Beat：** ${beatId}\n- **相邻范围：** ${scope.map((beat) => beat.beat_id).join(" → ")}\n- **Storyboard SHA-256：** \`${hash}\`\n\n> 先审目标镜的 visual proposition、文字/卡片载体与前后承接；未包含的 Beat 不应重新成为本次创作上下文。完整批准仍针对同一完整哈希。\n\n---\n\n${scope.map((beat, offset) => renderBeat(storyboard, beat, start + offset)).join("\n---\n\n")}`;
}

export function renderPrompts(storyboard) {
  const hash = storyboardHash(storyboard);
  const blocks = (storyboard.beats || []).map((beat) => {
    const scene = beat.scene || {};
    const refs = Array.isArray(scene.entity_refs) && scene.entity_refs.length
      ? `\n实体引用：${scene.entity_refs.join("、")}`
      : "";
    return `## ${beat.beat_id.toUpperCase()}\n\n旁白：${inline(beat.text)}\n\n${buildShotPrompt(beat, storyboard)}${refs}\n`;
  });
  return `# 出图提示词\n\n> 由 beats.json SHA-256 生成：\`${hash}\`\n\n${blocks.join("\n")}`;
}
