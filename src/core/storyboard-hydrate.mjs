import { defaultLayerMotion, defaultMotion, STANDARD_MODES } from "./storyboard-contract.mjs";
import { normalizeMotionPlan } from "../motion-system/motion-grammar.mjs";
import { motionDefaultsFromEnergy } from "../motion-system/energy-defaults.mjs";
import { cardMotionDefaults } from "../motion-system/card-motion-table.mjs";
import { resolveVisualSystem } from "../visual-system/presets.mjs";

export { STANDARD_MODES };

/**
 * Resolve the project/beat visual mode.
 * Schema 1.1 accepts only `full-image` | `enclosed`. No legacy aliases.
 */
export function resolveMode(value, fallback = "enclosed") {
  const raw = String(value ?? fallback).trim();
  return raw || fallback;
}

/**
 * Resolve scene.type from an explicit value or from the beat/project mode.
 * `board` is animation/text-led: no required scene image.
 */
export function resolveSceneType(value, mode = "enclosed") {
  const raw = String(value ?? "").trim();
  if (raw === "full_frame") return "full_frame";
  if (raw === "micro_scene") return "micro_scene";
  if (raw === "board") return "board";
  return resolveMode(mode) === "full-image" ? "full_frame" : "micro_scene";
}

function defaultBoardMotion() {
  return {
    mode: "static",
    enter: "fade",
    enter_duration: 0.3,
    hold: "none",
    exit: "none",
    exit_duration: 0.25,
    intensity: 0,
  };
}

export function getBeatScene(beat) {
  return beat.scene || {};
}

function hydrateLayer(layer, kind, director = {}) {
  const defaults = defaultLayerMotion(kind);
  const cardDefaults = kind === "card" ? cardMotionDefaults(layer.type, director, layer) : {};
  return {
    ...layer,
    motion: {
      ...defaults,
      ...cardDefaults,
      ...(layer.motion || {}),
    },
  };
}

/**
 * Fill defaults so a Schema 1.1 beat is complete for review / hash / compile.
 * Energy band/direction seed motion defaults; explicit beat.motion wins.
 */
export function hydrateBeat(beat, projectMode = "enclosed", index = 0, visualSystem = {}) {
  const visualMode = resolveMode(beat.visual_mode ?? projectMode);
  const scene = getBeatScene(beat);
  const sceneType = resolveSceneType(scene.type, visualMode);
  const director = beat.director || {};
  const seededMotion = sceneType === "board"
    ? defaultBoardMotion()
    : {
      ...defaultMotion(visualMode),
      ...motionDefaultsFromEnergy(director, visualMode),
    };
  const motion = {
    ...seededMotion,
    ...(beat.motion || {}),
  };
  return {
    ...beat,
    visual_mode: visualMode,
    scene: {
      ...scene,
      type: sceneType,
    },
    props: (beat.props || []).map((item) => hydrateLayer(item, "prop", director)),
    text_layers: (beat.text_layers || []).map((item) => hydrateLayer(item, "text", director)),
    cards: (beat.cards || []).map((item) => hydrateLayer(item, "card", director)),
    effects: (beat.effects || []).map((item) => hydrateLayer(item, "effect", director)),
    caption: {
      enabled: false,
      ...(beat.caption || {}),
      motion: {
        ...defaultLayerMotion("caption"),
        ...(beat.caption?.motion || {}),
      },
    },
    motion: normalizeMotionPlan(motion, visualSystem),
    transition_in: {
      type: index === 0 ? "none" : "crossfade",
      duration: index === 0 ? 0 : 0.32,
      ...(beat.transition_in || {}),
    },
  };
}

/**
 * Assemble an authoring-time storyboard into a complete runtime model:
 * resolved visual_system, motion phases, layer defaults, directing_plan fillers.
 */
export function hydrateStoryboard(storyboard) {
  const mode = resolveMode(storyboard.mode);
  const visualSystem = resolveVisualSystem({ ...storyboard, mode });
  const rawBeats = storyboard.beats || [];
  const heroBeatIds = rawBeats
    .filter((beat) => beat.director?.hero_moment === true)
    .map((beat) => beat.beat_id);
  const transitionVocabulary = [...new Set(
    rawBeats.map((beat) => beat.transition_in?.type).filter((type) => type && type !== "none"),
  )];
  return {
    ...storyboard,
    schema_version: "1.1",
    mode,
    visual_system: visualSystem,
    directing_plan: {
      opening_strategy: "",
      hero_beat_ids: heroBeatIds,
      transition_vocabulary: transitionVocabulary,
      pacing_rules: {},
      final_frame: rawBeats.at(-1)?.director?.final_still || "",
      ...(storyboard.directing_plan || {}),
    },
    beats: rawBeats.map((beat, index) => hydrateBeat(beat, mode, index, visualSystem)),
  };
}
