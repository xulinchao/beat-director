export const SEMANTIC_RECIPE_IDS = Object.freeze([
  "process-flow",
  "cause-effect",
  "converge-center",
  "diverge-branches",
  "filter-pass",
  "hierarchy-expand",
  "turn-reframe",
  "quote-emphasis",
  "question-hold",
]);

const BAND_TIMING = Object.freeze({
  low: Object.freeze({ item_enter: 0.36, item_gap: 0.62, connector_enter: 0.28, settle: 0.3, final_hold: 0.9 }),
  medium: Object.freeze({ item_enter: 0.3, item_gap: 0.5, connector_enter: 0.24, settle: 0.26, final_hold: 1.1 }),
  high: Object.freeze({ item_enter: 0.24, item_gap: 0.4, connector_enter: 0.18, settle: 0.22, final_hold: 1.4 }),
});

function recipe(id, { variants = [id], types, min = 1, max = 6, jobs = [], requiresTitle = false } = {}) {
  return Object.freeze({
    id,
    variants: Object.freeze(variants),
    card_types: Object.freeze(types),
    min_items: min,
    max_items: max,
    visual_jobs: Object.freeze(jobs),
    requires_title: requiresTitle,
    timing: BAND_TIMING,
  });
}

export const SEMANTIC_RECIPES = Object.freeze({
  "process-flow": recipe("process-flow", { variants: ["process", "flow", "process-flow"], types: ["list"], min: 2, max: 6, jobs: ["process"] }),
  "cause-effect": recipe("cause-effect", { variants: ["cause", "causal", "cause-effect"], types: ["concept", "evidence"], min: 2, max: 4, jobs: ["cause_effect"] }),
  "converge-center": recipe("converge-center", { variants: ["converge", "aggregate", "converge-center"], types: ["concept", "list"], min: 2, max: 6, jobs: ["accumulate"], requiresTitle: true }),
  "diverge-branches": recipe("diverge-branches", { variants: ["diverge", "scatter", "diverge-branches"], types: ["concept", "list"], min: 2, max: 5, requiresTitle: true }),
  "filter-pass": recipe("filter-pass", { variants: ["filter", "funnel", "filter-pass"], types: ["list", "evidence"], min: 2, max: 6 }),
  "hierarchy-expand": recipe("hierarchy-expand", { variants: ["hierarchy", "tree", "hierarchy-expand"], types: ["list", "concept"], min: 2, max: 5, requiresTitle: true }),
  "turn-reframe": recipe("turn-reframe", { variants: ["turn", "reframe", "turn-reframe"], types: ["concept", "principle"], min: 2, max: 2 }),
  "quote-emphasis": recipe("quote-emphasis", { variants: ["golden-quote", "quote-emphasis"], types: ["quote", "closing"], min: 1, max: 3 }),
  "question-hold": recipe("question-hold", { variants: ["question", "question-hold"], types: ["question"], min: 1, max: 3, jobs: ["question"] }),
});

function linesOf(card = {}) {
  const lines = Array.isArray(card.lines) ? card.lines : card.text ? [card.text] : [];
  return lines.map((line) => String(line ?? "").trim()).filter(Boolean);
}

function normalized(value) {
  return String(value ?? "").normalize("NFKC").replace(/[\s，。！？；：、,.!?;:“”'"（）()【】\[\]—…·]/g, "").toLocaleLowerCase("zh-CN");
}

function sourceLocalTime(beat, phrase) {
  const transcript = normalized(beat?.text);
  const keyword = normalized(phrase);
  const index = keyword ? transcript.indexOf(keyword) : -1;
  if (!transcript || index < 0) return null;
  return Number((Math.max(0, Number(beat.duration || 0)) * index / Math.max(1, transcript.length)).toFixed(3));
}

function explicitRecipe(card) {
  const variant = String(card.variant || "").trim().toLowerCase();
  return SEMANTIC_RECIPE_IDS.map((id) => SEMANTIC_RECIPES[id]).find((item) => item.variants.includes(variant)) || null;
}

function implicitRecipe(card, director) {
  const job = String(director.visual_job || "").trim();
  if (card.type === "question") return SEMANTIC_RECIPES["question-hold"];
  return SEMANTIC_RECIPE_IDS.map((id) => SEMANTIC_RECIPES[id]).find((item) =>
    item.visual_jobs.includes(job) && item.card_types.includes(String(card.type || ""))) || null;
}

export function getSemanticRecipe(id) {
  return SEMANTIC_RECIPES[id] || null;
}

export function listSemanticRecipeIds() {
  return [...SEMANTIC_RECIPE_IDS];
}

export function semanticRecipeTiming(id, band = "medium") {
  const recipe = getSemanticRecipe(id);
  return recipe?.timing?.[band] || recipe?.timing?.medium || null;
}

export function isExplicitSemanticVariant(card = {}) {
  return Boolean(explicitRecipe(card));
}

export function semanticRecipeIntent(card = {}, director = {}) {
  return (explicitRecipe(card) || implicitRecipe(card, director))?.id || null;
}

export function resolveSemanticRecipe(card = {}, director = {}) {
  const recipe = explicitRecipe(card) || implicitRecipe(card, director);
  if (!recipe || !recipe.card_types.includes(String(card.type || ""))) return null;
  const items = linesOf(card);
  const usesQuestionTitle = recipe.id === "question-hold" && !items.length && card.title;
  const questionFallback = usesQuestionTitle
    ? [String(card.title).trim()]
    : items;
  if (recipe.requires_title && !String(card.title || "").trim()) return null;
  if (questionFallback.length < recipe.min_items || questionFallback.length > recipe.max_items) return null;
  const band = ["low", "medium", "high"].includes(String(director.energy_band)) ? String(director.energy_band) : "medium";
  return {
    recipe_id: recipe.id,
    items: questionFallback,
    title: usesQuestionTitle ? "" : String(card.title || "").trim(),
    timing: semanticRecipeTiming(recipe.id, band),
  };
}

export function semanticRecipeEnterSpan(card = {}, director = {}) {
  const plan = resolveSemanticRecipe(card, director);
  if (!plan) return null;
  const timing = plan.timing;
  const lead = 0.16;
  const sequence = timing.item_enter + timing.item_gap * Math.max(0, plan.items.length - 1);
  return Number((lead + sequence + timing.connector_enter + timing.settle).toFixed(3));
}

export function semanticRecipeSchedule(card = {}, director = {}, beat = {}) {
  const plan = resolveSemanticRecipe(card, director);
  if (!plan) return null;
  const timing = plan.timing;
  const cardStart = Math.max(0, Number(card.start || 0));
  const lead = 0.16;
  const base = cardStart + lead;
  const fallbackStarts = plan.items.map((_, index) => {
    if (["diverge-branches", "hierarchy-expand"].includes(plan.recipe_id)) {
      return base + timing.item_enter + timing.connector_enter + index * timing.item_gap;
    }
    if (plan.recipe_id === "filter-pass" && index === plan.items.length - 1) {
      return base + Math.max(0, plan.items.length - 2) * timing.item_gap + timing.item_enter + timing.connector_enter;
    }
    if (plan.recipe_id === "turn-reframe" && index === 1) {
      return base + timing.item_enter + timing.settle + timing.connector_enter;
    }
    if (plan.recipe_id === "question-hold") return base + timing.connector_enter + index * timing.item_gap;
    return base + index * timing.item_gap;
  });
  const itemStarts = plan.items.map((item, index) => {
    const source = sourceLocalTime(beat, item);
    return Number(Math.max(cardStart, source == null ? fallbackStarts[index] : source).toFixed(3));
  });
  let titleStart = sourceLocalTime(beat, plan.title);
  titleStart = Math.max(cardStart, titleStart == null ? base : titleStart);
  if (plan.recipe_id === "converge-center") {
    titleStart = Math.max(titleStart, Math.max(...itemStarts) + timing.item_enter + timing.connector_enter);
  }
  return {
    ...plan,
    item_starts: itemStarts,
    title_start: Number(titleStart.toFixed(3)),
  };
}
