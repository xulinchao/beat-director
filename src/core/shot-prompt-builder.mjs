import {
  compileShotBridgePrompt,
  resolveShotBridge,
} from "./shot-bridge.mjs";
import { compileThemePrompt } from "../visual-system/theme-contract.mjs";
import {
  compileHanddrawnLayeredEnclosedPrompt,
  compileHanddrawnPagePrompt,
  isHanddrawnLayeredEnclosed,
} from "../visual-system/handdrawn-page-recipe.mjs";

function text(value) {
  return String(value ?? "").trim();
}

function list(value) {
  return Array.isArray(value) ? value.map(text).filter(Boolean) : [];
}

function sceneSpecificInstruction(beat, storyboard) {
  const prompt = text(beat.scene?.prompt);
  if (!prompt) return "";
  if (!resolveShotBridge(beat, storyboard)) return prompt;
  const stageFocus = prompt.match(/(?:^|\n)\s*Stage focus:\s*([^\n]+)/i);
  if (stageFocus?.[1]) return text(stageFocus[1]);
  const legacySubject = prompt.match(/\bSubject:\s*([\s\S]+)$/i);
  return text(legacySubject?.[1] || prompt);
}

function styleLine(style) {
  const language = style.visual_language || {};
  const identityAnchors = list(style.identity_anchors);
  const parts = [
    text(language.short_style_anchor),
    language.palette_discipline ? `色彩纪律 ${text(language.palette_discipline)}` : "",
    language.line_and_shape ? `形状 ${text(language.line_and_shape)}` : "",
    language.texture ? `材质 ${text(language.texture)}` : "",
    language.lighting ? `光照 ${text(language.lighting)}` : "",
    identityAnchors.length ? "身份只服从主体与场景明确点名的角色，不添加未提及人物" : "",
  ].filter(Boolean);
  return `风格：${parts.join("；")}`;
}

function characterLine(beat, storyboard) {
  const pool = storyboard.characters && typeof storyboard.characters === "object"
    ? storyboard.characters
    : {};
  const names = Array.isArray(beat.characters) ? beat.characters : [];
  if (!names.length) return "";
  const entries = names.map((name) => {
    const spec = pool[name];
    const description = typeof spec === "string" ? spec : spec?.description || spec?.prompt || "";
    return description ? `${name}：${text(description)}` : name;
  });
  return `角色身份锁定：${entries.join("；")}；保持脸型、发型、服装、身材比例、线条和色板一致，不因镜头更换而换人。`;
}

function bridgeDetailBlock(beat, storyboard) {
  const source = compileShotBridgePrompt(beat, storyboard);
  const find = (prefix) => source.find((line) => line.startsWith(prefix)) || "";
  const strip = (line) => line.replace(/[。；]\s*$/, "");
  const construction = [
    find("构图语法："),
    find("流动几何："),
    find("平衡几何："),
    find("纵深与密度："),
    find("留白："),
  ].filter(Boolean).map(strip).join("；");
  const boundary = [
    find("边界行为："),
    find("有意终止归属："),
    find("裁切策略："),
  ].filter(Boolean).map(strip).join("；");
  return [
    construction,
    boundary,
    find("需避免的边界失败："),
  ].filter(Boolean);
}

function modeDetailBlock(beat, storyboard) {
  const mode = beat.visual_mode || storyboard.mode;
  const style = storyboard.visual_system || {};
  const sparseRecipe = isHanddrawnLayeredEnclosed(style, mode);
  const spec = sparseRecipe
    ? (style.asset_generation?.layered_enclosed || style.asset_generation?.enclosed || {})
    : (style.asset_generation?.[mode === "full-image" ? "full_image" : "enclosed"] || {});
  const bridge = resolveShotBridge(beat, storyboard);
  const handdrawnRecipe = compileHanddrawnPagePrompt(style, mode);
  const layeredRecipe = compileHanddrawnLayeredEnclosedPrompt(style, mode);
  if (mode === "full-image") {
    return [
      `输出：满幅场景图，环境主导；${text(spec.crop || "按项目画幅构图并保证安全 cover 裁切")}；${text(spec.depth || "保持主体分离与连贯纵深")}。`,
      ...handdrawnRecipe,
    ];
  }
  if (bridge) {
    return [
      `输出：enclosed 微场景；生成纯白 #FFFFFF 背景的 1:1 抠图源图，后处理为主体外透明 PNG；主体占比 ${text(spec.subject_coverage || "50-70%")}。`,
      sparseRecipe ? "留白是有意舞台几何；不要强行居中徽章或对称勋章。" : "完整形状；一个主视觉锚点，至多一个次级焦点；留白是有意舞台几何；不要强行居中徽章或对称勋章。",
      ...layeredRecipe,
      [
        text(spec.edge_language) ? `边缘 ${text(spec.edge_language)}` : "",
        text(spec.material_language) ? `材质 ${text(spec.material_language)}` : "",
      ].filter(Boolean).join("；"),
    ].filter(Boolean);
  }
  return [
    `输出：enclosed 微场景；生成纯白 #FFFFFF 背景的 1:1 抠图源图，后处理为主体外透明 PNG；主体占比 ${text(spec.subject_coverage || "50-70%")}；留白 ${text(spec.negative_space || "至少 25%")}。`,
    "构图：完整闭合主体团块，四边留白；每条外轮廓都是有意主体剪影；完整人物和完整形状，不贴边、不残肢、不从画外伸入。",
    ...layeredRecipe,
    [
      text(spec.edge_language) ? `边缘 ${text(spec.edge_language)}` : "",
      text(spec.material_language) ? `材质 ${text(spec.material_language)}` : "",
    ].filter(Boolean).join("；"),
  ].filter(Boolean);
}

export function buildShotPrompt(beat, storyboard) {
  const director = beat.director || {};
  const spec = director.shot_spec || {};
  const style = storyboard.visual_system || {};
  const bridge = resolveShotBridge(beat, storyboard);
  const mode = beat.visual_mode || storyboard.mode;
  const sparseRecipe = isHanddrawnLayeredEnclosed(style, mode);
  const visualTask = bridge?.visual_job ? `；视觉任务：${bridge.visual_job}` : "";
  const sceneInstruction = sceneSpecificInstruction(beat, storyboard);
  const forbidden = list(style.asset_generation?.forbidden_motifs);
  const standardLines = [
    styleLine(style),
    characterLine(beat, storyboard),
    compileThemePrompt(style),
    `主体：${text(spec.subject || director.primary_visual_anchor || beat.scene?.description)}`,
    `动作：${text(spec.subject_motion || beat.visual_event)}`,
    `场景：${text(spec.scene || beat.scene?.description)}`,
    `目的：${text(director.shot_intent || beat.intent)}${visualTask}。`,
    `细节：镜头 ${text(spec.camera || director.camera_movement || "锁定机位")}；${
      bridge ? "位置、比例与裁切服从下列构图语法" : text(spec.spatial_framing || `${director.shot_size || "未指定景别"}；${director.framing || "构图跟随主锚点"}`)
    }。`,
    ...bridgeDetailBlock(beat, storyboard),
    ...modeDetailBlock(beat, storyboard),
    sceneInstruction ? `场景专属指令：${sceneInstruction}` : "",
    bridge
      ? "构图权威：位置、居中、比例、裁切和机位布局只服从上述构图语法，不服从主体、动作、场景或专属指令中的布局措辞。"
      : "",
    `禁止图内字幕、标签、水印、边框或可读文字${
      forbidden.length ? `；禁止 ${forbidden.join("、")}` : ""
    }；禁止矩形背板、晕影、意外截肢或暴露素材边界。`,
  ];
  if (!sparseRecipe) return standardLines.filter(Boolean).join("\n");

  // The sparse branch keeps the existing bridge and layer contracts, but
  // removes camera/environment prose that made enclosed scenes over-designed.
  const sparseLines = [
    styleLine(style),
    characterLine(beat, storyboard),
    compileThemePrompt(style),
    `主体：${text(spec.subject || director.primary_visual_anchor || beat.scene?.description)}`,
    `动作：${text(spec.subject_motion || beat.visual_event)}`,
    "场景：只服务当前动作；允许文案明确点名的道路、墙、石头、植物等一次性物件，但不自动补全房间、街道、风景或重复背景。",
    `目的：${text(director.shot_intent || beat.intent)}${visualTask}。`,
    "构图任务：先读动作和主物件；只有抽象结构、列表、规则、对比和结论交给 caption/cards 层，具体隐喻不要被文字层替代。",
    ...bridgeDetailBlock(beat, storyboard),
    ...modeDetailBlock(beat, storyboard),
    sceneInstruction ? `场景专属指令：${sceneInstruction}` : "",
    bridge
      ? "构图权威：位置、居中、比例、裁切和机位布局只服从上述构图语法，不服从主体、动作、场景或专属指令中的布局措辞。"
      : "",
    `禁止图内字幕、标签、水印、边框或可读文字${
      forbidden.length ? `；禁止 ${forbidden.join("、")}` : ""
    }；禁止矩形背板、晕影、意外截肢或暴露素材边界。`,
  ];
  return sparseLines.filter(Boolean).join("\n");
}

export function validateShotPrompt(beat, storyboard, prompt = buildShotPrompt(beat, storyboard)) {
  const issues = [];
  const style = storyboard.visual_system || {};
  const mode = beat.visual_mode || storyboard.mode;
  const add = (code, message, severity = "error") => issues.push({
    code,
    message,
    severity,
    beat_id: beat.beat_id,
  });
  const styleSeverity = style.theme_id ? "error" : "warning";
  if (prompt.length > 1400) {
    add("prompt_too_long", `Prompt 长度 ${prompt.length}，超过 1400 字符软上限。`, "warning");
  }
  if (!style.visual_language?.short_style_anchor) add("prompt_style_anchor_missing", "Prompt 缺少主题短风格锚。", styleSeverity);
  if (!list(style.consistency_anchors).length) add("prompt_consistency_anchor_missing", "Prompt 缺少跨镜一致性锚。", styleSeverity);
  if (!/主题色契约：/i.test(prompt)) add("prompt_theme_contract_missing", "Prompt 缺少跨图片与组件统一的主题色契约。");
  if (!/主体：/i.test(prompt) || !/动作：/i.test(prompt)) add("prompt_subject_incomplete", "Prompt 缺少主体或可见动作。");
  if (!/禁止图内字幕、标签、水印/i.test(prompt)) add("prompt_text_guard_missing", "Prompt 缺少图内文字禁止项。");
  if (mode === "enclosed" && !/透明 PNG/i.test(prompt)) add("prompt_alpha_contract_missing", "enclosed Prompt 缺少透明 PNG 契约。");
  if (mode === "enclosed" && !/留白/i.test(prompt)) add("prompt_negative_space_missing", "enclosed Prompt 缺少留白要求。");
  if (mode === "enclosed" && !/完整形状|完整人物|有意主体剪影|主体完整/i.test(prompt)) {
    add("prompt_silhouette_contract_missing", "enclosed Prompt 缺少完整剪影/禁残肢基线。");
  }
  const bridge = resolveShotBridge(beat, storyboard);
  if (bridge) {
    if (!/构图语法：/i.test(prompt)) add("prompt_shot_bridge_missing", "Prompt 缺少抽象构图语法。");
    if (!/边界行为：/i.test(prompt) && beat.scene?.type !== "board") {
      add("prompt_boundary_contract_missing", "Prompt 缺少边界行为。");
    }
    if (!/共享的竖线或横线/i.test(prompt)) {
      add("prompt_canvas_boundary_guard_missing", "Prompt 缺少画布边界泄露禁止项。");
    }
    if (!/构图权威：/i.test(prompt)) {
      add("prompt_composition_authority_missing", "Prompt 缺少桥接构图的单一权威声明。");
    }
    if (/^空间取景：/im.test(prompt)) {
      add("prompt_legacy_framing_leak", "桥接 Prompt 仍在输出旧空间构图字段。");
    }
  }
  if (mode === "enclosed" && /\b(cropped|truncated|partial)\s+(hand|arm|limb|leg|body)\b/i.test(text(beat.scene?.prompt))) {
    add("prompt_truncated_limb", "场景指令要求残肢/截断肢体入画，违反 enclosed 完整剪影基线。");
  }
  if (mode === "full-image" && !/满幅场景图|环境主导画面/i.test(prompt)) add("prompt_full_frame_contract_missing", "full-image Prompt 缺少完整场景契约。");
  const conflicting = mode === "full-image"
    ? /transparent cutout|isolated cutout|micro-scene/i
    : /full panorama|complete room|complete landscape/i;
  if (conflicting.test(text(beat.scene?.prompt))) add("prompt_mode_conflict", "场景指令与项目视觉模式冲突。");
  return issues;
}

export function analyzePromptSet(storyboard) {
  const prompts = buildStoryboardPrompts(storyboard);
  const issues = prompts.flatMap(({ beat_id, prompt }) => {
    const beat = (storyboard.beats || []).find((item) => item.beat_id === beat_id);
    return validateShotPrompt(beat, storyboard, prompt);
  });
  const signatures = prompts.map(({ prompt }) => prompt
    .split("\n")
    .filter((line) => /^(风格|主体|动作|场景|目的|构图语法|流动几何|平衡几何)：/.test(line))
    .join("|"));
  if (signatures.length >= 3 && new Set(signatures).size === 1) {
    issues.push({
      code: "prompt_set_over_repeated",
      message: "所有镜头的风格、主体、构图和摄影机签名完全相同，缺少受控变化。",
      severity: "warning",
      beat_id: null,
    });
  }
  return { prompts, issues, blocking: issues.some((issue) => issue.severity === "error") };
}

export function buildStoryboardPrompts(storyboard) {
  return (storyboard.beats || [])
    .filter((beat) => beat.scene?.type !== "board")
    .map((beat) => ({
      beat_id: beat.beat_id,
      prompt: buildShotPrompt(beat, storyboard),
    }));
}
