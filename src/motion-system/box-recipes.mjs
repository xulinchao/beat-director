/**
 * BOX recipe timing registry — single source for holds/enters used by docs, tests, and future compiler.
 * Adding a recipe here without references/box-recipes.md + a unit test is forbidden (see recipe-intake.md).
 */
export const BOX_RECIPE_IDS = Object.freeze(["slam-stack"]);

export const BOX_RECIPES = Object.freeze({
  "slam-stack": Object.freeze({
    id: "slam-stack",
    energy_directions: Object.freeze(["slam", "build"]),
    energy_bands: Object.freeze(["medium", "high"]),
    enter_duration: 0.28,
    hold_after_hit: Object.freeze({ medium: 0.45, high: 0.6 }),
    final_hold: 0.7,
    prefer_item_count: Object.freeze([2, 3, 5]),
    max_items: 5,
  }),
});

export function getBoxRecipe(id) {
  return BOX_RECIPES[id] || null;
}

export function listBoxRecipeIds() {
  return [...BOX_RECIPE_IDS];
}

/** Minimum seconds between item hits for a band (enter is inside the gap budget). */
export function slamStackMinGap(band = "medium") {
  const recipe = BOX_RECIPES["slam-stack"];
  const hold = recipe.hold_after_hit[band] ?? recipe.hold_after_hit.medium;
  return Number((recipe.enter_duration + hold).toFixed(3));
}
