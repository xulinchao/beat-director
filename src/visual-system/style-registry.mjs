import { listThemePacks, themePack } from "./theme-packs.mjs";

const STYLE_DIRECTING_PROFILES = Object.freeze({
  "handdrawn-integrated-page": {
    scene_priority: "character-action",
    best_carriers: ["人物动作", "表情反应", "日常物件关系"],
    full_frame: "当环境、行进或处境参与动作时使用完整故事页；不要把人物拆成贴纸。",
    micro_scene: "人物、姿态和核心物件优先；没有阅读任务时保持光学居中。",
    text_roles: {
      caption: "稳定、低干扰的口播字幕。",
      emphasis: "用短手写标记、下划线或贴近动作的词组回应画面。",
      hero_text: "只在情绪落点短暂接管留白，不覆盖人物动作。",
      reading_surface: "长引用或多项信息才使用纸本阅读面；默认不把微场景推向一侧。",
    },
  },
  "neutral-editorial": {
    scene_priority: "relation-and-explanation",
    best_carriers: ["清楚关系", "证据对照", "可读信息图"],
    full_frame: "当空间关系、因果或多主体关系本身是解释时使用全屏。",
    micro_scene: "用单个关系或动作建立画面；避免以右栏面板代替主视觉。",
    text_roles: {
      caption: "克制字幕，不重复解释画面。",
      emphasis: "短语贴近被强调的关系或对象，而不是自动进入侧栏。",
      hero_text: "可作为编辑式标题构图，但不叠加装饰 UI。",
      reading_surface: "定义、数字对比和多个例项可使用阅读容器；必须留足阅读停留。",
    },
  },
  "ink-paper-contemplative": {
    scene_priority: "mood-and-reflection",
    best_carriers: ["姿态", "静物状态", "留白中的关系"],
    full_frame: "只在空间本身承载沉思或时间感时展开，避免全景装饰。",
    micro_scene: "以人物姿态或一个物件变化承载情绪；允许静止。",
    text_roles: {
      caption: "安静且易读的字幕，避免仿古假书法。",
      emphasis: "少量朱砂或干笔短句，只服务停顿。",
      hero_text: "一句话可以成为留白中的主视觉，但不做复杂卡片。",
      reading_surface: "原文引用可用低对比纸本阅读面，场景应弱化或退出。",
    },
  },
  "cut-paper-narrative": {
    scene_priority: "shape-and-transformation",
    best_carriers: ["轮廓关系", "物件转化", "寓言动作"],
    full_frame: "当多层纸面空间有叙事职责时使用；不要把层数当装饰配额。",
    micro_scene: "一个主剪影与至多一个次级关系；留白可承接关键词。",
    text_roles: {
      caption: "稳定字幕，不与剪影争夺色彩焦点。",
      emphasis: "方正短条或镂空字形，只在动作落点出现。",
      hero_text: "可用一块剪纸形状承接结论，但不是默认卡片。",
      reading_surface: "需要阅读时使用可停留的纸签或图文面，先判断是否应接管舞台。",
    },
  },
  "sparse-paper-editorial": {
    scene_priority: "type-and-anchor",
    best_carriers: ["短引用", "重要概念", "单一物件或事件"],
    full_frame: "以一件小事件与大留白组织海报式全屏画面；不补全环境。",
    micro_scene: "只有动作或表情足够具体时才使用；不为凑层加入道具。",
    text_roles: {
      caption: "保持最小、稳定，不把每句烧进画面。",
      emphasis: "短词可冲击、贴附或散去；它是动作回声，不是卡片。",
      hero_text: "引用或概念可以成为主锚点，允许暂时接管全屏。",
      reading_surface: "只为需反复阅读的原文、案例图或对照建立容器；无圆角 UI 默认。",
    },
  },
});

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function directingProfile(themeId) {
  const profile = STYLE_DIRECTING_PROFILES[themeId];
  if (!profile) throw new Error(`Theme ${themeId} is missing a style directing profile`);
  return profile;
}

export function listStyleProfiles() {
  return listThemePacks().map(({ theme_id, label, familiar_references }) => ({
    theme_id,
    label,
    familiar_references: clone(familiar_references),
    directing: clone(directingProfile(theme_id)),
  }));
}

export function styleProfile(themeId) {
  const theme = themePack(themeId);
  return {
    ...theme,
    directing: clone(directingProfile(themeId)),
  };
}

export function hasStyleProfile(themeId) {
  return Boolean(STYLE_DIRECTING_PROFILES[themeId]);
}
