const THEME_PACKS = Object.freeze({
  "handdrawn-integrated-page": {
    theme_id: "handdrawn-integrated-page",
    label: "整页手绘故事页",
    familiar_references: ["彩铅日记漫画", "手绘故事绘本"],
    best_for: ["人物故事", "生活叙事", "情绪回忆", "关系短片"],
    avoid_for: ["高密度数据图表", "需要大量独立 UI 组件的解释"],
    base_preset_id: "paper-explainer",
    tokens: {
      colors: {
        background: "#FFFFFF",
        foreground: "#1D1A17",
        muted: "#6E6A63",
        surface: "#FFFFFF",
        primary: "#343B42",
        accent: "#B85A4A",
        warning: "#A7472F",
      },
      shape: { radius: 0, border_px: 0, shadow: "none" },
      texture: { grain_opacity: 0, line_opacity: 0.04 },
    },
    taste_profile: {
      design_read: "像同一位画者在一张白纸上完成的稀疏手绘故事页，先读动作和关系，再读笔触。",
      visual_variance: 5,
      motion_intensity: 2,
      information_density: 3,
    },
    visual_language: {
      short_style_anchor: "cohesive hand-drawn story page, uneven ink contours, sparse colored-pencil marks, abundant white paper",
      palette_discipline: "纯白纸面配 5–7 种低饱和颜料色；主强调色只用于当前情绪或动作焦点",
      line_and_shape: "轮廓略抖、断续、有压力变化；形体简化但动作清楚，不做光滑矢量边",
      texture: "短促交叠的彩铅/蜡笔笔触，方向和密度有自然变化，保留小块露白",
      lighting: "平整数字白纸，无真实光影、空气刷、塑料高光或渐变",
      negative_space: "白纸留白是构图成员，主体周围保留大块未填区域",
    },
    consistency_anchors: [
      "所有人物、道具和环境线索必须像同一张手绘故事页的一部分，不使用独立贴纸式 cutout",
      "跨镜保持轮廓抖动程度、笔触密度、有限色板和人物简化比例",
      "后续镜头只继承身份、材质、色板和画手习惯，不复制上一镜构图",
    ],
    asset_generation: {
      recipe_id: "handdrawn-integrated-page",
      forbidden_motifs: ["独立透明贴纸", "分栏漫画格", "图内文字", "装饰边框", "渐变光影", "矢量图标拼贴"],
      full_image: {
        crop: "完整收纳，四边至少保留 7% 安全白边；使用 contain 逻辑，禁止 cover 裁切",
        depth: "稀疏单一故事 tableau；只画当前动作必需的前后景线索，不铺满环境",
        subject_coverage: "主体群约占画面 60–78%",
      },
    },
    overlay_styles: {
      family: "paper-slip",
      title_treatment: "少量手写感边注",
      border_treatment: "无边框；只保留白纸安全区",
      emphasis_treatment: "短手绘下划线或小色块，不能盖住主动作",
    },
  },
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
  "sparse-paper-editorial": {
    theme_id: "sparse-paper-editorial",
    label: "稀疏纸本编辑",
    familiar_references: ["极简纸本海报", "独立杂志页"],
    best_for: ["重要概念", "短引用", "克制观点", "单一生活观察"],
    avoid_for: ["高密度逐项教学", "复杂空间动作", "需要大量图表的解释"],
    base_preset_id: "paper-explainer",
    tokens: {
      colors: {
        background: "#F7F3EA",
        foreground: "#1E2020",
        muted: "#76736D",
        surface: "#F7F3EA",
        primary: "#1E2020",
        accent: "#D14F2A",
        warning: "#A53624",
      },
      shape: { radius: 0, border_px: 0, shadow: "none" },
      texture: { grain_opacity: 0.06, line_opacity: 0.05 },
    },
    taste_profile: {
      design_read: "一件小事件或一句关键文字在大面积纸本留白中成立，像克制的独立编辑页。",
      visual_variance: 6,
      motion_intensity: 3,
      information_density: 2,
    },
    visual_language: {
      short_style_anchor: "sparse paper editorial composition, one small imageable event, generous quiet negative space, one vivid color accent",
      palette_discipline: "暖白纸、墨黑和一处高纯度橙红；除非风险信息，否则不增加第二强调色",
      line_and_shape: "小而清楚的图形或手绘事件，构图不对称但不做 UI 分栏",
      texture: "可见但克制的扫描纸纤维和轻微油墨不均，不覆盖文字与主体",
      lighting: "平整纸面，无电影灯光、塑料高光或渐变",
      negative_space: "70% 左右的留白是阅读与停顿空间，不填充装饰物",
    },
    consistency_anchors: [
      "每个镜头最多一个可图像化事件或主体，留白必须保持安静",
      "高纯度橙红只标记当前主锚点或文字落点，不成为背景装饰",
      "排版和图像共享同一纸本基线；不出现右栏信息面板、玻璃拟态或圆角 UI",
    ],
    asset_generation: {
      forbidden_motifs: ["图内文字", "完整风景填满画面", "广告式大标题", "圆角卡片 UI", "霓虹渐变", "写实摄影"],
      enclosed: {
        canvas: "1:1 transparent PNG",
        subject_coverage: "38-58%",
        negative_space: "at least 38%",
        edge_language: "small complete ink or paper shapes with deliberate closed contours; never a clipped canvas line",
        material_language: "matte paper and ink marks only; no glass, chrome, 3D plastic, or airbrush gradients",
      },
      full_image: {
        crop: "complete paper composition with all visible marks ending inside a 7% safe edge",
        depth: "flat or lightly layered; do not invent environmental depth around a single event",
      },
    },
    overlay_styles: {
      family: "sparse-paper",
      title_treatment: "large quiet word or short phrase with one offset accent",
      border_treatment: "no default border; a single rule only when it establishes reading order",
      emphasis_treatment: "one orange-red impact mark or underline, never a persistent badge",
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
