import { hasThemePack, themePack } from "./theme-packs.mjs";

const PRESETS = Object.freeze({
  "editorial-minimal": {
    preset_id: "editorial-minimal",
    label: "现代编辑式知识口播",
    tokens: {
      colors: {
        background: "#F4F1EA",
        foreground: "#202722",
        muted: "#657068",
        surface: "#FCFAF5",
        primary: "#315C4C",
        accent: "#C56B3E",
        warning: "#A7472F",
      },
      typography: {
        heading: "\"Source Han Sans SC\", \"Microsoft YaHei\", sans-serif",
        body: "\"Source Han Sans SC\", \"Microsoft YaHei\", sans-serif",
        mono: "\"JetBrains Mono\", Consolas, monospace",
        title_px: 72,
        body_px: 34,
        label_px: 22,
        card_px: 40,
      },
      spacing: { safe_x: 72, safe_y: 64, gap: 24, card_padding: 30 },
      shape: { radius: 10, border_px: 2, shadow: "0 18px 44px rgba(32,39,34,.12)" },
      texture: { grain_opacity: 0.035, line_opacity: 0.12 },
      motion: {
        intensity: 0.42,
        enter_duration: 0.46,
        exit_duration: 0.26,
        transition_duration: 0.34,
        enter_ease: "power3.out",
        exit_ease: "power2.in",
        move_ease: "power2.inOut",
      },
    },
    component_skin: "editorial",
    transition_vocabulary: ["crossfade", "push_left"],
    composition_rules: [
      "每帧一个主视觉锚点，最多一个次焦点",
      "使用不对称分区与明确留白",
      "强调色只用于信息层级和关键关系",
    ],
    anti_patterns: ["等权卡片网格", "装饰性渐变文字", "重复使用同一入场方向"],
    quality_rules: ["正文对比度达到 WCAG AA", "视频正文不小于 28px", "UI 不覆盖主动作"],
  },
  "paper-explainer": {
    preset_id: "paper-explainer",
    label: "纸本阅读与文学解说",
    tokens: {
      colors: {
        background: "#F3EBDD",
        foreground: "#342B22",
        muted: "#7A6C5E",
        surface: "#FBF6EC",
        primary: "#6E5942",
        accent: "#A44F34",
        warning: "#9A3F2E",
      },
      typography: {
        heading: "KaiTi, STKaiti, \"Songti SC\", serif",
        body: "\"Source Han Serif SC\", SimSun, serif",
        mono: "\"JetBrains Mono\", Consolas, monospace",
        title_px: 76,
        body_px: 36,
        label_px: 24,
        card_px: 42,
      },
      spacing: { safe_x: 76, safe_y: 66, gap: 28, card_padding: 34 },
      shape: { radius: 3, border_px: 2, shadow: "0 14px 34px rgba(52,43,34,.10)" },
      texture: { grain_opacity: 0.07, line_opacity: 0.16 },
      motion: {
        intensity: 0.3,
        enter_duration: 0.58,
        exit_duration: 0.3,
        transition_duration: 0.46,
        enter_ease: "sine.out",
        exit_ease: "sine.in",
        move_ease: "sine.inOut",
      },
    },
    component_skin: "paper",
    transition_vocabulary: ["crossfade", "scale_swap"],
    composition_rules: [
      "保留纸本呼吸感，但避免空白幻灯片",
      "引用与解释分层出现",
      "纹理只作为背景，不与文字争夺焦点",
    ],
    anti_patterns: ["仿古装饰堆叠", "每句口播都做成文字卡", "弹跳或卡通弹性动画"],
    quality_rules: ["引用文字完整可读", "纸色与文字达到 WCAG AA", "同屏强调色不超过两种"],
  },
  "cinematic-narrative": {
    preset_id: "cinematic-narrative",
    label: "全图电影叙事",
    tokens: {
      colors: {
        background: "#111514",
        foreground: "#F1EEE5",
        muted: "#B8B4AA",
        surface: "#252B29",
        primary: "#D9B36C",
        accent: "#B85C3E",
        warning: "#E06D4F",
      },
      typography: {
        heading: "\"Source Han Serif SC\", Georgia, serif",
        body: "\"Source Han Sans SC\", \"Microsoft YaHei\", sans-serif",
        mono: "\"JetBrains Mono\", Consolas, monospace",
        title_px: 78,
        body_px: 34,
        label_px: 22,
        card_px: 39,
      },
      spacing: { safe_x: 80, safe_y: 72, gap: 28, card_padding: 32 },
      shape: { radius: 4, border_px: 2, shadow: "0 22px 58px rgba(0,0,0,.30)" },
      texture: { grain_opacity: 0.05, line_opacity: 0.14 },
      motion: {
        intensity: 0.34,
        enter_duration: 0.64,
        exit_duration: 0.32,
        transition_duration: 0.5,
        enter_ease: "power3.out",
        exit_ease: "power2.in",
        move_ease: "sine.inOut",
      },
    },
    component_skin: "cinematic",
    transition_vocabulary: ["crossfade", "scale_swap"],
    composition_rules: [
      "完整画面覆盖画布，不出现非预期白边",
      "UI 只用于必要信息，不替代主画面",
      "Hero 镜头与相邻镜头在景别或运动上形成对比",
    ],
    anti_patterns: ["每镜相同推近", "边框式图片幻灯片", "高频花哨转场"],
    quality_rules: ["全图默认 cover", "字幕保持安全区", "暗部仍保留主体辨识度"],
  },
});

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function merge(base, override) {
  if (!override || typeof override !== "object" || Array.isArray(override)) return clone(base);
  const output = clone(base);
  for (const [key, value] of Object.entries(override)) {
    if (value && typeof value === "object" && !Array.isArray(value) && output[key] && typeof output[key] === "object") {
      output[key] = merge(output[key], value);
    } else {
      output[key] = clone(value);
    }
  }
  return output;
}

export function listVisualPresets() {
  return Object.values(PRESETS).map(({ preset_id, label }) => ({ preset_id, label }));
}

export function visualPreset(id) {
  const preset = PRESETS[id];
  if (!preset) throw new Error(`Unknown visual preset: ${id}`);
  return clone(preset);
}

export function inferVisualPreset(storyboard = {}) {
  const themeId = storyboard.visual_system?.theme_id;
  if (themeId && hasThemePack(themeId)) return themePack(themeId).base_preset_id;
  const explicit = storyboard.visual_system?.preset_id;
  if (explicit && PRESETS[explicit]) return explicit;
  const style = `${storyboard.style_anchor || ""} ${storyboard.style_rationale || ""}`.toLowerCase();
  if (storyboard.mode === "full-image" || /cinematic|电影|氛围|摄影/.test(style)) return "cinematic-narrative";
  if (/paper|classical|literary|古文|纸|书|水墨/.test(style)) return "paper-explainer";
  return "editorial-minimal";
}

export function resolveVisualSystem(storyboard = {}) {
  const presetId = inferVisualPreset(storyboard);
  const selectedTheme = storyboard.visual_system?.theme_id && hasThemePack(storyboard.visual_system.theme_id)
    ? themePack(storyboard.visual_system.theme_id)
    : null;
  const themeOverrides = selectedTheme ? {
    theme_id: selectedTheme.theme_id,
    theme_label: selectedTheme.label,
    // Themes may override a subset of base-preset tokens so overlays share the scene palette.
    ...(selectedTheme.tokens ? { tokens: selectedTheme.tokens } : {}),
    familiar_references: selectedTheme.familiar_references,
    taste_profile: selectedTheme.taste_profile,
    visual_language: selectedTheme.visual_language,
    consistency_anchors: selectedTheme.consistency_anchors,
    asset_generation: selectedTheme.asset_generation,
    overlay_styles: selectedTheme.overlay_styles,
  } : {};
  const themed = merge(PRESETS[presetId], themeOverrides);
  const resolved = merge(themed, storyboard.visual_system || {});
  resolved.preset_id = presetId;
  resolved.rationale = String(
    storyboard.visual_system?.rationale
      || storyboard.style_rationale
      || "",
  ).trim();
  return resolved;
}
