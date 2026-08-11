/**
 * Stage placement owns final video coordinates.
 * Shot-bridge `composition.balance` owns asset-internal visual mass only.
 * Never copy balance into layout.x/y.
 */

export const SHIFTING_OCCLUSION = new Set([
  "shift_scene",
  "split_stage",
  "handoff_hide",
  "deemphasize_scene",
  "takeover",
]);

/** Soft ceiling for enclosed micro-scene scale with no support layers. */
export const MICRO_SCENE_SCALE_SOFT = 0.62;
/** Soft ceiling when props or side cards must share the stage. */
export const MICRO_SCENE_SCALE_WITH_SUPPORT = 0.58;
/** Hard ceiling — beyond this, opaque subjects routinely kiss safe edges. */
export const MICRO_SCENE_SCALE_HARD = 0.7;
/** Prop pixel width above this fraction of canvas width is a second primary. */
export const PROP_WIDTH_CANVAS_RATIO = 0.28;
export const STAGE_ANCHORS = new Set([
  "center",
  "left",
  "right",
  "top",
  "bottom",
  "left-third",
  "right-third",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]);

/**
 * True when support layers or authored stage motion justify non-centered rest pose.
 * Temporary occlusion motion alone does not require a permanent layout bias —
 * rest pose should still prefer x:0,y:0 — but it does count as a space consumer
 * so empty hanging bias is not flagged the same way as a naked layout nudge.
 */
export function hasStageSpaceConsumer(beat = {}) {
  const cards = beat.cards || [];
  const props = beat.props || [];
  if (props.length) return true;
  if (cards.some((card) => SHIFTING_OCCLUSION.has(card.occlusion_strategy || ""))) return true;
  if (cards.some((card) => {
    const anchor = String(card.anchor || "right");
    return anchor.includes("left") || anchor.includes("right") || anchor.includes("top") || anchor.includes("bottom");
  })) return true;
  return false;
}

/**
 * Prop must declare an explicit stage slot (layout / x / y / anchor).
 * Missing declaration defaults to center and collides with the primary vignette.
 * Nested center props still pass when they set layout.anchor or layout.x explicitly.
 */
export function propHasExplicitStageSlot(prop = {}) {
  if (prop.anchor != null && STAGE_ANCHORS.has(String(prop.anchor).trim())) return true;
  if (prop.x != null && Number.isFinite(Number(prop.x))) return true;
  if (prop.y != null && Number.isFinite(Number(prop.y))) return true;
  const layout = prop.layout;
  if (!layout || typeof layout !== "object") return false;
  if (layout.anchor != null && STAGE_ANCHORS.has(String(layout.anchor).trim())) return true;
  if (layout.x != null && Number.isFinite(Number(layout.x))) return true;
  if (layout.y != null && Number.isFinite(Number(layout.y))) return true;
  return false;
}

export function isSideCardAnchor(anchor = "right") {
  const value = String(anchor || "right");
  return value.includes("left") || value.includes("right");
}

export function cardClearsPrimary(card = {}) {
  return SHIFTING_OCCLUSION.has(String(card.occlusion_strategy || ""));
}

/**
 * Resolve the authored stage rest pose. Never reads composition.balance.
 */
export function resolveStageRestLayout(layout = {}) {
  const x = Number(layout.x ?? 0);
  const y = Number(layout.y ?? 0);
  return {
    anchor: layout.anchor || "center",
    scale: layout.scale,
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0,
  };
}

export function isSignificantStageBias(layout = {}, thresholdPx = 24) {
  const rest = resolveStageRestLayout(layout);
  return Math.abs(rest.x) >= thresholdPx || Math.abs(rest.y) >= thresholdPx;
}

export function compositionBalanceMagnitude(balance = {}) {
  const x = Number(balance.x ?? 0);
  const y = Number(balance.y ?? 0);
  if (!Number.isFinite(x) && !Number.isFinite(y)) return 0;
  return Math.max(Math.abs(Number.isFinite(x) ? x : 0), Math.abs(Number.isFinite(y) ? y : 0));
}
