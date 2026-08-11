import { listStyleProfiles, styleProfile } from "../visual-system/style-registry.mjs";

function countMatches(text, patterns) {
  return patterns.reduce((sum, pattern) => sum + (text.match(pattern)?.length || 0), 0);
}

function clampDial(value) {
  return Math.max(1, Math.min(10, Math.round(value)));
}

export function analyzeStyleSignals(sourceText = "") {
  const text = String(sourceText).replace(/\s+/g, " ").trim();
  const classical = countMatches(text, [/之也|古人|曰|诗|山水|春秋|君子|礼|道/g]);
  const psychology = countMatches(text, [/心理|焦虑|情绪|自我|内心|关系|成长|反刍|孤独/g]);
  const technology = countMatches(text, [/AI|人工智能|代码|系统|算法|数据|效率|产品|商业|团队|流程/gi]);
  const family = countMatches(text, [/孩子|父母|家庭|成长|教育|陪伴|童年/g]);
  const narrative = countMatches(text, [/有一天|从前|故事|后来|突然|走进|遇到|回忆/g]);
  const metaphor = countMatches(text, [/像|仿佛|就像|如同|黑洞|窗|桥|门|风|火|水|路|岛/g]);
  const questions = countMatches(text, [/[?？]/g]);
  const evidence = countMatches(text, [/\d+(?:\.\d+)?%?/g, /研究|报告|数据显示|实验|期刊/g]);
  const quotations = countMatches(text, [/“[^”]{4,}”/g, /原文|引用|他说|她说|这句话/g]);
  const warnings = countMatches(text, [/警告|风险|当心|不要|危险|代价|后果/g]);
  const assertions = countMatches(text, [/其实|真正|从来|从不|并不是|不是|就是|必须|没人|没有人/g]);
  const clauses = text.split(/[。！？!?；;]/).filter(Boolean);
  const averageClauseLength = clauses.length ? text.length / clauses.length : text.length;

  let topic = "通用知识";
  const topicScores = [
    ["心理成长", psychology],
    ["商业科技", technology],
    ["人文古典", classical],
    ["亲子教育", family],
    ["故事叙事", narrative],
  ].sort((a, b) => b[1] - a[1]);
  if (topicScores[0][1] > 0) topic = topicScores[0][0];

  const tone = questions >= 2
    ? "对话追问"
    : evidence >= 2
      ? "理性解释"
      : narrative >= 2
        ? "故事叙述"
        : classical >= 2
          ? "含蓄沉思"
          : "平实讲解";

  const audience = technology >= 3 ? "职场与专业大众" : family >= 2 ? "家庭受众" : "泛大众";
  const imageryDensity = clampDial(3 + metaphor * 0.7 + narrative * 0.4);
  const informationDensity = clampDial(3 + evidence * 0.8 + Math.max(0, averageClauseLength - 14) / 5);
  const motionIntensity = clampDial(tone === "故事叙述" ? 5 : tone === "对话追问" ? 4 : 3);
  const visualVariance = clampDial(3 + imageryDensity * 0.35 + (narrative > 2 ? 1 : 0));

  return {
    topic,
    tone,
    audience,
    imagery_density: imageryDensity,
    evidence_density: clampDial(2 + evidence),
    quotation_density: clampDial(1 + quotations),
    warning_density: clampDial(1 + warnings),
    assertion_density: clampDial(1 + assertions),
    average_clause_length: Number(averageClauseLength.toFixed(1)),
    taste_profile: {
      visual_variance: visualVariance,
      motion_intensity: motionIntensity,
      information_density: informationDensity,
    },
  };
}

function rankedThemeIds(signals) {
  const scores = new Map(listStyleProfiles().map(({ theme_id }) => [theme_id, 0]));
  if (["心理成长", "人文古典"].includes(signals.topic)) scores.set("ink-paper-contemplative", 7);
  if (signals.topic === "故事叙事") scores.set("cut-paper-narrative", 6);
  if (signals.topic === "商业科技" || signals.taste_profile.information_density >= 7) {
    scores.set("neutral-editorial", 8);
  }
  if (signals.quotation_density >= 3 || signals.assertion_density >= 3) {
    scores.set("sparse-paper-editorial", (scores.get("sparse-paper-editorial") || 0) + 7);
  }
  if (signals.warning_density >= 4 && signals.taste_profile.information_density <= 5) {
    scores.set("sparse-paper-editorial", (scores.get("sparse-paper-editorial") || 0) + 2);
  }
  if (signals.imagery_density >= 7) {
    scores.set("cut-paper-narrative", (scores.get("cut-paper-narrative") || 0) + 3);
    scores.set("ink-paper-contemplative", (scores.get("ink-paper-contemplative") || 0) + 2);
  }
  if ([...scores.values()].every((score) => score === 0)) scores.set("neutral-editorial", 5);
  return [...scores.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id);
}

export function recommendStyle(sourceText, options = {}) {
  const signals = analyzeStyleSignals(sourceText);
  const requested = options.theme_id;
  const ranked = requested
    ? [requested, ...rankedThemeIds(signals).filter((id) => id !== requested)]
    : rankedThemeIds(signals);
  const selected = styleProfile(ranked[0]);
  const designRead = `${signals.audience}的${signals.topic}内容：${signals.tone}，`
    + `视觉意象密度 ${signals.imagery_density}/10，优先采用${selected.label}并保持低装饰和跨镜一致。`;

  return {
    style_signals: signals,
    taste_profile: {
      design_read: designRead,
      ...signals.taste_profile,
    },
    recommended_theme_id: selected.theme_id,
    recommended_label: selected.label,
    familiar_references: selected.familiar_references,
    directing: selected.directing,
    alternatives: ranked.slice(1, 3).map((id) => {
      const pack = styleProfile(id);
      return { theme_id: id, label: pack.label, familiar_references: pack.familiar_references };
    }),
    rationale: `根据题材「${signals.topic}」、语气「${signals.tone}」和意象密度选择；用户指定主题时以用户选择为准。`,
  };
}
