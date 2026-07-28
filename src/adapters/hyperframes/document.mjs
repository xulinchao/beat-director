import { renderHyperframesTimeline } from "../../motion-system/hyperframes-timeline.mjs";
import { escapeAttr, number } from "../../core/html-utils.mjs";
import { renderHyperframesStyles } from "../../visual-system/hyperframes-style.mjs";

function renderBackgroundImage(backgroundConfig = {}) {
  return backgroundConfig.image_file
    ? `      <div class="global-bg" aria-hidden="true"><img data-layout-allow-overflow="true" src="${escapeAttr(backgroundConfig.image_file)}" alt=""></div>
      <div class="global-bg-wash" aria-hidden="true"></div>`
    : "";
}

export function renderHyperframesDocument({
  storyboard,
  clips,
  canvas,
  duration,
  audioFile,
  sourceHash,
}) {
  const backgroundConfig = storyboard.background || {};
  const visualSystem = storyboard.visual_system || {};
  const background = backgroundConfig.color || visualSystem.tokens?.colors?.background || "#F4F1EA";
  const backgroundImage = renderBackgroundImage(backgroundConfig);

  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=${canvas.width}, height=${canvas.height}">
    <script src="./node_modules/gsap/dist/gsap.min.js"></script>
    <style>${renderHyperframesStyles({ canvas, background, backgroundConfig, visualSystem })}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${number(duration)}" data-width="${canvas.width}" data-height="${canvas.height}" data-storyboard-sha256="${escapeAttr(sourceHash)}" data-visual-preset="${escapeAttr(visualSystem.preset_id || "editorial-minimal")}" data-theme-id="${escapeAttr(visualSystem.theme_id || "legacy")}" data-component-skin="${escapeAttr(visualSystem.component_skin || "editorial")}" data-overlay-family="${escapeAttr(visualSystem.overlay_styles?.family || visualSystem.component_skin || "editorial")}">
${backgroundImage}
      <audio id="voiceover" class="clip" src="${escapeAttr(audioFile)}" data-start="0" data-duration="${number(duration)}" data-track-index="0"></audio>

${clips}
    </div>
    <script>${renderHyperframesTimeline()}
    </script>
  </body>
</html>
`;
}
