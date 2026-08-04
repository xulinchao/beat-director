const REVIEWED_CONTINUITIES = new Set(["carry", "transform"]);

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function roundTime(value) {
  return Math.round(finite(value) * 1000) / 1000;
}

function fileToken(value) {
  return String(value ?? "").trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "transition";
}

export function planTransitionBoundaryAudit(storyboard) {
  const beats = storyboard?.beats || [];
  const fps = Math.max(1, finite(storyboard?.canvas?.fps, 30));
  const frame = 1 / fps;
  const audits = [];
  for (let index = 1; index < beats.length; index += 1) {
    const beat = beats[index];
    const previous = beats[index - 1];
    const continuity = String(beat.director?.continuity || "");
    if (!REVIEWED_CONTINUITIES.has(continuity)) continue;
    const boundary = finite(beat.start);
    const transitionDuration = Math.max(0, finite(beat.transition_in?.duration));
    const beforeOffset = Math.max(frame * 2, Math.min(0.25, transitionDuration > 0 ? transitionDuration * 0.35 : 0.12));
    const afterOffset = Math.max(frame * 2, transitionDuration > 0 ? transitionDuration + frame : 0.12);
    const beforeTime = Math.max(finite(previous.start) + frame, boundary - beforeOffset);
    const afterTime = Math.min(finite(beat.end, boundary + finite(beat.duration)) - frame, boundary + afterOffset);
    const stem = `${String(index).padStart(3, "0")}-${fileToken(previous.beat_id)}-to-${fileToken(beat.beat_id)}-${continuity}`;
    audits.push({
      audit_id: `${previous.beat_id}->${beat.beat_id}:${continuity}`,
      transition_index: index - 1,
      previous_beat_id: previous.beat_id,
      beat_id: beat.beat_id,
      continuity,
      continuity_note: String(beat.director?.continuity_note || ""),
      transition_type: String(beat.transition_in?.type || "none"),
      transition_duration: roundTime(transitionDuration),
      boundary_time: roundTime(boundary),
      before_time: roundTime(beforeTime),
      after_time: roundTime(afterTime),
      before_file: `${stem}-before.png`,
      after_file: `${stem}-after.png`,
      human_check: continuity === "carry"
        ? "确认上一幕的角色、道具、场所或图示骨架在下一幕仍可辨认。"
        : "确认同一骨架发生一处可见变化，而不是两个无关画面简单淡化。",
    });
  }
  return audits;
}

function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function renderTransitionContactSheet(audits, canvas = {}) {
  const aspect = Math.max(0.2, finite(canvas.height, 1080) / Math.max(1, finite(canvas.width, 1440)));
  const imageWidth = 292;
  const imageHeight = Math.round(imageWidth * aspect);
  const cards = audits.map((audit, index) => `
    <article>
      <header><strong>${String(index + 1).padStart(2, "0")} · ${escapeHtml(audit.previous_beat_id)} → ${escapeHtml(audit.beat_id)}</strong><span>${escapeHtml(audit.continuity)} · ${escapeHtml(audit.transition_type)} · ${escapeHtml(audit.continuity_note || "未写备注")}</span></header>
      <div class="pair">
        <figure><img src="${audit.before.data_url}" alt="边界前"><figcaption>前 ${audit.before_time.toFixed(3)}s</figcaption></figure>
        <figure><img src="${audit.after.data_url}" alt="边界后"><figcaption>后 ${audit.after_time.toFixed(3)}s</figcaption></figure>
      </div>
      <p>${escapeHtml(audit.human_check)}</p>
    </article>`).join("");
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; } html, body { margin: 0; background: #171717; color: #f5f5f5; font-family: "Microsoft YaHei", sans-serif; }
    body { width: 1440px; padding: 32px; } h1 { margin: 0 0 24px; font-size: 28px; }
    main { display: grid; grid-template-columns: repeat(2, 670px); gap: 20px; }
    article { overflow: hidden; border: 1px solid #424242; border-radius: 10px; background: #242424; }
    header { display: flex; min-height: 60px; padding: 10px 14px; flex-direction: column; gap: 5px; }
    header strong { font-size: 16px; } header span, figcaption, p { color: #aaa; font-size: 13px; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: #424242; }
    figure { margin: 0; background: #1d1d1d; } img { display: block; width: ${imageWidth}px; height: ${imageHeight}px; margin: 12px auto 0; object-fit: contain; background: #0d0d0d; }
    figcaption { padding: 8px 14px 11px; } p { min-height: 48px; margin: 0; padding: 10px 14px 14px; line-height: 1.55; }
  </style></head><body><h1>carry / transform 转场边界</h1><main>${cards}</main></body></html>`;
}
