const THEME_PACKS = Object.freeze({
  "neutral-editorial": {
    theme_id: "neutral-editorial",
    label: "中性编辑插画",
    familiar_references: ["现代杂志插画", "信息设计"],
    best_for: ["知识解释", "商业方法", "通用口播"],
    avoid_for: ["强沉浸叙事", "古典意象主导"],
    base_preset_id: "editorial-minimal",
    taste_profile: {
      design_read: "清晰、克制、可信赖的编辑式解释，低装饰，高可读性。",
      visual_variance: 4,
      motion_intensity: 4,
      information_density: 6,
    },
    visual_language: {
      short_style_anchor: "restrained editorial illustration, fine lines, muted natural color",
      palette_discipline: "暖中性色为底，只用一个主强调色和一个警示色",
      line_and_shape: "清晰细线、几何秩序、避免卡通夸张",
      texture: "极轻纸张颗粒，不覆盖主体",
      lighting: "均匀柔光，信息优先",
      negative_space: "主视觉周围保留明确编辑留白",
    },
    consistency_anchors: [
      "所有镜头使用同一组暖中性色与深绿色主强调色",
      "细线编辑插画语言保持一致，不混入写实摄影或三维渲染",
      "人物比例、面部简化程度和阴影方式跨镜头一致",
    ],
    asset_generation: {
      forbidden_motifs: ["AI 紫色渐变", "玻璃拟态", "图内文字", "装饰性网格堆叠"],
      enclosed: {
        canvas: "1:1 transparent PNG",
        subject_coverage: "50-70%",
        negative_space: "at least 25%",
        edge_language: "clean editorial silhouette edges — fine-line or soft filled outline that belongs to the subject, not a canvas crop",
        material_language: "restrained editorial illustration across every piece; no photoreal skin/fur, no glassmorphism, no 3D plastic shading",
      },
      full_image: {
        crop: "complete frame composed for cover crop",
        depth: "clear foreground, midground, and background when the scene needs space",
      },
    },
    overlay_styles: {
      family: "editorial-rail",
      title_treatment: "small rail label",
      border_treatment: "single structural rule",
      emphasis_treatment: "solid accent block used sparingly",
    },
  },
  "ink-paper-contemplative": {
    theme_id: "ink-paper-contemplative",
    label: "水墨淡彩沉思",
    familiar_references: ["宣纸淡彩", "东方水墨小品"],
    best_for: ["心理成长", "人文哲思", "古典文本", "慢叙事"],
    avoid_for: ["高密度科技参数", "强促销广告"],
    base_preset_id: "paper-explainer",
    taste_profile: {
      design_read: "有呼吸感的东方纸本叙事，淡墨结构与少量暖色承担情绪。",
      visual_variance: 4,
      motion_intensity: 3,
      information_density: 4,
    },
    visual_language: {
      short_style_anchor: "restrained Chinese ink-and-light-color illustration, dry brush edges",
      palette_discipline: "暖宣纸、墨褐、灰绿与一处朱砂强调",
      line_and_shape: "封闭墨线团块，边缘有干笔变化但轮廓清楚",
      texture: "纸纹只在全局背景，素材本身保持可抠图边缘",
      lighting: "低反差柔光，避免戏剧性硬阴影",
      negative_space: "留白是构图成员，不用装饰填满",
    },
    consistency_anchors: [
      "统一暖宣纸、墨褐、灰绿和朱砂色",
      "所有人物与物件保持同一干笔墨线和淡彩上色方式",
      "不混入赛璐璐、三维、照片写实或厚涂油画语言",
    ],
    asset_generation: {
      forbidden_motifs: ["圆形背板", "完整风景全景", "图内书法", "晕影", "厚重投影"],
      enclosed: {
        canvas: "1:1 transparent PNG",
        subject_coverage: "50-68%",
        negative_space: "at least 30%",
        edge_language: "dry-brush ink contours that still close as a lift-off silhouette; soft bleed ok inside the shape, never a hard canvas crop line",
        material_language: "one ink-and-wash language across every piece; no cel-shade, photo texture, or thick cast shadows",
      },
      full_image: {
        crop: "complete ink-paper scene composed for cover crop",
        depth: "layered ink washes with readable subject separation",
      },
    },
    overlay_styles: {
      family: "paper-slip",
      title_treatment: "small vertical or marginal label",
      border_treatment: "one quiet ink rule, no double frame",
      emphasis_treatment: "small cinnabar seal-like block without fake calligraphy",
    },
  },
  "cut-paper-narrative": {
    theme_id: "cut-paper-narrative",
    label: "现代剪纸叙事",
    familiar_references: ["民间剪纸", "分层纸艺"],
    best_for: ["寓言故事", "文化主题", "关系解释", "节庆叙事"],
    avoid_for: ["照片级人物写实", "复杂数据图表"],
    base_preset_id: "editorial-minimal",
    tokens: {
      colors: {
        background: "#EFE9DC",
        foreground: "#16212E",
        muted: "#5C6775",
        surface: "#F8F3E8",
        primary: "#1D2B3A",
        accent: "#C4382B",
        secondary: "#D8C29A",
        warning: "#B07A22",
      },
      shape: { radius: 0, border_px: 2, shadow: "none" },
      texture: { grain_opacity: 0.05, line_opacity: 0.1 },
    },
    taste_profile: {
      design_read: "用有限色块和清楚轮廓讲动作关系，传统剪纸结构采用现代克制配色。",
      visual_variance: 5,
      motion_intensity: 5,
      information_density: 4,
    },
    visual_language: {
      short_style_anchor: "modern layered paper-cut illustration, crisp silhouettes, tactile paper edges",
      palette_discipline: "深蓝黑结构、米白纸材、朱红与赭黄点缀；背景色由最终画布负责",
      line_and_shape: "以镂空和剪影为主，不使用素描排线",
      texture: "细微纸纤维与分层边缘",
      lighting: "极轻层间明暗，只服务纸层关系",
      negative_space: "镂空和空白共同组织构图",
    },
    consistency_anchors: [
      "所有镜头保持同样的纸张层数、边缘厚度和有限色板",
      "主体使用清楚剪影，不混入水彩、照片或三维塑料质感",
      "统一为克制的低浮雕剪纸，不在扁平贴纸与厚重立体纸雕之间跳变",
      "朱红只用于动作或关系焦点",
    ],
    asset_generation: {
      forbidden_motifs: ["照片纹理", "霓虹渐变", "玻璃效果", "图内文字", "复杂写实阴影"],
      enclosed: {
        canvas: "1:1 transparent PNG",
        subject_coverage: "48-68%",
        negative_space: "at least 28%",
        edge_language: "designed die-cut paper edges that could be lifted off the page; consistent paper thickness on every contour",
        material_language: "single cut-paper material across every piece — no photoreal fur/skin, no airbrush gradients, no realistic cast shadows beyond paper overlap",
      },
      full_image: {
        crop: "complete layered paper-cut tableau composed for cover crop",
        depth: "three to five readable paper layers",
      },
    },
    overlay_styles: {
      family: "cut-label",
      title_treatment: "small clipped tab",
      border_treatment: "die-cut sheet for rail cards; ceremonial ornate paper frame for takeover/quote/closing",
      emphasis_treatment: "solid red paper bar with square ends",
      // Workspace-relative asset. Only ceremonial cards (takeover / quote / closing) use it.
      ceremonial_frame: "assets/decor/frame-ornate.png",
    },
  },
});

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function listThemePacks() {
  return Object.values(THEME_PACKS).map(({ theme_id, label, familiar_references }) => ({
    theme_id,
    label,
    familiar_references: clone(familiar_references),
  }));
}

export function themePack(id) {
  const pack = THEME_PACKS[id];
  if (!pack) throw new Error(`Unknown theme pack: ${id}`);
  return clone(pack);
}

export function hasThemePack(id) {
  return Boolean(THEME_PACKS[id]);
}
