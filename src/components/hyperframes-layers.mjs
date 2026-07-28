import { anchorStyle, cssLength, escapeAttr, layerTiming } from "../core/html-utils.mjs";

/** Opt-in only — auto ①②③ looks cheap on cut-paper teaching cards. */
const MARK_GLYPHS = Object.freeze(["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"]);

/** Vertical gap between same-anchor relay cards (px). */
const RELAY_SLOT_STEP = 118;

export function shouldMarkCardLines(card, lines = []) {
  if (card?.markers === true && lines.length >= 2) return true;
  return false;
}

function lineGlyphCount(line) {
  return [...String(line ?? "")].length;
}

function pairParts(line) {
  const text = String(line ?? "");
  const separator = text.includes("：") ? "：" : text.includes(":") ? ":" : "";
  if (!separator) return null;
  const [key, ...rest] = text.split(separator);
  return { key, value: rest.join(separator), separator };
}

/**
 * Size the card to the longest single-line unit. Never soft-wrap mid-thought;
 * never clip. Author width is a floor only.
 * Takeover boards own ~2/3 of a 1440 canvas — stage presence, not a side note.
 */
export function fitCardWidth(card, lines = []) {
  const marked = shouldMarkCardLines(card, lines);
  const type = String(card?.type || "");
  const takeover = card?.occlusion_strategy === "takeover";
  const glyph = takeover ? 78 : 44;
  let content = 0;
  for (const line of lines) {
    const pair = (type === "contrast" || type === "warning" || type === "principle")
      ? pairParts(line)
      : null;
    if (pair) {
      content = Math.max(content, lineGlyphCount(pair.key) * 28 + 36 + lineGlyphCount(pair.value) * glyph + 24);
    } else {
      content = Math.max(content, lineGlyphCount(line) * glyph);
    }
  }
  const estimated = Math.ceil(content + (marked ? 52 : 0) + (takeover ? 200 : 88));
  const min = takeover ? 920 : 280;
  const max = takeover ? 1180 : 520;
  const fitted = Math.min(max, Math.max(min, estimated));
  if (Number.isFinite(Number(card?.width))) return Math.max(Number(card.width), fitted);
  return fitted;
}

/**
 * Same-anchor cards with no authored non-zero y become a vertical relay stack.
 * Takeover cards force center unless the author set an explicit anchor.
 * Default side rail is right — never derived from composition.balance
 * (asset-internal mass must not choose final stage card topology).
 */
function defaultCardAnchor(card, _beat = {}) {
  if (card.occlusion_strategy === "takeover") return "center";
  if (card.anchor) return card.anchor;
  return "right";
}

export function resolveCardStageLayout(cards = [], beat = {}) {
  const layouts = new Map();
  const byAnchor = new Map();
  for (const card of cards) {
    const takeover = card.occlusion_strategy === "takeover";
    const anchor = takeover ? (card.anchor || "center") : defaultCardAnchor(card, beat);
    if (!byAnchor.has(anchor)) byAnchor.set(anchor, []);
    byAnchor.get(anchor).push(card);
  }
  for (const [anchor, group] of byAnchor.entries()) {
    const sorted = [...group].sort((a, b) => Number(a.start ?? 0) - Number(b.start ?? 0));
    const authoredY = sorted.some((card) => Number.isFinite(Number(card.y)) && Number(card.y) !== 0);
    const slotCount = sorted.length;
    sorted.forEach((card, index) => {
      const takeover = card.occlusion_strategy === "takeover";
      let y = Number.isFinite(Number(card.y)) ? Number(card.y) : 0;
      let x = Number.isFinite(Number(card.x)) ? Number(card.x) : 0;
      if (takeover && !Number.isFinite(Number(card.x))) x = 0;
      if (takeover && !Number.isFinite(Number(card.y))) y = 0;
      const relay = !takeover && slotCount >= 2;
      if (relay && !authoredY) {
        y = (index - (slotCount - 1) / 2) * RELAY_SLOT_STEP;
      }
      layouts.set(card.id, {
        anchor: takeover ? (card.anchor || "center") : anchor,
        x,
        y,
        slotIndex: index,
        slotCount,
        relay,
        takeover,
      });
    });
  }
  return layouts;
}

export function isCeremonialCard(card = {}, stage = null) {
  const strategy = card.occlusion_strategy || "";
  const takeover = strategy === "takeover" || stage?.takeover === true;
  return takeover || card.type === "quote" || card.type === "closing";
}

export function renderCardLayer(card, beat, stage = null, options = {}) {
  const timing = layerTiming(card, beat);
  const lines = Array.isArray(card.lines) ? card.lines : card.text ? [card.text] : [];
  const marked = shouldMarkCardLines(card, lines);
  const body = lines.map((line, index) => renderCardLine(line, card, marked ? index : -1)).join("");
  const title = card.title ? `<div class="card-title">${escapeAttr(card.title)}</div>` : "";
  const width = cssLength(fitCardWidth(card, lines), 360);
  const strategy = card.occlusion_strategy || "orbit";
  const takeover = strategy === "takeover" || stage?.takeover === true;
  const relay = stage?.relay === true;
  const ceremonial = isCeremonialCard(card, stage);
  const frameSrc = ceremonial && options.ceremonialFrame
    ? String(options.ceremonialFrame)
    : "";
  const anchor = stage?.anchor || (takeover ? (card.anchor || "center") : (card.anchor || "right"));
  const x = stage ? stage.x : card.x;
  const y = stage ? stage.y : card.y;
  const markAttr = marked ? ` data-card-marked="1"` : "";
  const relayAttr = relay
    ? ` data-card-relay="1" data-card-relay-slot="${Number(stage.slotIndex)}" data-card-relay-count="${Number(stage.slotCount)}"`
    : "";
  const paperMotif = resolveCardPaperMotif(card, beat);
  // Ceremonial frame owns the border language; keep corner stamps for rail cards only.
  const ornament = frameSrc ? "" : renderCardPaperOrnament(paperMotif);
  const frame = frameSrc
    ? `<img class="card-ceremonial-frame" src="${escapeAttr(frameSrc)}" alt="" aria-hidden="true" data-layout-allow-overflow="true">`
    : "";
  const classes = [
    "support-layer",
    "text-card",
    escapeAttr(card.type || "concept"),
    `occlusion-${escapeAttr(strategy)}`,
    marked ? "is-marked" : "",
    takeover ? "is-takeover" : "",
    relay ? "is-relay" : "",
    frameSrc ? "is-ceremonial" : "",
  ].filter(Boolean).join(" ");
  return `        <div id="${escapeAttr(beat.beat_id)}-${escapeAttr(card.id)}" class="${classes}" data-component="${escapeAttr(card.type || "concept")}" data-card-variant="${escapeAttr(card.variant || "default")}" data-card-motif="${escapeAttr(paperMotif)}" data-layer-kind="card" data-card-anchor="${escapeAttr(anchor)}" data-card-occlusion="${escapeAttr(strategy)}"${markAttr}${relayAttr} data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(card.motion?.enter || "reveal")}" data-layer-enter-duration="${Number(card.motion?.enter_duration ?? 0.4)}" data-layer-enter-ease="${escapeAttr(card.motion?.enter_ease || "power3.out")}" data-layer-stagger="${Number(card.motion?.stagger ?? 0.08)}" data-layer-exit="${escapeAttr(card.motion?.exit || "fade")}" data-layer-exit-duration="${Number(card.motion?.exit_duration ?? 0.24)}" style="${anchorStyle(anchor, x, y)}width:${width};">
          <i class="card-corner c1"></i><i class="card-corner c2"></i><i class="card-corner c3"></i><i class="card-corner c4"></i>
          ${frame}
          ${ornament}
          ${title}
          ${body}
          <div class="card-bar"></div>
        </div>`;
}

export function resolveCardPaperMotif(card = {}, beat = {}) {
  if (card.paper_motif) return String(card.paper_motif);
  const copy = [
    card.id,
    card.title,
    ...(Array.isArray(card.lines) ? card.lines : []),
    card.text,
    beat.text,
    beat.intent,
  ].filter(Boolean).join(" ");
  if (card.type === "closing" && /三藏|唐僧|元神|骑手/.test(copy)) return "monk";
  const roleCount = [
    /猴|悟空|心猿/.test(copy),
    /猪|八戒/.test(copy),
    /沙僧|沙和尚|和事佬|脾胃/.test(copy),
    /三藏|唐僧|元神|骑手/.test(copy),
  ].filter(Boolean).length;
  if (roleCount >= 2 || /card_(cast|roles)/.test(String(card.id || ""))) return "troupe";
  if (/三藏|唐僧|元神|骑手/.test(copy)) return "monk";
  if (/猪|八戒/.test(copy)) return "pig";
  if (/沙僧|沙和尚|和事佬|脾胃/.test(copy)) return "sha";
  return "monkey";
}

function renderCardPaperOrnament(motif) {
  // Filled die-cut stamps (not thin UI line-art): solid crimson paper with punched holes.
  const paths = {
    monkey: `<path fill-rule="evenodd" d="M32 6c-8 0-14 5-16 11-6-2-12 3-12 9 0 5 4 9 10 9 1 10 8 17 18 17s17-7 18-17c6 0 10-4 10-9 0-6-6-11-12-9-2-6-8-11-16-11zm-9 16a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zm18 0a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM23 33c3 3 7 4 9 4s6-1 9-4c-2 5-5 8-9 8s-7-3-9-8zm22 5c9 1 14 12 7 17-7 4-11-3-7-8z"></path>`,
    pig: `<path fill-rule="evenodd" d="M20 20L10 6l17 9M44 20l10-14-17 9M32 14c-12 0-20 9-20 18 0 12 9 20 20 20s20-8 20-20c0-9-8-18-20-18zm0 14c-7 0-11 3-11 7s4 7 11 7 11-3 11-7-4-7-11-7zm-5 5.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm10 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"></path>`,
    sha: `<path d="M29 4h6v13l11-9 4 5-12 9 15 3v5l-15-2 9 12-5 4-10-13-10 13-5-4 9-12-15 2v-5l15-3-12-9 4-5 11 9V4z"></path><circle cx="50" cy="18" r="3.4"></circle><circle cx="53" cy="29" r="3.4"></circle><circle cx="51" cy="40" r="3.4"></circle><rect x="20" y="52" width="24" height="3.5" rx="0"></rect><rect x="16" y="57" width="32" height="3" rx="0"></rect>`,
    monk: `<path d="M32 5c-11 9-17 19 0 31 17-12 11-22 0-31z"></path><path d="M30 36c-12-9-23-4-23 8 12 10 18 6 23-8z"></path><path d="M34 36c12-9 23-4 23 8-12 10-18 6-23-8z"></path><rect x="14" y="52" width="36" height="3.5"></rect><rect x="20" y="57" width="24" height="3"></rect>`,
    troupe: `<circle cx="14" cy="18" r="10"></circle><circle cx="10" cy="17" r="2.2" fill="var(--bd-surface)"></circle><circle cx="18" cy="17" r="2.2" fill="var(--bd-surface)"></circle><path d="M11 30 14 40h8l3-10a10 10 0 0 1-14 0z"></path><circle cx="32" cy="18" r="10"></circle><ellipse cx="32" cy="20" rx="5" ry="3.2" fill="var(--bd-surface)"></ellipse><path d="M29 30 32 40h8l3-10a10 10 0 0 1-14 0z"></path><circle cx="50" cy="18" r="10"></circle><rect x="48" y="12" width="4" height="14" fill="var(--bd-surface)"></rect><rect x="44" y="24" width="12" height="3" fill="var(--bd-surface)"></rect><path d="M47 30 50 40h8l2-10a10 10 0 0 1-13 0z"></path><rect x="8" y="48" width="48" height="5"></rect>`,
  };
  const drawing = paths[motif] || paths.monkey;
  return `<span class="card-paper-ornament ornament-primary" aria-hidden="true"><svg viewBox="0 0 64 64">${drawing}</svg></span>
          <span class="card-paper-ornament ornament-rail" aria-hidden="true"></span>
          <span class="card-paper-ornament ornament-seal" aria-hidden="true"><svg viewBox="0 0 32 32"><path fill-rule="evenodd" d="M16 2 30 16 16 30 2 16 16 2zm0 8a6 6 0 1 0 .01 0zM13 16h6v2h-6z"></path></svg></span>`;
}

function renderCardLine(line, card, markIndex = -1) {
  const text = String(line ?? "");
  const separator = text.includes("：") ? "：" : text.includes(":") ? ":" : "";
  const mark = markIndex >= 0
    ? `<span class="line-mark" aria-hidden="true">${MARK_GLYPHS[markIndex] || String(markIndex + 1)}</span>`
    : "";
  if ((card.type === "contrast" || card.type === "warning" || card.type === "principle") && separator) {
    const [key, ...rest] = text.split(separator);
    return `<div class="card-line card-pair${mark ? " has-mark" : ""}">${mark}<span class="pair-key">${escapeAttr(key)}</span><span class="pair-value">${escapeAttr(rest.join(separator))}</span></div>`;
  }
  return `<div class="card-line${mark ? " has-mark" : ""}">${mark}<span class="line-text">${escapeAttr(text)}</span></div>`;
}

export function renderPropLayer(prop, beat) {
  const timing = layerTiming(prop, beat);
  const scale = Number(prop.scale ?? 1);
  const stageStyle = anchorStyle(prop.anchor || "center", prop.x, prop.y);
  return `        <img id="${escapeAttr(beat.beat_id)}-${escapeAttr(prop.id)}" class="support-layer prop-layer ${escapeAttr(prop.type || "prop")}" data-component="prop" data-layer-kind="prop" data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(prop.motion?.enter || "fade_scale")}" data-layer-enter-duration="${Number(prop.motion?.enter_duration ?? 0.38)}" data-layer-enter-ease="${escapeAttr(prop.motion?.enter_ease || "power3.out")}" data-layer-exit="${escapeAttr(prop.motion?.exit || "fade")}" data-layer-exit-duration="${Number(prop.motion?.exit_duration ?? 0.22)}" src="${escapeAttr(prop.image_file)}" alt="" style="${stageStyle}width:${cssLength(prop.width, 180)};height:auto;--layer-scale:${Number.isFinite(scale) ? scale : 1};">`;
}

export function renderEffectLayer(effect, beat) {
  const timing = layerTiming(effect, beat);
  const intensity = Number(effect.intensity ?? 0.35);
  const symbol = effect.symbol ? `data-effect-symbol="${escapeAttr(effect.symbol)}"` : "";
  return `        <div id="${escapeAttr(beat.beat_id)}-${escapeAttr(effect.id)}" class="support-layer effect-layer ${escapeAttr(effect.type || "glow")}" data-component="effect" data-layer-kind="effect" data-effect-target="${escapeAttr(effect.target || "scene")}" ${symbol} data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(effect.motion?.enter || "fade")}" data-layer-enter-duration="${Number(effect.motion?.enter_duration ?? 0.34)}" data-layer-enter-ease="${escapeAttr(effect.motion?.enter_ease || "power2.out")}" data-layer-exit="${escapeAttr(effect.motion?.exit || "fade")}" data-layer-exit-duration="${Number(effect.motion?.exit_duration ?? 0.22)}" style="${anchorStyle(effect.anchor || "center", effect.x, effect.y)}--effect-opacity:${Number.isFinite(intensity) ? intensity : 0.35};"></div>`;
}
