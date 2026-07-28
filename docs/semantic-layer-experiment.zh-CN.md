# 语义分层导演模型：实验设计与回退记录

> 状态：研究归档，不属于 BeatDirector 当前正式工作流。  
> 实验项目：`workspaces/semantic-layer-validation`  
> 已批准 Storyboard：`b6c5f75f14e3`  
> 实验日期：2026-07-28  
> 残留清理：2026-07-28 — 正式 Skill / Schema / quality / 测试已撤回该实验字段；仓库仅保留本归档与实验工作区。

## 1. 研究动机

原有 enclosed 模式解决的是外层表现：

```text
背景纸面 + 微场景 + 可选道具/符号 + 可选文字卡 + 动效
```

但它没有强制回答一镜为什么成立、画面中发生了什么变化，以及跨镜头如何延续。因此实验增加了一个高于素材层的语义论证：

```text
口播含义
  → 观众认知任务
  → 可见动作与状态变化
  → 语义职责
  → 素材实现
  → 动画与交接
```

核心假设是：先决定画面必须传达的职责，再决定这些职责由一张完整微场景还是多个可动画素材承担。

## 2. 实验数据模型

项目级开关：

```json
{
  "directing_plan": {
    "visual_argument": {
      "enabled": true,
      "require_explicit": true,
      "require_continuity": true,
      "min_detached_width_ratio": 0.28
    }
  }
}
```

逐 Beat 语义论证：

```json
{
  "visual_logic": {
    "cognitive_job": "process",
    "scene_family_id": "example-family",
    "visual_anchor": "主要视觉主体",
    "visible_verb": "可见动作",
    "state_before": "变化前状态",
    "state_after": "变化后状态",
    "continuity_token": {
      "incoming": null,
      "outgoing": {
        "kind": "direction",
        "value": "跨镜连续对象"
      },
      "handoff": "carry"
    },
    "layer_plan": {
      "context": "语境职责",
      "anchor": "锚点职责",
      "operator": "执行变化的职责",
      "consequence": "可见结果职责",
      "annotation": "需要记忆的文字职责"
    },
    "realization": {
      "mode": "integrated_scene",
      "detached_role": null,
      "rationale": "选择这种素材实现方式的理由"
    },
    "annotation_policy": "none"
  }
}
```

### 2.1 认知任务

实验支持：

- `introduce`
- `define`
- `compare`
- `cause`
- `process`
- `transform`
- `reveal`
- `evidence`
- `conclude`
- `question`
- `reflect`

### 2.2 连续性令牌

跨镜头可传递：

- `subject`
- `operator`
- `result`
- `direction`
- `position`
- `shape`
- `color`
- `scale`
- `sound`

交接方式：

- `none`
- `carry`
- `match`
- `transform`
- `resolve`

### 2.3 语义职责

`layer_plan` 中的五项是概念职责，不等于五张素材：

| 职责 | 含义 |
| --- | --- |
| context | 让动作成立的语境 |
| anchor | 观众首先识别的主体 |
| operator | 执行变化的对象或力量 |
| consequence | 动作造成的可见结果 |
| annotation | 需要文字记忆的定义、对照或结论 |

### 2.4 两种素材实现

`integrated_scene`

- 默认方式。
- context、anchor、operator、consequence 合入一张完整微场景。
- 支持层仍然可选，但不承担缺失的主叙事。

`scene_then_overlay`

- 先建立一张能够独立成立的完整微场景。
- 只允许一个确实需要独立时间或运动的职责拆成外部道具。
- `detached_role` 与该道具的 `semantic_role` 对应。
- 实验门禁要求它显式定位、延迟出现，并至少占画布宽度的 28%。

## 3. 实验接入范围

本模型曾接入以下环节：

- Schema 与字段校验。
- Storyboard hydration 默认值。
- 中文审核中的“高层视觉论证”段落。
- 绘图提示词中的认知任务、状态变化、语义职责和素材实现。
- 质量检查中的状态链、连续性令牌、拆层数量、尺寸和入场时机。
- HyperFrames 道具层的 `semantic_role` 属性。
- 最终视觉检查中的语义道具最小尺寸。

## 4. 实验希望解决的问题

- 避免一段口播只变成若干名词图标。
- 避免每个字段机械生成一张 PNG。
- 让动作前后存在可验证的状态变化。
- 让跨镜头连续对象有明确交接。
- 让“完整微场景先成立，辅助结果后出现”成为可执行规则。
- 防止很小的语义贴纸散落在大画布上。

## 5. 实验中有效的部分

- “语义职责不等于素材数量”这一原则有效。
- `integrated_scene` 强调完整微场景，能够约束散装图标倾向。
- 状态前后和连续性令牌有助于检查叙事是否只是静态摆放。
- 把拆层理由写入中文审核，有利于发现无意义的机械分层。
- 大型结果层的尺寸门禁确实发现了渲染器把 520px 道具错误限制为 360px 的问题。

## 6. 实验失败现象

正式测试成片暴露了三个主要问题：

1. Beat 001 主体明显偏上。
2. Beat 005 主体明显偏向一侧，但空白没有文字、动作或视线承接。
3. Beat 004 的绳索在最终视频画布中延伸出画，形成突兀的边界线。

此外，拆出的结果层虽然尺寸增大，但整体观感仍容易变成“完整场景 + 一块独立贴片”，没有自然融入同一个舞台。

## 7. 为什么技术检测仍然通过

### 7.1 检测验证了声明，而不是审美

Storyboard 声明了偏上、偏右的 `balance` 和 `layout`。检测器只判断实际位置是否接近声明位置，因此把“正确执行了不合理偏位”视为通过。

### 7.2 素材边界不等于最终画布边界

Beat 004 的源 PNG 四周存在透明边距，素材 alpha 检查通过。但素材被放大并偏移到最终舞台后，绳索仍然可以撞到视频边缘。原门禁没有对最终合成帧执行像素级触边检查。

### 7.3 矩形碰撞不能识别光学问题

DOM 包围盒可以检查遮挡、越界和尺寸，却无法理解：

- 绳索、道路、桌沿等线性元素的端点；
- 主体朝向、视线和动作方向；
- 留白是否有叙事消费者；
- 画面的光学重量是否稳定；
- 一条硬边是否像素材矩形边界。

## 8. 与桥接模式的关系

本次失败不能直接证明 Shot Bridge 的抽象维度错误。

Shot Bridge 的正式定义已经规定：

> `scene.composition.balance` 表示素材内部的视觉质量分布，不是无条件移动整张素材的最终舞台坐标。

但 HyperFrames 适配器曾把 `composition.balance` 再次换算为舞台 `left/top`。这造成双重偏移：

```text
生图内部已经按 balance 偏置
  + 渲染器再次按同一 balance 偏移整张素材
  = 最终画面过度偏位
```

因此桥接模式继续保留为：

```text
visual_job
  → 抽象 composition grammar
  → 生图内部构图与重复度控制
```

它不再直接拥有最终舞台坐标。最终舞台由：

- 默认光学居中；
- 卡片舞台拓扑；
- 明确的遮挡策略；
- 经审核的动作交接；
- 显式 `layout` 决定。

代码强制（2026-07-28）：`src/core/stage-placement.mjs`；卡片默认轨不再读 `balance`；
`layout_stage_bias_without_consumer` 质量警告；适配器只读 `beat.layout`。

## 9. 回退决定

当前正式流程回到：

```text
完整微场景优先
  → 可选道具/符号
  → 必要文字卡
  → 动画与转场
```

以下能力从正式默认流程撤回：

- `directing_plan.visual_argument`
- `visual_logic`
- `layer_plan`
- `realization`
- `detached_role`
- `semantic_role` 强绑定
- `scene_then_overlay` 专用门禁
- 语义道具 28% 最小宽度规则

实验项目和本文件继续保留，供后续研究，不作为新项目默认模板。

### 9.1 正式面残留清理（2026-07-28）

已从正式路径撤回并加上防回流：

- `SKILL.md` / `references/schema.md` / `references/director-system.md` 标明非默认。
- `analyzeStoryboardQuality` 对 `visual_argument` / `visual_logic` / `prop.semantic_role` 发出 warning。
- 单元测试不再覆盖语义论证门禁；保留「道具不得输出 `data-semantic-role`」回归断言。
- CSS 不再包含 `.prop-layer[data-semantic-role]` 特例。
- `workspaces/semantic-layer-validation` 可继续带实验字段，但质量检查会提示归档警告。

## 10. 如果未来重新启用

重新进入正式流程前，至少需要补齐：

1. 最终合成帧的像素级边界检查。
2. 线性元素端点与画布边界的距离检测。
3. 无卡片、无文字、无动作消费者时的光学居中门禁。
4. 留白必须声明消费者：文字、动作、视线、入场对象或跨镜交接。
5. 内部构图与舞台位置分离，禁止同一 balance 被执行两次。
6. 使用真实剪纸素材进行一段完整视频的前向验证，而不是只依赖灰盒或包围盒。
7. 中文审核必须展示最终舞台预览，而不只展示抽象参数。

