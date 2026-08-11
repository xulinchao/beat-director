import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { hydrateStoryboard } from "../src/core/storyboard-hydrate.mjs";
import { anchorPoint } from "../src/core/html-utils.mjs";
import { readJson as readStoryboardJson, readStoryboard, requireApproval, workspacePaths } from "../src/core/storyboard-io.mjs";
import { planFirstAppearanceAudit } from "../src/workflows/first-appearance-audit.mjs";
import { planSceneRestAudit, renderSceneRestContactSheet } from "../src/workflows/scene-rest-audit.mjs";
import { planKeywordSyncAudit, renderKeywordContactSheet } from "../src/workflows/keyword-sync-audit.mjs";
import { buildVisualReviewPackage, renderVisualReviewInstructions } from "../src/workflows/visual-review-package.mjs";
import { planTransitionBoundaryAudit, renderTransitionContactSheet } from "../src/workflows/transition-boundary-audit.mjs";
import { finalizeVisualAuditCache, planVisualAuditCache, visualAuditRuntimeHash } from "../src/workflows/visual-audit-cache.mjs";

const root = process.cwd();
const htmlPath = path.join(root, "index.html");
const reportPath = path.join(root, "snapshots", "visual-collisions.json");
const appearanceReportPath = path.join(root, "snapshots", "first-appearance-audit.json");
let appearanceSnapshotDir = path.join(root, "snapshots", "first-appearance");
const sceneRestReportPath = path.join(root, "snapshots", "scene-rest-audit.json");
const sceneRestContactSheetPath = path.join(root, "snapshots", "scene-rest-contact-sheet.png");
let sceneRestSnapshotDir = path.join(root, "snapshots", "scene-rest");
const keywordReportPath = path.join(root, "snapshots", "keyword-sync-audit.json");
const keywordContactSheetPath = path.join(root, "snapshots", "keyword-contact-sheet.png");
let keywordSnapshotDir = path.join(root, "snapshots", "keyword-sync");
const reviewPackagePath = path.join(root, "snapshots", "visual-review-package.json");
const reviewInstructionsPath = path.join(root, "snapshots", "review-instructions.zh-CN.md");
const transitionReportPath = path.join(root, "snapshots", "transition-boundary-audit.json");
const transitionContactSheetPath = path.join(root, "snapshots", "transition-contact-sheet.png");
let transitionSnapshotDir = path.join(root, "snapshots", "transition-boundary");
const auditCachePath = path.join(root, "snapshots", "visual-audit-cache.json");
const workspace = workspacePaths(root);
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const WARN_CARD_PRIMARY_RATIO = 0.08;
const FAIL_CARD_PRIMARY_RATIO = 0.25;
const WARN_PROP_PRIMARY_RATIO = 0.2;
const WARN_SUPPORT_OVERLAP_RATIO = 0.25;
const CAPTION_SAFE_HEIGHT = 220;
const SAMPLE_SETTLE_SECONDS = 0.3;
const DEFAULT_ENCLOSED_COLLISION_RECT = { x: 0.28, y: 0.18, w: 0.46, h: 0.68 };
const DEFAULT_FULL_IMAGE_COLLISION_RECT = { x: 0, y: 0, w: 1, h: 1 };

let warningCount = 0;
let failureCount = 0;
const textIssueKeys = new Set();

function fail(message, detail = {}) {
  failureCount += 1;
  console.error(`FAIL ${message}`);
  return { level: "fail", message, ...detail };
}

function warn(message, detail = {}) {
  warningCount += 1;
  console.warn(`WARN ${message}`);
  return { level: "warn", message, ...detail };
}

function area(box) {
  return Math.max(0, box?.width || 0) * Math.max(0, box?.height || 0);
}

function intersection(a, b) {
  if (!a || !b) return null;
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right);
  const bottom = Math.min(a.bottom, b.bottom);
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  return { left, top, right, bottom, width, height };
}

function ratio(numerator, denominator) {
  return denominator > 0 ? numerator / denominator : 0;
}

function round(value) {
  return Math.round(Number(value) * 1000) / 1000;
}

function roundBox(box) {
  if (!box) return null;
  return {
    left: round(box.left),
    top: round(box.top),
    right: round(box.right),
    bottom: round(box.bottom),
    width: round(box.width),
    height: round(box.height),
  };
}

function relativeArtifact(file) {
  return path.relative(root, file).replace(/\\/g, "/");
}

function readOptionalJson(file, fallback) {
  try {
    return fs.existsSync(file) ? readStoryboardJson(file) : fallback;
  } catch {
    return fallback;
  }
}

function toBox(rect) {
  if (!rect) return null;
  return {
    left: rect.x,
    top: rect.y,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
    width: rect.width,
    height: rect.height,
  };
}

function inCanvas(box, canvas) {
  return box.left >= -1 && box.top >= -1 && box.right <= canvas.width + 1 && box.bottom <= canvas.height + 1;
}

function normalizedRectToBox(baseBox, rect) {
  return {
    left: baseBox.left + baseBox.width * rect.x,
    top: baseBox.top + baseBox.height * rect.y,
    right: baseBox.left + baseBox.width * (rect.x + rect.w),
    bottom: baseBox.top + baseBox.height * (rect.y + rect.h),
    width: baseBox.width * rect.w,
    height: baseBox.height * rect.h,
  };
}

function primaryCollisionBox(beat, primaryVisualBox, assetQuality = null) {
  const rect = beat.scene?.collision_rect
    || assetQuality?.opaque_bbox
    || (beat.visual_mode === "enclosed" ? DEFAULT_ENCLOSED_COLLISION_RECT : DEFAULT_FULL_IMAGE_COLLISION_RECT);
  return normalizedRectToBox(primaryVisualBox, {
    x: Number(rect.x ?? 0),
    y: Number(rect.y ?? 0),
    w: Number(rect.w ?? 1),
    h: Number(rect.h ?? 1),
  });
}

function sampleTimesForBeat(beat) {
  const times = new Set();
  times.add(beat.start + beat.duration / 2);
  times.add(Math.max(beat.start, beat.end - 0.4));
  for (const layer of [...(beat.cards || []), ...(beat.props || []), ...(beat.effects || [])]) {
    const layerStart = beat.start + Number(layer.start || 0) + SAMPLE_SETTLE_SECONDS;
    if (layerStart >= beat.start && layerStart <= beat.end) times.add(layerStart);
  }
  return [...times].sort((a, b) => a - b);
}

async function loadPlaywright() {
  try {
    const mod = await import("playwright");
    return mod.chromium ? mod : mod.default;
  } catch (error) {
    const require = createRequire(import.meta.url);
    const candidatePaths = [
      process.env.CODEX_NODE_MODULES,
      process.env.NODE_PATH,
      path.join(process.env.USERPROFILE || "", ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "node", "node_modules"),
    ].filter(Boolean);
    for (const candidate of candidatePaths) {
      try {
        const resolved = require.resolve("playwright", { paths: [candidate] });
        const mod = await import(pathToFileURL(resolved).href);
        return mod.chromium ? mod : mod.default;
      } catch {
        // Try the next known dependency location.
      }
    }
    console.error("FAIL playwright is required for visual validation.");
    console.error("Install it in the workspace or run this validator in an environment where Playwright is available.");
    console.error(`Original error: ${error.code || error.message}`);
    process.exit(1);
  }
}

async function setTimelineTime(page, time) {
  await page.evaluate(async (seconds) => {
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    const timeline = window.__timelines?.main;
    if (timeline?.time) timeline.time(seconds, false);
    const audio = document.querySelector("audio");
    if (audio) audio.currentTime = seconds;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }, time);
}

async function collectBoxes(page, beatId) {
  return page.evaluate((id) => {
    function attrs(node, names) {
      const out = {};
      for (const name of names) out[name] = node.getAttribute(name);
      return out;
    }

    function box(node) {
      const rect = node.getBoundingClientRect();
      return {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      };
    }

    function visible(node) {
      const style = getComputedStyle(node);
      return Number(style.opacity || 0) > 0.01 && style.display !== "none" && style.visibility !== "hidden";
    }

    const clip = document.getElementById(id);
    if (!clip) return null;
    const primary = clip.querySelector(".primary-scene");
    const cards = [...clip.querySelectorAll(".text-card")].filter(visible).map((node, index) => ({
      kind: "card",
      index,
      id: node.id || node.dataset.cardId || `card_${index}`,
      attrs: attrs(node, ["data-card-occlusion", "data-card-anchor", "data-card-relay", "data-layer-start", "data-layer-duration"]),
      box: box(node),
    }));
    const props = [...clip.querySelectorAll(".prop-layer")].filter(visible).map((node, index) => ({
      kind: "prop",
      index,
      id: node.id || `prop_${index}`,
      attrs: attrs(node, ["data-layer-start", "data-layer-duration"]),
      box: box(node),
    }));
    const texts = [...clip.querySelectorAll(".kinetic-text")].filter(visible).map((node, index) => ({
      kind: "text",
      index,
      id: node.id || `text_${index}`,
      attrs: attrs(node, ["data-text-role", "data-layer-start", "data-layer-duration"]),
      box: box(node),
    }));
    const effects = [...clip.querySelectorAll(".effect-layer")].filter(visible).map((node, index) => ({
      kind: "effect",
      index,
      id: node.id || `effect_${index}`,
      attrs: attrs(node, ["data-layer-start", "data-layer-duration"]),
      box: box(node),
    }));
    return {
      primary: primary ? { kind: "primary", box: box(primary) } : null,
      cards,
      props,
      texts,
      effects,
    };
  }, beatId);
}

async function inspectLayerState(page, audit) {
  return page.evaluate(({ beatId, domId, layerKind, layerIndex }) => {
    const clip = document.getElementById(beatId);
    let node = document.getElementById(domId);
    if (!node && clip) {
      node = clip.querySelectorAll(`[data-layer-kind="${layerKind}"]`)[layerIndex] || null;
    }
    if (!node) return { found: false, visible: false };
    const style = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    const opacity = Number(style.opacity || 0);
    return {
      found: true,
      visible: opacity > 0.01
        && style.display !== "none"
        && style.visibility !== "hidden"
        && rect.width > 0
        && rect.height > 0,
      opacity,
      display: style.display,
      visibility: style.visibility,
      box: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
    };
  }, {
    beatId: audit.beat_id,
    domId: audit.dom_id,
    layerKind: audit.layer_kind,
    layerIndex: audit.layer_index,
  });
}

async function captureAppearanceState(page, audit, phase, time) {
  await setTimelineTime(page, time);
  const state = await inspectLayerState(page, audit);
  const file = path.join(appearanceSnapshotDir, `${audit.file_stem}-${phase}.png`);
  await page.screenshot({ path: file });
  return {
    time,
    snapshot: relativeArtifact(file),
    ...state,
    box: roundBox(state.box),
  };
}

async function captureSceneRestFrame(page, snapshot) {
  await setTimelineTime(page, snapshot.time);
  const state = await page.evaluate((beatId) => {
    const clip = document.getElementById(beatId);
    if (!clip) return { found: false, visible: false };
    const style = getComputedStyle(clip);
    const rect = clip.getBoundingClientRect();
    return {
      found: true,
      visible: Number(style.opacity || 0) > 0.01
        && style.display !== "none"
        && style.visibility !== "hidden"
        && rect.width > 0
        && rect.height > 0,
      opacity: Number(style.opacity || 0),
    };
  }, snapshot.beat_id);
  const file = path.join(sceneRestSnapshotDir, snapshot.file_name);
  await page.screenshot({ path: file });
  return {
    ...snapshot,
    status: state.found && state.visible ? "pass" : "fail",
    snapshot: relativeArtifact(file),
    ...state,
  };
}

async function inspectBeatVisibility(page, beatId) {
  return page.evaluate((id) => {
    const clip = document.getElementById(id);
    if (!clip) return { found: false, visible: false, opacity: 0 };
    const style = getComputedStyle(clip);
    const rect = clip.getBoundingClientRect();
    const opacity = Number(style.opacity || 0);
    return {
      found: true,
      visible: opacity > 0.01 && style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0,
      opacity: Math.round(opacity * 1000) / 1000,
    };
  }, beatId);
}

async function captureTransitionBoundary(page, audit) {
  await setTimelineTime(page, audit.before_time);
  const previousBefore = await inspectBeatVisibility(page, audit.previous_beat_id);
  const beforeFile = path.join(transitionSnapshotDir, audit.before_file);
  await page.screenshot({ path: beforeFile });
  await setTimelineTime(page, audit.after_time);
  const currentAfter = await inspectBeatVisibility(page, audit.beat_id);
  const afterFile = path.join(transitionSnapshotDir, audit.after_file);
  await page.screenshot({ path: afterFile });
  return {
    ...audit,
    status: previousBefore.visible && currentAfter.visible ? "pass" : "fail",
    before: { ...previousBefore, snapshot: relativeArtifact(beforeFile) },
    after: { ...currentAfter, snapshot: relativeArtifact(afterFile) },
  };
}

async function inspectKeywordTarget(page, audit) {
  return page.evaluate(({ domId, selector }) => {
    function effectiveVisible(node) {
      if (!node) return false;
      let opacity = 1;
      for (let current = node; current; current = current.parentElement) {
        const style = getComputedStyle(current);
        opacity *= Number(style.opacity || 0);
        if (style.display === "none" || style.visibility === "hidden" || opacity <= 0.01) return false;
      }
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    const card = document.getElementById(domId);
    const node = card?.querySelector(selector) || null;
    if (!node) return { found: false, visible: false, text: "" };
    const style = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    return {
      found: true,
      visible: effectiveVisible(node),
      text: String(node.textContent || "").replace(/\s+/g, " ").trim(),
      node_label: `${domId} ${selector}`,
      box: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
      card_box: { left: cardRect.left, top: cardRect.top, right: cardRect.right, bottom: cardRect.bottom, width: cardRect.width, height: cardRect.height },
      client_width: node.clientWidth,
      client_height: node.clientHeight,
      scroll_width: node.scrollWidth,
      scroll_height: node.scrollHeight,
      font_size: parseFloat(style.fontSize || "0"),
      main_copy: node.classList.contains("card-line")
        || node.classList.contains("caption-layer")
        || node.classList.contains("bd-number-value"),
    };
  }, { domId: audit.dom_id, selector: audit.selector });
}

async function captureKeywordState(page, audit, phase, time) {
  await setTimelineTime(page, time);
  const state = await inspectKeywordTarget(page, audit);
  const file = path.join(keywordSnapshotDir, `${audit.file_stem}-${phase}.png`);
  await page.screenshot({ path: file });
  return {
    time,
    snapshot: relativeArtifact(file),
    ...state,
    box: roundBox(state.box),
    card_box: roundBox(state.card_box),
  };
}

async function inspectBeatTextLayout(page, beatId) {
  return page.evaluate((id) => {
    function effectiveVisible(node) {
      let opacity = 1;
      for (let current = node; current; current = current.parentElement) {
        const style = getComputedStyle(current);
        opacity *= Number(style.opacity || 0);
        if (style.display === "none" || style.visibility === "hidden" || opacity <= 0.01) return false;
      }
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    const clip = document.getElementById(id);
    if (!clip) return [];
    const selector = ".text-card .card-title, .text-card .card-line, .text-card .bd-number-value, .text-card .bd-number-unit, .caption-layer, .kinetic-text";
    return [...clip.querySelectorAll(selector)].filter((node) => effectiveVisible(node)).map((node, index) => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      const card = node.closest(".text-card");
      const cardRect = card?.getBoundingClientRect() || null;
      return {
        found: true,
        visible: true,
        beat_id: id,
        node_label: `${card?.id || id}:text:${index}`,
        text: String(node.textContent || "").replace(/\s+/g, " ").trim(),
        box: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
        card_box: cardRect ? { left: cardRect.left, top: cardRect.top, right: cardRect.right, bottom: cardRect.bottom, width: cardRect.width, height: cardRect.height } : null,
        client_width: node.clientWidth,
        client_height: node.clientHeight,
        scroll_width: node.scrollWidth,
        scroll_height: node.scrollHeight,
        font_size: parseFloat(style.fontSize || "0"),
        main_copy: node.classList.contains("card-line")
          || node.classList.contains("caption-layer")
          || node.classList.contains("bd-number-value"),
      };
    });
  }, beatId);
}

function appendTextLayoutIssues(layouts, beatId, time, canvas) {
  const issues = [];
  for (const layout of layouts) {
    if (!layout?.found || !layout.visible || !layout.text) continue;
    const box = layout.box;
    const cardBox = layout.card_box;
    const detail = {
      beat_id: beatId,
      time: round(time),
      node: layout.node_label,
      text: layout.text,
      box: roundBox(box),
      card_box: roundBox(cardBox),
      client: { width: layout.client_width, height: layout.client_height },
      scroll: { width: layout.scroll_width, height: layout.scroll_height },
      font_size: round(layout.font_size),
    };
    const addOnce = (code, factory) => {
      const cardId = String(layout.node_label || "").split(/:text:|\s+\[/)[0];
      const key = `${code}|${beatId}|${cardId}|${layout.text}`;
      if (textIssueKeys.has(key)) return;
      textIssueKeys.add(key);
      issues.push(factory(detail));
    };
    // Browser text metrics can round a Chinese glyph's ink box a few pixels
    // beyond its CSS line box. Keep horizontal overflow strict, but allow a
    // small, font-relative vertical tolerance before treating it as clipping.
    const verticalOverflowTolerance = Math.max(2, Math.ceil(layout.font_size * 0.14));
    if (layout.scroll_width > layout.client_width + 1 || layout.scroll_height > layout.client_height + verticalOverflowTolerance) {
      addOnce("text_overflow", (item) => fail(`${beatId} text overflows its DOM box`, { code: "text_overflow", ...item }));
    }
    if (box && (box.left < -1 || box.top < -1 || box.right > canvas.width + 1 || box.bottom > canvas.height + 1)) {
      addOnce("text_outside_canvas", (item) => fail(`${beatId} text leaves the canvas`, { code: "text_outside_canvas", ...item }));
    }
    if (box && cardBox && (box.left < cardBox.left - 1 || box.top < cardBox.top - 1 || box.right > cardBox.right + 1 || box.bottom > cardBox.bottom + 1)) {
      addOnce("text_outside_card", (item) => fail(`${beatId} text leaves its card container`, { code: "text_outside_card", ...item }));
    }
    if (layout.main_copy && layout.font_size > 0 && layout.font_size < 18) {
      addOnce("text_too_small", (item) => warn(`${beatId} main text is smaller than 18px`, { code: "text_too_small", ...item }));
    }
  }
  return issues;
}

function checkSample({ beat, time, boxes, canvas, assetQuality }) {
  const issues = [];
  if (!boxes?.primary?.box) {
    issues.push(fail(`${beat.beat_id} has no primary scene box at ${round(time)}s`, { beat_id: beat.beat_id, time: round(time) }));
    return issues;
  }

  const primaryVisual = toBox(boxes.primary.box);
  const primary = primaryCollisionBox(beat, primaryVisual, assetQuality);
  const caption = { left: 0, top: canvas.height - CAPTION_SAFE_HEIGHT, right: canvas.width, bottom: canvas.height, width: canvas.width, height: CAPTION_SAFE_HEIGHT };
  const geometryDetail = {
    beat_id: beat.beat_id,
    time: round(time),
    primary_visual_box: roundBox(primaryVisual),
    primary_collision_box: roundBox(primary),
  };

  if (beat.visual_mode === "full-image" && !beat.scene?.allow_letterbox) {
    const coversCanvas = primaryVisual.left <= 1
      && primaryVisual.top <= 1
      && primaryVisual.right >= canvas.width - 1
      && primaryVisual.bottom >= canvas.height - 1;
    if (!coversCanvas) {
      issues.push(fail(`${beat.beat_id} full-image does not cover the canvas at ${round(time)}s`, geometryDetail));
    }
  }

  if (beat.visual_mode === "enclosed" && beat.scene?.type !== "board" && !boxes.cards.length) {
    const alphaCentroid = assetQuality?.alpha_centroid;
    const centerX = alphaCentroid
      ? primaryVisual.left + primaryVisual.width * ((Number(alphaCentroid.x) + 1) / 2)
      : (primary.left + primary.right) / 2;
    const centerY = alphaCentroid
      ? primaryVisual.top + primaryVisual.height * ((Number(alphaCentroid.y) + 1) / 2)
      : (primary.top + primary.bottom) / 2;
    const stageAnchor = anchorPoint(beat.layout?.anchor || "center");
    const expectedX = canvas.width * (Number.parseFloat(stageAnchor.left) / 100)
      + Number(beat.layout?.x || 0);
    const expectedY = canvas.height * (Number.parseFloat(stageAnchor.top) / 100)
      + Number(beat.layout?.y || 0);
    const toleranceX = canvas.width * 0.08;
    const toleranceY = canvas.height * 0.08;
    if (Math.abs(centerX - expectedX) > toleranceX || Math.abs(centerY - expectedY) > toleranceY) {
      issues.push(warn(`${beat.beat_id} enclosed primary anchor misses its declared stage position at ${round(time)}s`, {
        ...geometryDetail,
        center: { x: round(centerX), y: round(centerY) },
        expected_center: { x: round(expectedX), y: round(expectedY) },
      }));
    }
  }

  for (const [index, card] of boxes.cards.entries()) {
    const cardBox = toBox(card.box);
    const overlap = area(intersection(cardBox, primary));
    const cardArea = area(cardBox);
    const overlapCardRatio = ratio(overlap, cardArea);
    const strategy = card.attrs["data-card-occlusion"] || "orbit";
    // takeover / handoff_hide / deemphasize: scene yields; geometric overlap is expected.
    const allowPrimaryOverlap = ["handoff_hide", "deemphasize_scene", "takeover"].includes(strategy);
    const detail = {
      beat_id: beat.beat_id,
      time: round(time),
      layer: `card[${index}]`,
      strategy,
      overlap_card_ratio: round(overlapCardRatio),
      card_box: roundBox(cardBox),
      primary_collision_box: roundBox(primary),
      primary_visual_box: roundBox(primaryVisual),
    };

    if (!inCanvas(cardBox, canvas)) {
      issues.push(fail(`${beat.beat_id} card[${index}] is outside canvas at ${round(time)}s`, detail));
    }
    if (area(intersection(cardBox, caption)) > 0) {
      issues.push(fail(`${beat.beat_id} card[${index}] enters caption safe area at ${round(time)}s`, detail));
    }
    if (!allowPrimaryOverlap && overlapCardRatio > FAIL_CARD_PRIMARY_RATIO) {
      issues.push(fail(`${beat.beat_id} card[${index}] overlaps primary scene too much at ${round(time)}s`, detail));
    } else if (!allowPrimaryOverlap && overlapCardRatio > WARN_CARD_PRIMARY_RATIO) {
      issues.push(warn(`${beat.beat_id} card[${index}] overlaps primary scene at ${round(time)}s`, detail));
    }
  }

  for (const [index, prop] of boxes.props.entries()) {
    const propBox = toBox(prop.box);
    const overlap = area(intersection(propBox, primary));
    const propArea = area(propBox);
    const overlapPropRatio = ratio(overlap, propArea);
    const detail = {
      beat_id: beat.beat_id,
      time: round(time),
      layer: `prop[${index}]`,
      overlap_prop_ratio: round(overlapPropRatio),
      prop_box: roundBox(propBox),
      primary_collision_box: roundBox(primary),
      primary_visual_box: roundBox(primaryVisual),
    };
    if (!inCanvas(propBox, canvas)) {
      issues.push(warn(`${beat.beat_id} prop[${index}] is outside canvas at ${round(time)}s`, detail));
    }
    if (overlapPropRatio > WARN_PROP_PRIMARY_RATIO) {
      issues.push(warn(`${beat.beat_id} prop[${index}] overlaps primary scene at ${round(time)}s`, detail));
    }
  }

  for (const [index, text] of boxes.texts.entries()) {
    const textBox = toBox(text.box);
    const overlapTextRatio = ratio(area(intersection(textBox, primary)), area(textBox));
    const detail = {
      beat_id: beat.beat_id,
      time: round(time),
      layer: `text[${index}]`,
      role: text.attrs["data-text-role"] || "emphasis",
      overlap_text_ratio: round(overlapTextRatio),
      text_box: roundBox(textBox),
      primary_collision_box: roundBox(primary),
    };
    if (!inCanvas(textBox, canvas)) {
      issues.push(fail(`${beat.beat_id} text[${index}] is outside canvas at ${round(time)}s`, detail));
    }
    if (area(intersection(textBox, caption)) > 0) {
      issues.push(fail(`${beat.beat_id} text[${index}] enters caption safe area at ${round(time)}s`, detail));
    }
    if (overlapTextRatio > WARN_CARD_PRIMARY_RATIO) {
      issues.push(warn(`${beat.beat_id} text[${index}] overlaps the primary action at ${round(time)}s`, detail));
    }
  }

  const supports = [
    ...boxes.cards.map((item, index) => ({ ...item, label: `card[${index}]` })),
    ...boxes.props.map((item, index) => ({ ...item, label: `prop[${index}]` })),
    ...boxes.texts.map((item, index) => ({ ...item, label: `text[${index}]` })),
  ];
  // Relay stacks: same-anchor mini-cards with previous softened count as one secondary focus.
  const relayCards = supports.filter((item) => item.kind === "card" && item.attrs?.["data-card-relay"] === "1");
  const nonRelay = supports.filter((item) => !(item.kind === "card" && item.attrs?.["data-card-relay"] === "1"));
  // Left/right duel: opposite rails are one contrast stage.
  const duelLeft = nonRelay.filter((item) => item.kind === "card" && String(item.attrs?.["data-card-anchor"] || "").includes("left"));
  const duelRight = nonRelay.filter((item) => item.kind === "card" && String(item.attrs?.["data-card-anchor"] || "").includes("right"));
  const duelPair = duelLeft.length && duelRight.length;
  const duelIds = new Set([
    ...duelLeft.map((item) => item.label),
    ...duelRight.map((item) => item.label),
  ]);
  const remaining = nonRelay.filter((item) => !(duelPair && duelIds.has(item.label)));
  const focusCount = remaining.length
    + (relayCards.length ? 1 : 0)
    + (duelPair ? 1 : 0);
  if (focusCount > 1) {
    issues.push(warn(`${beat.beat_id} has ${focusCount} visible secondary-focus candidates at ${round(time)}s`, {
      beat_id: beat.beat_id,
      time: round(time),
      layers: supports.map((item) => item.label),
      relay_collapsed: relayCards.length > 1,
      duel_collapsed: Boolean(duelPair),
    }));
  }
  for (let i = 0; i < supports.length; i += 1) {
    for (let j = i + 1; j < supports.length; j += 1) {
      const a = supports[i];
      const b = supports[j];
      const aBox = toBox(a.box);
      const bBox = toBox(b.box);
      const overlap = area(intersection(aBox, bBox));
      const overlapRatio = Math.max(ratio(overlap, area(aBox)), ratio(overlap, area(bBox)));
      if (overlapRatio > WARN_SUPPORT_OVERLAP_RATIO) {
        issues.push(warn(`${beat.beat_id} support layers overlap at ${round(time)}s`, {
          beat_id: beat.beat_id,
          time: round(time),
          layers: [a.label, b.label],
          overlap_ratio: round(overlapRatio),
          first_box: roundBox(aBox),
          second_box: roundBox(bBox),
        }));
      }
    }
  }

  return issues;
}

const storyboard = hydrateStoryboard(readStoryboard(root));
const approvalStatus = requireApproval(root, storyboard);
appearanceSnapshotDir = path.join(appearanceSnapshotDir, approvalStatus.currentHash.slice(0, 12));
sceneRestSnapshotDir = path.join(sceneRestSnapshotDir, approvalStatus.currentHash.slice(0, 12));
keywordSnapshotDir = path.join(keywordSnapshotDir, approvalStatus.currentHash.slice(0, 12));
transitionSnapshotDir = path.join(transitionSnapshotDir, approvalStatus.currentHash.slice(0, 12));
const beats = storyboard.beats || [];
const canvas = storyboard.canvas || { width: 1440, height: 1080 };
const appearancePlan = planFirstAppearanceAudit(storyboard);
const sceneRestPlan = planSceneRestAudit(storyboard);
const keywordPlan = planKeywordSyncAudit(storyboard);
const transitionPlan = planTransitionBoundaryAudit(storyboard);
const previousCache = readOptionalJson(auditCachePath, null);
const cachePlan = planVisualAuditCache({
  root,
  storyboard,
  runtimeHash: visualAuditRuntimeHash(repositoryRoot),
  scenePlan: sceneRestPlan,
  keywordPlan,
  appearancePlan,
  transitionPlan,
  previous: previousCache,
});
const cachedBeatIds = new Set(cachePlan.hit_beat_ids);
const cachedTransitionIds = new Set(cachePlan.hit_transition_ids);
const previousTechnicalReport = readOptionalJson(reportPath, { issues: [], warning_count: 0, failure_count: 0 });
const previousAppearanceReport = readOptionalJson(appearanceReportPath, { audits: [] });
const previousSceneReport = readOptionalJson(sceneRestReportPath, { snapshots: [] });
const previousKeywordReport = readOptionalJson(keywordReportPath, { audits: [] });
const previousTransitionReport = readOptionalJson(transitionReportPath, { audits: [] });
const assetManifest = readStoryboardJson(workspace.assetManifest);
const assetQualityByPath = new Map(
  (assetManifest.assets || []).map((asset) => [asset.path, asset.quality || null]),
);

if (!fs.existsSync(htmlPath)) {
  console.error("FAIL index.html is required. Run the HyperFrames builder first.");
  process.exit(1);
}

const requiredReviewOutputs = [
  reportPath,
  appearanceReportPath,
  sceneRestReportPath,
  sceneRestContactSheetPath,
  keywordReportPath,
  keywordContactSheetPath,
  transitionReportPath,
  transitionContactSheetPath,
  reviewPackagePath,
  reviewInstructionsPath,
];
const exactCacheHit = previousCache?.storyboard_sha256 === approvalStatus.currentHash
  && cachePlan.miss_beat_ids.length === 0
  && cachePlan.miss_transition_ids.length === 0
  && requiredReviewOutputs.every((file) => fs.existsSync(file));
if (exactCacheHit) {
  const failureCount = Number(previousTechnicalReport.failure_count || 0);
  const warningCount = Number(previousTechnicalReport.warning_count || 0);
  const suffix = warningCount ? `, ${warningCount} warning(s)` : "";
  console.log(`OK visual audit cache hit for ${beats.length} beats${suffix}; no Chromium launch. Review package: ${relativeArtifact(reviewInstructionsPath)}, ${relativeArtifact(reviewPackagePath)}`);
  process.exit(failureCount ? 1 : 0);
}

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: canvas.width, height: canvas.height }, deviceScaleFactor: 1 });
const issues = (previousTechnicalReport.issues || [])
  .filter((issue) => cachedBeatIds.has(issue.beat_id) || cachedTransitionIds.has(issue.audit_id))
  .map((issue) => ({ ...issue, cache_hit: true }));
for (const issue of issues) {
  if (issue.level === "fail") failureCount += 1;
  if (issue.level === "warn") warningCount += 1;
}
const appearanceAudits = (previousAppearanceReport.audits || [])
  .filter((audit) => cachedBeatIds.has(audit.beat_id))
  .map((audit) => ({ ...audit, cache_hit: true }));
const sceneRestAudits = (previousSceneReport.snapshots || [])
  .filter((audit) => cachedBeatIds.has(audit.beat_id))
  .map((audit) => ({ ...audit, cache_hit: true }));
const keywordAudits = (previousKeywordReport.audits || [])
  .filter((audit) => cachedBeatIds.has(audit.beat_id))
  .map((audit) => ({ ...audit, cache_hit: true }));
const transitionAudits = (previousTransitionReport.audits || [])
  .filter((audit) => cachedTransitionIds.has(audit.audit_id))
  .map((audit) => ({ ...audit, cache_hit: true }));

try {
  await page.goto(pathToFileURL(htmlPath).href);
  await page.waitForLoadState("load");

  for (const beat of beats) {
    if (cachedBeatIds.has(beat.beat_id)) continue;
    for (const time of sampleTimesForBeat(beat)) {
      await setTimelineTime(page, time);
      const boxes = await collectBoxes(page, beat.beat_id);
      issues.push(...checkSample({
        beat,
        time,
        boxes,
        canvas,
        assetQuality: assetQualityByPath.get(beat.scene?.image_file) || null,
      }));
    }
  }

  fs.mkdirSync(sceneRestSnapshotDir, { recursive: true });
  for (const snapshot of sceneRestPlan) {
    if (cachedBeatIds.has(snapshot.beat_id)) continue;
    const captured = await captureSceneRestFrame(page, snapshot);
    sceneRestAudits.push(captured);
    issues.push(...appendTextLayoutIssues(await inspectBeatTextLayout(page, snapshot.beat_id), snapshot.beat_id, snapshot.time, canvas));
    if (!captured.found) {
      issues.push(fail(`${snapshot.beat_id} stable-frame target is missing from rendered HTML`, {
        code: "scene_rest_target_missing",
        beat_id: snapshot.beat_id,
        time: snapshot.time,
        snapshot: captured.snapshot,
      }));
    } else if (!captured.visible) {
      issues.push(fail(`${snapshot.beat_id} is not visible at its stable-frame sample`, {
        code: "scene_rest_target_hidden",
        beat_id: snapshot.beat_id,
        time: snapshot.time,
        snapshot: captured.snapshot,
      }));
    }
  }

  fs.mkdirSync(transitionSnapshotDir, { recursive: true });
  for (const audit of transitionPlan) {
    if (cachedTransitionIds.has(audit.audit_id)) continue;
    const captured = await captureTransitionBoundary(page, audit);
    transitionAudits.push(captured);
    if (!captured.before.found || !captured.after.found) {
      issues.push(fail(`${audit.audit_id} transition boundary target is missing`, {
        code: "transition_boundary_target_missing",
        audit_id: audit.audit_id,
        before: captured.before,
        after: captured.after,
      }));
    } else if (!captured.before.visible || !captured.after.visible) {
      issues.push(fail(`${audit.audit_id} transition boundary does not preserve visible before/after evidence`, {
        code: "transition_boundary_visibility_failed",
        audit_id: audit.audit_id,
        before: captured.before,
        after: captured.after,
      }));
    }
  }

  fs.mkdirSync(keywordSnapshotDir, { recursive: true });
  for (const audit of keywordPlan) {
    if (cachedBeatIds.has(audit.beat_id)) continue;
    const pre = await captureKeywordState(page, audit, "pre", audit.pre_time);
    const post = await captureKeywordState(page, audit, "post", audit.post_time);
    const expectedText = String(audit.expected.text || "").replace(/\s+/g, " ").trim();
    const prePassed = audit.expected.pre === "not-final"
      ? !pre.visible || pre.text !== expectedText
      : !pre.visible;
    const textPassed = audit.expected.text_mode === "equals"
      ? post.text === expectedText
      : post.text.includes(expectedText);
    const passed = pre.found && post.found && prePassed && post.visible && textPassed;
    keywordAudits.push({ ...audit, status: passed ? "pass" : "fail", pre, post });
    issues.push(...appendTextLayoutIssues([post], audit.beat_id, audit.post_time, canvas));

    if (!pre.found || !post.found) {
      issues.push(fail(`${audit.audit_id} keyword target is missing from rendered HTML`, {
        code: "keyword_target_missing",
        audit_id: audit.audit_id,
        beat_id: audit.beat_id,
        selector: audit.selector,
      }));
      continue;
    }
    if (!prePassed) {
      issues.push(fail(`${audit.audit_id} reveals keyword content before its planned source time`, {
        code: "keyword_pre_visible",
        audit_id: audit.audit_id,
        beat_id: audit.beat_id,
        time: pre.time,
        text: pre.text,
        snapshot: pre.snapshot,
      }));
    }
    if (!post.visible) {
      issues.push(fail(`${audit.audit_id} is not visible after its planned source time`, {
        code: "keyword_post_hidden",
        audit_id: audit.audit_id,
        beat_id: audit.beat_id,
        time: post.time,
        snapshot: post.snapshot,
      }));
    } else if (!textPassed) {
      issues.push(fail(`${audit.audit_id} does not show the expected text after its planned source time`, {
        code: "keyword_post_text_mismatch",
        audit_id: audit.audit_id,
        beat_id: audit.beat_id,
        expected_text: expectedText,
        actual_text: post.text,
        time: post.time,
        snapshot: post.snapshot,
      }));
    }
  }

  fs.mkdirSync(appearanceSnapshotDir, { recursive: true });
  for (const audit of appearancePlan) {
    if (cachedBeatIds.has(audit.beat_id)) continue;
    const pre = await captureAppearanceState(page, audit, "pre", audit.pre_time);
    const post = await captureAppearanceState(page, audit, "post", audit.post_time);
    const passed = pre.found && post.found && !pre.visible && post.visible;
    appearanceAudits.push({ ...audit, status: passed ? "pass" : "fail", pre, post });

    if (!pre.found || !post.found) {
      issues.push(fail(`${audit.audit_id} appearance target is missing from rendered HTML`, {
        code: "appearance_target_missing",
        audit_id: audit.audit_id,
        beat_id: audit.beat_id,
        layer: `${audit.layer_kind}[${audit.layer_index}]`,
      }));
    } else {
      if (pre.visible) {
        issues.push(fail(`${audit.audit_id} is visible before its authored start`, {
          code: "appearance_pre_visible",
          audit_id: audit.audit_id,
          beat_id: audit.beat_id,
          time: pre.time,
          snapshot: pre.snapshot,
        }));
      }
      if (!post.visible) {
        issues.push(fail(`${audit.audit_id} is not visible after its authored start`, {
          code: "appearance_post_hidden",
          audit_id: audit.audit_id,
          beat_id: audit.beat_id,
          time: post.time,
          snapshot: post.snapshot,
        }));
      }
    }
  }

  const beatOrder = new Map(beats.map((beat, index) => [beat.beat_id, index]));
  const orderByBeat = (a, b) => (beatOrder.get(a.beat_id) ?? 9999) - (beatOrder.get(b.beat_id) ?? 9999);
  sceneRestAudits.sort(orderByBeat);
  keywordAudits.sort((a, b) => orderByBeat(a, b) || String(a.audit_id).localeCompare(String(b.audit_id)));
  appearanceAudits.sort((a, b) => orderByBeat(a, b) || String(a.audit_id).localeCompare(String(b.audit_id)));
  transitionAudits.sort((a, b) => Number(a.transition_index || 0) - Number(b.transition_index || 0));

  const keywordContactFrames = keywordAudits.map((audit) => ({
    ...audit,
    pre: {
      ...audit.pre,
      data_url: `data:image/png;base64,${fs.readFileSync(path.join(root, audit.pre.snapshot)).toString("base64")}`,
    },
    post: {
      ...audit.post,
      data_url: `data:image/png;base64,${fs.readFileSync(path.join(root, audit.post.snapshot)).toString("base64")}`,
    },
  }));
  await page.setViewportSize({ width: 1440, height: 200 });
  await page.setContent(renderKeywordContactSheet(keywordContactFrames, canvas));
  await page.waitForFunction(() => [...document.images].every((image) => image.complete));
  await page.screenshot({ path: keywordContactSheetPath, fullPage: true });

  const transitionContactFrames = transitionAudits.map((audit) => ({
    ...audit,
    before: {
      ...audit.before,
      data_url: `data:image/png;base64,${fs.readFileSync(path.join(root, audit.before.snapshot)).toString("base64")}`,
    },
    after: {
      ...audit.after,
      data_url: `data:image/png;base64,${fs.readFileSync(path.join(root, audit.after.snapshot)).toString("base64")}`,
    },
  }));
  await page.setViewportSize({ width: 1440, height: 200 });
  await page.setContent(renderTransitionContactSheet(transitionContactFrames, canvas));
  await page.waitForFunction(() => [...document.images].every((image) => image.complete));
  await page.screenshot({ path: transitionContactSheetPath, fullPage: true });

  const contactSheetFrames = sceneRestAudits.map((snapshot) => ({
    ...snapshot,
    data_url: `data:image/png;base64,${fs.readFileSync(path.join(root, snapshot.snapshot)).toString("base64")}`,
  }));
  await page.setViewportSize({ width: 1440, height: 200 });
  await page.setContent(renderSceneRestContactSheet(contactSheetFrames, canvas));
  await page.waitForFunction(() => [...document.images].every((image) => image.complete));
  await page.screenshot({ path: sceneRestContactSheetPath, fullPage: true });
} finally {
  await browser.close();
}

fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(appearanceReportPath, JSON.stringify({
  storyboard_sha256: approvalStatus.currentHash,
  audits: appearanceAudits,
  audit_count: appearanceAudits.length,
  failure_count: appearanceAudits.filter((audit) => audit.status === "fail").length,
}, null, 2), "utf8");
fs.writeFileSync(sceneRestReportPath, JSON.stringify({
  storyboard_sha256: approvalStatus.currentHash,
  snapshots: sceneRestAudits,
  snapshot_count: sceneRestAudits.length,
  failure_count: sceneRestAudits.filter((snapshot) => snapshot.status === "fail").length,
  contact_sheet: relativeArtifact(sceneRestContactSheetPath),
}, null, 2), "utf8");
fs.writeFileSync(keywordReportPath, JSON.stringify({
  storyboard_sha256: approvalStatus.currentHash,
  timing_source: "beat-text-estimate-when-exact-otherwise-compiled-animation",
  audits: keywordAudits,
  audit_count: keywordAudits.length,
  failure_count: keywordAudits.filter((audit) => audit.status === "fail").length,
  contact_sheet: relativeArtifact(keywordContactSheetPath),
}, null, 2), "utf8");
fs.writeFileSync(transitionReportPath, JSON.stringify({
  storyboard_sha256: approvalStatus.currentHash,
  audits: transitionAudits,
  audit_count: transitionAudits.length,
  failure_count: transitionAudits.filter((audit) => audit.status === "fail").length,
  contact_sheet: relativeArtifact(transitionContactSheetPath),
}, null, 2), "utf8");
const technicalReport = {
  issues,
  warning_count: warningCount,
  failure_count: failureCount,
  first_appearance_audit: relativeArtifact(appearanceReportPath),
  scene_rest_audit: relativeArtifact(sceneRestReportPath),
  scene_rest_contact_sheet: relativeArtifact(sceneRestContactSheetPath),
  keyword_sync_audit: relativeArtifact(keywordReportPath),
  keyword_contact_sheet: relativeArtifact(keywordContactSheetPath),
  transition_boundary_audit: relativeArtifact(transitionReportPath),
  transition_contact_sheet: relativeArtifact(transitionContactSheetPath),
  visual_review_package: relativeArtifact(reviewPackagePath),
  review_instructions: relativeArtifact(reviewInstructionsPath),
  cache: {
    manifest: relativeArtifact(auditCachePath),
    hit_beat_ids: cachePlan.hit_beat_ids,
    rerun_beat_ids: cachePlan.miss_beat_ids,
    hit_transition_ids: cachePlan.hit_transition_ids,
    rerun_transition_ids: cachePlan.miss_transition_ids,
  },
};
fs.writeFileSync(reportPath, JSON.stringify(technicalReport, null, 2), "utf8");

const reviewPackage = buildVisualReviewPackage({
  storyboard,
  storyboardHash: approvalStatus.currentHash,
  sceneRestAudits,
  keywordAudits,
  transitionAudits,
  appearanceAudits,
  technicalIssues: issues,
  artifacts: {
    scene_contact_sheet: relativeArtifact(sceneRestContactSheetPath),
    keyword_contact_sheet: relativeArtifact(keywordContactSheetPath),
    transition_contact_sheet: relativeArtifact(transitionContactSheetPath),
    technical_report: relativeArtifact(reportPath),
    scene_report: relativeArtifact(sceneRestReportPath),
    keyword_report: relativeArtifact(keywordReportPath),
    transition_report: relativeArtifact(transitionReportPath),
    first_appearance_report: relativeArtifact(appearanceReportPath),
  },
});
fs.writeFileSync(reviewPackagePath, JSON.stringify(reviewPackage, null, 2), "utf8");
fs.writeFileSync(reviewInstructionsPath, renderVisualReviewInstructions(reviewPackage), "utf8");
fs.writeFileSync(auditCachePath, JSON.stringify(finalizeVisualAuditCache(cachePlan, {
  storyboardHash: approvalStatus.currentHash,
  sceneRestAudits,
  keywordAudits,
  appearanceAudits,
  transitionAudits,
}), null, 2), "utf8");

if (failureCount) {
  console.error(`FAIL visual validation found ${failureCount} failure(s), ${warningCount} warning(s). Report: ${path.relative(root, reportPath)}`);
  process.exit(1);
}

const suffix = warningCount ? `, ${warningCount} warning(s)` : "";
const cacheSuffix = cachePlan.hit_beat_ids.length
  ? ` Cache reused ${cachePlan.hit_beat_ids.length} beat(s), reran ${cachePlan.miss_beat_ids.length}.`
  : "";
console.log(`OK visual collision checks for ${beats.length} beats${suffix}; ${sceneRestAudits.length} stable frame(s), ${keywordAudits.length} keyword pair(s), ${transitionAudits.length} transition pair(s), ${appearanceAudits.length} first-appearance pair(s).${cacheSuffix} Review package: ${relativeArtifact(reviewInstructionsPath)}, ${relativeArtifact(reviewPackagePath)}`);
