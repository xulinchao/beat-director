import { resolveVisualSystem } from "./presets.mjs";

function rgb(hex) {
  const value = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) return null;
  return [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16) / 255);
}

function luminance(hex) {
  const channels = rgb(hex);
  if (!channels) return null;
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  if (a == null || b == null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function overlap(a, b) {
  const startA = Number(a.start || 0);
  const endA = startA + Number(a.duration || 0);
  const startB = Number(b.start || 0);
  const endB = startB + Number(b.duration || 0);
  return startA < endB && startB < endA;
}

export function analyzeAestheticQuality(storyboard) {
  const issues = [];
  const add = (code, message, severity = "warning", beatId = null) => {
    issues.push({ code, message, severity, beat_id: beatId });
  };
  const system = resolveVisualSystem(storyboard);
  const colors = system.tokens?.colors || {};
  const typography = system.tokens?.typography || {};
  const ratio = contrastRatio(colors.foreground, colors.background);
  if (ratio == null) add("palette_invalid", "视觉系统颜色必须使用六位十六进制值。", "error");
  else if (ratio < 4.5) add("contrast_low", `正文与背景对比度为 ${ratio.toFixed(2)}，低于 WCAG AA 4.5。`, "error");
  if (Number(typography.body_px) < 28) add("body_text_too_small", "视频正文小于 28px，移动端可读性不足。", "error");
  if (Number(typography.title_px) < Number(typography.body_px) * 1.5) {
    add("type_hierarchy_weak", "标题字号应至少为正文字号的 1.5 倍。", "error");
  }
  if (Number(typography.card_px) < Number(typography.body_px)) {
    add("card_text_too_small", "字卡正文不能小于视频正文。", "error");
  }
  const fontFamilies = new Set([typography.heading, typography.body].filter(Boolean));
  if (fontFamilies.size > 2) add("font_family_excess", "单个主题最多使用两个主要字体家族。", "error");
  if (system.theme_id && !system.taste_profile?.design_read) {
    add("taste_profile_missing", "已选择主题包，但没有 Design Read。", "error");
  }
  if (system.theme_id && !(system.consistency_anchors || []).length) {
    add("consistency_anchors_missing", "已选择主题包，但没有跨镜一致性锚。", "error");
  }
  if (system.theme_id && !(system.font_assets || []).length) {
    add("deterministic_font_missing", "主题尚未绑定项目相对路径字体资产，跨机器可能发生中文字体回退。");
  }
  if (!system.rationale) add("visual_rationale_missing", "视觉系统没有记录选择理由，不能进入批准阶段。", "error");

  for (const beat of storyboard.beats || []) {
    const support = [...(beat.props || []), ...(beat.cards || []), ...(beat.effects || [])];
    for (let i = 0; i < support.length; i += 1) {
      for (let j = i + 1; j < support.length; j += 1) {
        if (!overlap(support[i], support[j])) continue;
        const a = support[i];
        const b = support[j];
        const bothCards = (beat.cards || []).includes(a) && (beat.cards || []).includes(b);
        const bothProps = (beat.props || []).includes(a) && (beat.props || []).includes(b);
        // A staged cast board accumulates separately animated members into one
        // ensemble anchor. Shared `serves: cast` is the explicit grouping signal.
        if (bothProps
          && beat.scene?.type === "board"
          && a.serves === "cast"
          && b.serves === "cast") {
          continue;
        }
        // Same-anchor relay stack: previous softens; not two competing secondary foci.
        if (bothCards) {
          const anchorA = a.occlusion_strategy === "takeover" ? (a.anchor || "center") : (a.anchor || "right");
          const anchorB = b.occlusion_strategy === "takeover" ? (b.anchor || "center") : (b.anchor || "right");
          if (anchorA === anchorB) continue;
          // Left/right duel: opposite rails are one contrast stage, not two stray foci.
          const duel = new Set([anchorA, anchorB]);
          if (duel.has("left") && duel.has("right")) continue;
        }
        add("secondary_focus_overlap", `${a.id} 与 ${b.id} 同时出现，可能形成两个次焦点。`, "warning", beat.beat_id);
      }
    }
    if (beat.visual_mode === "full-image" && beat.scene?.fit !== "cover" && !beat.scene?.allow_letterbox) {
      add("full_image_not_cover", "全图镜头必须使用 cover；如需边框或留白必须显式声明 allow_letterbox。", "error", beat.beat_id);
    }
    if (beat.visual_mode === "enclosed"
      && !(beat.cards || []).length
      && !beat.scene?.composition) {
      const x = Math.abs(Number(beat.layout?.x || 0));
      const y = Math.abs(Number(beat.layout?.y || 0));
      if (x > 24 || y > 24) add("enclosed_off_center", "无卡片微场景偏离中心超过 24px，请说明构图理由或居中。", "warning", beat.beat_id);
    }
  }
  return issues;
}
