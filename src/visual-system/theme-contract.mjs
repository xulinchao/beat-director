import { resolveVisualSystem } from "./presets.mjs";

const FALLBACK_COLORS = Object.freeze({
  background: "#F4F1EA",
  foreground: "#202722",
  muted: "#657068",
  surface: "#FCFAF5",
  primary: "#315C4C",
  accent: "#C56B3E",
  warning: "#A7472F",
});

function visualSystem(storyboardOrSystem = {}) {
  return storyboardOrSystem?.tokens
    ? storyboardOrSystem
    : resolveVisualSystem(storyboardOrSystem);
}

function color(value, fallback) {
  const resolved = String(value || "").trim();
  return resolved || fallback;
}

function mixHex(foreground, background, foregroundRatio) {
  const read = (value) => {
    const hex = String(value || "").replace(/^#/, "");
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  };
  const front = read(foreground);
  const back = read(background);
  if (!front || !back) return background;
  const ratio = Math.max(0, Math.min(1, Number(foregroundRatio)));
  const mixed = front.map((channel, index) => Math.round(channel * ratio + back[index] * (1 - ratio)));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/**
 * Derive one renderer-neutral color contract from the existing visual-system
 * snapshot. This is deliberately not Schema state: prompts and renderers both
 * compile it from the same approved `visual_system.tokens.colors` values.
 */
export function resolveThemeContract(storyboardOrSystem = {}) {
  const system = visualSystem(storyboardOrSystem);
  const colors = system.tokens?.colors || {};
  const background = color(colors.background, FALLBACK_COLORS.background);
  const surface = color(colors.surface, FALLBACK_COLORS.surface);
  const ink = color(colors.foreground, FALLBACK_COLORS.foreground);
  const inkMuted = color(colors.muted, FALLBACK_COLORS.muted);
  const structure = color(colors.primary, colors.foreground || FALLBACK_COLORS.primary);
  const accent = color(colors.accent, colors.primary || FALLBACK_COLORS.accent);
  const support = color(colors.secondary, colors.primary || FALLBACK_COLORS.primary);
  const danger = color(colors.warning, colors.accent || FALLBACK_COLORS.warning);
  const roles = {
    background,
    surface,
    surface_muted: mixHex(support, surface, 0.24),
    ink,
    ink_muted: inkMuted,
    border: mixHex(structure, surface, 0.3),
    structure,
    accent,
    accent_soft: mixHex(accent, surface, 0.2),
    support,
    danger,
  };
  return {
    contract_version: "1",
    roles,
    policy: {
      accent_strategy: "single-primary",
      accent_usage: "active-focus-and-key-relation-only",
      semantic_exceptions: ["danger"],
      natural_recognition_colors: "preserve",
    },
  };
}

export function compileThemePrompt(storyboardOrSystem = {}) {
  const { roles } = resolveThemeContract(storyboardOrSystem);
  return [
    `主题色契约：背景 ${roles.background}；卡片表面 ${roles.surface}；正文 ${roles.ink}；弱化文字 ${roles.ink_muted}；结构色 ${roles.structure}；主强调色 ${roles.accent}；危险色 ${roles.danger}。`,
    "全片只使用一个主强调色，且只给当前重点或关键关系；警示色只表达风险、错误或冲突，不作为第二主色。",
    "人物肤色与物体固有识别色可以保留，但不得扩展成新的卡片、文字或装饰强调色。",
  ].join("");
}
