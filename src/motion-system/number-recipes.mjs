export const NUMBER_RECIPE_IDS = Object.freeze(["number-reveal"]);

export const NUMBER_RECIPES = Object.freeze({
  "number-reveal": Object.freeze({
    id: "number-reveal",
    variants: Object.freeze(["number", "metric", "number-reveal"]),
    energy_bands: Object.freeze(["low", "medium", "high"]),
    timing: Object.freeze({
      low: Object.freeze({ count_duration: 0.9, unit_delay: 0.16, settle_duration: 0.24, progress_duration: 0.9 }),
      medium: Object.freeze({ count_duration: 0.7, unit_delay: 0.13, settle_duration: 0.22, progress_duration: 0.7 }),
      high: Object.freeze({ count_duration: 0.5, unit_delay: 0.1, settle_duration: 0.18, progress_duration: 0.5 }),
    }),
    max_decimals: 3,
  }),
});

const NUMBER_EXPRESSION = /^\s*([^\d+\-]*?)?([+\-]?\d[\d,]*(?:\.\d+)?)(?:\s*(%|％|倍|万|亿|元|秒|分钟|小时|天|个|项|人|次))?\s*(.*?)\s*$/u;
const PURE_NUMBER_EXPRESSION = /^\s*[+\-]?\d[\d,]*(?:\.\d+)?\s*(?:%|％|倍|万|亿|元|秒|分钟|小时|天|个|项|人|次)\s*$/u;

function linesOf(card = {}) {
  if (Array.isArray(card.lines)) return card.lines.map((line) => String(line ?? "")).filter(Boolean);
  return card.text ? [String(card.text)] : [];
}

function decimalsOf(raw) {
  return Math.min(NUMBER_RECIPES["number-reveal"].max_decimals, String(raw).split(".")[1]?.length || 0);
}

export function getNumberRecipe(id) {
  return NUMBER_RECIPES[id] || null;
}

export function listNumberRecipeIds() {
  return [...NUMBER_RECIPE_IDS];
}

export function numberRecipeTiming(band = "medium") {
  const recipe = NUMBER_RECIPES["number-reveal"];
  return recipe.timing[band] || recipe.timing.medium;
}

/** Resolve only explicit number variants or a safely isolated evidence value. */
export function resolveNumberRecipe(card = {}, director = {}) {
  const recipe = NUMBER_RECIPES["number-reveal"];
  const variant = String(card.variant || "").trim().toLowerCase();
  const lines = linesOf(card);
  const source = lines[0] || "";
  const explicit = recipe.variants.includes(variant);
  const safeImplicit = card.type === "evidence" && PURE_NUMBER_EXPRESSION.test(source);
  if (!explicit && !safeImplicit) return null;
  const match = source.match(NUMBER_EXPRESSION);
  if (!match) return null;
  const numericText = match[2].replace(/,/g, "");
  const value = Number(numericText);
  if (!Number.isFinite(value)) return null;
  const unit = match[3] === "％" ? "%" : (match[3] || "");
  const label = String(card.title || match[1] || "").trim();
  const tail = String(match[4] || "").trim();
  const explanation = [tail, ...lines.slice(1)].filter(Boolean);
  const band = String(director.energy_band || "medium");
  return {
    recipe_id: recipe.id,
    value,
    decimals: decimalsOf(numericText),
    unit,
    label,
    explanation,
    progress_ratio: unit === "%" ? Math.max(0, Math.min(1, value / 100)) : null,
    timing: numberRecipeTiming(band),
  };
}
