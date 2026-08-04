import { cardEnterSpan, resolveEnergyBand } from "../motion-system/card-motion-table.mjs";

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
    .replace(/^-+|-+$/g, "") || "beat";
}

function clamp(value, min, max) {
  if (max < min) return (min + max) / 2;
  return Math.max(min, Math.min(max, value));
}

function layerSettleTime(beat, layer, kind, band) {
  const localStart = Math.max(0, finite(layer.start));
  const enterSpan = kind === "card"
    ? cardEnterSpan(layer, band)
    : Math.max(0, finite(layer.motion?.enter_duration, 0.4));
  return finite(beat.start) + localStart + enterSpan;
}

function latestSettleTime(beat, band) {
  const beatStart = finite(beat.start);
  const sceneSettle = beatStart
    + Math.max(0, finite(beat.motion?.enter_delay))
    + Math.max(0, finite(beat.motion?.enter_duration, 0.4));
  const layerSettles = [
    ...(beat.cards || []).map((layer) => layerSettleTime(beat, layer, "card", band)),
    ...(beat.props || []).map((layer) => layerSettleTime(beat, layer, "prop", band)),
    ...(beat.effects || []).map((layer) => layerSettleTime(beat, layer, "effect", band)),
  ];
  return Math.max(sceneSettle, ...layerSettles, beatStart);
}

/**
 * Derive one stable review frame per Beat without adding storyboard state.
 * Explicit beat.export.snapshot_at wins; otherwise sample after entrances have
 * settled and before the outgoing transition or final fade begins.
 */
export function planSceneRestAudit(storyboard) {
  const fps = Math.max(1, finite(storyboard?.canvas?.fps, 30));
  const frame = 1 / fps;
  const beats = storyboard?.beats || [];

  return beats.map((beat, index) => {
    const beatStart = finite(beat.start);
    const beatEnd = finite(beat.end, beatStart + finite(beat.duration));
    const duration = Math.max(frame, finite(beat.duration, beatEnd - beatStart));
    const authored = Number.isFinite(Number(beat.export?.snapshot_at));
    let time;
    let source;
    let safeEnd = beatEnd - frame;
    let settleTarget = beatStart;

    if (authored) {
      time = Number(beat.export.snapshot_at);
      source = "authored";
    } else {
      const next = beats[index + 1];
      const outgoingTransition = next && !["none", "cut"].includes(String(next.transition_in?.type || "none"))
        ? Math.max(0, finite(next.transition_in?.duration))
        : 0;
      const finalFade = index === beats.length - 1 && beat.motion?.exit === "fade"
        ? Math.max(0, finite(beat.motion?.exit_duration, 0.35))
        : 0;
      safeEnd = beatEnd - Math.max(frame * 2, outgoingTransition + frame, finalFade + frame);
      const endTail = Math.min(1, Math.max(frame * 2, duration * 0.18));
      const band = resolveEnergyBand(beat.director || {});
      settleTarget = latestSettleTime(beat, band) + frame;
      const desired = Math.max(beatEnd - endTail, settleTarget);
      const earliest = beatStart + Math.min(duration * 0.5, Math.max(frame * 2, duration * 0.12));
      time = safeEnd > earliest
        ? clamp(desired, earliest, safeEnd)
        : beatStart + duration * 0.5;
      source = "derived";
    }

    const rounded = roundTime(time);
    return {
      snapshot_id: `${beat.beat_id}:rest`,
      beat_id: beat.beat_id,
      beat_index: index,
      time: rounded,
      local_time: roundTime(rounded - beatStart),
      frame: Math.max(0, Math.round(rounded * fps)),
      source,
      settle_target: roundTime(settleTarget),
      safe_end: roundTime(safeEnd),
      file_name: `${String(index + 1).padStart(3, "0")}-${fileToken(beat.beat_id)}-rest.png`,
    };
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderSceneRestContactSheet(frames, canvas = {}, title = "每幕稳定帧") {
  const aspect = Math.max(0.2, finite(canvas.height, 1080) / Math.max(1, finite(canvas.width, 1440)));
  const thumbWidth = 320;
  const thumbHeight = Math.round(thumbWidth * aspect);
  const cards = frames.map((frame) => `
      <figure>
        <img src="${frame.data_url}" alt="${escapeHtml(frame.beat_id)} 稳定帧">
        <figcaption><strong>${String(frame.beat_index + 1).padStart(2, "0")} · ${escapeHtml(frame.beat_id)}</strong><span>${frame.time.toFixed(3)}s · frame ${frame.frame}</span></figcaption>
      </figure>`).join("");
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; background: #171717; color: #f5f5f5; font-family: "Microsoft YaHei", sans-serif; }
      body { width: 1440px; padding: 32px; }
      h1 { margin: 0 0 24px; font-size: 28px; letter-spacing: .04em; }
      main { display: grid; grid-template-columns: repeat(4, ${thumbWidth}px); gap: 24px 18px; }
      figure { width: ${thumbWidth}px; margin: 0; overflow: hidden; border: 1px solid #424242; border-radius: 10px; background: #242424; }
      img { display: block; width: ${thumbWidth}px; height: ${thumbHeight}px; object-fit: contain; background: #0d0d0d; }
      figcaption { display: flex; min-height: 58px; padding: 10px 12px 12px; flex-direction: column; gap: 5px; }
      strong { overflow: hidden; font-size: 16px; text-overflow: ellipsis; white-space: nowrap; }
      span { color: #aaa; font-size: 13px; font-variant-numeric: tabular-nums; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(title)}</h1>
    <main>${cards}</main>
  </body>
</html>`;
}
