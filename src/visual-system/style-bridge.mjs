import { resolveVisualSystem } from "./presets.mjs";
import { resolveThemeContract } from "./theme-contract.mjs";

function safe(value) {
  return String(value ?? "").replace(/[;\n\r]/g, "");
}

export function visualSystemToCssVariables(storyboardOrSystem) {
  const system = storyboardOrSystem?.tokens
    ? storyboardOrSystem
    : resolveVisualSystem(storyboardOrSystem || {});
  const { typography, spacing, shape, texture, motion } = system.tokens;
  const theme = resolveThemeContract(system);
  const { roles } = theme;
  const scaleRatio = Number(typography.scale_ratio || 1.25);
  const displaySize = Number(typography.display_px || Math.round(typography.title_px * scaleRatio));
  const subheadingSize = Number(typography.subheading_px || Math.round(typography.body_px * scaleRatio));
  return {
    "--bd-canvas": roles.background,
    "--bd-surface-role": roles.surface,
    "--bd-surface-muted": roles.surface_muted,
    "--bd-ink": roles.ink,
    "--bd-ink-muted": roles.ink_muted,
    "--bd-border-role": roles.border,
    "--bd-structure": roles.structure,
    "--bd-accent-primary": roles.accent,
    "--bd-accent-soft": roles.accent_soft,
    "--bd-support": roles.support,
    "--bd-semantic-danger": roles.danger,
    // Compatibility aliases. Existing skins keep working while all colors now
    // originate from the same semantic contract used by image prompts.
    "--bd-bg": roles.background,
    "--bd-fg": roles.ink,
    "--bd-muted": roles.ink_muted,
    "--bd-surface": roles.surface,
    "--bd-primary": roles.structure,
    "--bd-accent": roles.accent,
    // Optional second flat color. Literal hex (never color-mix) so skins can use it
    // inside filter functions such as drop-shadow(), where color-mix() is unsupported.
    "--bd-secondary": roles.support,
    "--bd-warning": roles.danger,
    "--bd-font-heading": typography.heading,
    "--bd-font-body": typography.body,
    "--bd-font-mono": typography.mono,
    "--bd-title-size": `${typography.title_px}px`,
    "--bd-body-size": `${typography.body_px}px`,
    "--bd-label-size": `${typography.label_px}px`,
    "--bd-card-size": `${typography.card_px}px`,
    "--bd-display-size": `${displaySize}px`,
    "--bd-subheading-size": `${subheadingSize}px`,
    "--bd-safe-x": `${spacing.safe_x}px`,
    "--bd-safe-y": `${spacing.safe_y}px`,
    "--bd-gap": `${spacing.gap}px`,
    "--bd-card-padding": `${spacing.card_padding}px`,
    "--bd-radius": `${shape.radius}px`,
    "--bd-border": `${shape.border_px}px`,
    "--bd-shadow": shape.shadow,
    "--bd-grain-opacity": texture.grain_opacity,
    "--bd-line-opacity": texture.line_opacity,
    "--bd-enter-duration": `${motion.enter_duration}s`,
    "--bd-exit-duration": `${motion.exit_duration}s`,
    "--bd-transition-duration": `${motion.transition_duration}s`,
  };
}

export function renderCssVariables(storyboardOrSystem) {
  return Object.entries(visualSystemToCssVariables(storyboardOrSystem))
    .map(([name, value]) => `        ${name}: ${safe(value)};`)
    .join("\n");
}
