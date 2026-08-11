import { anchorPoint, escapeAttr, number, percent } from "../../core/html-utils.mjs";
import { resolveStageRestLayout } from "../../core/stage-placement.mjs";
import { planAttentionRelay } from "../../motion-system/attention-relay.mjs";
import {
  renderCardLayer,
  renderEffectLayer,
  renderPropLayer,
  renderTextLayer,
  resolveCardStageLayout,
} from "../../components/hyperframes-layers.mjs";

function clampDuration(value, fallback, max) {
  const numberValue = Number(value ?? fallback);
  if (!Number.isFinite(numberValue)) return Math.min(fallback, max);
  return Math.max(0, Math.min(numberValue, max));
}

function renderCaption(beat) {
  if (!beat.caption?.enabled) return "";
  const motion = beat.caption.motion || { enter: "fade", exit: "fade" };
  return `        <div id="${escapeAttr(beat.beat_id)}-caption" class="support-layer caption-layer" data-layer-kind="caption" data-layer-start="0" data-layer-duration="${number(beat.duration)}" data-layer-enter="${escapeAttr(motion.enter || "fade")}" data-layer-exit="${escapeAttr(motion.exit || "fade")}">${escapeAttr(beat.caption.text || beat.text)}</div>`;
}

function sceneMotionAttrs(motion, phases, layout, contentCenterX, contentCenterY) {
  return [
    `data-motion-mode="${escapeAttr(motion.mode || "static")}"`,
    `data-motion-enter="${escapeAttr(motion.enter || "fade")}"`,
    `data-motion-enter-duration="${number(motion.enter_duration ?? 0.4)}"`,
    `data-motion-enter-delay="${number(phases.enter?.delay ?? 0)}"`,
    `data-motion-enter-ease="${escapeAttr(phases.enter?.ease || "power3.out")}"`,
    `data-motion-hold="${escapeAttr(motion.hold || "none")}"`,
    `data-motion-hold-ease="${escapeAttr(phases.hold?.ease || "sine.inOut")}"`,
    `data-motion-emphasis="${escapeAttr(phases.emphasis?.preset || "none")}"`,
    `data-motion-emphasis-at="${number(phases.emphasis?.at ?? 0.55)}"`,
    `data-motion-emphasis-duration="${number(phases.emphasis?.duration ?? 0.3)}"`,
    `data-motion-exit="${escapeAttr(motion.exit || "none")}"`,
    `data-motion-exit-duration="${number(motion.exit_duration ?? 0.35)}"`,
    `data-motion-exit-ease="${escapeAttr(phases.exit?.ease || "power2.in")}"`,
    `data-motion-handoff-ease="${escapeAttr(phases.handoff?.ease || "power2.inOut")}"`,
    `data-motion-intensity="${number(motion.intensity ?? 0)}"`,
    `data-motion-keyframes="${escapeAttr(JSON.stringify(Array.isArray(motion.keyframes) ? motion.keyframes : []))}"`,
    `data-layout-x="${number(layout.x ?? 0)}"`,
    `data-layout-y="${number(layout.y ?? 0)}"`,
    `data-content-center-x="${number(contentCenterX * 100)}"`,
    `data-content-center-y="${number(contentCenterY * 100)}"`,
  ].join(" ");
}

export function renderBeatClip(
  beat,
  storyboardMode = "enclosed",
  index = 0,
  totalBeats = 1,
  nextBeatStart = null,
  compositionDuration = null,
  visualSystem = null,
  assetQuality = null,
) {
  const sceneType = beat.scene?.type || (storyboardMode === "full-image" ? "full_frame" : "micro_scene");
  const isBoard = sceneType === "board";
  const image = beat.scene?.image_file;
  if (!isBoard && !image) throw new Error(`${beat.beat_id} has no scene.image_file`);

  const visualMode = beat.visual_mode || storyboardMode || "enclosed";
  const enclosed = visualMode === "enclosed" && !isBoard;
  // Stage rest pose comes only from authored layout — never composition.balance.
  const layout = resolveStageRestLayout(beat.layout || {});
  const motion = beat.motion || {};
  const attentionRelay = planAttentionRelay(beat);
  const phases = motion.phases || {};
  const transition = beat.transition_in || { type: index === 0 ? "none" : "crossfade", duration: index === 0 ? 0 : 0.32 };
  const transitionDuration = index === 0 ? 0 : clampDuration(transition.duration, 0.32, Math.max(0, beat.duration));
  const renderStart = Math.max(0, Number(beat.start) - transitionDuration);
  const renderEnd = index < totalBeats - 1 && Number.isFinite(Number(nextBeatStart))
    ? Number(nextBeatStart)
    : Math.max(Number(beat.end), Number(compositionDuration) || 0);
  const renderDuration = Math.max(0.1, renderEnd - renderStart);
  const sceneClass = isBoard ? "board-stage" : enclosed ? "micro-scene" : "full-scene";
  const declaredContentRect = enclosed ? beat.scene?.collision_rect : null;
  const measuredContentRect = enclosed ? assetQuality?.opaque_bbox : null;
  const contentRect = declaredContentRect
    || measuredContentRect
    || { x: 0, y: 0, w: 1, h: 1 };
  const contentWidth = Math.max(0.05, Number(contentRect.w) || 1);
  const contentHeight = Math.max(0.05, Number(contentRect.h) || 1);
  const measuredCentroid = !declaredContentRect ? assetQuality?.alpha_centroid : null;
  const contentCenterX = measuredCentroid && Number.isFinite(Number(measuredCentroid.x))
    ? (Number(measuredCentroid.x) + 1) / 2
    : (Number(contentRect.x) || 0) + contentWidth / 2;
  const contentCenterY = measuredCentroid && Number.isFinite(Number(measuredCentroid.y))
    ? (Number(measuredCentroid.y) + 1) / 2
    : (Number(contentRect.y) || 0) + contentHeight / 2;
  const visibleExtent = Math.max(contentWidth, contentHeight);
  const normalizedWidth = Math.min(160, ((layout.scale ?? 0.62) * 100) / visibleExtent);
  const anchor = anchorPoint(layout.anchor || "center");
  const motionStageStyle = enclosed
    ? `position:absolute;left:${anchor.left};top:${anchor.top};width:${percent(normalizedWidth, 62)};height:auto;transform-origin:center;will-change:transform,opacity;`
    : "";
  const imageStyle = enclosed
    ? `position:relative;display:block;width:100%;height:auto;translate:${number(-contentCenterX * 100)}% ${number(-contentCenterY * 100)}%;`
    : "";
  const motionAttrs = sceneMotionAttrs(motion, phases, layout, contentCenterX, contentCenterY);
  const stagePlacement = enclosed && (declaredContentRect || measuredContentRect)
    ? "visual-center"
    : "asset-center";
  const primaryScene = isBoard
    ? `        <div class="${sceneClass} primary-scene" ${motionAttrs} style=""></div>`
    : enclosed
      ? `        <div data-layout-allow-overflow="true" class="primary-scene-motion" ${motionAttrs} style="${motionStageStyle}">
          <img data-stage-placement="${stagePlacement}" class="${sceneClass} primary-scene" src="${escapeAttr(image)}" alt="" style="${imageStyle}">
        </div>`
      : `        <img data-layout-allow-overflow="true" data-stage-placement="${stagePlacement}" class="${sceneClass} primary-scene" src="${escapeAttr(image)}" alt="" ${motionAttrs} style="${imageStyle}">`;
  const propItems = beat.props || [];
  const centeredBoardXs = isBoard
    && (layout.anchor || "center") === "center"
    && Math.abs(Number(layout.x || 0)) < 0.001
    ? propItems
      .map((prop) => Number(prop.layout?.x))
      .filter((value) => Number.isFinite(value) && Math.abs(value) <= 1)
    : [];
  const boardPropOffsetX = centeredBoardXs.length >= 2
    ? -(centeredBoardXs.reduce((sum, value) => sum + value, 0) / centeredBoardXs.length)
    : 0;
  const props = propItems
    .map((prop) => renderPropLayer(prop, beat, { layoutOffsetX: boardPropOffsetX }))
    .join("\n");
  const textLayers = (beat.text_layers || [])
    .map((textLayer) => renderTextLayer(textLayer, beat))
    .join("\n");
  const cardLayouts = resolveCardStageLayout(beat.cards || [], beat);
  const ceremonialFrame = visualSystem?.overlay_styles?.ceremonial_frame || null;
  const cards = (beat.cards || [])
    .map((card) => renderCardLayer(card, beat, cardLayouts.get(card.id) || null, { ceremonialFrame }))
    .join("\n");
  const effects = (beat.effects || []).map((effect) => renderEffectLayer(effect, beat)).join("\n");
  const caption = renderCaption(beat);
  const support = [effects, props, textLayers, cards, caption].filter(Boolean).join("\n");
  const clipKind = isBoard ? "board-clip" : enclosed ? "enclosed-clip" : "full-image-clip";

  return `      <!-- ${beat.beat_id}: narration ${number(beat.start)} - ${number(beat.end)} -->
      <div id="${escapeAttr(beat.beat_id)}" class="clip scene-clip ${clipKind}" data-start="${number(renderStart)}" data-duration="${number(renderDuration)}" data-render-end="${number(renderEnd)}" data-beat-start="${number(beat.start)}" data-beat-end="${number(beat.end)}" data-transition-in="${escapeAttr(transition.type || "none")}" data-transition-duration="${number(transitionDuration)}" data-attention-relay="${escapeAttr(JSON.stringify(attentionRelay))}" data-track-index="${1 + (index % 2)}" style="z-index:${10 + index};">
${primaryScene}
        <div class="scene-emphasis" aria-hidden="true"></div>
${support}
      </div>`;
}
