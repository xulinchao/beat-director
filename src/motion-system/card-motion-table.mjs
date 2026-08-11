import { ENERGY_BANDS } from "../core/storyboard-contract.mjs";
import { resolveNumberRecipe } from "./number-recipes.mjs";
import { listSequenceEnterSpan } from "./list-recipes.mjs";
import { contrastSequenceEnterSpan } from "./contrast-recipes.mjs";
import { semanticRecipeEnterSpan } from "./semantic-recipes.mjs";
import { resolveMotionRecipe } from "./motion-library.mjs";

/**
 * card_type x energy -> card entrance choreography defaults.
 * "What the sentence is doing" picks the move; the energy band picks the numbers.
 * Explicit card.motion.* always wins (applied on top in hydrate).
 *
 * Cadence numbers are ported from video-shotcraft demo sources (30fps frames -> seconds):
 * per-item flight ~8f + settle ~6f (deck-deal-flyin), landing rest doctrine
 * "hold >= 45f, double the hold for heavy hits" (slam-entrance-moves).
 */
export const CARD_BAND_TIMING = Object.freeze({
  low: Object.freeze({ enter_duration: 0.55, stagger: 0.42, hold_after: 0.8 }),
  medium: Object.freeze({ enter_duration: 0.42, stagger: 0.34, hold_after: 1.0 }),
  high: Object.freeze({ enter_duration: 0.3, stagger: 0.26, hold_after: 1.5 }),
});

/**
 * Default: whole-card entrance. Line-by-line (`rise_lines` / `stagger_list`)
 * is opt-in via explicit `card.motion.enter` when the viewer must process
 * items one-by-one (stepwise cognition) — not the default for enumerations.
 */
export const CARD_TYPE_ENTER = Object.freeze({
  quote: "reveal",
  principle: "reveal",
  closing: "reveal",
  list: "reveal",
  evidence: "reveal",
  contrast: "reveal",
  question: "fade",
  note: "fade",
  concept: "reveal",
  definition: "reveal",
  warning: "reveal",
});

/**
 * Line choreography constants used by the timeline compiler for
 * rise_lines / stagger_list. Keep in sync with hyperframes-timeline.mjs
 * (a unit test locks the pairing).
 */
export const LINE_CHOREO = Object.freeze({
  lead_in: 0.18,
  line_duration: 0.34,
  list_duration: 0.3,
});

export function resolveEnergyBand(director = {}) {
  const band = String(director?.energy_band || "").trim();
  return ENERGY_BANDS.has(band) ? band : "medium";
}

/**
 * Default motion for a card given its type and the beat's director energy.
 * The slam upgrade is deliberately narrow: only high band + slam direction
 * (or an explicit slam-direction warning) earns the heavy hit, so the
 * "<= 2-3 slams per film" budget stays enforceable by quality checks.
 */
export function cardMotionDefaults(cardType, director = {}, card = {}) {
  const band = resolveEnergyBand(director);
  const timing = CARD_BAND_TIMING[band];
  const type = String(cardType || "concept").trim();
  const direction = String(director?.energy_direction || "").trim();
  let enter = CARD_TYPE_ENTER[type] || "reveal";
  if (direction === "slam" && (band === "high" || type === "warning")) enter = "slap";
  const defaults = {
    enter,
    enter_duration: timing.enter_duration,
    stagger: timing.stagger,
    hold_after: timing.hold_after,
  };
  const library = resolveMotionRecipe(card, director);
  return library
    ? { ...defaults, ...library.motion }
    : defaults;
}

/** Seconds from card entrance start until every element has settled. */
export function cardEnterSpan(card, band = "medium") {
  const timing = CARD_BAND_TIMING[band] || CARD_BAND_TIMING.medium;
  const numberPlan = resolveNumberRecipe(card, { energy_band: band });
  if (numberPlan) {
    return Number((0.18 + numberPlan.timing.count_duration + numberPlan.timing.settle_duration).toFixed(3));
  }
  const semanticSpan = semanticRecipeEnterSpan(card, { energy_band: band });
  if (semanticSpan != null) return semanticSpan;
  const listSpan = listSequenceEnterSpan(card, band);
  if (listSpan != null) return listSpan;
  const contrastSpan = contrastSequenceEnterSpan(card, band);
  if (contrastSpan != null) return contrastSpan;
  const motion = card?.motion || {};
  const enter = motion.enter || "reveal";
  const lineCount = Array.isArray(card?.lines) ? card.lines.length : card?.text ? 1 : 0;
  if ((enter === "rise_lines" || enter === "stagger_list") && lineCount > 0) {
    const stagger = Number(motion.stagger ?? timing.stagger);
    const perLine = enter === "rise_lines" ? LINE_CHOREO.line_duration : LINE_CHOREO.list_duration;
    return Number((LINE_CHOREO.lead_in + perLine + stagger * Math.max(0, lineCount - 1)).toFixed(3));
  }
  return Number(motion.enter_duration ?? timing.enter_duration);
}

/** Minimum seconds between this card's entrance and the next competing entrance. */
export function cardMinGap(card, band = "medium") {
  const timing = CARD_BAND_TIMING[band] || CARD_BAND_TIMING.medium;
  const holdAfter = Number(card?.motion?.hold_after ?? timing.hold_after);
  return Number((cardEnterSpan(card, band) + holdAfter).toFixed(3));
}
