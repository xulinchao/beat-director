export const VISUAL_JOBS = new Set([
  "introduce",
  "reveal",
  "compare",
  "conflict",
  "classify",
  "process",
  "transform",
  "accumulate",
  "cause_effect",
  "inspect",
  "question",
  "resolve",
  "reflect",
  "conclude",
]);

export const MASS_COUNTS = new Set(["single", "dual", "multiple"]);
export const HIERARCHY_MODES = new Set([
  "single-dominant",
  "primary-secondary",
  "balanced",
  "progressive",
  "distributed",
]);
export const SPATIAL_RELATIONS = new Set([
  "clustered",
  "separated",
  "overlapped",
  "enclosing",
  "nested",
  "sequential",
]);
export const FLOW_AXES = new Set(["none", "horizontal", "vertical", "diagonal", "radial", "depth"]);
export const FLOW_POLARITIES = new Set([
  "none",
  "unidirectional",
  "bidirectional",
  "convergent",
  "divergent",
  "cyclic",
]);
export const DEPTH_MODELS = new Set(["flat", "layered", "deep"]);
export const NEGATIVE_SPACE_REGIONS = new Set([
  "none",
  "left",
  "right",
  "top",
  "bottom",
  "center",
  "between",
  "around",
]);
export const BOUNDARY_BEHAVIORS = new Set([
  "closed",
  "authored-termination",
  "dissipative",
  "frame-continuous",
]);
export const CROP_POLICIES = new Set(["whole", "intentional-partial", "frame-fill"]);

const VISUAL_JOB_PROFILES = Object.freeze({
  introduce: profile({
    mass_count: ["single", "multiple"],
    hierarchy: ["single-dominant", "primary-secondary"],
    spatial_relation: ["clustered"],
    flow_axis: ["none", "diagonal"],
    flow_polarity: ["none", "unidirectional"],
    depth: ["flat", "layered"],
    negative_space: ["around", "right", "left"],
    density: 0.4,
  }),
  reveal: profile({
    mass_count: ["dual", "single"],
    hierarchy: ["primary-secondary", "single-dominant"],
    spatial_relation: ["nested", "overlapped", "separated"],
    flow_axis: ["depth", "diagonal"],
    flow_polarity: ["divergent", "unidirectional"],
    depth: ["layered", "deep"],
    negative_space: ["around", "center"],
    density: 0.5,
  }),
  compare: profile({
    mass_count: ["dual", "multiple"],
    hierarchy: ["balanced", "progressive"],
    spatial_relation: ["separated", "sequential"],
    flow_axis: ["horizontal", "vertical"],
    flow_polarity: ["bidirectional", "none"],
    depth: ["flat", "layered"],
    negative_space: ["between", "center"],
    density: 0.55,
  }),
  conflict: profile({
    mass_count: ["dual", "multiple"],
    hierarchy: ["balanced", "primary-secondary"],
    spatial_relation: ["separated", "overlapped"],
    flow_axis: ["horizontal", "diagonal"],
    flow_polarity: ["bidirectional", "convergent"],
    depth: ["flat", "layered"],
    negative_space: ["between", "center"],
    density: 0.65,
  }),
  classify: profile({
    mass_count: ["multiple", "dual"],
    hierarchy: ["progressive", "distributed"],
    spatial_relation: ["clustered", "sequential"],
    flow_axis: ["vertical", "horizontal"],
    flow_polarity: ["unidirectional", "none"],
    depth: ["flat", "layered"],
    negative_space: ["around", "right", "left"],
    density: 0.65,
  }),
  process: profile({
    mass_count: ["multiple", "dual"],
    hierarchy: ["progressive", "primary-secondary"],
    spatial_relation: ["sequential", "clustered"],
    flow_axis: ["horizontal", "vertical", "diagonal"],
    flow_polarity: ["unidirectional"],
    depth: ["flat", "layered"],
    negative_space: ["around", "right"],
    density: 0.65,
  }),
  transform: profile({
    mass_count: ["dual", "single"],
    hierarchy: ["primary-secondary", "progressive"],
    spatial_relation: ["overlapped", "sequential", "nested"],
    flow_axis: ["diagonal", "horizontal", "depth"],
    flow_polarity: ["unidirectional", "divergent"],
    depth: ["layered", "flat"],
    negative_space: ["around", "between"],
    density: 0.55,
  }),
  accumulate: profile({
    mass_count: ["multiple"],
    hierarchy: ["progressive", "distributed"],
    spatial_relation: ["clustered", "sequential"],
    flow_axis: ["vertical", "horizontal", "radial"],
    flow_polarity: ["convergent", "unidirectional"],
    depth: ["layered", "flat"],
    negative_space: ["around", "top"],
    density: 0.75,
  }),
  cause_effect: profile({
    mass_count: ["dual", "multiple"],
    hierarchy: ["primary-secondary", "progressive"],
    spatial_relation: ["sequential", "separated"],
    flow_axis: ["horizontal", "diagonal", "depth"],
    flow_polarity: ["unidirectional"],
    depth: ["flat", "layered"],
    negative_space: ["between", "around"],
    density: 0.55,
  }),
  inspect: profile({
    mass_count: ["single", "dual"],
    hierarchy: ["single-dominant", "primary-secondary"],
    spatial_relation: ["nested", "separated", "clustered"],
    flow_axis: ["depth", "none"],
    flow_polarity: ["convergent", "none"],
    depth: ["layered", "flat"],
    negative_space: ["around", "right", "left"],
    density: 0.4,
  }),
  question: profile({
    mass_count: ["dual", "single"],
    hierarchy: ["balanced", "single-dominant"],
    spatial_relation: ["separated", "enclosing"],
    flow_axis: ["horizontal", "radial", "none"],
    flow_polarity: ["bidirectional", "convergent", "none"],
    depth: ["flat", "layered"],
    negative_space: ["between", "center", "around"],
    density: 0.45,
  }),
  resolve: profile({
    mass_count: ["dual", "multiple", "single"],
    hierarchy: ["primary-secondary", "single-dominant"],
    spatial_relation: ["clustered", "enclosing", "sequential"],
    flow_axis: ["diagonal", "horizontal", "none"],
    flow_polarity: ["convergent", "unidirectional", "none"],
    depth: ["layered", "flat"],
    negative_space: ["around", "right"],
    density: 0.5,
  }),
  reflect: profile({
    mass_count: ["single", "dual"],
    hierarchy: ["single-dominant", "primary-secondary"],
    spatial_relation: ["separated", "clustered"],
    flow_axis: ["none", "vertical", "depth"],
    flow_polarity: ["none", "convergent"],
    depth: ["flat", "layered"],
    negative_space: ["right", "left", "top", "around"],
    density: 0.3,
  }),
  conclude: profile({
    mass_count: ["single", "multiple"],
    hierarchy: ["single-dominant", "progressive"],
    spatial_relation: ["sequential", "clustered"],
    flow_axis: ["horizontal", "diagonal", "none"],
    flow_polarity: ["unidirectional", "none"],
    depth: ["layered", "flat"],
    negative_space: ["right", "around", "top"],
    density: 0.45,
  }),
});

function profile(preferred) {
  return Object.freeze({ preferred: Object.freeze(preferred) });
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function finite(value) {
  return Number.isFinite(Number(value));
}

function inRange(value, min, max) {
  return finite(value) && Number(value) >= min && Number(value) <= max;
}

function oppositeRegion(balanceX) {
  if (balanceX < -0.15) return "right";
  if (balanceX > 0.15) return "left";
  return "around";
}

function balanceSide(balance = {}) {
  const x = Number(balance.x || 0);
  const y = Number(balance.y || 0);
  if (Math.abs(x) <= 0.15 && Math.abs(y) <= 0.15) return "center";
  if (Math.abs(x) >= Math.abs(y)) return x < 0 ? "left" : "right";
  return y < 0 ? "top" : "bottom";
}

function negativeSpaceCompetesWithBalance(composition = {}) {
  const region = composition.negative_space?.region;
  const side = balanceSide(composition.balance);
  return ["left", "right", "top", "bottom"].includes(region) && region === side;
}

function compactNumber(value) {
  return Number(Number(value).toFixed(2));
}

function bucket(value, size = 0.25) {
  return Math.round(Number(value || 0) / size) * size;
}

export function listVisualJobs() {
  return [...VISUAL_JOBS];
}

export function visualJobProfile(id) {
  return clone(VISUAL_JOB_PROFILES[id] || null);
}

export function defaultCompositionPlan(visualJob, {
  mode = "enclosed",
  variation = 0,
} = {}) {
  const profileValue = VISUAL_JOB_PROFILES[visualJob];
  if (!profileValue) throw new Error(`Unknown visual job: ${visualJob}`);
  const preferred = profileValue.preferred;
  const pick = (field, offset = 0) => {
    const values = preferred[field] || [];
    return values[(variation + offset) % values.length];
  };
  const balanceOptions = [
    { x: 0, y: 0 },
    { x: -0.4, y: 0 },
    { x: 0.4, y: 0 },
    { x: 0, y: -0.3 },
  ];
  const balance = balanceOptions[variation % balanceOptions.length];
  const massCount = pick("mass_count");
  const hierarchy = massCount === "single" && pick("hierarchy") === "balanced"
    ? "single-dominant"
    : pick("hierarchy");
  const pickedRelation = pick("spatial_relation");
  const spatialRelation = massCount === "single"
    && ["separated", "overlapped", "enclosing", "nested"].includes(pickedRelation)
    ? "clustered"
    : pickedRelation;
  const negativePreferred = pick("negative_space");
  const flowAxis = pick("flow_axis");
  const pickedPolarity = pick("flow_polarity");
  const flowPolarity = flowAxis === "none"
    ? "none"
    : pickedPolarity === "none"
      ? preferred.flow_polarity.find((value) => value !== "none") || "unidirectional"
      : pickedPolarity;
  const candidateNegative = negativePreferred === "between" && massCount === "single"
    ? oppositeRegion(balance.x)
    : negativePreferred;
  const negativeRegion = ["left", "right", "top", "bottom"].includes(candidateNegative)
    && candidateNegative === balanceSide(balance)
    ? oppositeRegion(balance.x)
    : candidateNegative;
  return {
    mass_count: massCount,
    hierarchy,
    spatial_relation: spatialRelation,
    flow: {
      axis: flowAxis,
      polarity: flowPolarity,
      strength: flowAxis === "none" ? 0 : compactNumber(0.55 + (variation % 3) * 0.15),
    },
    balance,
    depth: pick("depth"),
    negative_space: {
      region: negativeRegion || oppositeRegion(balance.x),
      ratio: compactNumber(0.2 + (variation % 3) * 0.08),
    },
    density: compactNumber(Math.min(0.9, preferred.density + ((variation % 3) - 1) * 0.1)),
    boundary: {
      behavior: mode === "full-image" ? "frame-continuous" : "closed",
    },
    crop: mode === "full-image" ? "frame-fill" : "whole",
  };
}

export function compositionSignature(composition = {}) {
  const flow = composition.flow || {};
  const balance = composition.balance || {};
  const negative = composition.negative_space || {};
  const boundary = composition.boundary || {};
  return [
    composition.mass_count || "unset",
    composition.hierarchy || "unset",
    composition.spatial_relation || "unset",
    `${flow.axis || "unset"}:${flow.polarity || "unset"}:${bucket(flow.strength)}`,
    `${bucket(balance.x)}:${bucket(balance.y)}`,
    composition.depth || "unset",
    `${negative.region || "unset"}:${bucket(negative.ratio)}`,
    `density:${bucket(composition.density)}`,
    boundary.behavior || "unset",
    composition.crop || "unset",
  ].join("|");
}

export function resolveShotBridge(beat = {}, storyboard = {}) {
  const composition = beat.scene?.composition;
  const visualJob = beat.director?.visual_job;
  if (!composition && !visualJob) return null;
  return {
    visual_job: visualJob || null,
    profile: visualJobProfile(visualJob),
    mode: beat.visual_mode || storyboard.mode || "enclosed",
    scene_type: beat.scene?.type || null,
    composition: composition ? clone(composition) : null,
    signature: composition ? compositionSignature(composition) : null,
  };
}

function compatibilityScore(visualJob, composition = {}) {
  const preferred = VISUAL_JOB_PROFILES[visualJob]?.preferred;
  if (!preferred) return 0;
  const checks = [
    ["mass_count", composition.mass_count],
    ["hierarchy", composition.hierarchy],
    ["spatial_relation", composition.spatial_relation],
    ["flow_axis", composition.flow?.axis],
    ["flow_polarity", composition.flow?.polarity],
    ["depth", composition.depth],
    ["negative_space", composition.negative_space?.region],
  ];
  let matched = 0;
  let available = 0;
  for (const [field, value] of checks) {
    if (value == null) continue;
    available += 1;
    const values = preferred[field] || [];
    const index = values.indexOf(value);
    if (index >= 0) matched += 1 - (index / Math.max(1, values.length));
  }
  return available ? matched / available : 0;
}

export function validateShotBridge(beat = {}, storyboard = {}) {
  const bridge = resolveShotBridge(beat, storyboard);
  if (!bridge) return [];
  const issues = [];
  const add = (code, message, severity = "error") => issues.push({
    code,
    message,
    severity,
    beat_id: beat.beat_id || null,
  });
  const composition = bridge.composition;
  if (!bridge.visual_job) add("shot_bridge_visual_job_missing", "已声明构图桥接，但 director.visual_job 缺失。");
  else if (!VISUAL_JOBS.has(bridge.visual_job)) add("shot_bridge_visual_job_invalid", `未知 visual_job：${bridge.visual_job}。`);
  if (!composition) {
    add("shot_bridge_composition_missing", "已声明 visual_job，但 scene.composition 缺失。");
    return issues;
  }
  if (bridge.scene_type === "board") {
    add("shot_bridge_board_composition", "board 镜头由文字与图形系统负责，不应声明场景构图参数。");
    return issues;
  }

  if (!MASS_COUNTS.has(composition.mass_count)) add("shot_bridge_mass_count_invalid", `未知视觉质量数量：${composition.mass_count || "未填写"}。`);
  if (!HIERARCHY_MODES.has(composition.hierarchy)) add("shot_bridge_hierarchy_invalid", `未知主次层级：${composition.hierarchy || "未填写"}。`);
  if (!SPATIAL_RELATIONS.has(composition.spatial_relation)) {
    add("shot_bridge_spatial_relation_invalid", `未知空间关系：${composition.spatial_relation || "未填写"}。`);
  }

  const flow = composition.flow;
  if (!flow || typeof flow !== "object" || Array.isArray(flow)) {
    add("shot_bridge_flow_missing", "scene.composition.flow 必须完整声明。");
  } else {
    if (!FLOW_AXES.has(flow.axis)) add("shot_bridge_flow_axis_invalid", `未知流动轴：${flow.axis || "未填写"}。`);
    if (!FLOW_POLARITIES.has(flow.polarity)) add("shot_bridge_flow_polarity_invalid", `未知流动极性：${flow.polarity || "未填写"}。`);
    if (!inRange(flow.strength, 0, 1)) add("shot_bridge_flow_strength_invalid", "flow.strength 必须在 0–1 之间。");
    if (flow.axis === "none" && flow.polarity !== "none") {
      add("shot_bridge_flow_conflict", "flow.axis 为 none 时，flow.polarity 也必须为 none。");
    }
    if (flow.axis === "none" && Number(flow.strength) !== 0) {
      add("shot_bridge_flow_strength_conflict", "flow.axis 为 none 时，flow.strength 必须为 0。");
    }
    if (flow.axis !== "none" && flow.polarity === "none") {
      add("shot_bridge_flow_conflict", "存在流动轴时，flow.polarity 不能为 none。");
    }
  }

  const balance = composition.balance;
  if (!balance || typeof balance !== "object" || Array.isArray(balance)) {
    add("shot_bridge_balance_missing", "scene.composition.balance 必须完整声明。");
  } else {
    if (!inRange(balance.x, -1, 1)) add("shot_bridge_balance_x_invalid", "balance.x 必须在 -1–1 之间。");
    if (!inRange(balance.y, -1, 1)) add("shot_bridge_balance_y_invalid", "balance.y 必须在 -1–1 之间。");
  }

  if (!DEPTH_MODELS.has(composition.depth)) add("shot_bridge_depth_invalid", `未知景深结构：${composition.depth || "未填写"}。`);
  const negative = composition.negative_space;
  if (!negative || typeof negative !== "object" || Array.isArray(negative)) {
    add("shot_bridge_negative_space_missing", "scene.composition.negative_space 必须完整声明。");
  } else {
    if (!NEGATIVE_SPACE_REGIONS.has(negative.region)) {
      add("shot_bridge_negative_space_region_invalid", `未知留白区域：${negative.region || "未填写"}。`);
    }
    if (!inRange(negative.ratio, 0, 0.8)) add("shot_bridge_negative_space_ratio_invalid", "negative_space.ratio 必须在 0–0.8 之间。");
  }
  if (!inRange(composition.density, 0, 1)) add("shot_bridge_density_invalid", "density 必须在 0–1 之间。");

  const boundary = composition.boundary;
  if (!boundary || typeof boundary !== "object" || Array.isArray(boundary)) {
    add("shot_bridge_boundary_missing", "scene.composition.boundary 必须完整声明。");
  } else {
    if (!BOUNDARY_BEHAVIORS.has(boundary.behavior)) {
      add("shot_bridge_boundary_invalid", `未知边界行为：${boundary.behavior || "未填写"}。`);
    }
    if (boundary.behavior === "authored-termination" && !String(boundary.termination_owner || "").trim()) {
      add("shot_bridge_termination_owner_missing", "authored-termination 必须声明终止边界的语义归属。");
    }
    if (bridge.mode === "enclosed" && boundary.behavior === "frame-continuous") {
      add("shot_bridge_boundary_mode_conflict", "enclosed 素材不能使用 frame-continuous。");
    }
  }
  if (!CROP_POLICIES.has(composition.crop)) add("shot_bridge_crop_invalid", `未知裁切策略：${composition.crop || "未填写"}。`);
  if (bridge.mode === "enclosed" && composition.crop !== "whole") {
    add("shot_bridge_crop_mode_conflict", "enclosed 素材必须使用 whole 裁切策略。");
  }
  if (bridge.mode === "full-image" && composition.crop === "whole") {
    add("shot_bridge_crop_mode_conflict", "full-image 不应使用 enclosed 的 whole 裁切策略。");
  }

  if (composition.mass_count === "single" && composition.hierarchy === "balanced") {
    add("shot_bridge_hierarchy_conflict", "single 视觉质量不能使用 balanced 主次层级。");
  }
  if (composition.mass_count === "single" && ["separated", "overlapped", "enclosing", "nested"].includes(composition.spatial_relation)) {
    add("shot_bridge_relation_conflict", `${composition.spatial_relation} 至少需要两个视觉质量。`);
  }
  if (composition.mass_count === "single" && negative?.region === "between") {
    add("shot_bridge_negative_space_conflict", "single 视觉质量不能把留白区域声明为 between。");
  }
  if (negativeSpaceCompetesWithBalance(composition)) {
    add(
      "shot_bridge_balance_negative_conflict",
      "画面重心与画布级留白不能声明在同一侧；若需要主体内部镂空，应使用空间关系表达，而不是画布留白区域。",
    );
  }
  if (bridge.visual_job && VISUAL_JOBS.has(bridge.visual_job) && compatibilityScore(bridge.visual_job, composition) < 0.35) {
    add(
      "shot_bridge_intent_fit_low",
      "当前构图参数与感知意图的常用需求匹配度较低；应记录明确理由。",
      "warning",
    );
  }
  return issues;
}

const MASS_COUNT_LABELS = {
  single: "单个",
  multiple: "多个",
};

const HIERARCHY_LABELS = {
  "single-dominant": "单一主导",
  progressive: "递进",
  layered: "分层",
};

const SPATIAL_RELATION_LABELS = {
  clustered: "聚拢",
  separated: "分离",
  sequential: "序列",
  overlapping: "交叠",
};

const FLOW_AXIS_LABELS = {
  none: "无",
  horizontal: "水平",
  vertical: "垂直",
  diagonal: "对角",
};

const FLOW_POLARITY_LABELS = {
  none: "无",
  unidirectional: "单向",
  bidirectional: "双向",
};

const DEPTH_LABELS = {
  flat: "扁平",
  shallow: "浅",
  deep: "深",
};

const NEGATIVE_REGION_LABELS = {
  around: "四周",
  left: "左",
  right: "右",
  top: "上",
  bottom: "下",
};

const BOUNDARY_BEHAVIOR_LABELS = {
  closed: "闭合",
  "authored-termination": "有意终止",
  dissipative: "消散",
  "frame-continuous": "画框连续",
};

const CROP_LABELS = {
  whole: "完整",
  "intentional-partial": "有意局部",
  "frame-fill": "满框填充",
};

function label(map, value, fallback = String(value ?? "未指定")) {
  return map[value] || fallback;
}

function balancePrompt(balance = {}) {
  const x = Number(balance.x || 0);
  const y = Number(balance.y || 0);
  const horizontal = x < -0.15 ? "偏左" : x > 0.15 ? "偏右" : "水平居中";
  const vertical = y < -0.15 ? "偏上" : y > 0.15 ? "偏下" : "垂直居中";
  return `${horizontal}；${vertical}`;
}

function boundaryPrompt(boundary = {}) {
  const prompts = {
    closed: "每条有意轮廓都必须在透明画布内可见终止，并为完整剪影保留呼吸边距。",
    "authored-termination": "每条硬终止必须由声明的语义归属通过可读几何体承担；不得与隐藏素材矩形重合。",
    dissipative: "非闭合标记必须在触及隐藏素材矩形前，逐渐失去不透明度、宽度、密度或连续性。",
    "frame-continuous": "仅当图像边界与已批准视频画框为同一画框时，视觉连续性才可离开图像。",
  };
  return prompts[boundary.behavior] || "";
}

function cropPrompt(crop) {
  const prompts = {
    whole: "保持每条承载动作的轮廓完整；不要用素材画布裁切来制造强调。",
    "intentional-partial": "任何局部取景必须是有意、可读，并由已批准镜头画框承担，而非意外素材边缘。",
    "frame-fill": "连续填满已批准画框；不要在内部放置更小的矩形图像。",
  };
  return prompts[crop] || "";
}

export function compileShotBridgePrompt(beat = {}, storyboard = {}) {
  const bridge = resolveShotBridge(beat, storyboard);
  if (!bridge?.composition) return [];
  const composition = bridge.composition;
  const flow = composition.flow || {};
  const negative = composition.negative_space || {};
  const boundary = composition.boundary || {};
  return [
    `视觉任务：${bridge.visual_job || "未指定"}。`,
    `构图语法：视觉质量 ${label(MASS_COUNT_LABELS, composition.mass_count)}；层次 ${label(HIERARCHY_LABELS, composition.hierarchy)}；空间关系 ${label(SPATIAL_RELATION_LABELS, composition.spatial_relation)}。`,
    `流动几何：轴 ${label(FLOW_AXIS_LABELS, flow.axis)}；极性 ${label(FLOW_POLARITY_LABELS, flow.polarity)}；强度 ${flow.strength ?? 0}。`,
    `平衡几何：${balancePrompt(composition.balance)}。`,
    `纵深与密度：纵深 ${label(DEPTH_LABELS, composition.depth)}；密度 ${composition.density}。`,
    `留白：区域 ${label(NEGATIVE_REGION_LABELS, negative.region)}；比例 ${negative.ratio}。`,
    `边界行为：${label(BOUNDARY_BEHAVIOR_LABELS, boundary.behavior)}。${boundaryPrompt(boundary)}`,
    boundary.termination_owner ? `有意终止归属：${boundary.termination_owner}。` : "",
    `裁切策略：${label(CROP_LABELS, composition.crop)}。${cropPrompt(composition.crop)}`,
    "需避免的边界失败：无关轮廓在同一条共享的竖线或横线上一起终止、矩形背景残留、或任何暴露隐藏素材画布的裁切边。",
  ].filter(Boolean);
}

export function recommendCompositionPlans({
  visual_job,
  mode = "enclosed",
  scene_type = "micro_scene",
  previous_compositions = [],
  limit = 3,
} = {}) {
  if (!VISUAL_JOBS.has(visual_job)) throw new Error(`Unknown visual job: ${visual_job}`);
  if (scene_type === "board") return [];
  const previous = Array.isArray(previous_compositions) ? previous_compositions : [];
  const previousSignatures = previous.map((value) =>
    typeof value === "string" ? value : compositionSignature(value));
  const preferredNegative = VISUAL_JOB_PROFILES[visual_job].preferred.negative_space || ["around"];
  const balanceOptions = [
    { x: 0, y: 0 },
    { x: -0.4, y: 0 },
    { x: 0.4, y: 0 },
    { x: 0, y: -0.3 },
  ];
  const candidates = Array.from({ length: 18 }, (_, variation) =>
    defaultCompositionPlan(visual_job, { mode, variation }))
    .flatMap((base) => balanceOptions.flatMap((balance) =>
      preferredNegative.map((region) => ({
        ...clone(base),
        balance: clone(balance),
        negative_space: {
          ...clone(base.negative_space),
          region: region === "between" && base.mass_count === "single"
            ? oppositeRegion(balance.x)
            : region,
        },
      }))))
    .filter((composition) => !negativeSpaceCompetesWithBalance(composition));
  const unique = new Map();
  for (const composition of candidates) {
    const signature = compositionSignature(composition);
    if (unique.has(signature)) continue;
    const fit = compatibilityScore(visual_job, composition);
    let score = fit * 10;
    const balance = composition.balance || {};
    // Prefer optically calm asset balance unless diversity already forces otherwise.
    // Decorative |y|=0.3 / |x|=0.4 without stage consumers caused empty hanging frames.
    if (Math.abs(Number(balance.x || 0)) <= 0.15 && Math.abs(Number(balance.y || 0)) <= 0.15) {
      score += 0.9;
    }
    if (previousSignatures.at(-1) === signature) score -= 6;
    score -= previousSignatures.filter((item) => item === signature).length * 1.5;
    unique.set(signature, {
      composition,
      signature,
      score: Number(score.toFixed(2)),
    });
  }
  const remaining = [...unique.values()]
    .sort((a, b) => b.score - a.score || a.signature.localeCompare(b.signature));
  const selected = [];
  const target = Math.max(1, Number(limit) || 3);
  while (remaining.length && selected.length < target) {
    remaining.sort((left, right) => {
      const leftDiversity = selected.length
        ? Math.min(...selected.map((item) => compositionDistance(left.composition, item.composition)))
        : 0;
      const rightDiversity = selected.length
        ? Math.min(...selected.map((item) => compositionDistance(right.composition, item.composition)))
        : 0;
      const leftObjective = left.score + leftDiversity * 2.5;
      const rightObjective = right.score + rightDiversity * 2.5;
      return rightObjective - leftObjective || left.signature.localeCompare(right.signature);
    });
    selected.push(remaining.shift());
  }
  return selected;
}

function discreteDistance(left, right) {
  return left === right ? 0 : 1;
}

function normalizedDifference(left, right, range = 1) {
  const a = Number(left);
  const b = Number(right);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b ? 0 : 1;
  return Math.min(1, Math.abs(a - b) / range);
}

export function compositionDistance(left = {}, right = {}) {
  const leftFlow = left.flow || {};
  const rightFlow = right.flow || {};
  const leftBalance = left.balance || {};
  const rightBalance = right.balance || {};
  const leftNegative = left.negative_space || {};
  const rightNegative = right.negative_space || {};
  const leftBoundary = left.boundary || {};
  const rightBoundary = right.boundary || {};
  const balanceDistance = Math.min(1, Math.hypot(
    Number(leftBalance.x || 0) - Number(rightBalance.x || 0),
    Number(leftBalance.y || 0) - Number(rightBalance.y || 0),
  ) / Math.sqrt(8));
  const weighted = [
    [0.11, discreteDistance(left.mass_count, right.mass_count)],
    [0.11, discreteDistance(left.hierarchy, right.hierarchy)],
    [0.14, discreteDistance(left.spatial_relation, right.spatial_relation)],
    [0.11, discreteDistance(leftFlow.axis, rightFlow.axis)],
    [0.08, discreteDistance(leftFlow.polarity, rightFlow.polarity)],
    [0.05, normalizedDifference(leftFlow.strength, rightFlow.strength)],
    [0.12, balanceDistance],
    [0.08, discreteDistance(left.depth, right.depth)],
    [0.08, discreteDistance(leftNegative.region, rightNegative.region)],
    [0.04, normalizedDifference(leftNegative.ratio, rightNegative.ratio, 0.8)],
    [0.04, normalizedDifference(left.density, right.density)],
    [0.025, discreteDistance(leftBoundary.behavior, rightBoundary.behavior)],
    [0.015, discreteDistance(left.crop, right.crop)],
  ];
  return compactNumber(weighted.reduce((sum, [weight, distance]) => sum + weight * distance, 0));
}

export function centerEmblemRisk(composition = {}) {
  const balance = composition.balance || {};
  const flow = composition.flow || {};
  const negative = composition.negative_space || {};
  const boundary = composition.boundary || {};
  const signals = {
    centered: Math.abs(Number(balance.x || 0)) <= 0.15 && Math.abs(Number(balance.y || 0)) <= 0.15,
    single_mass: composition.mass_count === "single",
    single_dominant: composition.hierarchy === "single-dominant",
    clustered: composition.spatial_relation === "clustered",
    static_or_radial: ["none", "radial"].includes(flow.axis),
    uniform_space: negative.region === "around",
    flat: composition.depth === "flat",
    closed: boundary.behavior === "closed",
  };
  const weights = {
    centered: 0.24,
    single_mass: 0.12,
    single_dominant: 0.12,
    clustered: 0.12,
    static_or_radial: 0.12,
    uniform_space: 0.1,
    flat: 0.08,
    closed: 0.1,
  };
  const score = compactNumber(Object.entries(signals)
    .reduce((sum, [name, active]) => sum + (active ? weights[name] : 0), 0));
  const emblemWeights = {
    single_mass: 0.17,
    single_dominant: 0.17,
    clustered: 0.17,
    static_or_radial: 0.17,
    uniform_space: 0.14,
    flat: 0.08,
    closed: 0.1,
  };
  const emblemLikeScore = compactNumber(Object.entries(emblemWeights)
    .reduce((sum, [name, weight]) => sum + (signals[name] ? weight : 0), 0));
  return {
    score,
    high: signals.centered && score >= 0.7,
    emblem_like_score: emblemLikeScore,
    emblem_like: emblemLikeScore >= 0.72,
    signals,
  };
}

function longestRun(values, predicate) {
  let longest = 0;
  let current = 0;
  for (const value of values) {
    current = predicate(value) ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

function dominantValueShare(values) {
  if (!values.length) return 0;
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return Math.max(...counts.values()) / values.length;
}

function planComposition(value) {
  return value?.composition || value || {};
}

export function compositionBalanceRegion(composition = {}) {
  const balance = composition.balance || {};
  const x = Number(balance.x || 0);
  const y = Number(balance.y || 0);
  if (Math.abs(x) <= 0.15 && Math.abs(y) <= 0.15) return "center";
  if (Math.abs(x) >= Math.abs(y)) return x < 0 ? "left" : "right";
  return y < 0 ? "top" : "bottom";
}

export function analyzeCompositionSequence(plans = []) {
  const normalized = plans
    .map((plan, index) => ({
      beat_id: plan?.beat_id || `beat_${String(index + 1).padStart(3, "0")}`,
      composition: planComposition(plan),
    }))
    .filter((plan) => plan.composition && Object.keys(plan.composition).length);
  const compositions = normalized.map((plan) => plan.composition);
  const risks = compositions.map(centerEmblemRisk);
  const centered = compositions.map((composition) => {
    const balance = composition.balance || {};
    return Math.abs(Number(balance.x || 0)) <= 0.15 && Math.abs(Number(balance.y || 0)) <= 0.15;
  });
  const signatures = compositions.map(compositionSignature);
  const adjacentDistances = compositions.slice(1)
    .map((composition, index) => compositionDistance(compositions[index], composition));
  const dimensions = {
    mass_count: compositions.map((composition) => composition.mass_count),
    hierarchy: compositions.map((composition) => composition.hierarchy),
    spatial_relation: compositions.map((composition) => composition.spatial_relation),
    flow_axis: compositions.map((composition) => composition.flow?.axis),
    depth: compositions.map((composition) => composition.depth),
    negative_space: compositions.map((composition) => composition.negative_space?.region),
    balance_region: compositions.map(compositionBalanceRegion),
    boundary: compositions.map((composition) => composition.boundary?.behavior),
  };
  return {
    beat_count: compositions.length,
    centered_ratio: compactNumber(centered.filter(Boolean).length / Math.max(1, centered.length)),
    max_centered_run: longestRun(centered, Boolean),
    center_emblem_high_ratio: compactNumber(risks.filter((risk) => risk.high).length / Math.max(1, risks.length)),
    max_center_emblem_run: longestRun(risks, (risk) => risk.high),
    emblem_like_ratio: compactNumber(risks.filter((risk) => risk.emblem_like).length / Math.max(1, risks.length)),
    max_emblem_like_run: longestRun(risks, (risk) => risk.emblem_like),
    dominant_signature_share: compactNumber(dominantValueShare(signatures)),
    average_adjacent_distance: compactNumber(adjacentDistances.length
      ? adjacentDistances.reduce((sum, value) => sum + value, 0) / adjacentDistances.length
      : 0),
    minimum_adjacent_distance: adjacentDistances.length ? Math.min(...adjacentDistances) : 0,
    dimension_dominance: Object.fromEntries(
      Object.entries(dimensions).map(([name, values]) => [name, compactNumber(dominantValueShare(values))]),
    ),
    beats: normalized.map((plan, index) => ({
      beat_id: plan.beat_id,
      signature: signatures[index],
      center_emblem_risk: risks[index].score,
      emblem_like_risk: risks[index].emblem_like_score,
    })),
  };
}

function cardClearanceScore(beat, composition) {
  // Card rails are stage topology. Prefer asset negative_space that leaves
  // breathing room for orbit/callout cards — never reward balance.x opposite
  // the card, because balance must not drive final stage placement.
  const staticCards = (beat.cards || []).filter((card) => {
    const strategy = card.occlusion_strategy || "orbit";
    return strategy === "orbit" || strategy === "callout";
  });
  if (!staticCards.length) return 0;
  const anchors = new Set(staticCards.map((card) => card.anchor || "right"));
  const negativeRegion = composition.negative_space?.region;
  let score = 0;
  if (anchors.has("right") && (negativeRegion === "right" || negativeRegion === "around" || negativeRegion === "between")) {
    score += 0.45;
  }
  if (anchors.has("left") && (negativeRegion === "left" || negativeRegion === "around" || negativeRegion === "between")) {
    score += 0.45;
  }
  if (anchors.has("center") && (negativeRegion === "around" || negativeRegion === "between")) {
    score += 0.2;
  }
  return score;
}

function transitionDistanceTarget(beat) {
  const type = beat.transition_in?.type || "crossfade";
  if (type === "cut") return 0.55;
  if (type === "none") return 0.3;
  return 0.38;
}

export function planStoryboardCompositions(storyboard = {}, {
  candidate_limit = 12,
  beam_width = 48,
  sample_limit = 5,
} = {}) {
  const beats = (storyboard.beats || []).filter((beat) => beat.scene?.type !== "board");
  const missing = beats.filter((beat) => !VISUAL_JOBS.has(beat.director?.visual_job));
  if (missing.length) {
    return {
      plans: [],
      samples: [],
      metrics: analyzeCompositionSequence([]),
      issues: missing.map((beat) => ({
        code: "sequence_visual_job_missing",
        severity: "error",
        beat_id: beat.beat_id || null,
        message: "序列求解前必须声明有效的 director.visual_job。",
      })),
    };
  }

  let beam = [{
    score: 0,
    plans: [],
    signatures: new Map(),
    centered_run: 0,
    emblem_run: 0,
    balance_region: null,
    balance_run: 0,
    balance_counts: new Map(),
  }];
  for (const beat of beats) {
    const candidates = recommendCompositionPlans({
      visual_job: beat.director.visual_job,
      mode: beat.visual_mode || storyboard.mode || "enclosed",
      scene_type: beat.scene?.type || "micro_scene",
      limit: candidate_limit,
    });
    const expanded = [];
    for (const state of beam) {
      for (const candidate of candidates) {
        const previous = state.plans.at(-1)?.composition;
        const distance = previous ? compositionDistance(previous, candidate.composition) : 0;
        const target = transitionDistanceTarget(beat);
        const centered = Math.abs(Number(candidate.composition.balance?.x || 0)) <= 0.15
          && Math.abs(Number(candidate.composition.balance?.y || 0)) <= 0.15;
        const emblem = centerEmblemRisk(candidate.composition).high;
        const balanceRegion = compositionBalanceRegion(candidate.composition);
        const centeredRun = centered ? state.centered_run + 1 : 0;
        const emblemRun = emblem ? state.emblem_run + 1 : 0;
        const balanceRun = balanceRegion === state.balance_region ? state.balance_run + 1 : 1;
        const repeatedBalance = state.balance_counts.get(balanceRegion) || 0;
        const repeated = state.signatures.get(candidate.signature) || 0;
        let score = state.score + candidate.score + cardClearanceScore(beat, candidate.composition);
        if (previous) {
          score -= Math.abs(distance - target) * 4;
          if (distance < 0.14) score -= 2.5;
          if (distance > 0.82) score -= 1;
        }
        score -= repeated * 1.25;
        if (centeredRun > 2) score -= (centeredRun - 2) * 2;
        if (emblemRun > 1) score -= (emblemRun - 1) * 3;
        score -= repeatedBalance * 0.12;
        if (balanceRun > 3) score -= (balanceRun - 3) * 1.25;
        const signatures = new Map(state.signatures);
        signatures.set(candidate.signature, repeated + 1);
        const balanceCounts = new Map(state.balance_counts);
        balanceCounts.set(balanceRegion, repeatedBalance + 1);
        expanded.push({
          score,
          plans: [...state.plans, {
            beat_id: beat.beat_id,
            visual_job: beat.director.visual_job,
            composition: candidate.composition,
            signature: candidate.signature,
            transition_distance: compactNumber(distance),
          }],
          signatures,
          centered_run: centeredRun,
          emblem_run: emblemRun,
          balance_region: balanceRegion,
          balance_run: balanceRun,
          balance_counts: balanceCounts,
        });
      }
    }
    beam = expanded
      .sort((left, right) =>
        right.score - left.score
        || left.plans.map((plan) => plan.signature).join("~")
          .localeCompare(right.plans.map((plan) => plan.signature).join("~")))
      .slice(0, Math.max(1, Number(beam_width) || 48));
  }

  const best = beam[0] || { score: 0, plans: [] };
  const metrics = analyzeCompositionSequence(best.plans);
  return {
    plans: best.plans,
    samples: selectDiverseCompositionSamples(best.plans, sample_limit),
    metrics,
    score: compactNumber(best.score),
    issues: [],
  };
}

export function selectDiverseCompositionSamples(plans = [], limit = 5) {
  const candidates = plans
    .filter((plan) => plan?.composition)
    .map((plan) => ({ ...plan }));
  const count = Math.min(Math.max(0, Number(limit) || 0), candidates.length);
  if (!count) return [];
  const averageDistance = (candidate) => candidates
    .filter((other) => other !== candidate)
    .reduce((sum, other) => sum + compositionDistance(candidate.composition, other.composition), 0)
    / Math.max(1, candidates.length - 1);
  candidates.sort((left, right) =>
    averageDistance(right) - averageDistance(left)
    || String(left.beat_id).localeCompare(String(right.beat_id)));
  const selected = [candidates[0]];
  while (selected.length < count) {
    const remaining = candidates.filter((candidate) => !selected.includes(candidate));
    remaining.sort((left, right) => {
      const leftDistance = Math.min(...selected.map((item) =>
        compositionDistance(left.composition, item.composition)));
      const rightDistance = Math.min(...selected.map((item) =>
        compositionDistance(right.composition, item.composition)));
      return rightDistance - leftDistance || String(left.beat_id).localeCompare(String(right.beat_id));
    });
    selected.push(remaining[0]);
  }
  return selected.map((plan) => ({
    beat_id: plan.beat_id,
    visual_job: plan.visual_job,
    signature: plan.signature || compositionSignature(plan.composition),
    composition: clone(plan.composition),
  }));
}
