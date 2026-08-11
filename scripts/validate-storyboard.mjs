import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  CARD_OCCLUSION_STRATEGIES,
  CARD_TYPES,
  EFFECT_TYPES,
  ENERGY_BANDS,
  ENERGY_DIRECTIONS,
  FOCUS_TRANSITIONS,
  IMAGE_SOURCES,
  LAYER_ENTERS,
  LAYER_EXITS,
  MOTION_MODES,
  SCENE_ENTERS,
  SCENE_EXITS,
  SCENE_FITS,
  SCENE_HOLDS,
  SCENE_TYPES,
  STANDARD_MODES,
  SUPPORT_JOBS,
  TEXT_ROLES,
  TRANSITIONS,
} from "../src/core/storyboard-contract.mjs";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { analyzeStoryboardQuality } from "../src/core/storyboard-quality.mjs";
import { STAGE_ANCHORS } from "../src/core/stage-placement.mjs";
import {
  BOUNDARY_BEHAVIORS,
  CROP_POLICIES,
  DEPTH_MODELS,
  FLOW_AXES,
  FLOW_POLARITIES,
  HIERARCHY_MODES,
  MASS_COUNTS,
  NEGATIVE_SPACE_REGIONS,
  SPATIAL_RELATIONS,
  VISUAL_JOBS,
} from "../src/core/shot-bridge.mjs";
import {
  readStoryboard,
  readText,
  STORYBOARD_SCHEMA_VERSION,
  workspacePaths,
} from "../src/core/storyboard-io.mjs";

const root = process.cwd();
const allowMissingAssets = process.argv.includes("--allow-missing-assets");
const paths = workspacePaths(root);
let warningCount = 0;

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exitCode = 1;
}

function warn(message) {
  warningCount += 1;
  console.warn(`WARN ${message}`);
}

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim()) fail(`${label} is required`);
}

function requireArray(value, label) {
  if (!Array.isArray(value)) fail(`${label} must be an array`);
}

function finite(value, label, options = {}) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    fail(`${label} must be a finite number`);
    return NaN;
  }
  if (options.min != null && number < options.min) fail(`${label} must be >= ${options.min}`);
  if (options.max != null && number > options.max) fail(`${label} must be <= ${options.max}`);
  return number;
}

function checkEnum(value, allowed, label) {
  if (!allowed.has(value)) fail(`${label} is invalid: ${value}`);
}

function relativePath(value, label) {
  requireText(value, label);
  if (typeof value === "string" && (value.includes("..") || path.isAbsolute(value))) {
    fail(`${label} must be a project-relative path`);
  }
}

function existingFile(value, label, missingAllowed = false) {
  relativePath(value, label);
  if (!value) return;
  if (!fs.existsSync(path.join(root, value))) {
    if (missingAllowed) warn(`${label} missing: ${value}`);
    else fail(`${label} missing: ${value}`);
  }
}

function timecodeSeconds(value) {
  const match = String(value).trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!match) return NaN;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
}

function parseSrtCues(file) {
  const lines = readText(file).split(/\r?\n/);
  const cues = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (/^\d+$/.test(lines[index].trim()) && lines[index + 1]?.includes("-->")) {
      const [rawStart, rawEnd] = lines[index + 1].split("-->").map((value) => value.trim().split(/\s+/)[0]);
      let endLine = index + 2;
      while (endLine < lines.length && lines[endLine].trim()) endLine += 1;
      cues.push({
        index: Number(lines[index].trim()),
        start: timecodeSeconds(rawStart),
        end: timecodeSeconds(rawEnd),
        text: lines.slice(index + 2, endLine).map((line) => line.trim()).filter(Boolean).join(" "),
      });
      index = endLine;
    }
  }
  return cues;
}

function normalizedSpeech(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function probeAudioDuration(file) {
  const probe = spawnSync("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    file,
  ], { encoding: "utf8" });
  if (probe.error || probe.status !== 0) return NaN;
  return Number(probe.stdout?.trim());
}

function validateLayerMotion(item, label) {
  if (!item.motion || typeof item.motion !== "object") {
    fail(`${label}.motion is required`);
    return;
  }
  checkEnum(item.motion.enter, LAYER_ENTERS, `${label}.motion.enter`);
  checkEnum(item.motion.exit, LAYER_EXITS, `${label}.motion.exit`);
}

function validateLayerTiming(item, beat, label) {
  const start = finite(item.start, `${label}.start`, { min: 0 });
  const duration = finite(item.duration, `${label}.duration`, { min: 0.05 });
  if (Number.isFinite(start) && Number.isFinite(duration) && start + duration > beat.duration + 0.01) {
    fail(`${label} ends after ${beat.beat_id}`);
  }
}

function validateSupport(item, beat, label) {
  requireText(item.id, `${label}.id`);
  validateLayerTiming(item, beat, label);
  validateLayerMotion(item, label);
  if (item.job != null) checkEnum(item.job, SUPPORT_JOBS, `${label}.job`);
  if (item.serves != null) requireText(item.serves, `${label}.serves`);
}

function validateStageSlot(item, label) {
  if (item.anchor != null) checkEnum(item.anchor, STAGE_ANCHORS, `${label}.anchor`);
  if (item.x != null) finite(item.x, `${label}.x`);
  if (item.y != null) finite(item.y, `${label}.y`);
  if (item.layout == null) return;
  if (!item.layout || typeof item.layout !== "object" || Array.isArray(item.layout)) {
    fail(`${label}.layout must be an object when present`);
    return;
  }
  if (item.layout.anchor != null) checkEnum(item.layout.anchor, STAGE_ANCHORS, `${label}.layout.anchor`);
  if (item.layout.x != null) finite(item.layout.x, `${label}.layout.x`);
  if (item.layout.y != null) finite(item.layout.y, `${label}.layout.y`);
}

function validateCompositionPlan(plan, beats) {
  if (plan == null) return;
  if (!plan || typeof plan !== "object") {
    fail("composition_plan must be an object");
    return;
  }
  checkEnum(plan.strategy, new Set(["single", "scene", "act"]), "composition_plan.strategy");
  requireArray(plan.units, "composition_plan.units");
  if (!Array.isArray(plan.units)) return;
  const expected = beats.map((beat) => beat.beat_id);
  const actual = [];
  const known = new Set(expected);
  for (const [index, unit] of plan.units.entries()) {
    const label = `composition_plan.units[${index}]`;
    requireText(unit.id, `${label}.id`);
    requireArray(unit.beat_ids, `${label}.beat_ids`);
    for (const beatId of unit.beat_ids || []) {
      if (!known.has(beatId)) fail(`${label}.beat_ids references unknown beat: ${beatId}`);
      actual.push(beatId);
    }
  }
  if (plan.strategy !== "single" && JSON.stringify(actual) !== JSON.stringify(expected)) {
    fail("composition_plan units must cover every beat exactly once and in order");
  }
}

const raw = readStoryboard(root);
const storyboard = hydrateStoryboard(raw);
const beats = storyboard.beats || [];
const characters = storyboard.characters || {};

if (raw.schema_version !== STORYBOARD_SCHEMA_VERSION) {
  fail(`schema_version must be ${STORYBOARD_SCHEMA_VERSION}; received ${raw.schema_version}`);
}
requireText(storyboard.project_id, "project_id");
checkEnum(storyboard.mode, STANDARD_MODES, "mode");
requireText(storyboard.style_anchor, "style_anchor");
if (!storyboard.visual_system || typeof storyboard.visual_system !== "object") {
  fail("visual_system must resolve to an object");
} else {
  requireText(storyboard.visual_system.preset_id, "visual_system.preset_id");
  requireText(storyboard.visual_system.rationale, "visual_system.rationale");
  if (!storyboard.visual_system.tokens || typeof storyboard.visual_system.tokens !== "object") {
    fail("visual_system.tokens is required");
  }
  if (storyboard.visual_system.theme_id != null) {
    requireText(storyboard.visual_system.theme_id, "visual_system.theme_id");
    requireArray(storyboard.visual_system.consistency_anchors, "visual_system.consistency_anchors");
    const taste = storyboard.visual_system.taste_profile;
    if (!taste || typeof taste !== "object" || Array.isArray(taste)) {
      fail("visual_system.taste_profile is required for a theme");
    } else {
      requireText(taste.design_read, "visual_system.taste_profile.design_read");
      for (const field of ["visual_variance", "motion_intensity", "information_density"]) {
        finite(taste[field], `visual_system.taste_profile.${field}`, { min: 1, max: 10 });
      }
    }
  }
  if (storyboard.visual_system.font_assets != null) {
    requireArray(storyboard.visual_system.font_assets, "visual_system.font_assets");
    for (const [index, font] of (storyboard.visual_system.font_assets || []).entries()) {
      requireText(font.family, `visual_system.font_assets[${index}].family`);
      existingFile(font.file, `visual_system.font_assets[${index}].file`);
    }
  }
  if (storyboard.visual_system.reference_files != null) {
    requireArray(storyboard.visual_system.reference_files, "visual_system.reference_files");
    for (const [index, file] of (storyboard.visual_system.reference_files || []).entries()) {
      existingFile(file, `visual_system.reference_files[${index}]`, allowMissingAssets);
    }
  }
}
if (!storyboard.directing_plan || typeof storyboard.directing_plan !== "object") {
  fail("directing_plan must resolve to an object");
} else {
  requireArray(storyboard.directing_plan.hero_beat_ids, "directing_plan.hero_beat_ids");
  requireArray(storyboard.directing_plan.transition_vocabulary, "directing_plan.transition_vocabulary");
  const bridge = storyboard.directing_plan.shot_bridge;
  if (bridge != null) {
    if (!bridge || typeof bridge !== "object" || Array.isArray(bridge)) {
      fail("directing_plan.shot_bridge must be an object");
    } else {
      if (typeof bridge.enabled !== "boolean") fail("directing_plan.shot_bridge.enabled must be boolean");
      if (bridge.require_explicit != null && typeof bridge.require_explicit !== "boolean") {
        fail("directing_plan.shot_bridge.require_explicit must be boolean");
      }
      if (bridge.max_signature_share != null) {
        finite(bridge.max_signature_share, "directing_plan.shot_bridge.max_signature_share", { min: 0.1, max: 1 });
      }
      if (bridge.max_consecutive_signature != null) {
        finite(bridge.max_consecutive_signature, "directing_plan.shot_bridge.max_consecutive_signature", { min: 1, max: 10 });
      }
      if (bridge.max_dimension_share != null) {
        finite(bridge.max_dimension_share, "directing_plan.shot_bridge.max_dimension_share", { min: 0.2, max: 1 });
      }
      if (bridge.max_centered_share != null) {
        finite(bridge.max_centered_share, "directing_plan.shot_bridge.max_centered_share", { min: 0, max: 1 });
      }
      if (bridge.max_centered_run != null) {
        finite(bridge.max_centered_run, "directing_plan.shot_bridge.max_centered_run", { min: 1, max: 10 });
      }
      if (bridge.max_center_emblem_share != null) {
        finite(bridge.max_center_emblem_share, "directing_plan.shot_bridge.max_center_emblem_share", { min: 0, max: 1 });
      }
      if (bridge.max_center_emblem_run != null) {
        finite(bridge.max_center_emblem_run, "directing_plan.shot_bridge.max_center_emblem_run", { min: 1, max: 10 });
      }
      if (bridge.max_emblem_like_share != null) {
        finite(bridge.max_emblem_like_share, "directing_plan.shot_bridge.max_emblem_like_share", { min: 0, max: 1 });
      }
      if (bridge.max_emblem_like_run != null) {
        finite(bridge.max_emblem_like_run, "directing_plan.shot_bridge.max_emblem_like_run", { min: 1, max: 10 });
      }
    }
  }
}
if (storyboard.characters != null && (!storyboard.characters || Array.isArray(storyboard.characters) || typeof storyboard.characters !== "object")) {
  fail("characters must be an object when present");
}
for (const [name, spec] of Object.entries(characters)) {
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name)) fail(`characters.${name} has an invalid id`);
  if (typeof spec === "string") {
    requireText(spec, `characters.${name}`);
  } else if (!spec || typeof spec !== "object" || (!spec.description && !spec.image)) {
    fail(`characters.${name} must be a prompt string or contain description/image`);
  } else {
    if (spec.description != null) requireText(spec.description, `characters.${name}.description`);
    if (spec.image != null) existingFile(spec.image, `characters.${name}.image`);
  }
}

const source = storyboard.source || {};
existingFile(source.srt_file, "source.srt_file");
existingFile(source.audio_file, "source.audio_file");
const audioDuration = finite(source.audio_duration, "source.audio_duration", { min: 0.05 });
const srtPath = source.srt_file ? path.join(root, source.srt_file) : null;
const audioPath = source.audio_file ? path.join(root, source.audio_file) : null;
const srtCues = srtPath && fs.existsSync(srtPath) ? parseSrtCues(srtPath) : [];
const expectedSrtIndices = srtCues.map((cue) => cue.index);
const cueByIndex = new Map(srtCues.map((cue) => [cue.index, cue]));
const probedAudioDuration = audioPath && fs.existsSync(audioPath) ? probeAudioDuration(audioPath) : NaN;
if (!Number.isFinite(probedAudioDuration)) {
  fail("ffprobe must be available and source.audio_file must contain readable duration metadata");
} else if (Number.isFinite(audioDuration) && Math.abs(probedAudioDuration - audioDuration) > 0.1) {
  fail(`source.audio_duration ${audioDuration}s does not match probed audio duration ${probedAudioDuration.toFixed(3)}s`);
}

const canvas = storyboard.canvas || {};
finite(canvas.width, "canvas.width", { min: 1 });
finite(canvas.height, "canvas.height", { min: 1 });
finite(canvas.fps, "canvas.fps", { min: 1, max: 120 });

if (!beats.length) fail("beats must contain at least one beat");
const usedSrtIndices = [];

for (const [index, beat] of beats.entries()) {
  const label = beat.beat_id || `beats[${index}]`;
  const expectedId = `beat_${String(index + 1).padStart(3, "0")}`;
  if (beat.beat_id !== expectedId) fail(`beats[${index}].beat_id must be ${expectedId}`);

  const start = finite(beat.start, `${label}.start`, { min: 0 });
  const end = finite(beat.end, `${label}.end`, { min: 0.05 });
  const duration = finite(beat.duration, `${label}.duration`, { min: 0.05 });
  if (Number.isFinite(start) && Number.isFinite(end) && end <= start) fail(`${label}.end must be greater than start`);
  if (Number.isFinite(start) && Number.isFinite(end) && Number.isFinite(duration) && Math.abs((end - start) - duration) > 0.01) {
    fail(`${label}.duration does not match start/end`);
  }
  if (Number.isFinite(end) && Number.isFinite(audioDuration) && end > audioDuration + 0.25) {
    fail(`${label}.end exceeds source.audio_duration by more than 0.25s`);
  }

  requireArray(beat.srt_indices, `${label}.srt_indices`);
  for (const srtIndex of beat.srt_indices || []) {
    if (!Number.isInteger(srtIndex) || srtIndex < 1) fail(`${label}.srt_indices must contain positive integers`);
    usedSrtIndices.push(srtIndex);
  }
  requireText(beat.text, `${label}.text`);
  const mappedCues = (beat.srt_indices || []).map((srtIndex) => cueByIndex.get(srtIndex)).filter(Boolean);
  if (mappedCues.length === (beat.srt_indices || []).length && mappedCues.length) {
    const expectedText = mappedCues.map((cue) => cue.text).join(" ");
    if (normalizedSpeech(beat.text) !== normalizedSpeech(expectedText)) {
      fail(`${label}.text must equal the narration from its mapped SRT cues`);
    }
    if (Math.abs(start - mappedCues[0].start) > 0.05) fail(`${label}.start must match its first SRT cue`);
    if (Math.abs(end - mappedCues.at(-1).end) > 0.05) fail(`${label}.end must match its last SRT cue`);
  }
  requireText(beat.intent, `${label}.intent`);
  requireText(beat.visual_event, `${label}.visual_event`);
  if (beat.metaphor_brief != null) {
    if (!beat.metaphor_brief || typeof beat.metaphor_brief !== "object" || Array.isArray(beat.metaphor_brief)) {
      fail(`${label}.metaphor_brief must be an object`);
    } else {
      for (const field of ["abstract_concept", "physical_action", "system_object", "performer_role", "visible_result"]) {
        requireText(beat.metaphor_brief[field], `${label}.metaphor_brief.${field}`);
      }
    }
  }
  if (beat.director != null) {
    if (!beat.director || Array.isArray(beat.director) || typeof beat.director !== "object") {
      fail(`${label}.director must be an object when present`);
    } else {
      for (const field of ["shot_size", "framing", "camera_movement", "shot_intent", "narrative_role", "information_role"]) {
        if (beat.director[field] != null) requireText(beat.director[field], `${label}.director.${field}`);
      }
      if (beat.director.hero_moment != null && typeof beat.director.hero_moment !== "boolean") {
        fail(`${label}.director.hero_moment must be boolean when present`);
      }
      if (beat.director.focus_transition != null) {
        checkEnum(beat.director.focus_transition, FOCUS_TRANSITIONS, `${label}.director.focus_transition`);
      }
      if (beat.director.visual_job != null) {
        checkEnum(beat.director.visual_job, VISUAL_JOBS, `${label}.director.visual_job`);
      }
      if (beat.director.energy_direction != null) {
        checkEnum(beat.director.energy_direction, ENERGY_DIRECTIONS, `${label}.director.energy_direction`);
      }
      if (beat.director.energy_band != null) {
        checkEnum(beat.director.energy_band, ENERGY_BANDS, `${label}.director.energy_band`);
      }
      if (beat.director.shot_spec != null) {
        if (!beat.director.shot_spec || typeof beat.director.shot_spec !== "object" || Array.isArray(beat.director.shot_spec)) {
          fail(`${label}.director.shot_spec must be an object`);
        } else {
          for (const field of ["subject", "subject_motion", "scene", "spatial_framing", "camera"]) {
            if (beat.director.shot_spec[field] != null) requireText(beat.director.shot_spec[field], `${label}.director.shot_spec.${field}`);
          }
        }
      }
    }
  }
  checkEnum(beat.visual_mode, STANDARD_MODES, `${label}.visual_mode`);
  if (beat.characters != null) {
    requireArray(beat.characters, `${label}.characters`);
    for (const name of beat.characters || []) {
      requireText(name, `${label}.characters[]`);
      if (!Object.hasOwn(characters, name)) fail(`${label}.characters references unknown character: ${name}`);
    }
  }

  const scene = beat.scene || {};
  const isBoard = scene.type === "board";
  checkEnum(scene.type, SCENE_TYPES, `${label}.scene.type`);
  requireText(scene.description, `${label}.scene.description`);
  if (scene.composition != null) {
    if (!scene.composition || typeof scene.composition !== "object" || Array.isArray(scene.composition)) {
      fail(`${label}.scene.composition must be an object`);
    } else {
      const composition = scene.composition;
      checkEnum(composition.mass_count, MASS_COUNTS, `${label}.scene.composition.mass_count`);
      checkEnum(composition.hierarchy, HIERARCHY_MODES, `${label}.scene.composition.hierarchy`);
      checkEnum(composition.spatial_relation, SPATIAL_RELATIONS, `${label}.scene.composition.spatial_relation`);
      if (!composition.flow || typeof composition.flow !== "object" || Array.isArray(composition.flow)) {
        fail(`${label}.scene.composition.flow must be an object`);
      } else {
        checkEnum(composition.flow.axis, FLOW_AXES, `${label}.scene.composition.flow.axis`);
        checkEnum(composition.flow.polarity, FLOW_POLARITIES, `${label}.scene.composition.flow.polarity`);
        finite(composition.flow.strength, `${label}.scene.composition.flow.strength`, { min: 0, max: 1 });
      }
      if (!composition.balance || typeof composition.balance !== "object" || Array.isArray(composition.balance)) {
        fail(`${label}.scene.composition.balance must be an object`);
      } else {
        finite(composition.balance.x, `${label}.scene.composition.balance.x`, { min: -1, max: 1 });
        finite(composition.balance.y, `${label}.scene.composition.balance.y`, { min: -1, max: 1 });
      }
      checkEnum(composition.depth, DEPTH_MODELS, `${label}.scene.composition.depth`);
      if (!composition.negative_space || typeof composition.negative_space !== "object" || Array.isArray(composition.negative_space)) {
        fail(`${label}.scene.composition.negative_space must be an object`);
      } else {
        checkEnum(composition.negative_space.region, NEGATIVE_SPACE_REGIONS, `${label}.scene.composition.negative_space.region`);
        finite(composition.negative_space.ratio, `${label}.scene.composition.negative_space.ratio`, { min: 0, max: 0.8 });
      }
      finite(composition.density, `${label}.scene.composition.density`, { min: 0, max: 1 });
      if (!composition.boundary || typeof composition.boundary !== "object" || Array.isArray(composition.boundary)) {
        fail(`${label}.scene.composition.boundary must be an object`);
      } else {
        checkEnum(composition.boundary.behavior, BOUNDARY_BEHAVIORS, `${label}.scene.composition.boundary.behavior`);
        if (composition.boundary.termination_owner != null) {
          requireText(composition.boundary.termination_owner, `${label}.scene.composition.boundary.termination_owner`);
        }
      }
      checkEnum(composition.crop, CROP_POLICIES, `${label}.scene.composition.crop`);
      if (composition.rationale != null) {
        requireText(composition.rationale, `${label}.scene.composition.rationale`);
      }
    }
  }
  if (isBoard) {
    if (beat.visual_mode === "full-image") fail(`${label}.scene.type board is only valid in enclosed mode`);
    if (scene.prompt != null) requireText(scene.prompt, `${label}.scene.prompt`);
    if (scene.image_file) existingFile(scene.image_file, `${label}.scene.image_file`, allowMissingAssets);
    if (scene.image_source != null) checkEnum(scene.image_source, IMAGE_SOURCES, `${label}.scene.image_source`);
    if (scene.fit != null) checkEnum(scene.fit, SCENE_FITS, `${label}.scene.fit`);
  } else {
    checkEnum(scene.fit, SCENE_FITS, `${label}.scene.fit`);
    checkEnum(scene.image_source, IMAGE_SOURCES, `${label}.scene.image_source`);
    requireText(scene.prompt, `${label}.scene.prompt`);
    existingFile(scene.image_file, `${label}.scene.image_file`, allowMissingAssets);
    if (beat.visual_mode === "full-image" && scene.type !== "full_frame") fail(`${label}.scene.type must be full_frame in full-image mode`);
    if (beat.visual_mode === "enclosed" && scene.type !== "micro_scene") fail(`${label}.scene.type must be micro_scene in enclosed mode`);
    if (beat.visual_mode === "full-image" && scene.fit !== "cover" && !scene.allow_letterbox) {
      fail(`${label}.scene.fit must be cover in full-image mode unless allow_letterbox is true`);
    }
  }
  if (scene.collision_rect != null) {
    for (const field of ["x", "y", "w", "h"]) finite(scene.collision_rect[field], `${label}.scene.collision_rect.${field}`, { min: 0, max: 1 });
    if (Number(scene.collision_rect.x) + Number(scene.collision_rect.w) > 1.001 || Number(scene.collision_rect.y) + Number(scene.collision_rect.h) > 1.001) {
      fail(`${label}.scene.collision_rect must stay inside the normalized image bounds`);
    }
  }

  const layout = beat.layout || {};
  requireText(layout.anchor, `${label}.layout.anchor`);
  finite(layout.scale, `${label}.layout.scale`, { min: 0.05, max: 4 });
  finite(layout.x, `${label}.layout.x`);
  finite(layout.y, `${label}.layout.y`);

  const motion = beat.motion || {};
  checkEnum(motion.mode, MOTION_MODES, `${label}.motion.mode`);
  checkEnum(motion.enter, SCENE_ENTERS, `${label}.motion.enter`);
  checkEnum(motion.hold, SCENE_HOLDS, `${label}.motion.hold`);
  checkEnum(motion.exit, SCENE_EXITS, `${label}.motion.exit`);
  finite(motion.enter_duration, `${label}.motion.enter_duration`, { min: 0, max: Math.max(0.05, duration) });
  finite(motion.exit_duration, `${label}.motion.exit_duration`, { min: 0, max: Math.max(0.05, duration) });
  finite(motion.intensity, `${label}.motion.intensity`, { min: 0, max: 1 });
  if (index < beats.length - 1 && motion.exit !== "none") fail(`${label}.motion.exit must be none; transition_in owns scene handoff`);
  if (beat.visual_mode === "full-image" && !["camera", "static"].includes(motion.mode)) fail(`${label}.motion.mode must be camera or static in full-image mode`);
  if (beat.visual_mode === "enclosed" && !["layer", "static"].includes(motion.mode)) fail(`${label}.motion.mode must be layer or static in enclosed mode`);
  if (isBoard && !["static", "layer"].includes(motion.mode)) fail(`${label}.motion.mode must be static or layer for board scenes`);

  const transition = beat.transition_in || {};
  checkEnum(transition.type, TRANSITIONS, `${label}.transition_in.type`);
  const transitionDuration = finite(transition.duration, `${label}.transition_in.duration`, { min: 0, max: 0.8 });
  if (index === 0 && (transition.type !== "none" || transitionDuration !== 0)) fail(`${label}.transition_in must be none/0 for the first beat`);
  if (index > 0 && transition.type === "none") fail(`${label}.transition_in.type must define a scene handoff`);
  if (index > 0 && transition.type === "cut" && transitionDuration !== 0) fail(`${label}.transition_in.duration must be 0 for cut`);
  if (index > 0 && transition.type !== "cut" && transitionDuration <= 0) fail(`${label}.transition_in.duration must be greater than 0`);

  for (const field of ["props", "cards", "effects"]) requireArray(beat[field], `${label}.${field}`);
  const layerIds = new Set();
  for (const [propIndex, prop] of (beat.props || []).entries()) {
    const propLabel = `${label}.props[${propIndex}]`;
    validateSupport(prop, beat, propLabel);
    validateStageSlot(prop, propLabel);
    requireText(prop.role, `${propLabel}.role`);
    existingFile(prop.image_file, `${propLabel}.image_file`, allowMissingAssets);
    if (layerIds.has(prop.id)) fail(`${label} has duplicate layer id: ${prop.id}`);
    layerIds.add(prop.id);
  }
  for (const [cardIndex, card] of (beat.cards || []).entries()) {
    const cardLabel = `${label}.cards[${cardIndex}]`;
    validateSupport(card, beat, cardLabel);
    checkEnum(card.type, CARD_TYPES, `${cardLabel}.type`);
    checkEnum(card.occlusion_strategy, CARD_OCCLUSION_STRATEGIES, `${cardLabel}.occlusion_strategy`);
    if (card.occlusion_strategy !== "takeover" && card.anchor == null) {
      fail(`${cardLabel}.anchor is required for a non-takeover reading surface`);
    }
    if (!card.title && !(card.lines || []).length && !card.text) fail(`${cardLabel} must contain visible copy`);
    if (layerIds.has(card.id)) fail(`${label} has duplicate layer id: ${card.id}`);
    layerIds.add(card.id);
  }
  requireArray(beat.text_layers, `${label}.text_layers`);
  for (const [textIndex, textLayer] of (beat.text_layers || []).entries()) {
    const textLabel = `${label}.text_layers[${textIndex}]`;
    validateSupport(textLayer, beat, textLabel);
    validateStageSlot(textLayer, textLabel);
    checkEnum(textLayer.role, TEXT_ROLES, `${textLabel}.role`);
    requireText(textLayer.text, `${textLabel}.text`);
    if (textLayer.anchor == null && textLayer.layout?.anchor == null) {
      fail(`${textLabel}.anchor or ${textLabel}.layout.anchor is required`);
    }
    if (layerIds.has(textLayer.id)) fail(`${label} has duplicate layer id: ${textLayer.id}`);
    layerIds.add(textLayer.id);
  }
  for (const [effectIndex, effect] of (beat.effects || []).entries()) {
    const effectLabel = `${label}.effects[${effectIndex}]`;
    validateSupport(effect, beat, effectLabel);
    checkEnum(effect.type, EFFECT_TYPES, `${effectLabel}.type`);
    if (effect.target !== "scene" && !layerIds.has(effect.target)) fail(`${effectLabel}.target must reference scene or an earlier layer id`);
    if (layerIds.has(effect.id)) fail(`${label} has duplicate layer id: ${effect.id}`);
    layerIds.add(effect.id);
  }

  if (!beat.caption || typeof beat.caption.enabled !== "boolean") {
    fail(`${label}.caption.enabled must be boolean`);
  } else {
    validateLayerMotion(beat.caption, `${label}.caption`);
    if (beat.caption.text != null) requireText(beat.caption.text, `${label}.caption.text`);
  }
  if (beat.export?.snapshot_at != null) {
    finite(beat.export.snapshot_at, `${label}.export.snapshot_at`, { min: start, max: end });
  }

  if (index > 0 && start < beats[index - 1].end - 0.01) fail(`${beats[index - 1].beat_id} overlaps ${label}`);
}

if (new Set(usedSrtIndices).size !== usedSrtIndices.length) fail("srt_indices must map each SRT cue to exactly one beat");
if (expectedSrtIndices.length && JSON.stringify(usedSrtIndices) !== JSON.stringify(expectedSrtIndices)) {
  fail(`beat srt_indices must cover every SRT cue exactly once and in source order; expected ${expectedSrtIndices.join(",")}, received ${usedSrtIndices.join(",")}`);
}

validateCompositionPlan(storyboard.composition_plan, beats);
for (const issue of analyzeStoryboardQuality(storyboard).issues) {
  const prefix = issue.beat_id ? `${issue.beat_id}: ` : "";
  if (issue.severity === "error") fail(`${issue.code}: ${prefix}${issue.message}`);
  else warn(`${issue.code}: ${prefix}${issue.message}`);
}

if (!process.exitCode) {
  const suffix = warningCount ? `, ${warningCount} warning(s)` : "";
  console.log(`OK storyboard ${beats.length} beats, ${usedSrtIndices.length} SRT cues${suffix}`);
}
