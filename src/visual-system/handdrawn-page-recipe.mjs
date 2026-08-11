/**
 * Optional whole-page hand-drawn recipe.
 *
 * This is a visual-system behavior, not Schema state. It keeps the image
 * generator on one coherent canvas and lets existing full-image timing and
 * approval gates remain the source of truth.
 */

export const HANDDRAWN_INTEGRATED_PAGE_RECIPE_ID = "handdrawn-integrated-page";
/**
 * Enclosed composition recipe inspired by sparse hand-drawn story pages.
 *
 * This is intentionally a composition recipe, not a style pack: it can be
 * combined with ink, editorial, cut-paper, or any future visual language.
 */
export const HANDDRAWN_LAYERED_ENCLOSED_RECIPE_ID = "handdrawn-layered-enclosed";

export function isHanddrawnIntegratedPage(system = {}) {
  return system?.asset_generation?.recipe_id === HANDDRAWN_INTEGRATED_PAGE_RECIPE_ID;
}

export function isHanddrawnLayeredEnclosed(system = {}, mode = "enclosed") {
  return mode === "enclosed"
    && system?.asset_generation?.recipe_id === HANDDRAWN_LAYERED_ENCLOSED_RECIPE_ID;
}

/**
 * Keep the scene asset sparse while leaving typography/cards as independent
 * motion-capable layers. The wording is deliberately style-neutral.
 */
export function compileHanddrawnLayeredEnclosedPrompt(system = {}, mode = "enclosed") {
  if (!isHanddrawnLayeredEnclosed(system, mode)) return [];
  const asset = system.asset_generation?.layered_enclosed
    || system.asset_generation?.enclosed
    || {};
  return [
    "留白单动作配方（减法版）：这一镜只表达一个可见动作；先确定一个主视觉锚点，再按文案需要加入少量有职责的对象。不要把所有抽象概念都翻译成同一种门、房间或出口。",
    `构图约束：主体团块约占 ${asset.subject_coverage || "55–72%"}；人物、手、脚和道具必须完整收纳；${asset.negative_space || "主体周围保留大块连续未填白区"}；四边至少保留 8% 安全边。`,
    "道具预算：默认一个主锚点；明确的对比、因果或转化可以使用两件互相作用的对象。每件道具都要有语义职责，并经历引入、动作、转化或退出；禁止把普通道具当长期背景。",
    "统一人设：同一讲述者使用项目级 character id、角色参考表和固定外观锚点；跨镜继承脸型、发型、服装、身材比例、线条和色板，不只依赖‘同一个人’文字描述。",
    "连续性：跨镜默认继承角色身份与论证状态，不继承上一镜环境或道具排列；只有当前动作仍直接作用于同一对象时才 carry/transform。",
    "场景隔离：没有明确授权时不补建筑/容器隐喻；但文案明确点名的物件可以使用一次，并在后续镜头转化或退出。",
    "分层：scene 先成立；props 只承载真实动作或关系；概念、列表、规则、对比和结论交给 cards/caption。",
  ].filter(Boolean);
}

export function compileHanddrawnPagePrompt(system = {}, mode = "full-image") {
  if (mode !== "full-image" || !isHanddrawnIntegratedPage(system)) return [];
  const asset = system.asset_generation?.full_image || {};
  return [
    "整页手绘母图配方：这一镜只生成一张完整、统一、可立即读懂的故事画面；人物、道具、地面线索和背景线索必须像同一位画者在同一张纸上完成，不要生成可拆分的贴纸、孤立 cutout 或拼贴板。",
    `构图约束：${asset.subject_coverage || "主体群占画面约 60–78%"}；${asset.crop || "完整收纳，四边保留安全白边，不使用 cover 裁切"}；只保留当前 Beat 必需的主体和少量环境线索。`,
    "笔触约束：轮廓有轻微手抖、断续和压力变化；明暗与颜色由短促、交叠、方向不完全一致的手绘笔触建立；允许少量露白，不要光滑矢量边、均匀数字填充、空气刷、渐变或真实摄影光影。",
    "画面约束：白纸是构图的一部分，保留大块未填白区；形体完整，手脚、人物、道具和背景结构不得贴边、截断或从画外伸入；不要密集场景、装饰边框、UI、图内文字或水印。",
    "阶段连续性：后续镜头可以参考已批准的角色表和前一镜成片，但只继承身份、笔触、比例、色板和材质，不复制前一镜的动作、构图或道具排列。",
    "最终观感：先看见一个自然成立的手绘故事页，再看见风格细节；不要让画面像多个透明素材在舞台上分段拼接。",
  ].filter(Boolean);
}
