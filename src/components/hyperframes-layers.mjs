import { anchorStyle, cssLength, escapeAttr, layerTiming } from "../core/html-utils.mjs";
import { resolveNumberRecipe } from "../motion-system/number-recipes.mjs";
import { resolveListRecipe } from "../motion-system/list-recipes.mjs";
import { resolveContrastRecipe } from "../motion-system/contrast-recipes.mjs";
import {
  resolveSemanticRecipe,
  semanticRecipeSchedule,
} from "../motion-system/semantic-recipes.mjs";
import { resolveMotionRecipe } from "../motion-system/motion-library.mjs";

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

export function resolveCardDensity(card = {}, lines = []) {
  const authored = String(card.variant || "").toLowerCase();
  if (authored === "compact" || authored === "regular" || authored === "expanded") return authored;
  if (card.occlusion_strategy === "takeover") return "expanded";
  const counts = lines.map(lineGlyphCount);
  const longest = Math.max(0, ...counts);
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (lines.length <= 3 && longest <= 8 && total <= 18) return "compact";
  if (longest >= 15 || total >= 30 || lines.length >= 5) return "expanded";
  return "regular";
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
  const statement = card?.variant === "statement";
  const density = resolveCardDensity(card, lines);
  const glyphByType = {
    quote: 36,
    contrast: 34,
    list: 36,
    concept: 34,
    definition: 32,
    principle: 40,
    warning: 38,
    closing: 42,
  };
  const glyph = takeover || statement ? 78 : (glyphByType[type] || 36);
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
  const estimated = Math.ceil(content + (marked ? 52 : 0) + (takeover || statement ? 200 : density === "compact" ? 72 : 96));
  const typeMinimums = {
    compact: {
      concept: 380,
      definition: 380,
      list: 440,
      contrast: 380,
      quote: 460,
      principle: 400,
      warning: 500,
      closing: 440,
    },
    regular: {
      concept: 440,
      definition: 440,
      list: 460,
      contrast: 460,
      quote: 520,
      principle: 460,
      warning: 540,
      closing: 500,
    },
    expanded: {
      concept: 500,
      definition: 500,
      list: 520,
      contrast: 520,
      quote: 580,
      principle: 520,
      warning: 580,
      closing: 540,
    },
  };
  const min = takeover || statement ? 920 : (typeMinimums[density]?.[type] || 280);
  const max = takeover || statement ? 1180 : type === "warning" ? 680 : density === "expanded" ? 640 : 600;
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
  return "center";
}

function cardStageStyle(anchor, x = 0, y = 0, takeover = false) {
  // Side rails align their outer edge to the canvas safe area. Centering a
  // variable-width card around a percentage anchor makes compact cards drift
  // inward and collide with the illustration they are meant to support.
  if (anchor === "right") {
    return `right:calc(var(--bd-safe-x) + 84px);top:calc(50% + ${cssLength(y)});translate:0 -50%;`;
  }
  if (anchor === "left") {
    return `left:calc(var(--bd-safe-x) + 84px);top:calc(50% + ${cssLength(y)});translate:0 -50%;`;
  }
  if (anchor === "bottom") {
    // Bottom callouts occupy the lower-right rail above the caption band. A
    // takeover still owns the center because its scene is deliberately muted.
    // Keeping this in the renderer avoids rewriting approved storyboards.
    if (takeover) {
      return `left:calc(50% + ${cssLength(x)});top:calc(54% + ${cssLength(y)});translate:-50% -50%;`;
    }
    return `right:calc(var(--bd-safe-x) - ${cssLength(x)});top:calc(54% + ${cssLength(y)});translate:0 -50%;`;
  }
  return anchorStyle(anchor, x, y);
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

const DEFINITION_CORNER_PATH = "M3 3 L19 3 L19 7 L7 7 L7 11 L15 11 L15 15 L7 15 L7 19 L3 19 Z";
const QUOTE_CORNER_PATH = "M2 2 L2 12 Q2 16 6 16 Q10 16 10 12 Q10 8 14 8 Q18 8 18 12 L18 2 Z";
const QUOTE_MARK_PATH = "M6 38 Q6 18 22 10 L22 18 Q14 22 14 30 L22 30 L22 38 Z M30 38 Q30 18 46 10 L46 18 Q38 22 38 30 L46 30 L46 38 Z";

function renderDecorativeCorners(className, path, viewBox = "0 0 22 22") {
  return ["tl", "tr", "br", "bl"]
    .map((corner) => `<svg class="${className} ${corner}" data-card-decoration="corner" viewBox="${viewBox}" aria-hidden="true"><path d="${path}"></path></svg>`)
    .join("");
}

function renderQuoteMark(position) {
  return `<svg class="pc-quote-mark ${position}" data-card-decoration="quote-mark" viewBox="0 0 52 48" aria-hidden="true"><path d="${QUOTE_MARK_PATH}"></path></svg>`;
}

function renderPlainLines(card, lines) {
  const marked = shouldMarkCardLines(card, lines);
  return lines
    .map((line, index) => renderCardLine(line, card, marked ? index : -1, index, lines.length))
    .join("");
}

function renderNumberRecipeContent(plan) {
  const explanation = plan.explanation.map((line, index) => `<div class="card-line bd-number-explanation" data-card-line-index="${index}"><span class="line-text">${escapeAttr(line)}</span></div>`).join("");
  const label = plan.label ? `<div class="card-title bd-number-label">${escapeAttr(plan.label)}</div>` : "";
  const unit = plan.unit ? `<span class="bd-number-unit">${escapeAttr(plan.unit)}</span>` : "";
  const progress = plan.progress_ratio == null
    ? ""
    : `<div class="bd-number-progress" data-card-decoration="progress" aria-hidden="true"><i class="bd-number-progress-fill"></i></div>`;
  return `<div class="bd-number-shell">
            ${label}
            <div class="bd-number-row">
              <span class="bd-number-value">${Number(0).toFixed(plan.decimals)}</span>
              ${unit}
            </div>
            ${progress}
            ${explanation ? `<div class="bd-number-copy">${explanation}</div>` : ""}
          </div>`;
}

function renderContrastRecipeContent(plan) {
  const panels = plan.sides.map((line, index) => {
    const side = index === 0 ? "left" : "right";
    const label = index === 0 ? "甲" : "乙";
    return `<div class="card-line pc-contrast-panel ${side}" data-card-line-index="${index}" data-contrast-side="${side}">
              <i class="bd-contrast-accent" data-card-decoration="active-side" aria-hidden="true"></i>
              <span class="pc-contrast-index">${label}</span>
              <span class="line-text">${escapeAttr(line)}</span>
            </div>`;
  }).join(`<i class="bd-contrast-divider" data-card-decoration="divider" aria-hidden="true"></i>`);
  const conclusion = plan.conclusion
    ? `<div class="card-title bd-contrast-conclusion">${escapeAttr(plan.conclusion)}</div>`
    : "";
  return `<div class="pc-contrast-grid bd-contrast-grid is-${plan.layout}">${panels}</div>${conclusion}`;
}

function semanticItem(text, index, className = "") {
  return `<div class="card-line bd-semantic-item ${className}" data-card-line-index="${index}" data-semantic-item="${index}"><span class="line-text">${escapeAttr(text)}</span></div>`;
}

function renderSemanticRecipeContent(plan) {
  const title = plan.title ? `<div class="card-title bd-semantic-title">${escapeAttr(plan.title)}</div>` : "";
  const connector = (kind = "arrow") => `<i class="bd-semantic-connector is-${kind}" data-semantic-connector="${kind}" aria-hidden="true"></i>`;
  if (plan.recipe_id === "process-flow") {
    return `<div class="bd-semantic-shell bd-process-flow">${title}<div class="bd-process-track">${plan.items.map((item, index) => `${index ? connector("path") : ""}${semanticItem(item, index, "bd-process-node")}`).join("")}</div></div>`;
  }
  if (plan.recipe_id === "cause-effect") {
    return `<div class="bd-semantic-shell bd-cause-effect">${title}<div class="bd-causal-grid">${semanticItem(plan.items[0], 0, "bd-cause-node")}${connector("trigger")}<div class="bd-result-stack">${plan.items.slice(1).map((item, index) => semanticItem(item, index + 1, "bd-result-node")).join("")}</div></div></div>`;
  }
  if (plan.recipe_id === "converge-center") {
    const center = plan.title || plan.items.at(-1);
    const sources = plan.title ? plan.items : plan.items.slice(0, -1);
    return `<div class="bd-semantic-shell bd-converge-center"><div class="bd-source-cloud">${sources.map((item, index) => semanticItem(item, index, "bd-source-node")).join("")}</div>${connector("converge")}<div class="card-title bd-semantic-center">${escapeAttr(center)}</div></div>`;
  }
  if (plan.recipe_id === "diverge-branches") {
    const source = plan.title || plan.items[0];
    const branches = plan.title ? plan.items : plan.items.slice(1);
    return `<div class="bd-semantic-shell bd-diverge-branches"><div class="card-title bd-semantic-center">${escapeAttr(source)}</div>${connector("diverge")}<div class="bd-branch-grid">${branches.map((item, index) => semanticItem(item, index, "bd-branch-node")).join("")}</div></div>`;
  }
  if (plan.recipe_id === "filter-pass") {
    const output = plan.items.at(-1);
    return `<div class="bd-semantic-shell bd-filter-pass">${title}<div class="bd-filter-inputs">${plan.items.slice(0, -1).map((item, index) => semanticItem(item, index, "bd-filter-input")).join("")}</div><div class="bd-filter-gate" data-semantic-connector="gate" aria-hidden="true"><i></i></div>${semanticItem(output, plan.items.length - 1, "bd-filter-output")}</div>`;
  }
  if (plan.recipe_id === "hierarchy-expand") {
    const root = plan.title || plan.items[0];
    const children = plan.title ? plan.items : plan.items.slice(1);
    return `<div class="bd-semantic-shell bd-hierarchy-expand"><div class="card-title bd-hierarchy-root">${escapeAttr(root)}</div>${connector("hierarchy")}<div class="bd-hierarchy-children">${children.map((item, index) => semanticItem(item, index, "bd-hierarchy-child")).join("")}</div></div>`;
  }
  if (plan.recipe_id === "turn-reframe") {
    return `<div class="bd-semantic-shell bd-turn-reframe">${title}<div class="bd-turn-stage">${semanticItem(plan.items[0], 0, "bd-turn-before")}<i class="bd-turn-hinge" data-semantic-connector="turn" aria-hidden="true">↻</i>${semanticItem(plan.items[1], 1, "bd-turn-after")}</div></div>`;
  }
  if (plan.recipe_id === "quote-emphasis") {
    return `<div class="bd-semantic-shell bd-quote-emphasis">${title}<div class="bd-quote-segments">${plan.items.map((item, index) => semanticItem(item, index, "bd-quote-segment")).join("")}</div><i class="bd-quote-emphasis-line" data-semantic-connector="underline" aria-hidden="true"></i></div>`;
  }
  return `<div class="bd-semantic-shell bd-question-hold"><i class="bd-question-aperture" data-semantic-connector="aperture" aria-hidden="true"></i>${title}${plan.items.map((item, index) => semanticItem(item, index, "bd-question-line")).join("")}</div>`;
}

export function renderPaperCutCardContent(card = {}, lines = [], director = {}) {
  const semanticPlan = resolveSemanticRecipe(card, director);
  if (semanticPlan) return renderSemanticRecipeContent(semanticPlan);
  const numberPlan = resolveNumberRecipe(card, director);
  if (numberPlan) return renderNumberRecipeContent(numberPlan);
  const contrastPlan = resolveContrastRecipe(card, director);
  if (contrastPlan) return renderContrastRecipeContent(contrastPlan);
  const type = String(card.type || "concept");
  const titleText = card.title ? escapeAttr(card.title) : "";
  const title = titleText ? `<div class="card-title">${titleText}</div>` : "";

  if (type === "concept") {
    return `<div class="pc-concept-strip" data-card-decoration="strip">
            ${title}
            <span class="pc-concept-index">概念</span>
          </div>
          <div class="pc-concept-copy">${renderPlainLines(card, lines)}</div>`;
  }

  if (type === "definition") {
    return `<i class="pc-definition-outer" data-card-decoration="border"></i>
          <i class="pc-definition-inner" data-card-decoration="border"></i>
          ${renderDecorativeCorners("pc-definition-corner", DEFINITION_CORNER_PATH)}
          <div class="pc-definition-copy">
            ${title}
            ${renderPlainLines(card, lines)}
          </div>`;
  }

  if (type === "quote") {
    return `${renderDecorativeCorners("pc-quote-corner", QUOTE_CORNER_PATH, "0 0 20 18")}
          ${renderQuoteMark("top")}
          <div class="pc-quote-copy">${renderPlainLines(card, lines)}</div>
          ${title ? `<div class="card-title pc-quote-attribution">— ${titleText}</div>` : ""}
          ${renderQuoteMark("bottom")}`;
  }

  if (type === "contrast") {
    const panels = lines.slice(0, 2).map((line, index) => {
      const side = index === 0 ? "left" : "right";
      const label = index === 0 ? "甲" : "乙";
      return `<div class="card-line pc-contrast-panel ${side}" data-card-decoration="panel" data-card-line-index="${index}">
              <span class="pc-contrast-index">${label}</span>
              <span class="line-text">${escapeAttr(String(line ?? ""))}</span>
            </div>`;
    }).join("");
    return `${title ? `<div class="card-title pc-visually-hidden">${titleText}</div>` : ""}
          <div class="pc-contrast-grid">${panels}</div>`;
  }

  if (type === "list") {
    const stamps = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖"];
    const rows = lines.map((line, index) => `<div class="card-line pc-list-row" data-card-line-index="${index}">
            <span class="line-mark" data-card-decoration="stamp" aria-hidden="true">${stamps[index] || String(index + 1)}</span>
            <span class="line-text">${escapeAttr(String(line ?? ""))}</span>
          </div>`).join("");
    return `${title ? `<div class="card-title pc-list-heading">${titleText}</div>` : ""}
          <div class="pc-list-copy">${rows}</div>`;
  }

  if (type === "evidence") {
    const first = lines[0] == null ? "" : String(lines[0]);
    const rest = lines.slice(1);
    return `<div class="pc-evidence-header" data-card-decoration="header">
            ${title}
            <span class="pc-evidence-number">No.027</span>
          </div>
          <div class="pc-evidence-copy">
            ${first ? `<div class="card-line is-first" data-card-line-index="0"><span class="line-text">${escapeAttr(first)}</span></div>` : ""}
            ${rest.map((line, index) => `<div class="card-line" data-card-line-index="${index + 1}"><span class="line-text">${escapeAttr(String(line ?? ""))}</span></div>`).join("")}
          </div>
          <div class="pc-evidence-footer" data-card-decoration="footer">档案 · 研究记录</div>`;
  }

  if (type === "warning") {
    return `<div class="pc-warning-heading">
            <svg class="pc-warning-icon" data-card-decoration="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 22 21H2L12 3Zm0 5-1 7h2l-1-7Zm0 9.5a1.25 1.25 0 1 0 .01 0Z"></path></svg>
            ${title}
          </div>
          <div class="pc-warning-copy">${renderPlainLines(card, lines)}</div>
          <i class="pc-warning-scallop" data-card-decoration="scallop"></i>`;
  }

  if (type === "principle") {
    const heading = titleText || "方向准则";
    return `<div class="pc-principle-heading" data-card-decoration="heading">
            <svg class="pc-principle-compass" data-card-decoration="compass" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="27"></circle>
              <path d="M39 25 34 34 25 39 30 30 39 25Z"></path>
              <circle cx="32" cy="32" r="3"></circle>
            </svg>
            <div class="card-title">${heading}</div>
          </div>
          <div class="pc-principle-copy">${renderPlainLines(card, lines)}</div>
          <i class="pc-principle-rule" data-card-decoration="rule"></i>`;
  }

  if (type === "closing") {
    return `<i class="pc-closing-rule top" data-card-decoration="rule"></i>
          ${title}
          <svg class="pc-closing-star" data-card-decoration="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z"></path></svg>
          <div class="pc-closing-copy">${renderPlainLines(card, lines)}</div>
          <i class="pc-closing-rule bottom" data-card-decoration="rule"></i>`;
  }

  return `${title}${renderPlainLines(card, lines)}`;
}

export function renderCardLayer(card, beat, stage = null, options = {}) {
  const timing = layerTiming(card, beat);
  const lines = Array.isArray(card.lines) ? card.lines : card.text ? [card.text] : [];
  const marked = shouldMarkCardLines(card, lines);
  const numberPlan = resolveNumberRecipe(card, beat.director || {});
  const listPlan = resolveListRecipe(card, beat.director || {});
  const contrastPlan = resolveContrastRecipe(card, beat.director || {});
  const semanticPlan = semanticRecipeSchedule(card, beat.director || {}, beat);
  const motionRecipe = resolveMotionRecipe(card, beat.director || {});
  const content = renderPaperCutCardContent(card, lines, beat.director || {});
  const directCardTypes = new Set(["concept", "definition", "quote", "contrast", "list", "evidence", "warning", "principle", "closing"]);
  const fittedWidth = fitCardWidth(card, lines);
  const semanticMinimumWidth = {
    "process-flow": 560,
    "cause-effect": 560,
    "converge-center": 540,
    "diverge-branches": 540,
    "filter-pass": 600,
    "hierarchy-expand": 540,
    "turn-reframe": 560,
    "quote-emphasis": 520,
    "question-hold": 480,
  }[semanticPlan?.recipe_id] || 0;
  const widthNumber = Math.max(fittedWidth, semanticMinimumWidth);
  const width = cssLength(widthNumber, 360);
  const density = resolveCardDensity(card, lines);
  const strategy = card.occlusion_strategy || "orbit";
  const takeover = strategy === "takeover" || stage?.takeover === true;
  const relay = stage?.relay === true;
  const ceremonial = isCeremonialCard(card, stage);
  const frameSrc = !directCardTypes.has(String(card.type || "concept")) && ceremonial && options.ceremonialFrame
    ? String(options.ceremonialFrame)
    : "";
  const anchor = stage?.anchor || (takeover ? (card.anchor || "center") : (card.anchor || "center"));
  const x = stage ? stage.x : card.x;
  const y = stage ? stage.y : card.y;
  const markAttr = marked ? ` data-card-marked="1"` : "";
  const relayAttr = relay
    ? ` data-card-relay="1" data-card-relay-slot="${Number(stage.slotIndex)}" data-card-relay-count="${Number(stage.slotCount)}"`
    : "";
  const numberAttr = numberPlan
    ? ` data-number-recipe="${numberPlan.recipe_id}" data-number-value="${numberPlan.value}" data-number-decimals="${numberPlan.decimals}" data-number-count-duration="${numberPlan.timing.count_duration}" data-number-unit-delay="${numberPlan.timing.unit_delay}" data-number-settle-duration="${numberPlan.timing.settle_duration}" data-number-progress-ratio="${numberPlan.progress_ratio == null ? "" : numberPlan.progress_ratio}" data-number-progress-duration="${numberPlan.timing.progress_duration}"`
    : "";
  const listAttr = listPlan
    ? ` data-list-recipe="${listPlan.recipe_id}" data-list-item-enter="${listPlan.timing.item_enter}" data-list-item-gap="${listPlan.timing.item_gap}" data-list-previous-dim="${listPlan.timing.previous_dim}"`
    : "";
  const contrastAttr = contrastPlan
    ? ` data-contrast-recipe="${contrastPlan.recipe_id}" data-contrast-layout="${contrastPlan.layout}" data-contrast-divider-enter="${contrastPlan.timing.divider_enter}" data-contrast-side-enter="${contrastPlan.timing.side_enter}" data-contrast-side-gap="${contrastPlan.timing.side_gap}" data-contrast-previous-dim="${contrastPlan.timing.previous_dim}" data-contrast-conclusion-enter="${contrastPlan.timing.conclusion_enter}"`
    : "";
  const semanticAttr = semanticPlan
    ? ` data-semantic-recipe="${semanticPlan.recipe_id}" data-semantic-item-enter="${semanticPlan.timing.item_enter}" data-semantic-item-gap="${semanticPlan.timing.item_gap}" data-semantic-connector-enter="${semanticPlan.timing.connector_enter}" data-semantic-settle="${semanticPlan.timing.settle}" data-semantic-item-starts="${semanticPlan.item_starts.join(",")}" data-semantic-title-start="${semanticPlan.title_start}"`
    : "";
  const motionRecipeAttr = motionRecipe
    ? ` data-motion-recipe="${escapeAttr(motionRecipe.recipe_id)}" data-motion-recipe-effect="${escapeAttr(motionRecipe.effect)}" data-motion-recipe-stagger="${Number(motionRecipe.timing.stagger)}"`
    : "";
  const paperMotif = resolveCardPaperMotif(card, beat);
  // Ceremonial frame owns the border language; keep corner stamps for rail cards only.
  const ornament = frameSrc || directCardTypes.has(String(card.type || "concept"))
    ? ""
    : renderCardPaperOrnament(paperMotif);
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
    numberPlan ? "is-number-recipe" : "",
    listPlan ? "is-list-sequence" : "",
    contrastPlan ? "is-contrast-sequence" : "",
    semanticPlan ? `is-semantic-recipe is-${semanticPlan.recipe_id}` : "",
    motionRecipe ? `is-motion-recipe is-motion-${motionRecipe.recipe_id}` : "",
    frameSrc ? "is-ceremonial" : "",
    `density-${density}`,
  ].filter(Boolean).join(" ");
  return `        <div id="${escapeAttr(beat.beat_id)}-${escapeAttr(card.id)}" class="${classes}" data-component="${escapeAttr(card.type || "concept")}" data-card-variant="${escapeAttr(card.variant || "default")}" data-card-density="${density}" data-card-width="${Number(widthNumber)}" data-card-motif="${escapeAttr(paperMotif)}" data-layer-kind="card" data-card-anchor="${escapeAttr(anchor)}" data-card-occlusion="${escapeAttr(strategy)}"${markAttr}${relayAttr}${numberAttr}${listAttr}${contrastAttr}${semanticAttr}${motionRecipeAttr} data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(card.motion?.enter || "reveal")}" data-layer-enter-duration="${Number(card.motion?.enter_duration ?? 0.4)}" data-layer-enter-ease="${escapeAttr(card.motion?.enter_ease || "power3.out")}" data-layer-stagger="${Number(card.motion?.stagger ?? 0.08)}" data-layer-exit="${escapeAttr(card.motion?.exit || "fade")}" data-layer-exit-duration="${Number(card.motion?.exit_duration ?? 0.24)}" style="${cardStageStyle(anchor, x, y, takeover)}width:${width};">
          <i class="card-corner c1"></i><i class="card-corner c2"></i><i class="card-corner c3"></i><i class="card-corner c4"></i>
          ${frame}
          ${ornament}
          ${content}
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

function renderCardLine(line, card, markIndex = -1, lineIndex = 0, lineCount = 1) {
  const text = String(line ?? "");
  const separator = text.includes("：") ? "：" : text.includes(":") ? ":" : "";
  const mark = markIndex >= 0
    ? `<span class="line-mark" aria-hidden="true">${MARK_GLYPHS[markIndex] || String(markIndex + 1)}</span>`
    : "";
  const positionClass = lineIndex === 0
    ? " is-first"
    : lineIndex === lineCount - 1
      ? " is-last"
      : "";
  const lineAttrs = ` data-card-line-index="${lineIndex}"`;
  if ((card.type === "contrast" || card.type === "warning" || card.type === "principle") && separator) {
    const [key, ...rest] = text.split(separator);
    return `<div class="card-line card-pair${positionClass}${mark ? " has-mark" : ""}"${lineAttrs}>${mark}<span class="pair-key">${escapeAttr(key)}</span><span class="pair-value">${escapeAttr(rest.join(separator))}</span></div>`;
  }
  return `<div class="card-line${positionClass}${mark ? " has-mark" : ""}"${lineAttrs}>${mark}<span class="line-text">${escapeAttr(text)}</span></div>`;
}

export function renderPropLayer(prop, beat, options = {}) {
  const timing = layerTiming(prop, beat);
  const layout = prop.layout || {};
  const normalizedOffset = (value, offset = 0) => {
    const numeric = Number(value);
    const adjusted = numeric + Number(offset || 0);
    if (Number.isFinite(adjusted) && Math.abs(adjusted) <= 1) return `${adjusted * 50}%`;
    return value;
  };
  const scale = Number(prop.scale ?? 1);
  const layoutScale = Number(layout.scale);
  const inferredWidth = Number.isFinite(layoutScale) && layoutScale > 0 && layoutScale <= 2
    ? layoutScale * 1024
    : 180;
  const resolvedWidth = Number.isFinite(Number(prop.width))
    ? Number(prop.width)
    : inferredWidth;
  const stageStyle = anchorStyle(
    prop.anchor || layout.anchor || "center",
    prop.x ?? normalizedOffset(layout.x, options.layoutOffsetX),
    prop.y ?? normalizedOffset(layout.y),
  );
  const fixedCentering = Number.isFinite(resolvedWidth)
    ? `translate:none;margin-left:${-resolvedWidth / 2}px;margin-top:${-resolvedWidth / 2}px;`
    : "";
  return `        <img id="${escapeAttr(beat.beat_id)}-${escapeAttr(prop.id)}" class="support-layer prop-layer ${escapeAttr(prop.type || "prop")}" data-component="prop" data-layer-kind="prop" data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(prop.motion?.enter || "fade")}" data-layer-enter-duration="${Number(prop.motion?.enter_duration ?? 0.38)}" data-layer-enter-ease="${escapeAttr(prop.motion?.enter_ease || "power3.out")}" data-layer-exit="${escapeAttr(prop.motion?.exit || "fade")}" data-layer-exit-duration="${Number(prop.motion?.exit_duration ?? 0.22)}" src="${escapeAttr(prop.image_file)}" alt="" style="${stageStyle}${fixedCentering}width:${cssLength(prop.width, inferredWidth)};height:auto;--layer-scale:${Number.isFinite(scale) ? scale : 1};">`;
}

export function renderTextLayer(textLayer, beat) {
  const timing = layerTiming(textLayer, beat);
  const role = String(textLayer.role || "emphasis");
  const scale = Number(textLayer.scale ?? textLayer.layout?.scale ?? 1);
  const anchor = textLayer.anchor || textLayer.layout?.anchor || "center";
  const x = textLayer.x ?? textLayer.layout?.x;
  const y = textLayer.y ?? textLayer.layout?.y;
  return `        <div id="${escapeAttr(beat.beat_id)}-${escapeAttr(textLayer.id)}" class="support-layer kinetic-text text-role-${escapeAttr(role)}" data-component="kinetic-text" data-layer-kind="text" data-text-role="${escapeAttr(role)}" data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(textLayer.motion?.enter || "reveal")}" data-layer-enter-duration="${Number(textLayer.motion?.enter_duration ?? 0.36)}" data-layer-enter-ease="${escapeAttr(textLayer.motion?.enter_ease || "power3.out")}" data-layer-exit="${escapeAttr(textLayer.motion?.exit || "fade")}" data-layer-exit-duration="${Number(textLayer.motion?.exit_duration ?? 0.2)}" style="${anchorStyle(anchor, x, y)}--layer-scale:${Number.isFinite(scale) ? scale : 1};">${escapeAttr(textLayer.text)}</div>`;
}

export function renderEffectLayer(effect, beat) {
  const timing = layerTiming(effect, beat);
  const intensity = Number(effect.intensity ?? 0.35);
  const symbol = effect.symbol ? `data-effect-symbol="${escapeAttr(effect.symbol)}"` : "";
  return `        <div id="${escapeAttr(beat.beat_id)}-${escapeAttr(effect.id)}" class="support-layer effect-layer ${escapeAttr(effect.type || "glow")}" data-component="effect" data-layer-kind="effect" data-effect-target="${escapeAttr(effect.target || "scene")}" ${symbol} data-layer-start="${timing.start}" data-layer-duration="${timing.duration}" data-layer-enter="${escapeAttr(effect.motion?.enter || "fade")}" data-layer-enter-duration="${Number(effect.motion?.enter_duration ?? 0.34)}" data-layer-enter-ease="${escapeAttr(effect.motion?.enter_ease || "power2.out")}" data-layer-exit="${escapeAttr(effect.motion?.exit || "fade")}" data-layer-exit-duration="${Number(effect.motion?.exit_duration ?? 0.22)}" style="${anchorStyle(effect.anchor || "center", effect.x, effect.y)}--effect-opacity:${Number.isFinite(intensity) ? intensity : 0.35};"></div>`;
}
