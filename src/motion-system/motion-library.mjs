import { ENERGY_BANDS } from "../core/storyboard-contract.mjs";

/**
 * Curated, reusable motion library for support layers.
 *
 * Recipe ids are carried through the existing card.variant field as
 * `motion:<id>`. This keeps Schema 1.1 stable while allowing the compiler to
 * select richer choreography than the small enter enum alone can express.
 */
export const MOTION_RECIPE_PREFIX = "motion:";

const BAND_TIMING = Object.freeze({
  low: Object.freeze({ enter_duration: 0.58, stagger: 0.16, hold_after: 0.8 }),
  medium: Object.freeze({ enter_duration: 0.42, stagger: 0.12, hold_after: 1 }),
  high: Object.freeze({ enter_duration: 0.3, stagger: 0.09, hold_after: 1.35 }),
});

const RECIPE_LIST = [
  {
    id: "fade-up",
    label: "轻抬入场",
    target: ["card", "text", "list"],
    intent_keywords: ["自然出现", "柔和", "explain"],
    avoid_when: ["需要强烈冲击", "同一画面已有多个入场"],
    restraint: { max_per_beat: 2, max_simultaneous: 2 },
    effect: "fade-up",
    enter: "rise",
  },
  {
    id: "slide-left",
    label: "左向接入",
    target: ["card", "text", "callout"],
    intent_keywords: ["从左侧进入", "接力", "handoff"],
    avoid_when: ["卡片没有明确方向", "主体已经向左运动"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "slide-left",
    enter: "slide_left",
  },
  {
    id: "slide-right",
    label: "右向接入",
    target: ["card", "text", "callout"],
    intent_keywords: ["从右侧进入", "接力", "handoff"],
    avoid_when: ["卡片没有明确方向", "主体已经向右运动"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "slide-right",
    enter: "slide_right",
  },
  {
    id: "stamp-pop",
    label: "印章落定",
    target: ["quote", "warning", "principle", "closing"],
    intent_keywords: ["结论", "警告", "重音", "落定", "stamp"],
    avoid_when: ["低能量解释", "连续两个 Beat 都在强调"],
    restraint: { max_per_beat: 1, max_per_film: 3 },
    effect: "stamp",
    enter: "slap",
    ease: "back.out(1.55)",
  },
  {
    id: "spring-pop",
    label: "弹簧弹出",
    target: ["concept", "metric", "callout"],
    intent_keywords: ["活泼", "有生命力", "playful", "spring"],
    avoid_when: ["严肃结论", "同一视口已有弹性动画"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "spring",
    enter: "reveal",
    ease: "back.out(1.35)",
  },
  {
    id: "typewriter-reveal",
    label: "逐行打字",
    target: ["quote", "definition", "evidence", "text"],
    intent_keywords: ["逐字出现", "记录", "日志", "typewriter"],
    avoid_when: ["长段落", "需要一眼读完的结论"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "typewriter",
    enter: "fade",
    ease: "power2.out",
  },
  {
    id: "marker-sweep",
    label: "标记扫过",
    target: ["concept", "principle", "definition", "text"],
    intent_keywords: ["划重点", "highlight", "marker", "强调短语"],
    avoid_when: ["整张卡都是重点", "没有明确的一条主张"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "marker",
    enter: "reveal",
    ease: "power3.out",
  },
  {
    id: "cascade-lines",
    label: "阶梯逐行",
    target: ["list", "process", "text"],
    intent_keywords: ["步骤", "过程", "逐项", "cascade"],
    avoid_when: ["集合只需要整体出现", "项目超过 6 项"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "cascade",
    enter: "reveal",
    ease: "power3.out",
  },
  {
    id: "split-lines",
    label: "两侧分开",
    target: ["contrast", "comparison", "text"],
    intent_keywords: ["对比", "A/B", "两侧", "split"],
    avoid_when: ["只有一个信息单元", "画面已经左右分栏"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "split",
    enter: "reveal",
    ease: "power3.out",
  },
  {
    id: "focus-pulse",
    label: "聚焦脉冲",
    target: ["question", "warning", "callout", "text"],
    intent_keywords: ["注意", "问题", "聚焦", "focus"],
    avoid_when: ["同一 Beat 已有 emphasis", "装饰性提醒"],
    restraint: { max_per_beat: 1, max_per_film: 4 },
    effect: "focus",
    enter: "reveal",
    ease: "power3.out",
  },
  {
    id: "quote-breath",
    label: "金句呼吸",
    target: ["quote", "closing"],
    intent_keywords: ["金句", "引用", "停顿", "quote"],
    avoid_when: ["普通解释句", "金句连续出现"],
    restraint: { max_per_beat: 1, max_per_film: 3 },
    effect: "quote",
    enter: "fade",
    ease: "power2.out",
  },
  {
    id: "flip-in",
    label: "翻页入场",
    target: ["definition", "concept", "text"],
    intent_keywords: ["转折", "换个角度", "翻页", "flip"],
    avoid_when: ["手绘整页风格", "同一镜头已有 3D 旋转"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "flip",
    enter: "reveal",
    ease: "power3.out",
  },
  {
    id: "underline-sweep",
    label: "下划线扫入",
    target: ["quote", "principle", "closing", "text"],
    intent_keywords: ["结论线", "落笔", "underline"],
    avoid_when: ["卡片已经有复杂装饰线"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "underline",
    enter: "reveal",
    ease: "power3.out",
  },
  {
    id: "stack-deal",
    label: "卡片发牌",
    target: ["list", "collection", "text"],
    intent_keywords: ["一组卡片", "集合", "发牌", "deal"],
    avoid_when: ["只有一个卡片", "需要逐项阅读的步骤"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "deal",
    enter: "reveal",
    ease: "back.out(1.25)",
  },
  {
    id: "word-focus",
    label: "逐项聚焦",
    target: ["list", "quote", "text"],
    intent_keywords: ["逐个强调", "关键词接力", "focus sequence"],
    avoid_when: ["所有行同等重要", "长段落"],
    restraint: { max_per_beat: 1, max_simultaneous: 1 },
    effect: "word-focus",
    enter: "reveal",
    ease: "power3.out",
  },
];

export const MOTION_RECIPES = Object.freeze(Object.fromEntries(
  RECIPE_LIST.map((recipe) => [recipe.id, Object.freeze({
    ...recipe,
    target: Object.freeze([...recipe.target]),
    intent_keywords: Object.freeze([...recipe.intent_keywords]),
    avoid_when: Object.freeze([...recipe.avoid_when]),
    restraint: Object.freeze({ ...recipe.restraint }),
  })]),
));

export const MOTION_RECIPE_IDS = Object.freeze(RECIPE_LIST.map((recipe) => recipe.id));

function explicitRecipeId(card = {}) {
  const variant = String(card.variant || "").trim();
  return variant.startsWith(MOTION_RECIPE_PREFIX)
    ? variant.slice(MOTION_RECIPE_PREFIX.length).trim()
    : "";
}

export function getMotionRecipe(id) {
  return MOTION_RECIPES[String(id || "").trim()] || null;
}

export function listMotionRecipeIds() {
  return [...MOTION_RECIPE_IDS];
}

export function motionRecipeId(card = {}) {
  return explicitRecipeId(card) || null;
}

export function resolveMotionRecipe(card = {}, director = {}) {
  const id = explicitRecipeId(card);
  const recipe = getMotionRecipe(id);
  if (!recipe) return null;
  const band = ENERGY_BANDS.has(String(director.energy_band || "")) ? String(director.energy_band) : "medium";
  const timing = BAND_TIMING[band];
  return {
    ...recipe,
    recipe_id: recipe.id,
    band,
    timing,
    motion: {
      enter: recipe.enter,
      enter_duration: timing.enter_duration,
      enter_ease: recipe.ease,
      stagger: timing.stagger,
      hold_after: timing.hold_after,
    },
  };
}

export function applyMotionRecipe(item = {}, recipeId) {
  if (!getMotionRecipe(recipeId)) throw new Error(`Unknown motion recipe: ${recipeId}`);
  return {
    ...item,
    variant: `${MOTION_RECIPE_PREFIX}${recipeId}`,
  };
}

/** Deterministic starting suggestion for the skill; explicit selection wins. */
export function recommendMotionRecipe(card = {}, director = {}) {
  if (explicitRecipeId(card)) return explicitRecipeId(card);
  const type = String(card.type || "").trim();
  const job = String(director.visual_job || "").trim();
  if (type === "warning") return "stamp-pop";
  if (type === "question") return "focus-pulse";
  if (type === "quote" || type === "closing") return "quote-breath";
  if (type === "contrast" || job === "contrast") return "split-lines";
  if (type === "list" && (job === "process" || (card.lines || []).length >= 3)) return "cascade-lines";
  if (job === "turn") return "flip-in";
  if (job === "attention") return "focus-pulse";
  return "fade-up";
}
