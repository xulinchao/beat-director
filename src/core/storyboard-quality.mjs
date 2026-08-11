import { analyzeAestheticQuality } from "../visual-system/aesthetic-quality.mjs";
import { analyzePromptSet } from "./shot-prompt-builder.mjs";
import {
  analyzeCompositionSequence,
  compositionBalanceRegion,
  resolveShotBridge,
  validateShotBridge,
} from "./shot-bridge.mjs";
import {
  MICRO_SCENE_SCALE_HARD,
  MICRO_SCENE_SCALE_SOFT,
  MICRO_SCENE_SCALE_WITH_SUPPORT,
  PROP_WIDTH_CANVAS_RATIO,
  cardClearsPrimary,
  compositionBalanceMagnitude,
  hasStageSpaceConsumer,
  isSideCardAnchor,
  isSignificantStageBias,
  propHasExplicitStageSlot,
} from "./stage-placement.mjs";
import {
  CARD_BAND_TIMING,
  cardEnterSpan,
  cardMinGap,
  resolveEnergyBand,
} from "../motion-system/card-motion-table.mjs";
import { fitCardWidth } from "../components/hyperframes-layers.mjs";
import { analyzeAttentionRelay } from "../motion-system/attention-relay.mjs";
import { getNumberRecipe, resolveNumberRecipe } from "../motion-system/number-recipes.mjs";
import { getListRecipe, resolveListRecipe } from "../motion-system/list-recipes.mjs";
import { resolveContrastRecipe } from "../motion-system/contrast-recipes.mjs";
import { getSemanticRecipe, resolveSemanticRecipe, semanticRecipeIntent } from "../motion-system/semantic-recipes.mjs";
import {
  getMotionRecipe,
  motionRecipeId,
  resolveMotionRecipe,
} from "../motion-system/motion-library.mjs";
import {
  isHanddrawnIntegratedPage,
  isHanddrawnLayeredEnclosed,
} from "../visual-system/handdrawn-page-recipe.mjs";

function dominantRatio(values) {
  if (!values.length) return 0;
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return Math.max(...counts.values()) / values.length;
}

// A recurring object is not continuity by itself. These terms are intentionally
// conservative: they catch the common architectural/container metaphors that
// models repeatedly introduce for abstract copy, while leaving the storyboard
// author free to use an explicitly named object once the copy authorizes it.
const HIGH_RISK_CONTAINER_TERMS = [
  "门洞", "门框", "门", "窗", "走廊", "房间", "牢笼", "出口", "钥匙", "围墙",
];
const RECURRING_OBJECT_TERMS = [
  ...HIGH_RISK_CONTAINER_TERMS,
  "椅子", "书", "铅笔", "包裹", "桌子", "墙", "灯", "路",
];
const SPARSE_OBJECT_FAMILIES = {
  architecture: HIGH_RISK_CONTAINER_TERMS,
  reading: ["书", "铅笔"],
  furniture: ["椅子", "桌子"],
  boundary: ["线", "围线"],
  luggage: ["包裹", "包"],
  utility: ["墙", "灯", "路"],
};
const REPRESENTATIONAL_AUTHORIZERS = {
  "线": /画|描绘|监狱|跨过|开口|断开/,
  "围线": /画|描绘|监狱|跨过|开口|断开/,
  "铅笔": /画|描绘|铅笔|笔/,
  "书": /读|书|翻/,
};

function beatCopyText(beat) {
  return String(beat?.text || "").replace(/\s+/g, "");
}

function beatVisualText(beat) {
  const shotSpec = beat?.director?.shot_spec || {};
  const visualOnly = (value) => String(value ?? "")
    .replace(/(?:不补|不补全|不画|不添加|不设置|不形成|不构成|不出现|不含|禁止|无建筑背景|无文字)[^；。]*[；。]?/g, "");
  return [
    beat?.visual_event,
    beat?.scene?.description,
    visualOnly(beat?.scene?.prompt),
    shotSpec.subject,
    visualOnly(shotSpec.scene),
    beat?.director?.continuity_note,
  ].filter(Boolean).join(" ").replace(/\s+/g, "");
}

function copyAuthorizesObject(entry, term) {
  const copy = entry.copy;
  if (copy.includes(term)) return true;
  const authorizer = REPRESENTATIONAL_AUTHORIZERS[term];
  return Boolean(authorizer?.test(copy));
}

function analyzeRecurringSceneObjects(beats, sparseLayeredPage) {
  const issues = [];
  const containerFindings = [];
  for (const term of RECURRING_OBJECT_TERMS) {
    const hits = beats
      .map((beat, index) => ({ beat, index, visual: beatVisualText(beat), copy: beatCopyText(beat) }))
      .filter((entry) => entry.visual.includes(term));
    if (hits.length < 2) continue;
    const unauthorized = hits.filter((entry) => !copyAuthorizesObject(entry, term));
    const highRisk = HIGH_RISK_CONTAINER_TERMS.includes(term);
    if (highRisk && unauthorized.length >= 2) {
      containerFindings.push({ term, hits, unauthorized });
      continue;
    }
    if (unauthorized.length >= 3) {
      issues.push({
        code: "recurring_object_without_copy",
        severity: sparseLayeredPage ? "error" : "warning",
        message: `${term} 在 ${hits.length} 个 Beat 的视觉描述中重复出现，且至少 ${unauthorized.length} 个当前口播没有点名它。请检查是否把普通道具误当成连续性胶水。`,
        beat_id: unauthorized[0].beat.beat_id,
      });
    }
  }
  if (containerFindings.length) {
    const terms = [...new Set(containerFindings.map((item) => item.term))];
    const first = containerFindings[0];
    const maxHits = Math.max(...containerFindings.map((item) => item.hits.length));
    const maxUnauthorized = Math.max(...containerFindings.map((item) => item.unauthorized.length));
    issues.unshift({
      code: "recurring_container_without_copy",
      severity: sparseLayeredPage ? "error" : "warning",
      message: `${terms.join("、")} 等建筑/容器母题在多个 Beat 的视觉描述中重复出现（最多 ${maxHits} 个 Beat），且至少 ${maxUnauthorized} 个当前口播没有点名它。连续性只能继承人物身份与语义状态；请删除这些母题，改用当前句动作、状态变化或 cards。`,
      beat_id: first.unauthorized[0].beat.beat_id,
    });
  }
  return issues;
}

export function analyzeStoryboardQuality(storyboard) {
  const beats = storyboard.beats || [];
  const issues = [];
  const handdrawnPage = isHanddrawnIntegratedPage(storyboard.visual_system);
  const sparseLayeredPage = isHanddrawnLayeredEnclosed(storyboard.visual_system, storyboard.mode);
  const add = (code, message, severity = "warning", beatId = null) => issues.push({
    code,
    severity,
    message,
    beat_id: beatId,
  });

  for (const beat of beats) issues.push(...analyzeAttentionRelay(beat));

  if (handdrawnPage && beats.some((beat) => beat.scene?.type !== "board" && (beat.visual_mode || storyboard.mode) !== "full-image")) {
    add(
      "handdrawn_page_mode_conflict",
      "整页手绘故事页配方要求非 board 镜头使用 full-image；enclosed 的独立透明 cutout 会重新引入阶段拼接线。",
      "error",
    );
  }

  if (sparseLayeredPage) {
    const modeConflict = beats.some((beat) => beat.scene?.type !== "board" && (beat.visual_mode || storyboard.mode) !== "enclosed");
    if (modeConflict) {
      add(
        "handdrawn_layered_page_mode_conflict",
        "留白单动作配方只适用于 enclosed；它保留 scene/props/cards/caption 的分层，不切换为 full-image。",
        "error",
      );
    }
    for (const beat of beats) {
      if (beat.scene?.type === "board") continue;
      if ((beat.props || []).length > 2) {
        add(
          "handdrawn_layered_page_too_many_props",
          `${beat.beat_id}: 留白动作配方检测到 ${(beat.props || []).length} 个 prop；默认保留一个主锚点，只有文案明确要求对比/因果/转化时才保留第二个。请删除无职责装饰物。`,
          "warning",
          beat.beat_id,
        );
      }
      const visualText = beatVisualText(beat);
      const objectFamilies = Object.entries(SPARSE_OBJECT_FAMILIES)
        .filter(([, terms]) => terms.some((term) => visualText.includes(term)))
        .map(([family]) => family);
      if (objectFamilies.length > 2) {
        add(
          "handdrawn_layered_scene_object_overload",
          `${beat.beat_id}: 留白动作场景同时出现 ${objectFamilies.join("、")} 等 ${objectFamilies.length} 类物件；仅当它们都服务同一动作/关系时保留，否则删去装饰性背景。这个检查是提示，不阻断明确的双物件对比或转化。`,
          "warning",
          beat.beat_id,
        );
      }
    }
  }

  // Scene isolation is a semantic gate, not a renderer preference. It runs
  // before prompt generation so a repeated prop cannot hide behind a valid PNG.
  issues.push(...analyzeRecurringSceneObjects(beats, sparseLayeredPage));

  const motionLibraryUsage = new Map();
  for (const beat of beats) {
    const beatUsage = new Map();
    for (const card of beat.cards || []) {
      const recipeId = motionRecipeId(card);
      if (!recipeId) continue;
      const recipe = getMotionRecipe(recipeId);
      if (!recipe) {
        add(
          "motion_recipe_unknown",
          `${beat.beat_id}/${card.id} 使用了不存在的动效配方 ${recipeId}；请从 motion library 目录选择。`,
          "error",
          beat.beat_id,
        );
        continue;
      }
      const resolved = resolveMotionRecipe(card, beat.director || {});
      beatUsage.set(recipeId, (beatUsage.get(recipeId) || 0) + 1);
      motionLibraryUsage.set(recipeId, (motionLibraryUsage.get(recipeId) || 0) + 1);
      if (resolved && recipe.restraint.max_per_beat && (beatUsage.get(recipeId) || 0) > recipe.restraint.max_per_beat) {
        add(
          "motion_recipe_beat_budget",
          `${beat.beat_id} 重复使用 ${recipeId}；该配方每个 Beat 最多使用 ${recipe.restraint.max_per_beat} 次。`,
          "warning",
          beat.beat_id,
        );
      }
    }
  }
  for (const [recipeId, count] of motionLibraryUsage.entries()) {
    const recipe = getMotionRecipe(recipeId);
    if (recipe?.restraint.max_per_film && count > recipe.restraint.max_per_film) {
      add(
        "motion_recipe_film_budget",
        `整片使用 ${recipeId} ${count} 次，超过该配方建议上限 ${recipe.restraint.max_per_film} 次。`,
        "warning",
      );
    }
  }

  if (!String(storyboard.canvas_rationale || "").trim()) {
    add("canvas_rationale_missing", "未记录画布比例的选择理由，审核者无法判断尺寸是否来自用户决定。", "error");
  }
  if (!String(storyboard.style_rationale || "").trim()) {
    add("style_rationale_missing", "未记录风格选择理由，style_anchor 只有结论，没有取舍依据。", "error");
  }
  // Semantic-layer experiment fields are archived research only — not Schema 1.1 formal path.
  if (storyboard.directing_plan?.visual_argument) {
    add(
      "visual_argument_archived",
      "directing_plan.visual_argument 属于已归档的语义分层实验，不是正式默认工作流。请移除该开关；原则见 docs/semantic-layer-experiment.zh-CN.md。",
      "warning",
    );
  }
  const semanticLogicBeats = beats.filter((beat) => beat.visual_logic);
  if (semanticLogicBeats.length) {
    add(
      "visual_logic_archived",
      `${semanticLogicBeats.map((beat) => beat.beat_id).join("、")} 仍含 visual_logic。该字段已从正式流程撤回，请删掉或仅保留在研究工作区。`,
      "warning",
    );
  }
  const semanticRoleProps = beats.flatMap((beat) =>
    (beat.props || [])
      .filter((prop) => prop.semantic_role)
      .map((prop) => `${beat.beat_id}/${prop.id}`));
  if (semanticRoleProps.length) {
    add(
      "semantic_role_archived",
      `${semanticRoleProps.join("、")} 仍声明 semantic_role。道具语义角色强绑定已撤回，请移除该字段。`,
      "warning",
    );
  }
  if (beats[0] && Number(beats[0].duration) > 4) {
    const firstLayerChange = [...(beats[0].props || []), ...(beats[0].cards || []), ...(beats[0].effects || [])]
      .map((item) => Number(item.start))
      .filter((value) => Number.isFinite(value) && value > 0)
      .sort((a, b) => a - b)[0];
    if (!Number.isFinite(firstLayerChange) || firstLayerChange > 3) {
      add("hook_too_long", `首镜持续 ${Number(beats[0].duration).toFixed(3)}s，且 3s 内没有声明新的视觉层变化。`);
    }
  }

  const bridgeConfig = storyboard.directing_plan?.shot_bridge || null;
  const bridges = beats.map((beat) => resolveShotBridge(beat, storyboard));
  for (const beat of beats) issues.push(...validateShotBridge(beat, storyboard));
  if (bridgeConfig?.enabled) {
    const UNIT_PLANS = new Set(["integrated", "sequential"]);
    const CONTINUITIES = new Set(["carry", "transform", "new", "none"]);
    let missingUnit = 0;
    let missingContinuity = 0;
    let sequentialCount = 0;
    for (const beat of beats) {
      if (beat.scene?.type === "board") continue;
      const unit = beat.director?.unit_plan;
      const continuity = beat.director?.continuity;
      if (!UNIT_PLANS.has(unit)) missingUnit += 1;
      if (unit === "sequential") sequentialCount += 1;
      if (!CONTINUITIES.has(continuity)) missingContinuity += 1;
      if (unit && !UNIT_PLANS.has(unit)) {
        add("unit_plan_invalid", `unit_plan 无效：${unit}（允许 integrated|sequential）。`, "warning", beat.beat_id);
      }
      if (continuity && !CONTINUITIES.has(continuity)) {
        add("continuity_invalid", `continuity 无效：${continuity}（允许 carry|transform|new|none）。`, "warning", beat.beat_id);
      }
    }
    if (missingUnit) {
      add(
        "unit_plan_missing",
        `${missingUnit} 个非 board 镜头未声明 director.unit_plan（integrated|sequential）。见 references/director-system.md。`,
        "warning",
      );
    }
    if (missingContinuity && beats.length >= 2) {
      add(
        "continuity_missing",
        `${missingContinuity} 个非 board 镜头未声明 director.continuity（carry|transform|new|none）。见 references/director-system.md。`,
        "warning",
      );
    }
    if (beats.length >= 5 && sequentialCount > Math.ceil(beats.length / 3)) {
      add(
        "unit_plan_sequential_share",
        `sequential 群像/分时镜 ${sequentialCount}/${beats.length}；默认应 integrated，sequential 仅用于必须按时建立含义的镜头。`,
        "warning",
      );
    }
  }
  if (bridgeConfig?.enabled && bridgeConfig.require_explicit !== false) {
    const missingBridge = beats.filter((beat, index) =>
      beat.scene?.type !== "board" && !bridges[index]);
    if (missingBridge.length) {
      add(
        "shot_bridge_missing",
        `${missingBridge.length}/${beats.length} 个非 board 镜头缺少 visual_job＋scene.composition 桥接决定。`,
        "error",
      );
    }
  }
  const signatures = bridges.map((bridge) => bridge?.signature).filter(Boolean);
  const maxSignatureShare = Number(bridgeConfig?.max_signature_share ?? 0.4);
  if (signatures.length >= 4 && dominantRatio(signatures) > maxSignatureShare) {
    add(
      "composition_signature_repetition",
      `超过 ${(maxSignatureShare * 100).toFixed(0)}% 的已桥接镜头使用同一组构图参数；应改变空间组织，而不只是更换内容。`,
    );
  }
  const maxConsecutive = Number(bridgeConfig?.max_consecutive_signature ?? 2);
  if (signatures.length >= maxConsecutive + 1) {
    let run = 1;
    for (let index = 1; index < bridges.length; index += 1) {
      const current = bridges[index]?.signature;
      const previous = bridges[index - 1]?.signature;
      run = current && current === previous ? run + 1 : 1;
      if (current && run > maxConsecutive) {
        add(
          "composition_signature_run",
          `${beats[index - run + 1].beat_id}–${beats[index].beat_id} 连续使用同一组构图参数；镜头之间需要可见变化。`,
        );
        break;
      }
    }
  }
  const maxDimensionShare = Number(bridgeConfig?.max_dimension_share ?? 0.75);
  const dimensionValues = {
    mass_count: bridges.map((bridge) => bridge?.composition?.mass_count).filter(Boolean),
    hierarchy: bridges.map((bridge) => bridge?.composition?.hierarchy).filter(Boolean),
    spatial_relation: bridges.map((bridge) => bridge?.composition?.spatial_relation).filter(Boolean),
    flow_axis: bridges.map((bridge) => bridge?.composition?.flow?.axis).filter(Boolean),
    depth: bridges.map((bridge) => bridge?.composition?.depth).filter(Boolean),
    balance_region: bridges.map((bridge) => bridge?.composition)
      .filter(Boolean)
      .map(compositionBalanceRegion),
  };
  const stagnant = Object.entries(dimensionValues)
    .filter(([, values]) => values.length >= 6 && dominantRatio(values) > maxDimensionShare)
    .map(([name]) => name);
  if (stagnant.length) {
    add(
      "composition_dimension_stagnation",
      `构图维度长期不变：${stagnant.join("、")}；请检查这是连续性决定还是默认值惯性。`,
    );
  }
  const sequenceMetrics = analyzeCompositionSequence(
    bridges.map((bridge, index) => ({
      beat_id: beats[index]?.beat_id,
      composition: bridge?.composition,
    })).filter((plan) => plan.composition),
  );
  const maxCenteredShare = Number(bridgeConfig?.max_centered_share ?? 0.4);
  if (sequenceMetrics.beat_count >= 5 && sequenceMetrics.centered_ratio > maxCenteredShare) {
    add(
      "composition_centered_share",
      `视觉重心接近画面中心的镜头占 ${(sequenceMetrics.centered_ratio * 100).toFixed(0)}%，超过 ${(maxCenteredShare * 100).toFixed(0)}% 的项目阈值。`,
    );
  }
  const maxCenteredRun = Number(bridgeConfig?.max_centered_run ?? 2);
  if (sequenceMetrics.max_centered_run > maxCenteredRun) {
    add(
      "composition_centered_run",
      `连续 ${sequenceMetrics.max_centered_run} 镜视觉重心接近中心，超过连续 ${maxCenteredRun} 镜的阈值。`,
    );
  }
  const maxEmblemShare = Number(bridgeConfig?.max_center_emblem_share ?? 0.2);
  if (sequenceMetrics.beat_count >= 5 && sequenceMetrics.center_emblem_high_ratio > maxEmblemShare) {
    add(
      "composition_center_emblem_risk",
      `高居中徽章风险镜头占 ${(sequenceMetrics.center_emblem_high_ratio * 100).toFixed(0)}%，超过 ${(maxEmblemShare * 100).toFixed(0)}% 的项目阈值。`,
    );
  }
  const maxEmblemRun = Number(bridgeConfig?.max_center_emblem_run ?? 1);
  if (sequenceMetrics.max_center_emblem_run > maxEmblemRun) {
    add(
      "composition_center_emblem_run",
      `连续 ${sequenceMetrics.max_center_emblem_run} 镜具有高居中徽章风险。`,
    );
  }
  const maxEmblemLikeShare = Number(bridgeConfig?.max_emblem_like_share ?? 0.4);
  if (sequenceMetrics.beat_count >= 5 && sequenceMetrics.emblem_like_ratio > maxEmblemLikeShare) {
    add(
      "composition_emblem_like_share",
      `具有封闭徽章结构的镜头占 ${(sequenceMetrics.emblem_like_ratio * 100).toFixed(0)}%，超过 ${(maxEmblemLikeShare * 100).toFixed(0)}% 的项目阈值；即使偏离中心，也可能仍像移动后的贴纸。`,
    );
  }
  const maxEmblemLikeRun = Number(bridgeConfig?.max_emblem_like_run ?? 2);
  if (sequenceMetrics.max_emblem_like_run > maxEmblemLikeRun) {
    add(
      "composition_emblem_like_run",
      `连续 ${sequenceMetrics.max_emblem_like_run} 镜具有封闭徽章结构，超过连续 ${maxEmblemLikeRun} 镜的阈值。`,
    );
  }

  const missingIntent = beats.filter((beat) => !String(beat.director?.shot_intent || "").trim());
  if (missingIntent.length) {
    add("shot_intent_missing", `${missingIntent.length}/${beats.length} 个镜头未说明“为什么采用这个景别、构图或运动”。`);
  }
  const missingShotSize = beats.filter((beat) => !String(beat.director?.shot_size || "").trim());
  if (missingShotSize.length) {
    add("shot_size_missing", `${missingShotSize.length}/${beats.length} 个镜头未声明景别，无法自动检查景别节奏与重复。`);
  }
  if (beats.length >= 5 && !beats.some((beat) => beat.director?.hero_moment === true)) {
    add("hero_moment_missing", "没有声明视觉高潮镜头，成片容易从头到尾保持同一权重。");
  }
  for (const beat of beats.filter((item) => item.director?.hero_moment === true)) {
    const spec = beat.director?.shot_spec || {};
    const missing = ["subject", "subject_motion", "scene", "spatial_framing", "camera"]
      .filter((field) => !String(spec[field] || "").trim());
    if (missing.length) {
      add(
        "hero_shot_spec_incomplete",
        `Hero 镜头缺少完整 shot_spec：${missing.join("、")}。`,
        "error",
        beat.beat_id,
      );
    }
  }

  const framingSignatures = beats.map((beat) => {
    const layout = beat.layout || {};
    return `${layout.anchor || "center"}:${Number(layout.scale ?? 1).toFixed(2)}`;
  });
  if (beats.length >= 4 && dominantRatio(framingSignatures) > 0.7) {
    add("framing_repetition", "超过 70% 的镜头使用相同锚点与主体尺寸，景别节奏可能单调。");
  }

  for (const beat of beats) {
    if (beat.scene?.type === "board") continue;
    if (!isSignificantStageBias(beat.layout || {})) continue;
    if (hasStageSpaceConsumer(beat)) continue;
    const layout = beat.layout || {};
    add(
      "layout_stage_bias_without_consumer",
      `${beat.beat_id}: layout 偏移 (x=${Number(layout.x || 0)}, y=${Number(layout.y || 0)}) 但没有卡片/道具/遮挡策略消费留白。composition.balance 只服务生图；最终舞台默认光学居中，勿用永久 layout 偏置制造空挂。`,
      "warning",
      beat.beat_id,
    );
  }

  // Stage-slot / scale gates: composition.balance never becomes stage clearance.
  const canvasWidth = Number(storyboard.canvas?.width || 1440);
  for (const beat of beats) {
    if (beat.scene?.type === "board") continue;
    const layout = beat.layout || {};
    const scale = Number(layout.scale ?? 0.62);
    const props = beat.props || [];
    const cards = beat.cards || [];
    const hasSupport = props.length > 0 || cards.some((card) => {
      const anchor = card.anchor || (card.occlusion_strategy === "takeover" ? "center" : "right");
      return isSideCardAnchor(anchor) || cardClearsPrimary(card);
    });
    const visualMode = beat.visual_mode || storyboard.mode || "enclosed";
    if (visualMode === "enclosed" && Number.isFinite(scale)) {
      if (scale > MICRO_SCENE_SCALE_HARD) {
        add(
          "micro_scene_scale_too_large",
          `${beat.beat_id}: layout.scale=${scale} 超过硬上限 ${MICRO_SCENE_SCALE_HARD}。居中 enclosed 主图再放大，不透明外接框极易贴边或溢出。`,
          "error",
          beat.beat_id,
        );
      } else if (hasSupport && scale > MICRO_SCENE_SCALE_WITH_SUPPORT) {
        add(
          "micro_scene_scale_too_large",
          `${beat.beat_id}: 有道具/侧卡时 layout.scale=${scale} 超过建议上限 ${MICRO_SCENE_SCALE_WITH_SUPPORT}。主图占满中间后，下一动作只能叠在主碰撞框上。`,
          "error",
          beat.beat_id,
        );
      } else if (!hasSupport && scale > MICRO_SCENE_SCALE_SOFT) {
        add(
          "micro_scene_scale_too_large",
          `${beat.beat_id}: layout.scale=${scale} 超过建议上限 ${MICRO_SCENE_SCALE_SOFT}。微场景约束题材形态，不自动保证上屏体量；请降 scale 或接受贴边风险。`,
          "warning",
          beat.beat_id,
        );
      }
    }

    for (const prop of props) {
      if (!propHasExplicitStageSlot(prop)) {
        add(
          "prop_missing_stage_slot",
          `${beat.beat_id}/${prop.id || "prop"}: 道具未声明舞台槽位（prop.layout / x / y / anchor）。缺省会居中叠在主图不透明区上；嵌套居中也须显式写出 layout。`,
          "error",
          beat.beat_id,
        );
      }
      const width = Number(prop.width);
      if (Number.isFinite(width) && canvasWidth > 0 && width / canvasWidth > PROP_WIDTH_CANVAS_RATIO) {
        add(
          "prop_width_too_large",
          `${beat.beat_id}/${prop.id || "prop"}: prop.width=${width} 约占画布宽 ${(100 * width / canvasWidth).toFixed(0)}%，超过 ${(PROP_WIDTH_CANVAS_RATIO * 100).toFixed(0)}%。支撑物体量过大时会变成第二主图并遮挡。`,
          "warning",
          beat.beat_id,
        );
      }
    }

    const negativeRegion = String(beat.scene?.composition?.negative_space?.region || "").trim();
    const directionalNeg = ["left", "right", "top", "bottom", "between"].includes(negativeRegion);
    if (directionalNeg && !hasStageSpaceConsumer(beat)) {
      add(
        "negative_space_without_consumer",
        `${beat.beat_id}: 声明 negative_space=${negativeRegion}，但没有道具或侧卡消费该舞台槽。composition 留白不会自动变成 layout；请补 prop/卡槽位，或删掉空声明。`,
        "warning",
        beat.beat_id,
      );
    }

    const balanceMag = compositionBalanceMagnitude(beat.scene?.composition?.balance);
    if (
      balanceMag >= 0.25
      && props.length > 0
      && !isSignificantStageBias(layout)
      && props.some((prop) => !propHasExplicitStageSlot(prop))
    ) {
      add(
        "balance_ignored_with_support_layers",
        `${beat.beat_id}: composition.balance 偏心（|xy|≥0.25）且有道具未声明舞台槽位，layout 仍居中静息。balance 只管资产内质量且常被 center-crop 抹平；给下一动作腾位必须写 prop.layout，不能只改 balance。`,
        "warning",
        beat.beat_id,
      );
    }

    for (const card of cards) {
      const strategy = String(card.occlusion_strategy || "orbit");
      const anchor = card.anchor || (strategy === "takeover" ? "center" : "right");
      if (!isSideCardAnchor(anchor)) continue;
      if (cardClearsPrimary(card) || strategy === "callout") continue;
      if (strategy === "orbit" && scale > MICRO_SCENE_SCALE_WITH_SUPPORT) {
        add(
          "card_side_without_clearance",
          `${beat.beat_id}/${card.id || "card"}: 侧卡使用 orbit，且主图 scale=${scale}。大主图居中时 orbit 很难落到真实留白；请改用 shift_scene / split_stage / deemphasize_scene，或降低 scale。`,
          "warning",
          beat.beat_id,
        );
        continue;
      }
      if (strategy !== "orbit") {
        add(
          "card_side_without_clearance",
          `${beat.beat_id}/${card.id || "card"}: 侧卡 occlusion_strategy=${strategy} 不会清开主图。侧轨需要 shift_scene / split_stage / deemphasize_scene / handoff_hide / takeover。`,
          "warning",
          beat.beat_id,
        );
      }
    }
  }

  const holdMotions = beats.map((beat) => beat.motion?.hold || "none");
  if (beats.length >= 4 && dominantRatio(holdMotions) > 0.7) {
    add("motion_repetition", "超过 70% 的镜头使用同一种保持动画，运动可能只是装饰而非叙事。");
  }

  const shotSizes = beats.map((beat) => beat.director?.shot_size || "");
  for (let index = 2; index < shotSizes.length; index += 1) {
    if (shotSizes[index] && shotSizes[index] === shotSizes[index - 1] && shotSizes[index] === shotSizes[index - 2]) {
      add("shot_size_run", `${beats[index - 2].beat_id}–${beats[index].beat_id} 连续使用相同景别。`);
      break;
    }
  }
  const durations = beats.map((beat) => Number(beat.duration));
  const configuredMaxBeatSeconds = Number(
    storyboard.directing_plan?.pacing_rules?.maximum_beat_seconds ?? 6,
  );
  const maxBeatSeconds = Number.isFinite(configuredMaxBeatSeconds) && configuredMaxBeatSeconds > 0
    ? configuredMaxBeatSeconds
    : 6;
  const overlongBeats = beats.filter((beat) => Number(beat.duration) > maxBeatSeconds + 0.001);
  if (overlongBeats.length) {
    add(
      "beat_duration_exceeds_limit",
      `${overlongBeats.map((beat) => `${beat.beat_id} (${Number(beat.duration).toFixed(3)}s)`).join("、")} 超过主镜头 ${maxBeatSeconds}s 上限；请按语义边界拆成新 Beat，不能只靠缓慢推拉或漂移掩盖长时间停留。`,
      "error",
    );
  }
  for (let index = 2; index < durations.length; index += 1) {
    if (durations.slice(index - 2, index + 1).every((value) => Math.abs(value - durations[index]) <= 0.25)) {
      add("duration_rhythm_flat", `${beats[index - 2].beat_id}–${beats[index].beat_id} 镜头时长过于平均，缺少节奏差。`);
      break;
    }
  }
  const transitionTypes = new Set(
    beats.map((beat) => beat.transition_in?.type).filter((type) => type && type !== "none"),
  );
  if (transitionTypes.size > 3) add("transition_vocabulary_large", `使用了 ${transitionTypes.size} 种转场；建议限制为 2–3 种。`);

  const missingEnergy = beats.filter((beat) => {
    const band = String(beat.director?.energy_band || "").trim();
    const direction = String(beat.director?.energy_direction || "").trim();
    return !band || !direction;
  });
  if (beats.length >= 3 && missingEnergy.length) {
    add(
      "energy_fields_missing",
      `${missingEnergy.length}/${beats.length} 个镜头缺少 energy_direction 或 energy_band；hydrate 无法按能量带设定默认强度与入场节奏。`,
    );
  }
  const highSlams = beats.filter((beat) =>
    beat.director?.energy_direction === "slam" && beat.director?.energy_band === "high");
  if (highSlams.length > 3) {
    add(
      "energy_high_slam_spam",
      `全片有 ${highSlams.length} 个 high+slam 镜头；重拳过多会互相取消，建议 ≤3。`,
    );
  }
  const takeoverCards = beats.flatMap((beat) =>
    (beat.cards || []).filter((card) => card.occlusion_strategy === "takeover"));
  if (takeoverCards.length > 2) {
    add(
      "takeover_quota_exceeded",
      `全片有 ${takeoverCards.length} 张 takeover 卡；交棒独占舞台建议 ≤2，否则“原文登场”不再有重量。`,
    );
  }
  const boardBeats = beats.filter((beat) => beat.scene?.type === "board");
  if (beats.length >= 3 && boardBeats.length > Math.ceil(beats.length / 3)) {
    add(
      "board_quota_exceeded",
      `board 动画镜 ${boardBeats.length}/${beats.length}；建议 ≤1/3，避免整片变成字卡幻灯片。`,
    );
  }

  for (const beat of beats) {
    const cards = beat.cards || [];
    if (!cards.length) continue;
    const band = resolveEnergyBand(beat.director || {});
    const timing = CARD_BAND_TIMING[band];
    for (const card of cards) {
      const semanticIntent = semanticRecipeIntent(card, beat.director || {});
      if (semanticIntent && !resolveSemanticRecipe(card, beat.director || {})) {
        const recipe = getSemanticRecipe(semanticIntent);
        add(
          "semantic_recipe_structure_invalid",
          `${beat.beat_id}/${card.id}: ${semanticIntent} 需要 ${recipe.min_items}–${recipe.max_items} 个非空 lines${recipe.requires_title ? "和非空 title" : ""}，并使用允许的卡片类型（${recipe.card_types.join("|")}）。请修正文案结构或移除该 variant。`,
          "error",
          beat.beat_id,
        );
      }
      const numberVariant = getNumberRecipe("number-reveal").variants.includes(String(card.variant || "").toLowerCase());
      if (numberVariant && !resolveNumberRecipe(card, beat.director || {})) {
        add(
          "number_recipe_value_invalid",
          `${beat.beat_id}/${card.id}: 已选择数字动画，但第一行不能解析为有限数字。请把指标写成第一行（如 32%、3.5倍），解释放到后续行。`,
          "error",
          beat.beat_id,
        );
      }
      const listVariant = getListRecipe("list-sequence").variants.includes(String(card.variant || "").toLowerCase())
        || card.motion?.enter === "stagger_list";
      if (listVariant && !resolveListRecipe(card, beat.director || {})) {
        add(
          "list_sequence_items_invalid",
          `${beat.beat_id}/${card.id}: list-sequence 必须是 2–6 个非空 lines。集合列表请移除 sequence variant，长列表请拆 Beat 或先聚类。`,
          "error",
          beat.beat_id,
        );
      }
      if (card.type === "contrast" && !resolveContrastRecipe(card, beat.director || {})) {
        add(
          "contrast_recipe_sides_invalid",
          `${beat.beat_id}/${card.id}: 对比卡必须提供恰好两个非空 lines，分别代表 A/B 两侧；不要只展示单侧或把结论塞成第三侧。`,
          "error",
          beat.beat_id,
        );
      }
      const anchor = card.anchor || (card.occlusion_strategy === "takeover" ? "center" : "right");
      const anchorRatio = {
        left: 0.24,
        "left-third": 0.33,
        "top-left": 0.24,
        "bottom-left": 0.24,
        right: 0.76,
        "right-third": 0.67,
        "top-right": 0.76,
        "bottom-right": 0.76,
      }[anchor];
      if (Number.isFinite(anchorRatio)) {
        const canvasWidth = Number(storyboard.canvas?.width || 1440);
        const safeX = Number(storyboard.visual_system?.tokens?.spacing?.safe_x || 72);
        const cardWidth = fitCardWidth(card, card.lines || (card.text ? [card.text] : []));
        const centerX = canvasWidth * anchorRatio + Number(card.x || 0);
        const edgeMargin = anchorRatio < 0.5
          ? centerX - cardWidth / 2
          : canvasWidth - (centerX + cardWidth / 2);
        if (edgeMargin < safeX) {
          add(
            "card_safe_margin_breached",
            `${beat.beat_id}/${card.id}: 卡片距离画布${anchorRatio < 0.5 ? "左" : "右"}边仅约 ${Math.round(edgeMargin)}px，小于安全边距 ${safeX}px。侧卡应守住边界呼吸，不要靠外移偏移量顶边。`,
            "warning",
            beat.beat_id,
          );
        }
      }
      if (card.type === "quote") continue;
      for (const line of card.lines || []) {
        const text = String(line ?? "").trim();
        // ~240–300px rail ≈ 12–14 CJK glyphs at card size; longer lines force wrap or overflow.
        if ([...text].length > 14) {
          add(
            "card_line_too_long",
            `${beat.beat_id}/${card.id}: 行「${text.slice(0, 18)}…」超过约 14 字。默认单行左→右阅读；请缩短文案或拆成两个记忆点，不要靠折行躲遮挡。`,
            "warning",
            beat.beat_id,
          );
        }
      }
    }
    const sorted = cards
      .map((card) => ({ card, start: Number(card.start ?? 0) }))
      .sort((a, b) => a.start - b.start);
    for (let index = 1; index < sorted.length; index += 1) {
      const prev = sorted[index - 1];
      const next = sorted[index];
      const gap = next.start - prev.start;
      const minGap = cardMinGap(prev.card, band);
      const prevAnchor = prev.card.occlusion_strategy === "takeover"
        ? (prev.card.anchor || "center")
        : (prev.card.anchor || "right");
      const nextAnchor = next.card.occlusion_strategy === "takeover"
        ? (next.card.anchor || "center")
        : (next.card.anchor || "right");
      const oppositeRails = new Set([prevAnchor, nextAnchor]);
      // Speech-timed left/right duel is allowed to arrive faster than same-rail machine-gun.
      if (oppositeRails.has("left") && oppositeRails.has("right")) continue;
      if (gap < minGap) {
        add(
          "card_gap_too_tight",
          `${beat.beat_id}: 卡片 ${prev.card.id} → ${next.card.id} 入场间隔 ${gap.toFixed(2)}s，小于“入场+落定”预算 ${minGap.toFixed(2)}s（${band} 带）。连打没有呼吸会读成机枪。`,
          "warning",
          beat.beat_id,
        );
      }
    }
    const last = sorted.at(-1);
    const beatDuration = Number(beat.duration);
    if (last && Number.isFinite(beatDuration) && beatDuration > 0) {
      const visibleEnd = Math.min(
        beatDuration,
        last.start + Number(last.card.duration ?? (beatDuration - last.start)),
      );
      const holdAfter = Number(last.card.motion?.hold_after ?? timing.hold_after);
      const rest = visibleEnd - (last.start + cardEnterSpan(last.card, band));
      if (rest < holdAfter) {
        add(
          "card_landing_no_rest",
          `${beat.beat_id}: 卡片 ${last.card.id} 落定后仅剩 ${rest.toFixed(2)}s 可读静止，低于 ${band} 带要求的 ${holdAfter}s。落定即切等于没落定。`,
          "warning",
          beat.beat_id,
        );
      }
    }
  }

  const subjective = /(高级|震撼|唯美|史诗|氛围感|cinematic|epic|beautiful|premium)\b/i;
  for (const beat of beats) {
    const fields = [beat.visual_event, beat.director?.shot_intent, beat.scene?.prompt].filter(Boolean).join(" ");
    if (subjective.test(fields) && !beat.director?.shot_spec) {
      add("subjective_direction", "镜头使用主观风格词，但没有用可执行的灯光、景别、构图或摄影机参数解释。", "warning", beat.beat_id);
    }
    if (beat.metaphor_brief) {
      const metaphor = beat.metaphor_brief;
      const missing = ["abstract_concept", "physical_action", "system_object", "performer_role", "visible_result"]
        .filter((field) => !String(metaphor[field] || "").trim());
      if (missing.length) {
        add("metaphor_brief_incomplete", `隐喻链缺少：${missing.join("、")}。`, "error", beat.beat_id);
      }
      if (/出现|展示|象征|代表/.test(String(metaphor.physical_action || ""))) {
        add("metaphor_action_not_physical", "隐喻动作必须是可见的物理操作，不能只写“出现、展示、象征或代表”。", "error", beat.beat_id);
      }
      const visible = `${beat.visual_event || ""} ${beat.scene?.description || ""}`;
      if (!visible.includes(String(metaphor.system_object || "")) || !visible.includes(String(metaphor.physical_action || ""))) {
        add("metaphor_not_visible", "可见变化或场景描述没有明确包含隐喻物件与动作，可能只是装饰。", "warning", beat.beat_id);
      }
    }
  }

  const riskyTransitions = beats.filter((beat) =>
    ["push_left", "push_right"].includes(beat.transition_in?.type)
    && ["slide_left", "slide_right"].includes(beat.motion?.enter));
  if (riskyTransitions.length) {
    add("double_translation", `${riskyTransitions.map((beat) => beat.beat_id).join("、")} 同时声明推镜转场与平移入场，必须由编译器合并以避免露底。`);
  }

  issues.push(...analyzeAestheticQuality(storyboard));
  issues.push(...analyzePromptSet(storyboard).issues);
  return {
    status: issues.length ? "revise" : "pass",
    blocking: issues.some((issue) => issue.severity === "error"),
    issues,
  };
}
