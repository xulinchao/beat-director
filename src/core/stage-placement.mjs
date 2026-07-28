/**
 * Stage placement owns final video coordinates.
 * Shot-bridge `composition.balance` owns asset-internal visual mass only.
 * Never copy balance into layout.x/y.
 */

const SHIFTING_OCCLUSION = new Set([
  "shift_scene",
  "split_stage",
  "handoff_hide",
  "deemphasize_scene",
  "takeover",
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
