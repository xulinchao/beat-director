export const STANDARD_MODES = new Set(["full-image", "enclosed"]);
export const SCENE_TYPES = new Set(["full_frame", "micro_scene", "board"]);
export const SCENE_FITS = new Set(["cover", "contain"]);
export const MOTION_MODES = new Set(["camera", "layer", "static"]);
export const SCENE_ENTERS = new Set(["none", "fade", "fade_scale", "slide_left", "slide_right", "rise"]);
export const SCENE_HOLDS = new Set(["none", "slow_push_in", "slow_pan_left", "slow_pan_right", "slow_pull_out", "near_still", "gentle_float"]);
export const SCENE_EXITS = new Set(["none", "fade"]);
export const LAYER_ENTERS = new Set(["none", "fade", "fade_scale", "slide_left", "slide_right", "rise", "slap", "reveal", "rise_lines", "stagger_list"]);
export const LAYER_EXITS = new Set(["none", "fade"]);
export const TRANSITIONS = new Set(["none", "cut", "crossfade", "push_left", "push_right", "scale_swap"]);
export const IMAGE_SOURCES = new Set(["generated", "manual", "existing", "reuse"]);
export const CARD_TYPES = new Set(["concept", "definition", "quote", "contrast", "question", "list", "evidence", "principle", "warning", "closing", "note"]);
export const TEXT_ROLES = new Set(["emphasis", "hero"]);
export const CARD_OCCLUSION_STRATEGIES = new Set(["orbit", "handoff_hide", "deemphasize_scene", "shift_scene", "callout", "split_stage", "takeover"]);
export const EFFECT_TYPES = new Set(["glow", "mist", "pulse", "highlight", "question_mark"]);
export const SUPPORT_JOBS = new Set(["attention", "memory", "emotion", "relationship", "rhythm", "context"]);
export const FOCUS_TRANSITIONS = new Set(["none", "reveal", "disappear", "switch", "alternate"]);
export const ENERGY_DIRECTIONS = new Set(["slam", "reveal", "build", "breathe", "flow", "contrast"]);
export const ENERGY_BANDS = new Set(["high", "medium", "low"]);
export const MOTION_PHASES = Object.freeze(["enter", "hold", "emphasis", "exit", "handoff"]);

export function defaultMotion(mode) {
  if (mode === "full-image") {
    return {
      mode: "static",
      enter: "fade",
      enter_duration: 0.4,
      hold: "none",
      exit: "none",
      exit_duration: 0.35,
      intensity: 0,
    };
  }
  return {
    mode: "static",
    enter: "fade",
    enter_duration: 0.42,
    hold: "none",
    exit: "none",
    exit_duration: 0.35,
    intensity: 0,
  };
}

export function defaultLayerMotion(kind) {
  if (kind === "card") return { enter: "reveal", exit: "fade" };
  if (kind === "text") return { enter: "reveal", exit: "fade" };
  if (kind === "prop") return { enter: "fade", exit: "fade" };
  return { enter: "fade", exit: "fade" };
}
