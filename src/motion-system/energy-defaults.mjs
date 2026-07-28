import { ENERGY_BANDS, ENERGY_DIRECTIONS } from "../core/storyboard-contract.mjs";

/**
 * Map director energy fields into motion defaults.
 * Explicit beat.motion.* always wins over these values (applied underneath in hydrate).
 */
export const ENERGY_BAND_MOTION = Object.freeze({
  low: Object.freeze({
    intensity: 0.08,
    enter_duration: 0.55,
    enter_ease: "sine.out",
  }),
  medium: Object.freeze({
    intensity: 0.14,
    enter_duration: 0.42,
    enter_ease: "power3.out",
  }),
  high: Object.freeze({
    intensity: 0.28,
    enter_duration: 0.28,
    enter_ease: "power4.out",
  }),
});

/** Direction nudges on top of band (still overridable by author motion). */
const DIRECTION_NUDGE = Object.freeze({
  slam: Object.freeze({ enter: "fade_scale", enter_duration_scale: 0.85 }),
  reveal: Object.freeze({ enter: "fade", enter_duration_scale: 1.15 }),
  build: Object.freeze({ enter: "fade_scale", enter_duration_scale: 1 }),
  breathe: Object.freeze({ enter: "fade", enter_duration_scale: 1.25, intensity_scale: 0.75 }),
  flow: Object.freeze({ hold: "slow_pan_right", enter_duration_scale: 1.1 }),
  contrast: Object.freeze({ enter: "fade_scale", enter_duration_scale: 1 }),
});

export function motionDefaultsFromEnergy(director = {}, mode = "enclosed") {
  const band = String(director.energy_band || "").trim();
  const direction = String(director.energy_direction || "").trim();
  if (!ENERGY_BANDS.has(band) && !ENERGY_DIRECTIONS.has(direction)) return {};

  const bandDefaults = ENERGY_BANDS.has(band) ? { ...ENERGY_BAND_MOTION[band] } : { ...ENERGY_BAND_MOTION.medium };
  const nudge = ENERGY_DIRECTIONS.has(direction) ? DIRECTION_NUDGE[direction] : null;
  const out = { ...bandDefaults };

  if (nudge?.enter) out.enter = nudge.enter;
  if (nudge?.hold && mode === "full-image") out.hold = nudge.hold;
  if (Number.isFinite(nudge?.enter_duration_scale)) {
    out.enter_duration = Number((out.enter_duration * nudge.enter_duration_scale).toFixed(3));
  }
  if (Number.isFinite(nudge?.intensity_scale)) {
    out.intensity = Number((out.intensity * nudge.intensity_scale).toFixed(3));
  }

  // Keep high band from looking identical to medium when direction is breathe.
  if (band === "high" && direction === "breathe") {
    out.intensity = Math.min(out.intensity, ENERGY_BAND_MOTION.medium.intensity);
  }

  return out;
}