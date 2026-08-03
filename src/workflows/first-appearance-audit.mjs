const DEFAULT_PRE_ROLL_SECONDS = 1;
const DEFAULT_POST_ROLL_SECONDS = 0.5;

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function roundTime(value) {
  return Math.round(finite(value) * 1000) / 1000;
}

function fileToken(value) {
  return String(value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "layer";
}

/**
 * Plan paired frames around the first appearance of authored support layers.
 *
 * This is a derived validation plan, not storyboard state. It deliberately
 * reads the canonical beat-local `start` values and never introduces text
 * anchors, audit flags, or renderer fields into Schema 1.1.
 */
export function planFirstAppearanceAudit(storyboard, options = {}) {
  const preRoll = Math.max(0.05, finite(options.preRollSeconds, DEFAULT_PRE_ROLL_SECONDS));
  const postRoll = Math.max(0.05, finite(options.postRollSeconds, DEFAULT_POST_ROLL_SECONDS));
  const fps = Math.max(1, finite(storyboard?.canvas?.fps, 30));
  const frame = 1 / fps;
  const audits = [];

  for (const beat of storyboard?.beats || []) {
    const beatStart = finite(beat.start);
    const beatEnd = finite(beat.end, beatStart + finite(beat.duration));
    const beatDuration = Math.max(0, finite(beat.duration, beatEnd - beatStart));
    const groups = [
      ["card", beat.cards || []],
      ["prop", beat.props || []],
    ];

    for (const [kind, layers] of groups) {
      layers.forEach((layer, index) => {
        const localStart = finite(layer.start);
        // A layer present at beat-local zero has no within-beat "before" state.
        if (localStart <= frame) return;

        const absoluteStart = beatStart + localStart;
        const duration = finite(layer.duration, beatDuration - localStart);
        if (duration <= frame * 2) return;
        const layerEnd = Math.min(beatEnd, absoluteStart + duration);
        const latestPost = layerEnd - frame;
        if (latestPost <= absoluteStart) return;

        const preTime = Math.max(beatStart, absoluteStart - preRoll);
        const postTime = Math.min(absoluteStart + postRoll, latestPost);
        if (preTime >= absoluteStart || postTime <= absoluteStart) return;

        const layerId = String(layer.id || `${kind}_${index + 1}`);
        const fileStem = [beat.beat_id, kind, index + 1, layerId]
          .map(fileToken)
          .join("-");
        audits.push({
          audit_id: `${beat.beat_id}:${kind}:${layerId}`,
          beat_id: beat.beat_id,
          layer_kind: kind,
          layer_id: layerId,
          layer_index: index,
          dom_id: `${beat.beat_id}-${layerId}`,
          local_start: roundTime(localStart),
          absolute_start: roundTime(absoluteStart),
          pre_time: roundTime(preTime),
          post_time: roundTime(postTime),
          expected: { pre: "absent", post: "present" },
          file_stem: fileStem,
        });
      });
    }
  }

  return audits;
}
