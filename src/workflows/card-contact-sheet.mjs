import { renderHyperframesStyles } from "../visual-system/hyperframes-style.mjs";
import { renderPaperCutCardContent } from "../components/hyperframes-layers.mjs";

const SAMPLES = [
  ["concept", "思维反刍", ["反复咀嚼负面情绪，却不去解决。", "大脑反复回放痛苦的念头。"]],
  ["definition", "定义", ["认知闭合需求", "只接受能迅速消除不确定性的信念。"]],
  ["quote", "民间谚语", ["打开窗，才知道自己站在哪。"]],
  ["contrast", "对比", ["反省", "反刍"]],
  ["list", "思维清单", ["念头", "欲望", "本能"]],
  ["evidence", "档案 · 研究记录", ["夜间自我审判", "睡前反刍与失眠、焦虑显著相关。"]],
  ["warning", "警示", ["看似负责，也可能是不信任。"]],
  ["closing", "把一件事交出去", ["看看天会不会塌"]],
];

function escape(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function renderCardContactSheet(visualSystem, options = {}) {
  const canvas = { width: 1440, height: 1080 };
  const cards = SAMPLES.map(([type, title, lines]) => `<article class="text-card ${type}" data-component="${type}">
        ${renderPaperCutCardContent({ type, title }, lines)}
        <div class="card-bar"></div>
      </article>`).join("\n");
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=1440, height=1080">
    <style>${renderHyperframesStyles({
      canvas,
      background: visualSystem.tokens?.colors?.background || "#EFE6D1",
      visualSystem,
    })}
      .contact-sheet {
        position: absolute;
        inset: 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 24px;
        align-content: center;
        padding: 56px 64px;
      }
      .contact-sheet .text-card {
        position: relative;
        opacity: 1;
        width: auto;
        min-height: 230px;
      }
      .contact-sheet .text-card .card-title,
      .contact-sheet .text-card .card-line,
      .contact-sheet .text-card [data-card-decoration],
      .contact-sheet .text-card .card-paper-ornament,
      .contact-sheet .text-card .card-ceremonial-frame {
        opacity: 1;
      }
      .contact-sheet .text-card .card-title {
        font-size: 18px;
      }
      .contact-sheet .text-card .card-line,
      .contact-sheet .text-card.quote .card-line,
      .contact-sheet .text-card.closing .card-line {
        font-size: 24px;
      }
      .contact-sheet .closing { grid-column: span 2; }
    </style>
  </head>
  <body>
    <main id="root" data-theme-id="${escape(visualSystem.theme_id || "legacy")}" data-component-skin="${escape(visualSystem.component_skin || "editorial")}" data-overlay-family="${escape(visualSystem.overlay_styles?.family || visualSystem.component_skin || "editorial")}">
      <section class="contact-sheet" aria-label="${escape(options.title || "剪纸卡片体系接触表")}">
${cards}
      </section>
    </main>
  </body>
</html>
`;
}
