export const LIST_RECIPE_IDS = Object.freeze(["list-sequence"]);

export const LIST_RECIPES = Object.freeze({
  "list-sequence": Object.freeze({
    id: "list-sequence",
    variants: Object.freeze(["sequence", "stepwise", "list-sequence"]),
    min_items: 2,
    max_items: 6,
    timing: Object.freeze({
      low: Object.freeze({ item_enter: 0.36, item_gap: 0.62, previous_dim: 0.24, final_hold: 0.8 }),
      medium: Object.freeze({ item_enter: 0.3, item_gap: 0.5, previous_dim: 0.22, final_hold: 1 }),
      high: Object.freeze({ item_enter: 0.24, item_gap: 0.4, previous_dim: 0.18, final_hold: 1.5 }),
    }),
  }),
});

export function getListRecipe(id) {
  return LIST_RECIPES[id] || null;
}

export function listListRecipeIds() {
  return [...LIST_RECIPE_IDS];
}

export function listRecipeTiming(band = "medium") {
  const recipe = LIST_RECIPES["list-sequence"];
  return recipe.timing[band] || recipe.timing.medium;
}

export function resolveListRecipe(card = {}, director = {}) {
  const recipe = LIST_RECIPES["list-sequence"];
  if (card.type !== "list") return null;
  const variant = String(card.variant || "").trim().toLowerCase();
  const explicit = recipe.variants.includes(variant) || card.motion?.enter === "stagger_list";
  if (!explicit) return null;
  const items = Array.isArray(card.lines) ? card.lines.map((line) => String(line ?? "").trim()).filter(Boolean) : [];
  if (items.length < recipe.min_items || items.length > recipe.max_items) return null;
  const band = String(director.energy_band || "medium");
  return {
    recipe_id: recipe.id,
    items,
    timing: listRecipeTiming(band),
  };
}

export function listSequenceEnterSpan(card = {}, band = "medium") {
  const plan = resolveListRecipe(card, { energy_band: band });
  if (!plan) return null;
  const { item_enter: enter, item_gap: gap } = plan.timing;
  return Number((0.18 + enter + gap * Math.max(0, plan.items.length - 1)).toFixed(3));
}
