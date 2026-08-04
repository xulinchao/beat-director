import { planAttentionRelay } from "../motion-system/attention-relay.mjs";
import { resolveContrastRecipe } from "../motion-system/contrast-recipes.mjs";
import { resolveListRecipe } from "../motion-system/list-recipes.mjs";
import { resolveNumberRecipe } from "../motion-system/number-recipes.mjs";
import { semanticRecipeSchedule } from "../motion-system/semantic-recipes.mjs";

const PRE_ROLL_SECONDS = 0.75;
const POST_ROLL_SECONDS = 0.5;

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function roundTime(value) {
  return Math.round(finite(value) * 1000) / 1000;
}

function fileToken(value) {
  return String(value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "keyword";
}

function formatMetricValue(value, decimals) {
  const fixed = Number(value).toFixed(Math.max(0, Math.min(3, decimals)));
  const parts = fixed.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.join(".");
}

function normalizeSpokenText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[\s，。！？；：、,.!?;:“”'"（）()【】\[\]—…·]/g, "")
    .toLocaleLowerCase("zh-CN");
}

function estimateSourceTiming(beat, phrase, fallbackTime) {
  const transcript = normalizeSpokenText(beat.text);
  const keyword = normalizeSpokenText(phrase);
  const matchIndex = keyword ? transcript.indexOf(keyword) : -1;
  if (!transcript || matchIndex < 0) {
    return {
      basis: "compiled-animation",
      confidence: "fallback",
      phrase: String(phrase || ""),
      estimated_time: fallbackTime,
    };
  }
  const beatStart = finite(beat.start);
  const duration = Math.max(0, finite(beat.duration, finite(beat.end) - beatStart));
  return {
    basis: "beat-text-character-estimate",
    confidence: "estimated",
    phrase: String(phrase || ""),
    estimated_time: beatStart + duration * (matchIndex / Math.max(1, transcript.length)),
    normalized_match_index: matchIndex,
    normalized_text_length: transcript.length,
  };
}

function cardWindow(attention, beat, card) {
  return attention.windows.find((window) => window.dom_id === `${beat.beat_id}-${card.id}`) || null;
}

function actualEnterDuration(card, beat, window) {
  const start = Math.max(0, finite(card.start));
  const end = Math.min(finite(beat.duration), start + Math.max(0.1, finite(card.duration, finite(beat.duration) - start)));
  let duration = Math.min(finite(card.motion?.enter_duration, 0.4), Math.max(0.12, end - start));
  if (window?.mode === "primary-motion") {
    duration = Math.min(duration, Math.max(0.01, finite(window.end) - finite(window.start)));
  }
  return duration;
}

function auditBuilder(storyboard, audits) {
  const fps = Math.max(1, finite(storyboard?.canvas?.fps, 30));
  const frame = 1 / fps;
  return function add(beat, card, detail) {
    const beatStart = finite(beat.start);
    const beatEnd = finite(beat.end, beatStart + finite(beat.duration));
    const cardStart = beatStart + Math.max(0, finite(card.start));
    const cardEnd = Math.min(beatEnd, cardStart + Math.max(0.1, finite(card.duration, beatEnd - cardStart)));
    const appearance = beatStart + Math.max(0, finite(detail.local_start));
    const sourceTiming = estimateSourceTiming(beat, detail.source_phrase ?? detail.text, appearance);
    const sourceTime = finite(sourceTiming.estimated_time, appearance);
    const pre = Math.max(beatStart + frame, sourceTime - PRE_ROLL_SECONDS);
    const preferredPost = Math.max(sourceTime + POST_ROLL_SECONDS, beatStart + finite(detail.post_not_before, 0));
    const post = Math.min(cardEnd - frame, beatEnd - frame, preferredPost);
    if (pre >= sourceTime || post <= sourceTime) return;
    const index = audits.length + 1;
    const targetIndex = finite(detail.target_index, 0);
    const fileStem = [
      String(index).padStart(3, "0"),
      fileToken(beat.beat_id),
      fileToken(card.id),
      fileToken(detail.target_kind),
      targetIndex + 1,
    ].join("-");
    audits.push({
      audit_id: `${beat.beat_id}:card:${card.id}:${detail.target_kind}:${targetIndex}`,
      beat_id: beat.beat_id,
      card_id: card.id,
      dom_id: `${beat.beat_id}-${card.id}`,
      target_kind: detail.target_kind,
      target_index: targetIndex,
      selector: detail.selector,
      text: String(detail.text || ""),
      local_start: roundTime(appearance - beatStart),
      absolute_start: roundTime(appearance),
      source_phrase: sourceTiming.phrase,
      source_time: roundTime(sourceTime),
      source_timing: {
        ...sourceTiming,
        estimated_time: roundTime(sourceTime),
      },
      sync_offset_seconds: roundTime(appearance - sourceTime),
      pre_time: roundTime(pre),
      post_time: roundTime(post),
      expected: {
        pre: detail.pre_expectation || "absent",
        post: "present",
        text_mode: detail.text_mode || "contains",
        text: String(detail.expected_text ?? detail.text ?? ""),
      },
      file_stem: fileStem,
    });
  };
}

export function planKeywordSyncAudit(storyboard) {
  const audits = [];
  const add = auditBuilder(storyboard, audits);

  for (const beat of storyboard?.beats || []) {
    const attention = planAttentionRelay(beat);
    for (const card of beat.cards || []) {
      const cardStart = Math.max(0, finite(card.start));
      const window = cardWindow(attention, beat, card);
      const enterDuration = actualEnterDuration(card, beat, window);
      const genericTitleAt = cardStart + Math.max(0.18, enterDuration * 0.45);
      const numberPlan = resolveNumberRecipe(card, beat.director || {});
      const listPlan = resolveListRecipe(card, beat.director || {});
      const contrastPlan = resolveContrastRecipe(card, beat.director || {});
      const semanticPlan = semanticRecipeSchedule(card, beat.director || {}, beat);

      if (semanticPlan) {
        if (semanticPlan.title) add(beat, card, {
          target_kind: semanticPlan.recipe_id === "converge-center" ? "conclusion" : "title",
          selector: ".bd-semantic-title, .bd-semantic-center, .bd-hierarchy-root",
          text: semanticPlan.title,
          local_start: semanticPlan.title_start,
        });
        semanticPlan.items.forEach((text, index) => {
          add(beat, card, {
            target_kind: `semantic-${semanticPlan.recipe_id}`,
            target_index: index,
            selector: `[data-semantic-item="${index}"]`,
            text,
            local_start: semanticPlan.item_starts[index],
          });
        });
        continue;
      }

      if (numberPlan) {
        const budget = window?.mode === "primary-motion"
          ? Math.max(0.18, finite(window.end) - finite(window.start))
          : 0.18 + numberPlan.timing.count_duration + numberPlan.timing.settle_duration;
        const lead = Math.min(0.18, Math.max(0.08, budget * 0.16));
        const settle = Math.min(numberPlan.timing.settle_duration, Math.max(0.08, budget * 0.24));
        const count = Math.min(numberPlan.timing.count_duration, Math.max(0.08, budget - lead - settle));
        const numberAt = cardStart + lead;
        const numberEnd = numberAt + count;
        add(beat, card, {
          target_kind: "number",
          selector: ".bd-number-value",
          text: `${formatMetricValue(numberPlan.value, numberPlan.decimals)}${numberPlan.unit}`,
          local_start: numberAt,
          post_not_before: numberEnd + settle,
          pre_expectation: "not-final",
          text_mode: "equals",
          expected_text: formatMetricValue(numberPlan.value, numberPlan.decimals),
        });
        if (numberPlan.label) {
          add(beat, card, {
            target_kind: "title",
            selector: ".bd-number-label",
            text: numberPlan.label,
            local_start: genericTitleAt,
          });
        }
        if (numberPlan.unit) {
          const unitDelay = Math.min(count * 0.7, Math.max(0.06, numberPlan.timing.unit_delay));
          add(beat, card, {
            target_kind: "unit",
            selector: ".bd-number-unit",
            text: numberPlan.unit,
            local_start: numberAt + unitDelay,
          });
        }
        numberPlan.explanation.forEach((text, index) => add(beat, card, {
          target_kind: "explanation",
          target_index: index,
          selector: `.bd-number-explanation[data-card-line-index="${index}"]`,
          text,
          local_start: numberEnd + settle * 0.35,
        }));
        continue;
      }

      if (listPlan) {
        if (card.title) add(beat, card, {
          target_kind: "title",
          selector: ".card-title",
          text: card.title,
          local_start: genericTitleAt,
        });
        const lead = 0.18;
        const budget = window?.mode === "primary-motion"
          ? Math.max(listPlan.timing.item_enter, finite(window.end) - finite(window.start) - lead)
          : listPlan.timing.item_enter + listPlan.timing.item_gap * Math.max(0, listPlan.items.length - 1);
        const gap = listPlan.items.length > 1
          ? Math.min(listPlan.timing.item_gap, Math.max(listPlan.timing.item_enter, (budget - listPlan.timing.item_enter) / (listPlan.items.length - 1)))
          : listPlan.timing.item_gap;
        listPlan.items.forEach((text, index) => add(beat, card, {
          target_kind: "list-item",
          target_index: index,
          selector: `[data-card-line-index="${index}"]`,
          text,
          local_start: cardStart + lead + index * gap,
        }));
        continue;
      }

      if (contrastPlan) {
        const timing = contrastPlan.timing;
        const lead = 0.14;
        const budget = window?.mode === "primary-motion"
          ? Math.max(timing.side_enter * 2, finite(window.end) - finite(window.start) - lead)
          : timing.side_gap + timing.side_enter + timing.divider_enter * 0.45;
        const gap = Math.min(timing.side_gap, Math.max(timing.side_enter, budget - timing.side_enter - timing.divider_enter * 0.45));
        const firstAt = cardStart + lead + timing.divider_enter * 0.45;
        const secondAt = firstAt + gap;
        contrastPlan.sides.forEach((text, index) => add(beat, card, {
          target_kind: "contrast-side",
          target_index: index,
          selector: `[data-card-line-index="${index}"]`,
          text,
          local_start: index === 0 ? firstAt : secondAt,
        }));
        if (contrastPlan.conclusion) add(beat, card, {
          target_kind: "conclusion",
          selector: ".bd-contrast-conclusion",
          text: contrastPlan.conclusion,
          local_start: secondAt + timing.side_enter + 0.08,
        });
        continue;
      }

      if (card.title) add(beat, card, {
        target_kind: "title",
        selector: ".card-title",
        text: card.title,
        local_start: genericTitleAt,
      });
      const lines = Array.isArray(card.lines) ? card.lines : card.text ? [card.text] : [];
      lines.forEach((text, index) => add(beat, card, {
        target_kind: "card-line",
        target_index: index,
        selector: `[data-card-line-index="${index}"]`,
        text,
        local_start: genericTitleAt + 0.08,
      }));
    }
  }
  return audits;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderKeywordContactSheet(audits, canvas = {}) {
  const aspect = Math.max(0.2, finite(canvas.height, 1080) / Math.max(1, finite(canvas.width, 1440)));
  const imageWidth = 292;
  const imageHeight = Math.round(imageWidth * aspect);
  const cards = audits.map((audit, index) => `
      <article>
        <header><strong>${String(index + 1).padStart(2, "0")} · ${escapeHtml(audit.text)}</strong><span>${escapeHtml(audit.beat_id)} · ${escapeHtml(audit.target_kind)} · 口播估时 ${finite(audit.source_time).toFixed(3)}s · 动画 ${finite(audit.absolute_start).toFixed(3)}s</span></header>
        <div class="pair">
          <figure><img src="${audit.pre.data_url}" alt="出现前"><figcaption>前 ${audit.pre_time.toFixed(3)}s</figcaption></figure>
          <figure><img src="${audit.post.data_url}" alt="出现后"><figcaption>后 ${audit.post_time.toFixed(3)}s</figcaption></figure>
        </div>
      </article>`).join("");
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    html, body { margin: 0; background: #171717; color: #f5f5f5; font-family: "Microsoft YaHei", sans-serif; }
    body { width: 1440px; padding: 32px; }
    h1 { margin: 0 0 24px; font-size: 28px; }
    main { display: grid; grid-template-columns: repeat(2, 670px); gap: 20px; }
    article { overflow: hidden; border: 1px solid #424242; border-radius: 10px; background: #242424; }
    header { display: flex; min-height: 60px; padding: 10px 14px; flex-direction: column; gap: 5px; }
    header strong { overflow: hidden; font-size: 16px; text-overflow: ellipsis; white-space: nowrap; }
    header span, figcaption { color: #aaa; font-size: 13px; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: #424242; }
    figure { margin: 0; background: #1d1d1d; }
    img { display: block; width: ${imageWidth}px; height: ${imageHeight}px; margin: 12px auto 0; object-fit: contain; background: #0d0d0d; }
    figcaption { padding: 8px 14px 11px; }
  </style></head><body><h1>关键词同步前后帧</h1><main>${cards}</main></body></html>`;
}
