import { renderHyperframesStyles } from "../visual-system/hyperframes-style.mjs";

const SAMPLES = [
  ["concept", "概念", ["思维反刍", "不是反省"]],
  ["definition", "定义", ["认知闭合需求", "只接受能迅速消除不确定性的答案"]],
  ["quote", "原文", ["打开窗", "才知道自己站在哪"]],
  ["contrast", "分辨", ["反省：观察因果", "反刍：自我批判"]],
  ["evidence", "研究", ["夜间自我审判", "关联失眠与焦虑"]],
  ["warning", "提醒", ["看似负责", "也可能是不信任"]],
  ["closing", "收束", ["把一件事交出去", "看看天会不会塌"]],
];

function escape(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function renderCardContactSheet(visualSystem, options = {}) {
  const canvas = { width: 1440, height: 1080 };
  const cards = SAMPLES.map(([type, title, lines]) => `<article class="text-card ${type}">
        <div class="card-title">${escape(title)}</div>
        ${lines.map((line) => `<div class="card-line"><span>${escape(line)}</span></div>`).join("\n        ")}
        <div class="card-bar"></div>
      </article>`).join("\n");
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=1440, height=1080">
    <style>${renderHyperframesStyles({
      canvas,
      background: visualSystem.tokens?.colors?.background || "#F4F1EA",
      visualSystem,
    })}
      .contact-sheet {
        position: absolute;
        inset: 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 28px;
        align-content: center;
        padding: 72px;
      }
      .contact-sheet .text-card {
        position: relative;
        opacity: 1;
        width: auto;
        min-height: 210px;
      }
      .contact-sheet .closing { grid-column: span 2; }
    </style>
  </head>
  <body>
    <main id="root" data-theme-id="${escape(visualSystem.theme_id || "legacy")}" data-component-skin="${escape(visualSystem.component_skin || "editorial")}" data-overlay-family="${escape(visualSystem.overlay_styles?.family || visualSystem.component_skin || "editorial")}">
      <section class="contact-sheet" aria-label="${escape(options.title || "字卡主题接触表")}">
${cards}
      </section>
    </main>
  </body>
</html>
`;
}
