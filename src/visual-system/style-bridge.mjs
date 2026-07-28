import { resolveVisualSystem } from "./presets.mjs";

function safe(value) {
  return String(value ?? "").replace(/[;\n\r]/g, "");
}

export function visualSystemToCssVariables(storyboardOrSystem) {
  const system = storyboardOrSystem?.tokens
    ? storyboardOrSystem
    : resolveVisualSystem(storyboardOrSystem || {});
  const { colors, typography, spacing, shape, texture, motion } = system.tokens;
  const scaleRatio = Number(typography.scale_ratio || 1.25);
  const displaySize = Number(typography.display_px || Math.round(typography.title_px * scaleRatio));
  const subheadingSize = Number(typography.subheading_px || Math.round(typography.body_px * scaleRatio));
  return {
    "--bd-bg": colors.background,
    "--bd-fg": colors.foreground,
    "--bd-muted": colors.muted,
    "--bd-surface": colors.surface,
    "--bd-primary": colors.primary,
    "--bd-accent": colors.accent,
    // Optional second flat color. Literal hex (never color-mix) so skins can use it
    // inside filter functions such as drop-shadow(), where color-mix() is unsupported.
    "--bd-secondary": colors.secondary || colors.warning,
    "--bd-warning": colors.warning,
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
