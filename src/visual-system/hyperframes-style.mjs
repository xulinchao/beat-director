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

function renderPaperCutLocalFontFaces() {
  return `      @font-face {
        font-family: "BD Paper Sans";
        src: local("Microsoft YaHei"), local("Microsoft YaHei UI"), local("PingFang SC");
        font-weight: 100 900;
        font-style: normal;
        font-display: block;
      }
      @font-face {
        font-family: "BD Paper Serif";
        src: local("SimSun"), local("Songti SC"), local("STSong");
        font-weight: 100 900;
        font-style: normal;
        font-display: block;
      }`;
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
${renderPaperCutLocalFontFaces()}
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
        width: 101.2%;
        height: 101.2%;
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
      .kinetic-text {
        z-index: 56;
        max-width: min(78vw, 1120px);
        color: var(--bd-fg);
        font-family: var(--bd-font-heading);
        font-weight: 800;
        line-height: .98;
        letter-spacing: .04em;
        text-align: center;
        text-shadow: 0 2px 0 var(--bd-surface), 0 8px 20px color-mix(in srgb, var(--bd-bg) 46%, transparent);
        transform-origin: center;
      }
      .kinetic-text.text-role-emphasis {
        font-size: clamp(42px, 7vw, 112px);
      }
      .kinetic-text.text-role-hero {
        font-size: clamp(68px, 12vw, 184px);
        letter-spacing: .08em;
      }
      .prop-layer {
        max-width: none;
        max-height: 72%;
        object-fit: contain;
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
      .text-card .card-line,
      .text-card .line-text {
        min-width: 0;
        max-width: 100%;
        white-space: normal;
        overflow-wrap: anywhere;
        word-break: break-all;
      }
      /* The paper-slip skin keeps the authored card body but intentionally
         drops cut-label-only ornaments. Decorative nodes must never become
         unbounded inline SVGs when a theme does not style their container. */
      #root[data-overlay-family="paper-slip"] .text-card svg[data-card-decoration],
      #root[data-overlay-family="paper-slip"] .text-card i[data-card-decoration],
      #root[data-overlay-family="paper-slip"] .text-card span[data-card-decoration] {
        display: none !important;
      }
      .text-card::before {
        content: "";
        position: absolute;
        inset: 10px;
        border: 1px solid color-mix(in srgb, var(--bd-primary) 18%, transparent);
        border-radius: calc(var(--bd-radius) * .65);
        pointer-events: none;
      }
      /* Card recipes may emit semantic SVG ornaments even when the selected
         overlay family does not provide a bespoke skin. Keep decorations out
         of normal flow so every theme gets bounded, measurable card geometry. */
      .pc-quote-corner {
        position: absolute;
        z-index: 2;
        width: 28px;
        height: 28px;
        fill: var(--bd-primary);
        transform-origin: center;
      }
      .pc-quote-corner.tl { top: 6px; left: 6px; }
      .pc-quote-corner.tr { top: 6px; right: 6px; transform: rotate(90deg); }
      .pc-quote-corner.br { right: 6px; bottom: 6px; transform: rotate(180deg); }
      .pc-quote-corner.bl { bottom: 6px; left: 6px; transform: rotate(270deg); }
      .pc-quote-mark,
      .pc-closing-star {
        position: relative;
        z-index: 2;
        display: block;
        margin-left: auto;
        margin-right: auto;
        fill: var(--bd-primary);
        transform-origin: center;
      }
      .pc-quote-mark {
        width: 48px;
        height: 40px;
      }
      .pc-quote-mark.bottom {
        margin-top: 2px;
        transform: rotate(180deg);
      }
      .pc-closing-star {
        width: 28px;
        height: 28px;
        margin-top: 17px;
        margin-bottom: 13px;
      }
      .pc-quote-copy,
      .pc-closing-copy {
        position: relative;
        z-index: 2;
      }
      .pc-closing-rule {
        display: block;
        height: 2px;
        margin-left: auto;
        margin-right: auto;
        background: var(--bd-primary);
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
      #root[data-overlay-family="cut-label"] .text-card:not(.quote):not(.closing):not(.concept):not(.definition):not(.list):not(.contrast):not(.evidence):not(.warning):not(.is-takeover):not(.is-ceremonial) {
        padding-left: calc(var(--bd-card-padding) + 44px);
      }
      #root[data-overlay-family="cut-label"] .text-card.is-relay:not(.quote):not(.closing):not(.concept):not(.definition):not(.list):not(.contrast):not(.evidence):not(.warning):not(.is-takeover):not(.is-ceremonial) {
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
      .card-cutpaper-frame { display: none; }
      #root[data-overlay-family="cut-label"] .card-cutpaper-frame {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: block;
        overflow: hidden;
        color: var(--bd-accent);
        pointer-events: none;
      }
      #root[data-overlay-family="cut-label"] .card-ceremonial-frame {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .text-card {
        padding-top: calc(var(--bd-card-padding) + 28px);
      }
      #root[data-overlay-family="cut-label"] .text-card .card-title,
      #root[data-overlay-family="cut-label"] .text-card .card-line {
        z-index: 3;
      }
      #root[data-overlay-family="cut-label"] .text-card .card-paper-ornament {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-border {
        position: absolute;
        inset: 10px;
        border: 3px solid currentColor;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-corner {
        position: absolute;
        top: 10px;
        left: 10px;
        width: 38px;
        height: 38px;
        border-top: 7px solid currentColor;
        border-left: 7px solid currentColor;
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-corner::before {
        content: "";
        position: absolute;
        top: 6px;
        left: 6px;
        width: 18px;
        height: 18px;
        border-top: 5px solid currentColor;
        border-left: 5px solid currentColor;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-corner::after {
        content: "";
        position: absolute;
        top: -7px;
        left: 27px;
        width: 18px;
        height: 14px;
        border-top: 5px solid currentColor;
        border-radius: 50%;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-corner.corner-tr {
        right: 10px;
        left: auto;
        transform: rotate(90deg);
      }
      #root[data-overlay-family="cut-label"] .cutpaper-corner.corner-br {
        right: 10px;
        bottom: 10px;
        top: auto;
        left: auto;
        transform: rotate(180deg);
      }
      #root[data-overlay-family="cut-label"] .cutpaper-corner.corner-bl {
        bottom: 10px;
        top: auto;
        transform: rotate(270deg);
      }
      #root[data-overlay-family="cut-label"] .cutpaper-header {
        position: absolute;
        top: 14px;
        right: 60px;
        left: var(--cutpaper-header-left, 60px);
        display: grid;
        grid-template-columns: minmax(24px, 1fr) 72px minmax(24px, 1fr);
        align-items: center;
        height: 30px;
        color: currentColor;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-line {
        position: relative;
        display: block;
        height: 28px;
        opacity: 1;
        will-change: transform;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-stroke {
        position: absolute;
        top: 13px;
        height: 3px;
        background: currentColor;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-line-left .cutpaper-stroke {
        right: 0;
        left: 25px;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-line-right .cutpaper-stroke {
        right: 25px;
        left: 0;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-curl {
        position: absolute;
        top: 0;
        width: 32px;
        height: 28px;
        overflow: visible;
        fill: none;
        stroke: currentColor;
        stroke-width: 3;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-line-left .cutpaper-curl {
        left: 0;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-line-right .cutpaper-curl {
        right: 0;
        transform: scaleX(-1);
      }
      #root[data-overlay-family="cut-label"] .cutpaper-medallion {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 11px;
        height: 30px;
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-diamond {
        display: block;
        flex: 0 0 auto;
        box-sizing: border-box;
        background: currentColor;
        transform: rotate(45deg);
      }
      #root[data-overlay-family="cut-label"] .cutpaper-diamond.diamond-small {
        width: 10px;
        height: 10px;
      }
      #root[data-overlay-family="cut-label"] .cutpaper-diamond.diamond-main {
        width: 19px;
        height: 19px;
        border: 3px double currentColor;
        background: var(--bd-surface);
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
      .text-card.is-number-recipe {
        min-height: 232px;
      }
      .bd-number-shell {
        position: relative;
        z-index: 2;
        display: flex;
        min-height: 172px;
        flex-direction: column;
        justify-content: center;
      }
      .bd-number-label {
        width: fit-content;
        margin-bottom: 8px;
      }
      .bd-number-row {
        display: flex;
        align-items: baseline;
        gap: 12px;
        white-space: nowrap;
      }
      .bd-number-value {
        display: inline-block;
        color: var(--bd-accent-primary);
        font: 800 var(--bd-display-size)/.92 var(--bd-font-heading);
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.045em;
        transform-origin: left bottom;
      }
      .bd-number-unit {
        display: inline-block;
        color: var(--bd-ink-muted);
        font: 650 var(--bd-body-size)/1 var(--bd-font-body);
      }
      .bd-number-progress {
        position: relative;
        width: 100%;
        height: 10px;
        margin-top: 18px;
        overflow: hidden;
        border-radius: 999px;
        background: var(--bd-accent-soft);
      }
      .bd-number-progress-fill {
        position: absolute;
        inset: 0;
        display: block;
        background: var(--bd-accent-primary);
        transform-origin: left center;
      }
      .bd-number-copy {
        margin-top: 18px;
      }
      .text-card .bd-number-explanation {
        color: var(--bd-ink-muted);
        font-family: var(--bd-font-body);
        font-size: var(--bd-body-size);
        font-weight: 550;
      }
      .text-card.is-number-recipe .card-bar { display: none; }
      .text-card.is-list-sequence .card-line {
        transform-origin: left center;
      }
      .text-card.is-contrast-sequence .bd-contrast-grid {
        position: relative;
        z-index: 2;
        display: flex;
        gap: 14px;
      }
      .text-card.is-contrast-sequence .bd-contrast-grid.is-left-right {
        flex-direction: row;
      }
      .text-card.is-contrast-sequence .bd-contrast-grid.is-top-bottom {
        flex-direction: column;
      }
      .text-card.is-contrast-sequence .pc-contrast-panel {
        position: relative;
        overflow: hidden;
        border: 1px solid var(--bd-border-role);
        background: var(--bd-surface-muted);
        color: var(--bd-ink);
        transform-origin: center;
      }
      .text-card.is-contrast-sequence .bd-contrast-accent {
        position: absolute;
        display: block;
        background: var(--bd-accent-primary);
      }
      .text-card.is-contrast-sequence .bd-contrast-grid.is-left-right .bd-contrast-accent {
        inset: 0 auto 0 0;
        width: 7px;
      }
      .text-card.is-contrast-sequence .bd-contrast-grid.is-top-bottom .bd-contrast-accent {
        inset: 0 0 auto 0;
        height: 7px;
      }
      .text-card.is-contrast-sequence .bd-contrast-divider {
        display: block;
        flex: 0 0 auto;
        align-self: stretch;
        background: var(--bd-border-role);
      }
      .text-card.is-contrast-sequence .bd-contrast-grid.is-left-right .bd-contrast-divider {
        width: 2px;
      }
      .text-card.is-contrast-sequence .bd-contrast-grid.is-top-bottom .bd-contrast-divider {
        height: 2px;
      }
      .text-card.is-contrast-sequence .bd-contrast-conclusion {
        display: block;
        width: fit-content;
        margin: 16px auto 0;
        background: var(--bd-accent-soft);
        color: var(--bd-accent-primary);
        text-align: center;
      }
      .text-card.is-semantic-recipe {
        min-height: 230px;
      }
      .text-card.is-semantic-recipe .card-bar { display: none; }
      .bd-semantic-shell {
        position: relative;
        z-index: 2;
        display: flex;
        min-height: 170px;
        flex-direction: column;
        justify-content: center;
        gap: 14px;
      }
      .bd-semantic-item {
        position: relative;
        display: flex;
        min-height: 46px;
        align-items: center;
        justify-content: center;
        padding: 9px 14px;
        border: 1px solid var(--bd-border-role);
        border-radius: calc(var(--bd-radius) * .72);
        background: var(--bd-surface-muted);
        color: var(--bd-ink);
        font-size: calc(var(--bd-body-size) * .9);
        text-align: center;
        transform-origin: center;
      }
      .bd-semantic-title,
      .bd-semantic-center,
      .bd-hierarchy-root {
        width: fit-content;
        margin: 0 auto;
        color: var(--bd-accent-primary);
      }
      .bd-semantic-connector {
        position: relative;
        display: block;
        flex: 0 0 auto;
        background: var(--bd-border-role);
        transform-origin: left center;
      }
      .bd-semantic-connector.is-path,
      .bd-semantic-connector.is-trigger {
        width: 28px;
        height: 2px;
      }
      .bd-semantic-connector.is-path::after,
      .bd-semantic-connector.is-trigger::after {
        position: absolute;
        top: -4px;
        right: -1px;
        width: 8px;
        height: 8px;
        border-top: 2px solid var(--bd-accent-primary);
        border-right: 2px solid var(--bd-accent-primary);
        content: "";
        transform: rotate(45deg);
      }
      .bd-process-track,
      .bd-causal-grid,
      .bd-turn-stage {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .bd-process-node { flex: 1 1 0; min-width: 0; }
      .bd-cause-node,
      .bd-result-stack { flex: 1 1 0; }
      .bd-result-stack { display: grid; gap: 8px; }
      .bd-source-cloud,
      .bd-branch-grid,
      .bd-hierarchy-children,
      .bd-filter-inputs {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .bd-filter-inputs { grid-template-columns: 1fr; }
      .bd-converge-center .is-converge,
      .bd-diverge-branches .is-diverge,
      .bd-hierarchy-expand .is-hierarchy {
        width: 2px;
        height: 20px;
        margin: 0 auto;
        transform-origin: center top;
      }
      .bd-converge-center .bd-semantic-center,
      .bd-filter-output {
        border-color: var(--bd-accent-primary);
        background: var(--bd-accent-soft);
        color: var(--bd-accent-primary);
      }
      .bd-filter-pass {
        display: grid;
        grid-template-columns: 1fr 54px 1fr;
        align-items: center;
      }
      .bd-filter-pass .bd-semantic-title { grid-column: 1 / -1; }
      .bd-filter-gate {
        position: relative;
        width: 46px;
        height: 70px;
        margin: 0 auto;
        overflow: hidden;
      }
      .bd-filter-gate::before,
      .bd-filter-gate::after {
        position: absolute;
        top: 0;
        width: 34px;
        height: 54px;
        border-bottom: 3px solid var(--bd-accent-primary);
        content: "";
      }
      .bd-filter-gate::before { left: -8px; border-right: 3px solid var(--bd-accent-primary); transform: skewY(40deg); }
      .bd-filter-gate::after { right: -8px; border-left: 3px solid var(--bd-accent-primary); transform: skewY(-40deg); }
      .bd-filter-output { align-self: center; }
      .bd-hierarchy-child::before {
        width: 7px;
        height: 7px;
        margin-right: 8px;
        border-radius: 50%;
        background: var(--bd-accent-primary);
        content: "";
      }
      .bd-turn-stage { min-height: 118px; }
      .bd-turn-before,
      .bd-turn-after { flex: 1 1 0; }
      .bd-turn-hinge {
        display: grid;
        width: 42px;
        height: 42px;
        flex: 0 0 42px;
        place-items: center;
        border: 1px solid var(--bd-border-role);
        border-radius: 50%;
        color: var(--bd-accent-primary);
        font-style: normal;
        font-size: 24px;
      }
      .bd-quote-emphasis,
      .bd-question-hold { text-align: center; }
      .bd-quote-segments { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
      .bd-quote-segment {
        border: 0;
        background: transparent;
        font-family: var(--bd-font-heading);
        font-size: var(--bd-subheading-size);
        font-weight: 750;
      }
      .bd-quote-emphasis-line {
        display: block;
        width: 54%;
        height: 4px;
        margin: 4px auto 0;
        background: var(--bd-accent-primary);
        transform-origin: center;
      }
      .bd-question-aperture {
        position: absolute;
        inset: 50% auto auto 50%;
        width: 132px;
        height: 132px;
        border: 2px solid var(--bd-accent-primary);
        border-radius: 50%;
        opacity: .24;
        transform: translate(-50%, -50%);
      }
      .bd-question-line {
        z-index: 1;
        border: 0;
        background: transparent;
        color: var(--bd-ink);
        font-family: var(--bd-font-heading);
        font-size: var(--bd-subheading-size);
        font-weight: 760;
      }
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
        display: block;
      }
      /* Card types own different frame structures. They share palette and paper
         material, not the old title-chip/body/underline skeleton. */
      .text-card.concept .card-bar,
      .text-card.definition .card-bar,
      .text-card.list .card-bar,
      .text-card.contrast .card-bar,
      .text-card.quote .card-bar,
      .text-card.closing .card-bar,
      .text-card.evidence .card-bar,
      .text-card.warning .card-bar {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept:not(.is-takeover):not(.is-ceremonial) {
        --cutpaper-header-left: 112px;
        --bd-cut: 12px;
        min-height: 180px;
        padding: 58px 34px 30px 118px;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept .card-title {
        position: absolute;
        inset: 0 auto 0 0;
        display: flex;
        width: 82px;
        margin: 0;
        padding: 16px 0;
        align-items: center;
        justify-content: center;
        background: var(--bd-primary);
        color: var(--bd-surface);
        clip-path: none;
        letter-spacing: .16em;
        writing-mode: vertical-rl;
        text-orientation: upright;
      }
      .text-card.concept .card-line {
        justify-content: flex-start;
        font-weight: 780;
        line-height: 1.32;
        letter-spacing: .025em;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept .card-paper-ornament {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept::after {
        content: "";
        position: absolute;
        right: 20px;
        bottom: 20px;
        width: 16px;
        height: 16px;
        background: var(--bd-accent);
        transform: rotate(45deg);
      }
      #root[data-overlay-family="cut-label"] .text-card.definition:not(.is-takeover):not(.is-ceremonial) {
        --bd-cut: 0px;
        min-height: 152px;
        padding: 88px 34px 30px;
        clip-path: none;
        border: 3px solid var(--bd-primary);
        filter: drop-shadow(9px 9px 0 var(--bd-secondary));
      }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-title {
        position: absolute;
        top: 52px;
        left: 30px;
        margin: 0;
        padding: 0 0 7px;
        border-bottom: 4px solid var(--bd-accent);
        background: transparent;
        color: var(--bd-primary);
        clip-path: none;
        letter-spacing: .2em;
      }
      .text-card.definition .card-line {
        font-weight: 730;
        letter-spacing: .015em;
      }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-paper-ornament {
        display: none;
      }
      .text-card.list .card-line {
        align-items: center;
        min-height: 42px;
        padding: 8px 14px;
        border: 2px solid color-mix(in srgb, var(--bd-primary) 24%, transparent);
        background: color-mix(in srgb, var(--bd-primary) 9%, var(--bd-surface));
      }
      .text-card.list .card-line + .card-line {
        margin-top: 7px;
      }
      .text-card.list .card-line[data-card-line-index="1"] {
        margin-left: 12px;
      }
      .text-card.list .card-line[data-card-line-index="2"] {
        margin-left: 24px;
      }
      #root[data-overlay-family="cut-label"] .text-card.list:not(.is-takeover):not(.is-ceremonial) {
        --cutpaper-header-left: 120px;
        --bd-cut: 0px;
        min-height: 240px;
        padding: 56px 48px 28px 128px;
        clip-path: none;
        border: 3px solid var(--bd-primary);
        filter: drop-shadow(10px 10px 0 var(--bd-accent));
      }
      #root[data-overlay-family="cut-label"] .text-card.list .card-title {
        position: absolute;
        inset: 0 auto 0 0;
        display: flex;
        width: 90px;
        margin: 0;
        padding: 18px 0;
        align-items: center;
        justify-content: center;
        background: var(--bd-accent);
        color: var(--bd-surface);
        clip-path: none;
        letter-spacing: .16em;
        writing-mode: vertical-rl;
        text-orientation: upright;
      }
      #root[data-overlay-family="cut-label"] .text-card.list .card-paper-ornament {
        display: none;
      }
      .text-card.contrast .card-title {
        display: block;
        width: fit-content;
        margin-left: auto;
        margin-right: auto;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast .card-title {
        padding: 0 0 10px;
        border-bottom: 3px solid var(--bd-primary);
        background: transparent;
        color: var(--bd-primary);
        clip-path: none;
        letter-spacing: .24em;
      }
      .text-card.contrast .card-line {
        justify-content: center;
        min-height: 48px;
        padding: 10px 18px;
        border: 2px solid color-mix(in srgb, var(--bd-primary) 34%, transparent);
        background: color-mix(in srgb, var(--bd-primary) 9%, var(--bd-surface));
        text-align: center;
      }
      .text-card.contrast .card-line + .card-line {
        margin-top: 10px;
      }
      .text-card.contrast .card-line.is-first {
        border-color: var(--bd-primary);
        background: var(--bd-primary);
        color: var(--bd-surface);
      }
      .text-card.contrast .card-line.is-last {
        border-color: var(--bd-accent);
        background: var(--bd-accent);
        color: var(--bd-surface);
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast:not(.is-takeover):not(.is-ceremonial) {
        --bd-cut: 0px;
        padding: 58px 30px 30px;
        clip-path: none;
        border: 3px solid var(--bd-primary);
        filter: drop-shadow(10px 10px 0 var(--bd-secondary));
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast .card-paper-ornament {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote .card-title {
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--bd-accent);
        clip-path: none;
        letter-spacing: .26em;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote::after {
        content: "“";
        position: absolute;
        z-index: 0;
        top: 4px;
        left: 22px;
        color: var(--bd-accent);
        font: 900 104px/1 var(--bd-font-heading);
        opacity: .18;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing {
        min-height: 210px;
        padding: 66px 54px 46px;
        text-align: left;
        background: var(--bd-surface);
      }
      #root[data-overlay-family="cut-label"] .text-card.closing .card-title {
        display: block;
        width: auto;
        margin: 0 0 12px;
        padding: 0;
        background: transparent;
        color: var(--bd-accent);
        clip-path: none;
        font-size: calc(var(--bd-card-size) * 1.28);
        letter-spacing: .08em;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing .card-line {
        justify-content: flex-start;
        color: var(--bd-primary);
        font-size: calc(var(--bd-card-size) * 1.08);
        letter-spacing: .04em;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing::after {
        content: "";
        position: absolute;
        right: 34px;
        bottom: 30px;
        width: 46px;
        height: 46px;
        border: 7px double var(--bd-accent);
        border-radius: 50%;
        opacity: .82;
      }
      #root[data-overlay-family="cut-label"] .text-card.evidence .card-title {
        display: block;
        margin: 0 calc(var(--bd-card-padding) * -1) 20px;
        padding: 12px var(--bd-card-padding);
        background: var(--bd-secondary);
        color: var(--bd-primary);
        clip-path: none;
      }
      #root[data-overlay-family="cut-label"] .text-card.warning {
        background: var(--bd-warning);
        color: var(--bd-surface);
        filter: drop-shadow(10px 10px 0 var(--bd-primary));
      }
      #root[data-overlay-family="cut-label"] .text-card.warning .card-title {
        padding: 0;
        background: transparent;
        color: var(--bd-surface);
        clip-path: none;
        font-size: var(--bd-subheading-size);
      }
      #root[data-overlay-family="cut-label"] .text-card.warning .card-line {
        color: var(--bd-surface);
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
      /* Cut-label keeps its authored structures, but its color roles must come
         from the same theme contract as image prompts and other skins. */
      #root[data-overlay-family="cut-label"] .text-card {
        --pc-primary: var(--bd-accent-primary);
        --pc-primary-foreground: var(--bd-surface-role);
        --pc-background: var(--bd-canvas);
        --pc-foreground: var(--bd-ink);
        --pc-card: var(--bd-surface-role);
        --pc-muted: var(--bd-surface-muted);
        --pc-muted-foreground: var(--bd-ink-muted);
        --pc-border: var(--bd-border-role);
        --pc-deep: var(--bd-structure);
        --pc-deep-foreground: var(--bd-surface-role);
        --pc-gold: var(--bd-support);
        --pc-ink-soft: var(--bd-ink-muted);
        min-height: 0;
        padding: 0 !important;
        overflow: hidden;
        border: 1px solid var(--pc-border) !important;
        border-radius: 0;
        background: var(--pc-card) !important;
        box-shadow: 0 5px 14px rgba(43, 38, 32, .10) !important;
        clip-path: none !important;
        filter: none !important;
        color: var(--pc-foreground);
        font-family: "BD Paper Sans", var(--bd-font-body);
        line-height: 1.5;
      }
      #root[data-overlay-family="cut-label"] .text-card::before,
      #root[data-overlay-family="cut-label"] .text-card::after,
      #root[data-overlay-family="cut-label"] .text-card .card-corner,
      #root[data-overlay-family="cut-label"] .text-card .card-paper-ornament,
      #root[data-overlay-family="cut-label"] .text-card .card-ceremonial-frame,
      #root[data-overlay-family="cut-label"] .text-card .card-bar {
        display: none;
      }
      #root[data-overlay-family="cut-label"] .text-card .card-title,
      #root[data-overlay-family="cut-label"] .text-card .card-line {
        position: relative;
        z-index: 2;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        clip-path: none;
        color: inherit;
        white-space: normal;
        word-break: keep-all;
      }
      #root[data-overlay-family="cut-label"] .text-card .card-title {
        font-family: "BD Paper Serif", var(--bd-font-heading);
      }
      #root[data-overlay-family="cut-label"] .text-card .card-line {
        display: flex;
        font-family: "BD Paper Sans", var(--bd-font-body);
      }
      #root[data-overlay-family="cut-label"] .pc-visually-hidden,
      #root[data-overlay-family="cut-label"] .pc-list-heading {
        display: none !important;
      }

      /* 壹 · 概念：左侧竖题签 + 右侧纸面说明。 */
      #root[data-overlay-family="cut-label"] .text-card.concept {
        display: flex;
        min-height: 210px;
      }
      #root[data-overlay-family="cut-label"] .pc-concept-strip {
        position: relative;
        z-index: 2;
        display: flex;
        flex: 0 0 104px;
        min-height: 210px;
        padding: 26px 18px 22px;
        align-items: center;
        justify-content: space-between;
        background: var(--pc-primary);
        color: var(--pc-primary-foreground);
        writing-mode: vertical-rl;
        text-orientation: upright;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept .pc-concept-strip .card-title {
        position: relative;
        inset: auto;
        display: block;
        width: auto;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        clip-path: none;
        font-size: 28px;
        font-weight: 700;
        letter-spacing: .15em;
      }
      #root[data-overlay-family="cut-label"] .pc-concept-index {
        font-size: 13px;
        letter-spacing: .28em;
        opacity: .78;
      }
      #root[data-overlay-family="cut-label"] .pc-concept-copy {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        justify-content: center;
        gap: 17px;
        padding: 38px 40px;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept .card-line {
        color: var(--pc-foreground);
        font-size: 29px;
        font-weight: 560;
        line-height: 1.65;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept .card-line + .card-line {
        color: var(--pc-muted-foreground);
        font-size: 21px;
        font-weight: 400;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept.density-compact {
        min-height: 168px;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept.density-compact .pc-concept-strip {
        flex-basis: 88px;
        min-height: 168px;
        padding: 20px 15px 18px;
      }
      #root[data-overlay-family="cut-label"] .text-card.concept.density-compact .pc-concept-copy {
        gap: 10px;
        padding: 26px 30px;
      }

      /* 贰 · 定义：字典式双线框 + 四枚回纹角。 */
      #root[data-overlay-family="cut-label"] .text-card.definition {
        min-height: 196px;
        padding: 38px 42px !important;
        border: 0 !important;
        text-align: center;
      }
      #root[data-overlay-family="cut-label"] .pc-definition-outer,
      #root[data-overlay-family="cut-label"] .pc-definition-inner {
        position: absolute;
        z-index: 1;
        pointer-events: none;
      }
      #root[data-overlay-family="cut-label"] .pc-definition-outer {
        inset: 0;
        border: 2px solid var(--pc-primary);
      }
      #root[data-overlay-family="cut-label"] .pc-definition-inner {
        inset: 6px;
        border: 1px solid var(--pc-border);
      }
      #root[data-overlay-family="cut-label"] .pc-definition-corner {
        position: absolute;
        z-index: 2;
        width: 22px;
        height: 22px;
        fill: var(--pc-primary);
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .pc-definition-corner.tl { top: 8px; left: 8px; }
      #root[data-overlay-family="cut-label"] .pc-definition-corner.tr { top: 8px; right: 8px; transform: rotate(90deg); }
      #root[data-overlay-family="cut-label"] .pc-definition-corner.br { right: 8px; bottom: 8px; transform: rotate(180deg); }
      #root[data-overlay-family="cut-label"] .pc-definition-corner.bl { bottom: 8px; left: 8px; transform: rotate(270deg); }
      #root[data-overlay-family="cut-label"] .pc-definition-copy {
        position: relative;
        z-index: 2;
      }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-title {
        position: relative;
        top: auto;
        left: auto;
        display: block;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--pc-primary);
        clip-path: none;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: .32em;
      }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-line {
        justify-content: center;
        margin-top: 10px;
        color: var(--pc-foreground);
        font-size: 15px;
        font-weight: 400;
        line-height: 1.55;
      }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-line.is-first {
        margin-top: 9px;
        font-family: "BD Paper Serif", var(--bd-font-heading);
        font-size: 25px;
        font-weight: 700;
      }
      #root[data-overlay-family="cut-label"] .text-card.definition.density-compact {
        min-height: 150px;
        padding: 27px 34px !important;
      }

      /* 叁 · 引用：礼仪双线框 + 四角折纸 + 上下引号。 */
      #root[data-overlay-family="cut-label"] .text-card.quote {
        min-height: 238px;
        padding: 28px 42px 25px !important;
        border: 1px solid var(--pc-border) !important;
        text-align: center;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote::before {
        display: block;
        inset: 4px;
        border: 1px solid color-mix(in srgb, var(--pc-border) 54%, transparent);
      }
      #root[data-overlay-family="cut-label"] .pc-quote-corner {
        position: absolute;
        z-index: 2;
        width: 28px;
        height: 28px;
        fill: var(--pc-primary);
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .pc-quote-corner.tl { top: 6px; left: 6px; }
      #root[data-overlay-family="cut-label"] .pc-quote-corner.tr { top: 6px; right: 6px; transform: rotate(90deg); }
      #root[data-overlay-family="cut-label"] .pc-quote-corner.br { right: 6px; bottom: 6px; transform: rotate(180deg); }
      #root[data-overlay-family="cut-label"] .pc-quote-corner.bl { bottom: 6px; left: 6px; transform: rotate(270deg); }
      #root[data-overlay-family="cut-label"] .pc-quote-mark {
        position: relative;
        z-index: 2;
        display: block;
        width: 48px;
        height: 40px;
        margin: 0 auto;
        fill: var(--pc-primary);
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .pc-quote-mark.bottom {
        margin-top: 2px;
        transform: rotate(180deg);
      }
      #root[data-overlay-family="cut-label"] .pc-quote-copy {
        position: relative;
        z-index: 2;
        margin: 2px auto 10px;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote .card-line {
        justify-content: center;
        color: var(--pc-foreground);
        font-family: "BD Paper Serif", var(--bd-font-heading);
        font-size: 32px;
        font-weight: 500;
        line-height: 1.55;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote .pc-quote-attribution {
        display: block;
        width: 100%;
        margin: 0 auto;
        color: var(--pc-muted-foreground);
        font-family: "BD Paper Sans", var(--bd-font-body);
        font-size: 17px;
        font-weight: 400;
        letter-spacing: .06em;
        text-align: center;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote.density-compact {
        min-height: 0;
        padding: 20px 34px 18px !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote.density-compact .pc-quote-mark {
        width: 36px;
        height: 28px;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote.density-compact .pc-quote-copy {
        margin: 0 auto 5px;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote.density-compact .card-line {
        font-size: 30px;
        line-height: 1.42;
      }

      /* 肆 · 对比：深蓝与朱红的双面板。 */
      #root[data-overlay-family="cut-label"] .text-card.contrast {
        border: 0 !important;
        background: transparent !important;
        box-shadow: 0 5px 14px rgba(43, 38, 32, .12) !important;
        filter: none !important;
      }
      #root[data-overlay-family="cut-label"] .pc-contrast-grid {
        display: flex;
        min-height: 190px;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast .pc-contrast-panel {
        display: flex;
        flex: 1 1 50%;
        min-width: 0;
        min-height: 190px;
        padding: 28px 28px;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        gap: 17px;
        color: var(--pc-deep-foreground);
        font-size: 30px;
        font-weight: 650;
        line-height: 1.35;
        text-align: left;
      }
      #root[data-overlay-family="cut-label"] .pc-contrast-panel.left { background: var(--pc-deep); }
      #root[data-overlay-family="cut-label"] .pc-contrast-panel.right { background: var(--pc-primary); }
      #root[data-overlay-family="cut-label"] .pc-contrast-index {
        font-size: 17px;
        font-weight: 400;
        opacity: .76;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.density-compact {
        overflow: visible;
        box-shadow: none !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.density-compact .pc-contrast-grid {
        min-height: 0;
        flex-direction: column;
        gap: 14px;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.density-compact .pc-contrast-panel {
        flex: 0 0 auto;
        min-height: 82px;
        padding: 14px 24px;
        flex-direction: row;
        align-items: center;
        justify-content: flex-start;
        gap: 18px;
        font-size: 29px;
        line-height: 1.2;
        box-shadow: 0 7px 16px rgba(43, 38, 32, .18);
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.density-compact .pc-contrast-index {
        flex: 0 0 auto;
        font-size: 15px;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence {
        padding: 0 0 18px !important;
        background: var(--pc-background) !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence .pc-contrast-grid {
        gap: 12px;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence[data-contrast-layout="left-right"] .pc-contrast-grid {
        min-height: 190px;
        flex-direction: row;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence[data-contrast-layout="top-bottom"] .pc-contrast-grid {
        min-height: 0;
        flex-direction: column;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence .pc-contrast-panel,
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence .pc-contrast-panel.left,
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence .pc-contrast-panel.right {
        min-height: 116px;
        padding: 24px 28px 24px 34px;
        border: 1px solid var(--pc-border);
        background: var(--pc-muted);
        color: var(--pc-foreground);
        box-shadow: none;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence[data-contrast-layout="left-right"] .pc-contrast-panel {
        min-height: 190px;
        flex-direction: column;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence[data-contrast-layout="top-bottom"] .pc-contrast-panel {
        flex-direction: row;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence .pc-contrast-index {
        color: var(--pc-muted-foreground);
        opacity: 1;
      }
      #root[data-overlay-family="cut-label"] .text-card.contrast.is-contrast-sequence .bd-contrast-conclusion {
        margin-top: 18px;
        background: color-mix(in srgb, var(--pc-primary) 14%, var(--pc-background));
        color: var(--pc-primary);
      }

      /* 伍 · 列表：纸面登记册 + 朱红方印，第二行错位。 */
      #root[data-overlay-family="cut-label"] .text-card.list {
        min-height: 240px;
        padding: 36px 40px !important;
        border: 1px solid var(--pc-border) !important;
        box-shadow: 0 5px 14px rgba(43, 38, 32, .10) !important;
        filter: none !important;
      }
      #root[data-overlay-family="cut-label"] .pc-list-copy {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 20px;
        min-height: 168px;
      }
      #root[data-overlay-family="cut-label"] .text-card.list .pc-list-row {
        display: flex;
        min-height: 50px;
        padding: 0;
        align-items: center;
        gap: 20px;
        border: 0;
        background: transparent;
        color: var(--pc-foreground);
        font-size: 28px;
        font-weight: 550;
      }
      #root[data-overlay-family="cut-label"] .text-card.list .pc-list-row + .pc-list-row { margin-top: 0; }
      #root[data-overlay-family="cut-label"] .text-card.list .pc-list-row:nth-child(2) { margin-left: 56px; }
      #root[data-overlay-family="cut-label"] .text-card.list .line-mark {
        display: inline-flex;
        flex: 0 0 48px;
        width: 48px;
        height: 48px;
        align-items: center;
        justify-content: center;
        background: var(--pc-primary);
        color: var(--pc-primary-foreground);
        font-family: "BD Paper Serif", var(--bd-font-heading);
        font-size: 19px;
        line-height: 1;
      }
      #root[data-overlay-family="cut-label"] .text-card.list.density-compact {
        min-height: 0;
        padding: 25px 30px !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.list.density-compact .pc-list-copy {
        min-height: 0;
        gap: 12px;
      }
      #root[data-overlay-family="cut-label"] .text-card.list.density-compact .pc-list-row {
        min-height: 42px;
        gap: 15px;
        font-size: 26px;
      }
      #root[data-overlay-family="cut-label"] .text-card.list.density-compact .pc-list-row:nth-child(2) {
        margin-left: 28px;
      }
      #root[data-overlay-family="cut-label"] .text-card.list.density-compact .line-mark {
        flex-basis: 42px;
        width: 42px;
        height: 42px;
        font-size: 17px;
      }

      /* 陆 · 证据：研究档案栏 + 编号 + 来源分隔线。 */
      #root[data-overlay-family="cut-label"] .text-card.evidence {
        min-height: 218px;
      }
      #root[data-overlay-family="cut-label"] .pc-evidence-header {
        position: relative;
        z-index: 2;
        display: flex;
        min-height: 42px;
        padding: 11px 22px;
        align-items: center;
        justify-content: space-between;
        background: var(--pc-deep);
        color: var(--pc-deep-foreground);
      }
      #root[data-overlay-family="cut-label"] .text-card.evidence .pc-evidence-header .card-title {
        position: relative;
        inset: auto;
        display: block;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        clip-path: none;
        font-family: "BD Paper Sans", var(--bd-font-body);
        font-size: 13px;
        font-weight: 550;
        letter-spacing: .1em;
      }
      #root[data-overlay-family="cut-label"] .pc-evidence-number {
        font-size: 10px;
        opacity: .78;
      }
      #root[data-overlay-family="cut-label"] .pc-evidence-copy {
        position: relative;
        z-index: 2;
        padding: 25px 23px 16px;
      }
      #root[data-overlay-family="cut-label"] .text-card.evidence .card-line {
        color: var(--pc-ink-soft);
        font-size: 14px;
        font-weight: 400;
        line-height: 1.55;
      }
      #root[data-overlay-family="cut-label"] .text-card.evidence .card-line.is-first {
        margin-bottom: 8px;
        color: var(--pc-foreground);
        font-family: "BD Paper Serif", var(--bd-font-heading);
        font-size: 22px;
        font-weight: 700;
      }
      #root[data-overlay-family="cut-label"] .pc-evidence-footer {
        position: relative;
        z-index: 2;
        margin: 0 23px;
        padding: 10px 0 13px;
        border-top: 1px solid var(--pc-muted);
        color: var(--pc-muted-foreground);
        font-size: 10px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-number-recipe {
        min-height: 232px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-number-recipe .bd-number-shell {
        min-height: 232px;
        padding: 28px 30px 26px;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-number-recipe .bd-number-label {
        color: var(--pc-deep);
        font-family: "BD Paper Sans", var(--bd-font-body);
        font-size: var(--bd-label-size);
        letter-spacing: .08em;
      }
      #root[data-overlay-family="cut-label"] .text-card.is-number-recipe .bd-number-value {
        color: var(--pc-primary);
        font-family: "BD Paper Serif", var(--bd-font-heading);
      }
      #root[data-overlay-family="cut-label"] .text-card.is-number-recipe .bd-number-unit,
      #root[data-overlay-family="cut-label"] .text-card.is-number-recipe .bd-number-explanation {
        color: var(--pc-muted-foreground);
      }

      /* 柒 · 原则：深蓝方向牌 + 罗盘章 + 朱红收束线。 */
      #root[data-overlay-family="cut-label"] .text-card.principle {
        min-height: 206px;
        padding: 28px 32px 30px !important;
        overflow: visible;
        border: 0 !important;
        background: var(--pc-deep) !important;
        box-shadow:
          10px 10px 0 color-mix(in srgb, var(--pc-primary) 82%, transparent),
          0 12px 24px rgba(27, 58, 92, .18) !important;
        color: var(--pc-deep-foreground);
      }
      #root[data-overlay-family="cut-label"] .pc-principle-heading {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 15px;
      }
      #root[data-overlay-family="cut-label"] .pc-principle-compass {
        flex: 0 0 50px;
        width: 50px;
        height: 50px;
        overflow: visible;
        fill: none;
        stroke: var(--pc-primary-foreground);
        stroke-width: 3;
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .pc-principle-compass path {
        fill: var(--pc-primary);
        stroke: var(--pc-primary-foreground);
        stroke-width: 2;
      }
      #root[data-overlay-family="cut-label"] .pc-principle-compass circle:last-child {
        fill: var(--pc-primary-foreground);
        stroke: none;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle .pc-principle-heading .card-title {
        position: relative;
        inset: auto;
        display: block;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--pc-deep-foreground);
        clip-path: none;
        font-family: "BD Paper Sans", var(--bd-font-body);
        font-size: 17px;
        font-weight: 650;
        letter-spacing: .18em;
      }
      #root[data-overlay-family="cut-label"] .pc-principle-copy {
        position: relative;
        z-index: 2;
        display: flex;
        margin-top: 20px;
        flex-direction: column;
        gap: 6px;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle .card-line {
        color: color-mix(in srgb, var(--pc-deep-foreground) 78%, transparent);
        font-size: 32px;
        font-weight: 500;
        line-height: 1.35;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle .card-line.is-last {
        color: var(--pc-deep-foreground);
        font-family: "BD Paper Serif", var(--bd-font-heading);
        font-size: 42px;
        font-weight: 750;
      }
      #root[data-overlay-family="cut-label"] .pc-principle-rule {
        position: relative;
        z-index: 2;
        display: block;
        width: 96px;
        height: 5px;
        margin-top: 20px;
        background: var(--pc-primary);
        transform-origin: left center;
      }

      /* 捌 · 警告：整块朱红纸 + 三角警示 + 撕齿底边。 */
      #root[data-overlay-family="cut-label"] .text-card.warning {
        min-height: 250px;
        padding: 38px 40px 44px !important;
        border: 0 !important;
        background: var(--pc-primary) !important;
        box-shadow: 0 5px 14px rgba(43, 38, 32, .12) !important;
        filter: none !important;
        color: var(--pc-primary-foreground);
      }
      #root[data-overlay-family="cut-label"] .pc-warning-heading {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 13px;
      }
      #root[data-overlay-family="cut-label"] .pc-warning-icon {
        width: 27px;
        height: 27px;
        fill: var(--pc-primary-foreground);
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .text-card.warning .pc-warning-heading .card-title {
        color: inherit;
        font-family: "BD Paper Sans", var(--bd-font-body);
        font-size: 18px;
        font-weight: 500;
        letter-spacing: .24em;
      }
      #root[data-overlay-family="cut-label"] .pc-warning-copy {
        position: relative;
        z-index: 2;
        margin-top: 27px;
      }
      #root[data-overlay-family="cut-label"] .text-card.warning .card-line {
        color: inherit;
        font-size: 36px;
        font-weight: 650;
        line-height: 1.5;
      }
      #root[data-overlay-family="cut-label"] .pc-warning-scallop {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        z-index: 3;
        height: 8px;
        background-image: radial-gradient(circle 6px at 8px 8px, var(--pc-background) 5.5px, transparent 6px);
        background-repeat: repeat-x;
        background-size: 16px 8px;
      }

      /* 玖 · 收束：只留大字、短线和中心星芒。 */
      #root[data-overlay-family="cut-label"] .text-card.closing,
      #root[data-overlay-family="cut-label"] .text-card.closing.is-takeover,
      #root[data-overlay-family="cut-label"] .text-card.closing.is-ceremonial {
        min-height: 320px;
        padding: 52px 40px 46px !important;
        overflow: visible;
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        filter: none !important;
        text-align: center;
      }
      #root[data-overlay-family="cut-label"] .pc-closing-rule {
        position: relative;
        z-index: 2;
        display: block;
        width: 56px;
        height: 4px;
        margin: 0 auto;
        background: var(--pc-primary);
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .pc-closing-rule.top { margin-bottom: 28px; }
      #root[data-overlay-family="cut-label"] .pc-closing-rule.bottom { margin-top: 28px; }
      #root[data-overlay-family="cut-label"] .text-card.closing .card-title {
        display: block;
        width: auto;
        margin: 0 auto;
        color: var(--pc-foreground);
        font-size: 52px;
        font-weight: 800;
        line-height: 1.28;
        letter-spacing: .04em;
        text-align: center;
      }
      #root[data-overlay-family="cut-label"] .pc-closing-star {
        position: relative;
        z-index: 2;
        display: block;
        width: 28px;
        height: 28px;
        margin: 17px auto 13px;
        fill: var(--pc-primary);
        transform-origin: center;
      }
      #root[data-overlay-family="cut-label"] .pc-closing-copy {
        position: relative;
        z-index: 2;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing .card-line {
        justify-content: center;
        color: var(--pc-muted-foreground);
        font-family: "BD Paper Sans", var(--bd-font-body);
        font-size: 21px;
        font-weight: 400;
        line-height: 1.5;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing.density-compact,
      #root[data-overlay-family="cut-label"] .text-card.closing.density-compact.is-takeover,
      #root[data-overlay-family="cut-label"] .text-card.closing.density-compact.is-ceremonial {
        min-height: 230px;
        padding: 36px 34px 32px !important;
      }

      /* 1440×1080 成片的阅读下限：卡片必须在手机缩放预览中仍可读。 */
      #root[data-overlay-family="cut-label"] .text-card.concept .card-line { font-size: 33px; }
      #root[data-overlay-family="cut-label"] .text-card.concept .card-line + .card-line { font-size: 25px; }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-title { font-size: 16px; }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-line { font-size: 21px; }
      #root[data-overlay-family="cut-label"] .text-card.definition .card-line.is-first { font-size: 32px; }
      #root[data-overlay-family="cut-label"] .text-card.quote .card-line,
      #root[data-overlay-family="cut-label"] .text-card.quote.density-compact .card-line { font-size: 36px; }
      #root[data-overlay-family="cut-label"] .text-card.contrast .pc-contrast-panel,
      #root[data-overlay-family="cut-label"] .text-card.contrast.density-compact .pc-contrast-panel { font-size: 34px; }
      #root[data-overlay-family="cut-label"] .text-card.list .pc-list-row,
      #root[data-overlay-family="cut-label"] .text-card.list.density-compact .pc-list-row { font-size: 36px; }
      #root[data-overlay-family="cut-label"] .text-card.evidence .pc-evidence-header .card-title { font-size: 16px; }
      #root[data-overlay-family="cut-label"] .pc-evidence-number,
      #root[data-overlay-family="cut-label"] .pc-evidence-footer { font-size: 13px; }
      #root[data-overlay-family="cut-label"] .text-card.evidence .card-line { font-size: 20px; }
      #root[data-overlay-family="cut-label"] .text-card.evidence .card-line.is-first { font-size: 29px; }
      #root[data-overlay-family="cut-label"] .text-card.warning .pc-warning-heading .card-title { font-size: 18px; }
      #root[data-overlay-family="cut-label"] .text-card.warning .card-line { font-size: 36px; }
      #root[data-overlay-family="cut-label"] .text-card.closing .card-line { font-size: 30px; }

      /* Standalone statement boards: the image yields completely so a core
         sentence reads as the scene, rather than as a detached annotation. */
      #root[data-overlay-family="cut-label"] .text-card[data-card-variant="statement"] {
        min-height: 470px;
        padding: 58px 76px !important;
        background: var(--pc-background) !important;
        border: 3px solid var(--pc-deep) !important;
        box-shadow:
          14px 14px 0 color-mix(in srgb, var(--pc-primary) 88%, transparent),
          0 18px 38px rgba(27, 58, 92, .14) !important;
        filter: none !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote[data-card-variant="statement"] {
        padding: 42px 82px 46px !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote[data-card-variant="statement"] .pc-quote-mark {
        width: 66px;
        height: 54px;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote[data-card-variant="statement"] .pc-quote-copy {
        margin: 4px auto 12px;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote[data-card-variant="statement"] .card-line {
        font-size: 58px;
        font-weight: 620;
        line-height: 1.34;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote[data-card-variant="statement"] .card-line.is-last {
        color: var(--pc-primary);
        font-size: 74px;
        font-weight: 780;
      }
      #root[data-overlay-family="cut-label"] .text-card.quote[data-card-variant="statement"] .pc-quote-attribution {
        margin-top: 10px;
        color: var(--pc-muted-foreground);
        font-size: 26px;
        font-weight: 550;
        letter-spacing: .08em;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] {
        min-height: 480px;
        padding: 62px 82px 66px !important;
        background: var(--pc-deep) !important;
        border: 0 !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .pc-principle-heading {
        justify-content: center;
        gap: 20px;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .pc-principle-compass {
        flex-basis: 76px;
        width: 76px;
        height: 76px;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .pc-principle-heading .card-title {
        font-size: 22px;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .pc-principle-copy {
        margin-top: 34px;
        align-items: center;
        gap: 10px;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .card-line {
        justify-content: center;
        font-size: 48px;
        text-align: center;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .card-line.is-last {
        font-size: 68px;
      }
      #root[data-overlay-family="cut-label"] .text-card.principle[data-card-variant="statement"] .pc-principle-rule {
        width: 160px;
        margin: 34px auto 0;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing[data-card-variant="statement"] {
        min-height: 500px;
        padding: 66px 86px 62px !important;
        overflow: hidden;
        background: var(--pc-background) !important;
        border: 3px solid var(--pc-deep) !important;
        box-shadow:
          14px 14px 0 color-mix(in srgb, var(--pc-primary) 88%, transparent),
          0 18px 38px rgba(27, 58, 92, .14) !important;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing[data-card-variant="statement"] .card-title {
        color: var(--pc-muted-foreground);
        font-size: 44px;
        font-weight: 650;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing[data-card-variant="statement"] .pc-closing-star {
        width: 40px;
        height: 40px;
        margin: 24px auto 18px;
      }
      #root[data-overlay-family="cut-label"] .text-card.closing[data-card-variant="statement"] .card-line {
        color: var(--pc-deep);
        font-family: "BD Paper Serif", var(--bd-font-heading);
        font-size: 72px;
        font-weight: 800;
        line-height: 1.24;
      }

      /* Semantic recipes own their structure across every component skin. */
      #root .text-card.is-semantic-recipe {
        display: block;
        min-height: 230px;
        padding: 30px 32px !important;
        overflow: hidden;
        border: 1px solid var(--bd-border-role) !important;
        background: var(--bd-surface) !important;
        color: var(--bd-ink);
        text-align: left;
      }
      #root .text-card.is-semantic-recipe .card-title {
        position: relative;
        inset: auto;
        display: block;
        width: fit-content;
        margin: 0 auto;
        padding: 4px 10px;
        border: 0;
        background: var(--bd-accent-soft);
        color: var(--bd-accent-primary);
        clip-path: none;
        font: 700 var(--bd-label-size)/1.2 var(--bd-font-body);
        letter-spacing: 0;
        text-align: center;
        writing-mode: horizontal-tb;
      }
      #root .text-card.is-semantic-recipe .card-line,
      #root .text-card.is-semantic-recipe .card-line + .card-line {
        min-width: 0;
        margin: 0;
        color: var(--bd-ink);
        font: 650 calc(var(--bd-body-size) * .9)/1.2 var(--bd-font-heading);
        white-space: nowrap;
      }
      #root .text-card.is-semantic-recipe .bd-semantic-item {
        display: flex;
        overflow: hidden;
      }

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
