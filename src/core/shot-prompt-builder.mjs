import {
  compileShotBridgePrompt,
  resolveShotBridge,
} from "./shot-bridge.mjs";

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
  const legacySubject = prompt.match(/\bSubject:\s*([\s\S]+)$/i);
  return text(legacySubject?.[1] || prompt);
}

function consistencyBlock(style) {
  const language = style.visual_language || {};
  const anchors = list(style.consistency_anchors);
  const identityAnchors = list(style.identity_anchors);
  const forbidden = list(style.asset_generation?.forbidden_motifs);
  return [
    language.short_style_anchor ? `风格锚点：${text(language.short_style_anchor)}` : "",
    language.palette_discipline ? `色板：${text(language.palette_discipline)}` : "",
    language.line_and_shape ? `线条与形状语言：${text(language.line_and_shape)}` : "",
    language.texture ? `纹理：${text(language.texture)}` : "",
    language.lighting ? `光照：${text(language.lighting)}` : "",
    anchors.length ? `一致性锚点：${anchors.join("；")}` : "",
    identityAnchors.length ? `身份锚点：${identityAnchors.join("；")}` : "",
    forbidden.length ? `禁止母题：${forbidden.join("；")}` : "",
  ].filter(Boolean);
}

function modeBlock(beat, storyboard) {
  const mode = beat.visual_mode || storyboard.mode;
  const style = storyboard.visual_system || {};
  const spec = style.asset_generation?.[mode === "full-image" ? "full_image" : "enclosed"] || {};
  const bridge = resolveShotBridge(beat, storyboard);
  if (mode === "full-image") {
    return [
      "模式契约：满幅场景图。创作完整环境主导画面，不要孤立抠图或带边框插画。",
      `画布与裁切：${text(spec.crop || "按项目画幅构图，并保证安全 cover 裁切")}。`,
      `空间纵深：${text(spec.depth || "保持可读的主体分离与连贯场景纵深")}。`,
      "整批保持已批准色板、渲染介质、光照逻辑与角色身份一致。",
    ];
  }
  if (bridge) {
    return [
      "模式契约：enclosed 微场景，1:1 透明 PNG 画布。",
      `主体占比：${text(spec.subject_coverage || "50-70%")}；保留足够透明呼吸区，避免意外裁切。`,
      "构图遵循已声明的抽象语法。不要强行居中徽章、圆形勋章或对称 medallion。",
      "展示完整形状：保持每条承载动作的轮廓完整。局部强调只能来自层次、比例、分离或纵深，除非声明的裁切策略明确允许其他处理。",
      "仅当声明的边界行为为硬终止指定可读语义归属时，才允许硬终止。不要让无关终止对齐隐藏画布线。",
      "保持一个主视觉锚点，至多一个次级焦点。空白是有意舞台几何，不是剩余画布。",
      text(spec.edge_language) ? `边缘语言：${text(spec.edge_language)}` : "",
      text(spec.material_language) ? `材质语言：${text(spec.material_language)}` : "",
      "禁止无解释的矩形背景块、晕影、整底截断或暴露素材边界的投影舞台。",
    ].filter(Boolean);
  }
  return [
    "模式契约：enclosed 微场景，1:1 透明 PNG 画布。",
    `主体占比：${text(spec.subject_coverage || "50-70%")}；留白：${text(spec.negative_space || "至少 25%")}。`,
    "构图：一个完整闭合团块浮在方形中央，四边留清晰空白；不要贴边或溢出任何边缘。",
    "每条外轮廓必须是有意主体剪影——绝不能是画布边框造成的硬直裁切线。",
    "只展示完整形状：禁止残肢、手、臂或身体被画框截断或从画外伸入。若需要角色则画完整人物；否则让道具/动作承担节拍，不出现人物。",
    "一个动作、一个物件团块：不要第二场景、不要背景家具、不要密集次要场景。",
    text(spec.edge_language) ? `边缘语言：${text(spec.edge_language)}` : "",
    text(spec.material_language) ? `材质语言：${text(spec.material_language)}` : "",
    "禁止完整房间、街道、风景全景、圆形背板、画框、晕影、整底或投影舞台。",
    "仅当主体需要视觉重量时，才允许两到三条微弱落地标记。",
  ].filter(Boolean);
}

export function buildShotPrompt(beat, storyboard) {
  const director = beat.director || {};
  const spec = director.shot_spec || {};
  const style = storyboard.visual_system || {};
  const colors = style.tokens?.colors || {};
  const bridge = resolveShotBridge(beat, storyboard);
  const mode = beat.visual_mode || storyboard.mode;
  const paletteLine = mode === "enclosed" && colors.background && colors.accent
    ? `素材色板纪律：主体外透明；主体纸张使用前景 ${colors.foreground}、表面 ${colors.surface || colors.background}、强调 ${colors.accent}。视频画布背景 ${colors.background} 不得渲染成图像矩形或背板。`
    : colors.background && colors.accent
      ? `色板纪律：背景 ${colors.background}、强调 ${colors.accent}、前景 ${colors.foreground}`
      : "";
  const lines = [
    ...consistencyBlock(style),
    ...modeBlock(beat, storyboard),
    ...compileShotBridgePrompt(beat, storyboard),
    `主体：${text(spec.subject || director.primary_visual_anchor || beat.scene?.description)}`,
    `主体动作：${text(spec.subject_motion || beat.visual_event)}`,
    `场景：${text(spec.scene || beat.scene?.description)}`,
    bridge
      ? ""
      : `空间取景：${text(spec.spatial_framing || `${director.shot_size || "未指定景别"}；${director.framing || "构图跟随主锚点"}`)}`,
    `镜头：${text(spec.camera || director.camera_movement || "锁定机位")}`,
    `叙事目的：${text(director.shot_intent || beat.intent)}`,
    mode === "enclosed"
      ? "创作一个连贯、完整的微场景母图。不要把节拍拆成孤立图标或可拆卸贴纸集合。"
      : "",
    style.rationale ? `已批准视觉方向：${text(style.rationale)}` : "",
    paletteLine,
    sceneSpecificInstruction(beat, storyboard)
      ? `场景专属指令：${sceneSpecificInstruction(beat, storyboard)}`
      : "",
    bridge
      ? "构图权威：忽略语义字段「主体」「主体动作」「场景」「叙事目的」「已批准视觉方向」「场景专属指令」中的位置、居中、对称、取景、比例、裁切或机位布局短语。只有「构图语法」「流动几何」「平衡几何」「纵深与密度」「留白」「边界行为」「裁切策略」控制布局。"
      : "",
    "禁止图内字幕、标签、水印、边框或可读文字。",
  ];
  return lines.filter(Boolean).join("\n");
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
  if (!style.visual_language?.short_style_anchor) add("prompt_style_anchor_missing", "Prompt 缺少主题短风格锚。", styleSeverity);
  if (!list(style.consistency_anchors).length) add("prompt_consistency_anchor_missing", "Prompt 缺少跨镜一致性锚。", styleSeverity);
  if (!/主体：/i.test(prompt) || !/主体动作：/i.test(prompt)) add("prompt_subject_incomplete", "Prompt 缺少主体或可见动作。");
  if (!/禁止图内字幕、标签、水印/i.test(prompt)) add("prompt_text_guard_missing", "Prompt 缺少图内文字禁止项。");
  if (mode === "enclosed" && !/透明 PNG/i.test(prompt)) add("prompt_alpha_contract_missing", "enclosed Prompt 缺少透明 PNG 契约。");
  if (mode === "enclosed" && !/留白/i.test(prompt)) add("prompt_negative_space_missing", "enclosed Prompt 缺少留白要求。");
  if (mode === "enclosed" && !/完整形状|完整人物|有意主体剪影/i.test(prompt)) {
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
    .filter((line) => /^(风格锚点|构图语法|流动几何|平衡几何|主体|空间取景|镜头)：/.test(line))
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
