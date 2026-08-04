const REVIEW_CATEGORIES = [
  "primary_anchor_unclear",
  "accidental_occlusion",
  "relation_unclear",
  "text_unreadable",
  "element_imperceptible",
  "emotion_symbol_detached",
  "bad_asset_or_ai_text",
  "color_incoherent",
  "narrative_job_unfulfilled",
];

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function reviewBeat(storyboard, snapshot) {
  const beat = (storyboard?.beats || []).find((candidate) => candidate.beat_id === snapshot.beat_id) || {};
  return {
    beat_id: snapshot.beat_id,
    beat_index: finite(snapshot.beat_index),
    intent: String(beat.intent || ""),
    visual_job: String(beat.director?.visual_job || ""),
    visual_event: String(beat.visual_event || ""),
    stable_frame: snapshot.snapshot,
    stable_time: finite(snapshot.time),
    checks: [
      "主视觉锚点是否一眼明确",
      "人物脸部、关键动作和关键物体是否被误挡",
      "卡片、符号和文字是否真正可感知且关系清楚",
      "画面是否完成本幕 intent / visual_job",
      "是否存在水印、错误文字、脏边或明显生成瑕疵",
    ],
  };
}

export function buildVisualReviewPackage({
  storyboard,
  storyboardHash,
  sceneRestAudits = [],
  keywordAudits = [],
  transitionAudits = [],
  appearanceAudits = [],
  technicalIssues = [],
  artifacts = {},
} = {}) {
  return {
    package_version: "1.0",
    storyboard_sha256: String(storyboardHash || ""),
    independence_contract: {
      evidence_only: true,
      do_not_edit_storyboard: true,
      do_not_approve_storyboard: true,
      review_target: "composited visual result",
      excluded_context: ["生成提示词", "实现代码", "布局坐标推导过程"],
    },
    artifacts: {
      scene_contact_sheet: artifacts.scene_contact_sheet || null,
      keyword_contact_sheet: artifacts.keyword_contact_sheet || null,
      transition_contact_sheet: artifacts.transition_contact_sheet || null,
      technical_report: artifacts.technical_report || null,
      scene_report: artifacts.scene_report || null,
      keyword_report: artifacts.keyword_report || null,
      transition_report: artifacts.transition_report || null,
      first_appearance_report: artifacts.first_appearance_report || null,
    },
    summary: {
      beat_count: sceneRestAudits.length,
      keyword_pair_count: keywordAudits.length,
      transition_pair_count: transitionAudits.length,
      first_appearance_pair_count: appearanceAudits.length,
      technical_issue_count: technicalIssues.length,
    },
    scene_reviews: sceneRestAudits.map((snapshot) => reviewBeat(storyboard, snapshot)),
    keyword_reviews: keywordAudits.map((audit) => ({
      audit_id: audit.audit_id,
      beat_id: audit.beat_id,
      text: audit.text,
      target_kind: audit.target_kind,
      source_time: audit.source_time,
      animation_time: audit.absolute_start,
      timing_basis: audit.source_timing?.basis || "compiled-animation",
      pre_frame: audit.pre?.snapshot || null,
      post_frame: audit.post?.snapshot || null,
      checks: ["前帧没有提前泄露", "后帧已经可读", "没有顺带泄露下一项"],
    })),
    transition_reviews: transitionAudits.map((audit) => ({
      audit_id: audit.audit_id,
      previous_beat_id: audit.previous_beat_id,
      beat_id: audit.beat_id,
      continuity: audit.continuity,
      continuity_note: audit.continuity_note,
      before_frame: audit.before?.snapshot || null,
      after_frame: audit.after?.snapshot || null,
      human_check: audit.human_check,
    })),
    technical_issues: technicalIssues,
    finding_contract: {
      overall_status: ["pass", "revise"],
      severity: ["blocking", "major", "minor"],
      categories: REVIEW_CATEGORIES,
      required_fields: ["severity", "beat_id", "category", "evidence", "recommendation"],
    },
  };
}

function markdownValue(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ").trim() || "—";
}

export function renderVisualReviewInstructions(reviewPackage) {
  const artifacts = reviewPackage?.artifacts || {};
  const sceneRows = (reviewPackage?.scene_reviews || []).map((item) =>
    `| ${item.beat_index + 1} | ${markdownValue(item.beat_id)} | ${markdownValue(item.intent)} | ${markdownValue(item.visual_job)} | ${markdownValue(item.stable_frame)} |`,
  ).join("\n");
  const categories = (reviewPackage?.finding_contract?.categories || []).map((item) => `- \`${item}\``).join("\n");
  return `# BeatDirector 独立视觉审核说明

> Storyboard hash：\`${markdownValue(reviewPackage?.storyboard_sha256)}\`

## 审核边界

你是独立视觉审核者，只根据合成后的截图和技术报告判断成片，不读取生成提示词、实现代码或坐标推导过程。不要修改或批准 \`beats.json\`；只提交问题证据和修改建议。

## 查看顺序

1. 先看全片稳定帧：\`${markdownValue(artifacts.scene_contact_sheet)}\`。
2. 再按下表逐幕查看原始稳定帧。
3. 查看关键词前后帧：\`${markdownValue(artifacts.keyword_contact_sheet)}\`。
4. 查看 carry / transform 边界帧：\`${markdownValue(artifacts.transition_contact_sheet)}\`。
5. 最后看技术报告：\`${markdownValue(artifacts.technical_report)}\`；不要因为技术检测通过就默认视觉审核通过。

## 逐幕目标

| # | Beat | 叙事意图 | 视觉任务 | 稳定帧 |
|---:|---|---|---|---|
${sceneRows || "| — | — | — | — | — |"}

## 必查问题

- 主视觉锚点是否一眼明确，是否出现两个元素同时争夺注意力。
- 人物脸部、关键动作或关键物体是否被卡片、气泡、文字或符号误挡。
- 气泡尾巴、箭头、连接线和情绪符号是否真正指向对应对象。
- 元素虽然技术上出现，观众是否仍难以察觉或理解。
- 文字是否易读，是否存在溢出、异常断句、层级混乱或字号过小。
- 图片是否有水印、错误文字、透明脏边、裁切错误或明显生成瑕疵。
- 主题色是否克制统一，强调色是否属于当前焦点。
- 每幕最终构图是否完成表格中的叙事意图和视觉任务。
- carry 是否保留可辨认骨架；transform 是否出现可见变化，而非两个无关画面的淡化。

合理且有叙事目的的重叠可以保留；不要仅凭矩形相交就判错。

## 输出格式

返回一个 JSON 对象：

\`\`\`json
{
  "overall_status": "pass 或 revise",
  "summary": "一句中文结论",
  "findings": [
    {
      "severity": "blocking / major / minor",
      "beat_id": "beat_001",
      "category": "accidental_occlusion",
      "evidence": "稳定帧中卡片遮住人物右眼",
      "recommendation": "卡片向右下移动，并重新渲染该幕稳定帧复查"
    }
  ]
}
\`\`\`

可用 category：

${categories}

如果没有问题，\`findings\` 返回空数组，不要编造问题。若有问题，必须指明 Beat、截图中的可见证据和最小修改建议。
`;
}
