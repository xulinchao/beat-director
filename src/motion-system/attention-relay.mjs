import { cardEnterSpan, resolveEnergyBand } from "./card-motion-table.mjs";

const PROP_ENTER_BY_BAND = Object.freeze({
  low: 0.5,
  medium: 0.38,
  high: 0.3,
});

const SUPPORT_DOMINANT_JOBS = new Set([
  "compare",
  "conflict",
  "classify",
  "process",
  "transform",
  "accumulate",
  "cause_effect",
  "question",
  "resolve",
  "conclude",
]);

const KIND_PRIORITY = Object.freeze({ text: 4, card: 3, prop: 2 });

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round(value) {
  return Number(finite(value).toFixed(3));
}

function focusSpan(layer, kind, band) {
  if (kind === "card") return cardEnterSpan(layer, band);
  return Math.max(0, finite(layer.motion?.enter_duration, PROP_ENTER_BY_BAND[band]));
}

function sceneState(beat, layer, kind) {
  if (kind === "card") {
    const strategy = String(layer.occlusion_strategy || "orbit");
    if (strategy === "takeover" || strategy === "handoff_hide") return "hidden";
    if (strategy === "deemphasize_scene") return "deemphasized";
  }
  return SUPPORT_DOMINANT_JOBS.has(String(beat.director?.visual_job || ""))
    ? "deemphasized"
    : "near_still";
}

function sameEnsemble(beat, candidates) {
  return beat.scene?.type === "board"
    && candidates.length > 1
    && candidates.every((item) => item.owner_kind === "prop" && item.layer.serves === "cast");
}

function candidateFor(beat, layer, kind, index, band, duration) {
  const start = Math.max(0, Math.min(duration, finite(layer.start)));
  const visibleDuration = Math.max(0, Math.min(duration - start, finite(layer.duration, duration - start)));
  const span = Math.min(visibleDuration, focusSpan(layer, kind, band));
  return {
    focus_id: `${beat.beat_id}:${kind}:${layer.id}`,
    dom_id: `${beat.beat_id}-${layer.id}`,
    owner_kind: kind,
    owner_ids: [layer.id],
    start: round(start),
    end: round(start + span),
    authored_end: round(start + span),
    mode: "primary-motion",
    scene_state: sceneState(beat, layer, kind),
    order: index,
    layer,
  };
}

function sceneMotionPlan(beat, windows, duration) {
  const motion = beat.motion || {};
  const enterStart = Math.max(0, finite(motion.phases?.enter?.delay));
  const authoredEnterEnd = Math.min(duration, enterStart + Math.max(0, finite(motion.enter_duration, 0.4)));
  const firstSupport = windows.find((window) => window.mode === "primary-motion");
  const effectiveEnterEnd = firstSupport && firstSupport.start < authoredEnterEnd
    ? Math.max(enterStart, firstSupport.start)
    : authoredEnterEnd;
  const hasSupportFocus = windows.some((window) => window.mode === "primary-motion");
  const intensity = Math.max(0, finite(motion.intensity));
  const keyframeWindows = (Array.isArray(motion.keyframes) ? motion.keyframes : []).map((frame) => {
    const start = Math.max(0, finite(frame.at));
    return { start, end: Math.min(duration, start + Math.max(0.12, finite(frame.duration, 0.6))) };
  });
  const keyframeConflict = keyframeWindows.some((keyframe) => windows.some((window) =>
    window.mode === "primary-motion"
    && keyframe.start < window.end
    && window.start < keyframe.end));
  const highContinuousMotion = intensity >= 0.22
    || !["none", "near_still"].includes(String(motion.hold || "none"));
  return {
    authored_enter_end: round(authoredEnterEnd),
    effective_enter_end: round(effectiveEnterEnd),
    effective_hold: hasSupportFocus && highContinuousMotion ? "near_still" : String(motion.hold || "none"),
    effective_intensity: round(hasSupportFocus ? Math.min(intensity, 0.08) : intensity),
    suppress_keyframes: keyframeConflict,
  };
}

/**
 * Compile an attention schedule without mutating Schema state or authored cue
 * starts. Incoming support layers own short, non-overlapping motion windows;
 * everything else is either the scene or a static secondary focus.
 */
export function planAttentionRelay(beat = {}) {
  const duration = Math.max(0, finite(beat.duration, finite(beat.end) - finite(beat.start)));
  const band = resolveEnergyBand(beat.director || {});
  const candidates = [
    ...(beat.props || []).map((layer, index) => candidateFor(beat, layer, "prop", index, band, duration)),
    ...(beat.text_layers || []).map((layer, index) => candidateFor(beat, layer, "text", index, band, duration)),
    ...(beat.cards || []).map((layer, index) => candidateFor(beat, layer, "card", index, band, duration)),
  ].filter((item) => item.end > item.start);
  candidates.sort((a, b) => a.start - b.start
    || (KIND_PRIORITY[b.owner_kind] || 0) - (KIND_PRIORITY[a.owner_kind] || 0)
    || a.order - b.order);

  const windows = [];
  const issues = [];
  for (let index = 0; index < candidates.length;) {
    const start = candidates[index].start;
    const group = [];
    while (index < candidates.length && Math.abs(candidates[index].start - start) < 0.001) {
      group.push(candidates[index]);
      index += 1;
    }
    if (sameEnsemble(beat, group)) {
      const [lead, ...rest] = group;
      lead.focus_id = `${beat.beat_id}:prop:cast`;
      lead.owner_ids = group.map((item) => item.owner_ids[0]);
      lead.end = Math.max(...group.map((item) => item.end));
      lead.authored_end = lead.end;
      windows.push(lead);
      for (const item of rest) {
        windows.push({ ...item, mode: "ensemble-member", focus_id: lead.focus_id, scene_state: lead.scene_state });
      }
      continue;
    }
    const [winner, ...secondary] = group;
    windows.push(winner);
    for (const item of secondary) {
      windows.push({ ...item, end: item.start, mode: "secondary-static", scene_state: "unchanged" });
      issues.push({
        code: "attention_simultaneous_entry_demoted",
        severity: "warning",
        beat_id: beat.beat_id,
        message: `${beat.beat_id}: ${winner.owner_ids[0]} 与 ${item.owner_ids[0]} 同时入场；编译器保留 ${winner.owner_ids[0]} 为主运动焦点，并将 ${item.owner_ids[0]} 降为静态次焦点。若两者都需要表演，请错开 start。`,
      });
    }
  }

  const primary = windows
    .filter((window) => window.mode === "primary-motion")
    .sort((a, b) => a.start - b.start || a.order - b.order);
  for (let index = 0; index < primary.length - 1; index += 1) {
    const current = primary[index];
    const next = primary[index + 1];
    if (next.start >= current.end) continue;
    current.end = next.start;
    current.overlap_resolved = true;
    issues.push({
      code: "attention_motion_window_truncated",
      severity: "warning",
      beat_id: beat.beat_id,
      message: `${beat.beat_id}: ${current.owner_ids[0]} 的入场动作与 ${next.owner_ids[0]} 重叠；编译器在 ${next.start.toFixed(2)}s 交棒。若前一元素尚未可读，请调整 start 或缩短入场。`,
    });
  }
  primary.forEach((window, index) => {
    const next = primary[index + 1];
    window.release_scene = !next || next.start - window.end >= 0.12;
  });

  const scene = sceneMotionPlan(beat, windows, duration);
  if (scene.effective_enter_end < scene.authored_enter_end) {
    issues.push({
      code: "attention_scene_enter_shortened",
      severity: "warning",
      beat_id: beat.beat_id,
      message: `${beat.beat_id}: 支持层在主场景入场结束前接棒；编译器将主场景入场缩短到 ${scene.effective_enter_end.toFixed(2)}s。`,
    });
  }
  if (scene.suppress_keyframes) {
    issues.push({
      code: "attention_scene_keyframes_conflict",
      severity: "error",
      beat_id: beat.beat_id,
      message: `${beat.beat_id}: 主场景关键帧与支持层主运动窗口重叠。请错开支持层 start 或主场景关键动作；编译器不会让两者同时抢动。`,
    });
  }

  return {
    plan_version: "1",
    beat_id: beat.beat_id,
    energy_band: band,
    visual_job: beat.director?.visual_job || null,
    scene,
    windows: windows
      .sort((a, b) => a.start - b.start || a.order - b.order)
      .map(({ layer, order, ...window }) => window),
    issues,
  };
}

export function analyzeAttentionRelay(beat = {}) {
  return planAttentionRelay(beat).issues;
}
