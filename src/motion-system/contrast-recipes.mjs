export const CONTRAST_RECIPE_IDS = Object.freeze(["contrast-sequence"]);

export const CONTRAST_RECIPES = Object.freeze({
  "contrast-sequence": Object.freeze({
    id: "contrast-sequence",
    variants: Object.freeze(["compare", "comparison", "contrast-sequence"]),
    horizontal_variants: Object.freeze(["left-right", "split-horizontal"]),
    vertical_variants: Object.freeze(["top-bottom", "split-vertical", "stacked"]),
    timing: Object.freeze({
      low: Object.freeze({ divider_enter: 0.28, side_enter: 0.38, side_gap: 0.7, previous_dim: 0.26, conclusion_enter: 0.3 }),
      medium: Object.freeze({ divider_enter: 0.24, side_enter: 0.32, side_gap: 0.56, previous_dim: 0.22, conclusion_enter: 0.26 }),
      high: Object.freeze({ divider_enter: 0.18, side_enter: 0.24, side_gap: 0.42, previous_dim: 0.18, conclusion_enter: 0.22 }),
    }),
  }),
});

function linesOf(card = {}) {
  if (Array.isArray(card.lines)) return card.lines.map((line) => String(line ?? "").trim()).filter(Boolean);
  return card.text ? [String(card.text).trim()].filter(Boolean) : [];
}

export function getContrastRecipe(id) {
  return CONTRAST_RECIPES[id] || null;
}

export function listContrastRecipeIds() {
  return [...CONTRAST_RECIPE_IDS];
}

export function contrastRecipeTiming(band = "medium") {
  const recipe = CONTRAST_RECIPES["contrast-sequence"];
  return recipe.timing[band] || recipe.timing.medium;
}

export function resolveContrastRecipe(card = {}, director = {}) {
  if (card.type !== "contrast") return null;
  const sides = linesOf(card);
  if (sides.length !== 2) return null;
  const recipe = CONTRAST_RECIPES["contrast-sequence"];
  const variant = String(card.variant || "").trim().toLowerCase();
  const layout = recipe.vertical_variants.includes(variant) ? "top-bottom" : "left-right";
  const band = String(director.energy_band || "medium");
  return {
    recipe_id: recipe.id,
    layout,
    sides,
    conclusion: String(card.title || "").trim(),
    timing: contrastRecipeTiming(band),
  };
}

export function contrastSequenceEnterSpan(card = {}, band = "medium") {
  const plan = resolveContrastRecipe(card, { energy_band: band });
  if (!plan) return null;
  const lead = 0.14;
  const leftAt = lead + plan.timing.divider_enter * 0.45;
  const rightEnd = leftAt + plan.timing.side_gap + plan.timing.side_enter;
  const conclusionSpan = plan.conclusion ? 0.08 + plan.timing.conclusion_enter : 0;
  return Number((rightEnd + conclusionSpan).toFixed(3));
}
