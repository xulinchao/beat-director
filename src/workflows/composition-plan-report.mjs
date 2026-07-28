import {
  analyzeCompositionSequence,
  centerEmblemRisk,
  compositionDistance,
  compositionSignature,
  selectDiverseCompositionSamples,
} from "../core/shot-bridge.mjs";
import { shortHash, storyboardHash } from "../core/storyboard-io.mjs";

function inline(value, fallback = "—") {
  const text = String(value ?? "").trim().replace(/\r?\n/g, " ").replace(/\|/g, "\\|");
  return text || fallback;
}

function percent(value) {
  return `${(Number(value || 0) * 100).toFixed(0)}%`;
}

export function renderCompositionPlanReport(storyboard) {
  const plans = (storyboard.beats || [])
    .filter((beat) => beat.scene?.type !== "board" && beat.scene?.composition)
    .map((beat) => ({
      beat_id: beat.beat_id,
      visual_job: beat.director?.visual_job,
      composition: beat.scene.composition,
      signature: compositionSignature(beat.scene.composition),
    }));
  const metrics = analyzeCompositionSequence(plans);
  const samples = selectDiverseCompositionSamples(plans, 5);
  const sampleIds = new Set(samples.map((sample) => sample.beat_id));
  const rows = plans.map((plan, index) => {
    const composition = plan.composition;
    const flow = composition.flow || {};
    const balance = composition.balance || {};
    const negative = composition.negative_space || {};
    const risk = centerEmblemRisk(composition);
    const previous = plans[index - 1]?.composition;
    const distance = previous ? compositionDistance(previous, composition) : 0;
    return `| ${inline(plan.beat_id)}${sampleIds.has(plan.beat_id) ? " ★" : ""} | ${inline(plan.visual_job)} | ${inline(composition.mass_count)} / ${inline(composition.hierarchy)} | ${inline(composition.spatial_relation)} | ${inline(flow.axis)} / ${inline(flow.polarity)} / ${inline(flow.strength)} | ${inline(balance.x)}, ${inline(balance.y)} | ${inline(negative.region)} / ${inline(negative.ratio)} | ${inline(composition.depth)} / ${inline(composition.density)} | ${inline(composition.boundary?.behavior)} / ${inline(composition.crop)} | ${risk.high ? "高" : "低"} ${risk.score.toFixed(2)} / ${risk.emblem_like ? "像徽章" : "非徽章"} ${risk.emblem_like_score.toFixed(2)} | ${distance.toFixed(2)} | ${inline(composition.rationale)} |`;
  });
  const dominanceRows = Object.entries(metrics.dimension_dominance)
    .map(([name, share]) => `| ${inline(name)} | ${percent(share)} |`)
    .join("\n");
  const sampleRows = samples
    .map((sample, index) => `| ${index + 1} | ${inline(sample.beat_id)} | ${inline(sample.visual_job)} | \`${inline(sample.signature)}\` |`)
    .join("\n");
  const hash = storyboardHash(storyboard);
  return `# 构图序列规划审核

> 本文件由 \`storyboard/beats.json\` 确定性生成，只用于审核；不构成批准。

- **Storyboard：** \`${shortHash(hash)}\`
- **已规划镜头：** ${metrics.beat_count}
- **居中重心占比：** ${percent(metrics.centered_ratio)}
- **最长连续居中：** ${metrics.max_centered_run}
- **高居中徽章风险占比：** ${percent(metrics.center_emblem_high_ratio)}
- **最长连续高风险：** ${metrics.max_center_emblem_run}
- **偏心后仍像徽章的占比：** ${percent(metrics.emblem_like_ratio)}
- **最长连续徽章结构：** ${metrics.max_emblem_like_run}
- **单一构图签名最高占比：** ${percent(metrics.dominant_signature_share)}
- **相邻构图平均距离：** ${metrics.average_adjacent_distance.toFixed(2)}
- **相邻构图最小距离：** ${metrics.minimum_adjacent_distance.toFixed(2)}

## 单维度最高占比

| 维度 | 最高占比 |
| --- | ---: |
${dominanceRows}

## 差异最大五镜

星号镜头由构图距离最远点抽样选出，不对应固定镜头母型。

| 顺序 | Beat | 感知任务 | 构图签名 |
| ---: | --- | --- | --- |
${sampleRows}

## 全片构图矩阵

| Beat | 感知任务 | 视觉质量 / 层级 | 空间关系 | 流动 | 重心 x,y | 留白 | 景深 / 密度 | 边界 / 裁切 | 居中风险 / 徽章结构 | 与前镜距离 | 采用理由 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: | --- |
${rows.join("\n")}
`;
}
