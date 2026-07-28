import { renderCssVariables } from "./style-bridge.mjs";

function css(value) {
  return String(value ?? "").replace(/<\/style/gi, "<\\/style");
}

function renderFontFaces(visualSystem) {
  return (visualSystem.font_assets || []).map((font) => {
    const weight = font.weight || 400;
    const style = font.style || "normal";
    const extension = String(font.file || "").split(".").pop()?.toLowerCase();
    const inferredFormat = extension === "ttf"
      ? "truetype"
      : extension === "otf"
        ? "opentype"
        : extension === "woff"
          ? "woff"
          : "woff2";
    return `      @font-face {
        font-family: "${css(font.family)}";
        src: url("${css(font.file)}") format("${css(font.format || inferredFormat)}");
        font-weight: ${css(weight)};
        font-style: ${css(style)};
        font-display: block;
      }`;
  }).join("\n");
}

export function renderHyperframesStyles({
  canvas,
  background,
  backgroundConfig = {},
  visualSystem = {},
}) {
  const boundFont = visualSystem.font_assets?.[0]?.family
    ? `"${css(visualSystem.font_assets[0].family)}"`
    : "";
  return `
${renderFontFaces(visualSystem)}
      :root {
${renderCssVariables(visualSystem)}
${boundFont ? `        --bd-font-heading: ${boundFont}, sans-serif;
        --bd-font-body: ${boundFont}, sans-serif;` : ""}
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: ${canvas.width}px;
        height: ${canvas.height}px;
        overflow: hidden;
        background: ${css(background)};
      }
      #root {
        position: absolute;
        width: ${canvas.width}px;
        height: ${canvas.height}px;
        overflow: hidden;
        background: var(--bd-bg);
        color: var(--bd-fg);
        font-family: var(--bd-font-body);
      }
      #root::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 98;
        opacity: var(--bd-grain-opacity);
        pointer-events: none;
        background-image:
          repeating-linear-gradient(0deg, rgba(0,0,0,.16) 0, rgba(0,0,0,.16) 1px, transparent 1px, transparent 3px);
        mix-blend-mode: soft-light;
      }
      .clip {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }
      .scene-clip { opacity: 0; }
      .global-bg {
        position: absolute;
        inset: 0;
        overflow: hidden;
        opacity: ${Number.isFinite(Number(backgroundConfig.opacity)) ? Number(backgroundConfig.opacity) : 1};
      }
      .global-bg img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: ${css(backgroundConfig.fit || "cover")};
        transform: scale(${Number.isFinite(Number(backgroundConfig.scale)) ? Number(backgroundConfig.scale) : 1.01});
        filter: saturate(${Number.isFinite(Number(backgroundConfig.saturate)) ? Number(backgroundConfig.saturate) : 0.9})
          contrast(${Number.isFinite(Number(backgroundConfig.contrast)) ? Number(backgroundConfig.contrast) : 1});
      }
      .global-bg-wash {
        position: absolute;
        inset: 0;
        background: ${css(backgroundConfig.overlay_color || "transparent")};
      }
      .full-scene {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        object-fit: cover;
        transform: translate(-50%, -50%) scale(1.012);
        transform-origin: center;
        will-change: transform, opacity;
      }
      .micro-scene {
        position: absolute;
        max-width: none;
        max-height: none;
        object-fit: contain;
        transform-origin: center;
        will-change: transform, opacity;
      }
      .board-stage {
        position: absolute;
        inset: 0;
        pointer-events: none;
        transform-origin: center;
        will-change: transform, opacity;
      }
      .board-clip .scene-emphasis { display: none; }
      .support-layer {
        position: absolute;
        opacity: 0;
        will-change: transform, opacity;
      }
      .scene-emphasis {
        position: absolute;
        inset: 8%;
        z-index: 45;
        border: 3px solid var(--bd-accent);
        border-radius: calc(var(--bd-radius) * 2);
        opacity: 0;
        pointer-events: none;
        transform: scale(.96);
      }
      .caption-layer {
        left: var(--bd-safe-x);
        right: var(--bd-safe-x);
        bottom: var(--bd-safe-y);
        z-index: 80;
        color: var(--bd-fg);
        font: 700 var(--bd-body-size)/1.35 var(--bd-font-body);
        text-align: center;
        text-shadow: 0 2px 10px color-mix(in srgb, var(--bd-bg) 88%, transparent);
      }
      .prop-layer {
        max-width: 360px;
        transform-origin: center;
      }
      .text-card {
        min-height: 112px;
        padding: var(--bd-card-padding);
        overflow: hidden;
        border: var(--bd-border) solid color-mix(in srgb, var(--bd-primary) 38%, transparent);
        border-radius: var(--bd-radius);
        background: var(--bd-surface);
        box-shadow: var(--bd-shadow);
        color: var(--bd-fg);
        font-family: var(--bd-font-body);
        line-height: 1.2;
      }
      .text-card::before {
        content: "";
        position: absolute;
        inset: 10px;
        border: 1px solid color-mix(in srgb, var(--bd-primary) 18%, transparent);
        border-radius: calc(var(--bd-radius) * .65);
        pointer-events: none;
      }
      #root[data-component-skin="paper"] .text-card {
        font-family: var(--bd-font-heading);
      }
      #root[data-component-skin="cinematic"] .text-card {
        background: color-mix(in srgb, var(--bd-bg) 78%, transparent);
        backdrop-filter: blur(10px);
      }
      #root[data-overlay-family="editorial-rail"] .text-card {
        border: 0;
        border-left: 6px solid var(--bd-primary);
        border-radius: 2px;
        box-shadow: none;
      }
      #root[data-overlay-family="editorial-rail"] .text-card::before,
      #root[data-overlay-family="editorial-rail"] .card-corner {
        display: none;
      }
      #root[data-overlay-family="editorial-rail"] .card-title {
        padding: 0 0 6px;
        border-radius: 0;
        background: transparent;
        border-bottom: 2px solid var(--bd-accent);
      }
      #root[data-overlay-family="paper-slip"] .text-card {
        border: 0;
        border-top: 2px solid color-mix(in srgb, var(--bd-primary) 48%, transparent);
        border-radius: 0;
        box-shadow: none;
        background: color-mix(in srgb, var(--bd-surface) 94%, transparent);
      }
      #root[data-overlay-family="paper-slip"] .text-card::before,
      #root[data-overlay-family="paper-slip"] .card-corner {
        display: none;
      }
      #root[data-overlay-family="paper-slip"] .card-title {
        padding: 2px 8px;
        border-radius: 1px;
        background: var(--bd-accent);
        color: var(--bd-surface);
      }
      #root[data-overlay-family="paper-slip"] .card-bar {
        width: 72px;
        right: auto;
        height: 2px;
      }
      /* cut-label: die-cut sheet over two offset backing sheets, so the card is
         the same paper material as the scene art instead of a UI panel.
         drop-shadow follows clip-path, so the backing layers keep the cut corners.
         Backing colors must be literal token vars — color-mix() inside drop-shadow()
         is dropped by the renderer and silently kills the whole filter. */
      #root[data-overlay-family="cut-label"] .text-card {
        --bd-cut: 20px;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        background: var(--bd-surface);
        clip-path: polygon(
          var(--bd-cut) 0,
          calc(100% - var(--bd-cut)) 0,
          100% var(--bd-cut),
          100% calc(100% - var(--bd-cut)),
          calc(100% - var(--bd-cut)) 100%,
          var(--bd-cut) 100%,
          0 calc(100% - var(--bd-cut)),
          0 var(--bd-cut)
        );
        filter:
          drop-shadow(calc(var(--bd-cut) * .42) calc(var(--bd-cut) * .42) 0 var(--bd-secondary))
          drop-shadow(calc(var(--bd-cut) * .34) calc(var(--bd-cut) * .34) 0 var(--bd-primary));
      }
      #root[data-overlay-family="cut-label"] .text-card.is-takeover { --bd-cut: 28px; }
      #root[data-overlay-family="cut-label"] .text-card.is-relay { --bd-cut: 13px; }
      /* Ceremonial cards: rectangular paper under ornate frame (no die-cut chamfer). */
      #root[data-overlay-family="cut-label"] .text-card.is-ceremonial {
        --bd-cut: 0px;
        clip-path: none;
        padding: calc(var(--bd-card-padding) + 36px) calc(var(--bd-card-padding) + 44px);
        filter:
          drop-shadow(10px 10px 0 var(--bd-secondary))
          drop-shadow(8px 8px 0 var(--bd-primary));
      }
      #root[data-overlay-family="cut-label"] .text-card.is-ceremonial.is-takeover {
        padding: calc(var(--bd-card-padding) + 48px) calc(var(--bd-card-padding) + 56px);
      }
      #root[data-overlay-family="cut-label"] .text-card::before,
      #root[data-overlay-family="cut-label"] .card-corner {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .card-title {
        border-radius: 0;
        padding: 5px 14px;
        background: var(--bd-accent);
        color: var(--bd-surface);
        letter-spacing: .12em;
        clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
      }
      #root[data-overlay-family="cut-label"] .pair-key {
        border-radius: 0;
        background: color-mix(in srgb, var(--bd-warning) 30%, var(--bd-surface));
        color: var(--bd-primary);
      }
      #root[data-overlay-family="cut-label"] .card-bar {
        height: 7px;
        border-radius: 0;
        background: var(--bd-accent);
        clip-path: polygon(0 0, 100% 0, calc(100% - 5px) 100%, 5px 100%);
      }
      .card-paper-ornament { display: none; }
      #root[data-overlay-family="cut-label"] .card-paper-ornament {
        position: absolute;
        z-index: 0;
        display: block;
        color: var(--bd-accent);
        opacity: 0;
        pointer-events: none;
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .card-paper-ornament svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
        fill: currentColor;
        stroke: none;
      }
      #root[data-overlay-family="cut-label"] .ornament-primary {
        top: 14px;
        left: 14px;
        width: 58px;
        height: 58px;
      }
      #root[data-overlay-family="cut-label"] .ornament-rail {
        top: 12px;
        right: 12px;
        width: 46px;
        height: 46px;
        border-top: 3px solid var(--bd-accent);
        border-right: 3px solid var(--bd-accent);
        border-radius: 0 10px 0 0;
        box-shadow: inset -10px 10px 0 -8px var(--bd-accent);
        opacity: 0;
      }
      #root[data-overlay-family="cut-label"] .ornament-seal {
        right: 16px;
        bottom: 18px;
        width: 28px;
        height: 28px;
        color: var(--bd-warning);
      }
      #root[data-overlay-family="cut-label"] .text-card.is-takeover .ornament-primary {
        top: 18px;
        left: 20px;
        width: 76px;
        height: 76px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-takeover .ornament-rail {
        top: 18px;
        right: 18px;
        width: 58px;
        height: 58px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-takeover .ornament-seal {
        right: 24px;
        bottom: 24px;
        width: 34px;
        height: 34px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-relay .ornament-primary {
        top: 10px;
        left: 10px;
        width: 40px;
        height: 40px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-relay .ornament-rail {
        top: 10px;
        right: 10px;
        width: 30px;
        height: 30px;
        border-top-width: 2px;
        border-right-width: 2px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-relay .ornament-seal {
        right: 12px;
        bottom: 14px;
        width: 20px;
        height: 20px;
      }
      /* Keep rail ornaments as corner stamps; ceremonial cards use the ornate frame instead. */
      #root[data-overlay-family="cut-label"] .text-card[data-card-motif="troupe"] .ornament-primary {
        width: 72px;
      }
      #root[data-overlay-family="cut-label"] .text-card:not(.quote):not(.closing):not(.is-takeover):not(.is-ceremonial) {
        padding-left: calc(var(--bd-card-padding) + 44px);
      }
      #root[data-overlay-family="cut-label"] .text-card.is-relay:not(.quote):not(.closing):not(.is-takeover):not(.is-ceremonial) {
        padding-left: calc(var(--bd-card-padding) + 28px);
      }
      .card-ceremonial-frame { display: none; }
      #root[data-overlay-family="cut-label"] .card-ceremonial-frame {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: fill;
        pointer-events: none;
        opacity: 0;
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-ceremonial .card-title,
      #root[data-overlay-family="cut-label"] .text-card.is-ceremonial .card-line,
      #root[data-overlay-family="cut-label"] .text-card.is-ceremonial .card-bar {
        z-index: 3;
      }
      .card-title {
        position: relative;
        z-index: 1;
        display: inline-block;
        margin-bottom: 12px;
        padding: 4px 10px;
        border-radius: calc(var(--bd-radius) * .7);
        background: color-mix(in srgb, var(--bd-primary) 16%, transparent);
        color: var(--bd-primary);
        font: 700 var(--bd-label-size)/1.2 var(--bd-font-body);
      }
      .card-line {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: baseline;
        gap: 10px;
        color: var(--bd-fg);
        font: 650 var(--bd-card-size)/1.2 var(--bd-font-heading);
        white-space: nowrap;
      }
      .card-line + .card-line { margin-top: 9px; }
      .card-line .line-text { display: inline-block; }
      .card-line.has-mark .line-text { flex: 1 1 auto; }
      .line-mark {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.35em;
        color: var(--bd-accent);
        font: 700 var(--bd-label-size)/1 var(--bd-font-body);
        letter-spacing: 0;
        transform-origin: center;
      }
      .text-card.is-marked .card-line { padding-left: 0; }
      .card-pair {
        display: flex;
        align-items: baseline;
        gap: var(--bd-gap);
      }
      .pair-key {
        flex: 0 0 auto;
        min-width: 0;
        padding: 2px 10px;
        border-radius: calc(var(--bd-radius) * .7);
        background: color-mix(in srgb, var(--bd-primary) 16%, transparent);
        color: var(--bd-primary);
        text-align: center;
        white-space: nowrap;
      }
      .pair-value { flex: 0 1 auto; white-space: nowrap; }
      .text-card.warning {
        border-color: color-mix(in srgb, var(--bd-warning) 54%, transparent);
      }
      .text-card.warning .card-title { color: var(--bd-warning); }
      .text-card.closing {
        min-height: 148px;
        text-align: center;
        padding-top: calc(var(--bd-card-padding) + 4px);
        padding-bottom: calc(var(--bd-card-padding) + 10px);
      }
      .text-card.closing .card-title {
        display: block;
        width: fit-content;
        margin-left: auto;
        margin-right: auto;
      }
      .text-card.closing .card-line {
        justify-content: center;
        font-size: calc(var(--bd-card-size) * 1.02);
      }
      .text-card.closing .card-bar {
        left: 22%;
        right: 22%;
        margin: 0 auto;
        transform-origin: center;
      }
      /* Quote / source text: centered citation board, not a left rail list */
      .text-card.quote {
        min-height: 156px;
        text-align: center;
        padding-top: calc(var(--bd-card-padding) + 6px);
        padding-bottom: calc(var(--bd-card-padding) + 14px);
      }
      .text-card.quote .card-title {
        display: block;
        width: fit-content;
        margin-left: auto;
        margin-right: auto;
        margin-bottom: 16px;
      }
      .text-card.quote .card-line {
        justify-content: center;
        font-size: var(--bd-subheading-size);
        line-height: 1.35;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }
      .text-card.quote .card-line + .card-line { margin-top: 12px; }
      .text-card.quote .card-bar {
        left: 24%;
        right: 24%;
        height: 3px;
        transform-origin: center;
      }
      /* Takeover: card owns the stage — larger centered board after scene yields */
      .text-card.is-takeover {
        min-height: 280px;
        text-align: center;
        padding: calc(var(--bd-card-padding) + 18px) calc(var(--bd-card-padding) + 28px);
      }
      .text-card.is-takeover .card-title {
        display: block;
        width: fit-content;
        margin-left: auto;
        margin-right: auto;
        margin-bottom: 22px;
        font-size: calc(var(--bd-card-size) * 1.08);
        padding: 7px 18px;
      }
      .text-card.is-takeover .card-line {
        justify-content: center;
        font-size: calc(var(--bd-title-size) * 0.78);
        line-height: 1.32;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }
      .text-card.is-takeover .card-line + .card-line { margin-top: 18px; }
      .text-card.is-takeover .card-bar {
        left: 18%;
        right: 18%;
        height: 5px;
        margin: 0 auto;
        transform-origin: center;
      }
      .text-card.is-relay {
        min-height: 96px;
      }
      .text-card.principle {
        text-align: left;
      }
      .text-card.contrast {
        display: grid;
        gap: calc(var(--bd-gap) * .6);
      }
      .text-card.evidence .card-title,
      .text-card.warning .card-title {
        letter-spacing: .08em;
      }
      /* Start hidden so shell→typography handoff is visible (timeline owns opacity). */
      .text-card .card-title,
      .text-card .card-line {
        opacity: 0;
      }
      .card-bar {
        position: absolute;
        left: var(--bd-card-padding);
        right: var(--bd-card-padding);
        bottom: 17px;
        height: 4px;
        border-radius: 999px;
        background: var(--bd-accent);
        transform-origin: left center;
      }
      .card-corner {
        position: absolute;
        width: 14px;
        height: 14px;
        border-color: color-mix(in srgb, var(--bd-primary) 46%, transparent);
        pointer-events: none;
      }
      .card-corner.c1 { top: 11px; left: 11px; border-top: 1px solid; border-left: 1px solid; }
      .card-corner.c2 { top: 11px; right: 11px; border-top: 1px solid; border-right: 1px solid; }
      .card-corner.c3 { bottom: 11px; left: 11px; border-bottom: 1px solid; border-left: 1px solid; }
      .card-corner.c4 { right: 11px; bottom: 11px; border-right: 1px solid; border-bottom: 1px solid; }
      .effect-layer.glow {
        width: 360px;
        height: 360px;
        border-radius: 50%;
        background: radial-gradient(circle, color-mix(in srgb, var(--bd-accent) 38%, transparent), transparent 68%);
      }
      .effect-layer.mist {
        width: 620px;
        height: 180px;
        background: radial-gradient(ellipse, color-mix(in srgb, var(--bd-muted) 34%, transparent), transparent 72%);
      }
      .effect-layer.pulse {
        width: 220px;
        height: 220px;
        border: 4px solid color-mix(in srgb, var(--bd-primary) 52%, transparent);
        border-radius: 50%;
      }
      .effect-layer.highlight {
        width: 320px;
        height: 150px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--bd-accent) 36%, transparent);
      }
      .effect-layer.question_mark {
        display: grid;
        width: 180px;
        height: 180px;
        place-items: center;
        border-radius: 50%;
        color: var(--bd-primary);
        font: 800 138px/1 var(--bd-font-body);
      }
      .effect-layer.question_mark::before { content: attr(data-effect-symbol); }
      .effect-layer.question_mark:not([data-effect-symbol])::before { content: "?"; }`;
}
