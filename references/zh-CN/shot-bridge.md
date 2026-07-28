# Shot Bridge

Shot Bridge 是**薄**适配层：将观众意图与资产内空间构图分离，核心词汇不编码主体、道具、地点、主题或参考图母题。

它**不**拥有：`unit_plan`（多少图像单元）、跨 Beat 连续性、
最终舞台 `layout`、cards/props 或风格。这些在
`references/director-system.md` 与 Schema 1.1 其余部分。

```text
content payload ───────────────────────────────┐
                                               ↓ bind
visual job → perceptual requirements → composition grammar → prompt
                                               ↑
                          mode and quality constraints
```

桥接两侧独立：

- `director.visual_job`：观众理解操作。
- `scene.composition`：渲染器中立的空间参数集。

内容留在口播、intent、`metaphor_brief`、`visual_event`、
`shot_spec` 与 scene description。风格留在 `visual_system`。动效留在 motion system。单元数量与连续性留在 director 字段。

## 项目启用

```json
{
  "directing_plan": {
    "shot_bridge": {
      "enabled": true,
      "require_explicit": true,
      "max_signature_share": 0.4,
      "max_consecutive_signature": 2,
      "max_dimension_share": 0.75,
      "max_centered_share": 0.4,
      "max_centered_run": 2,
      "max_center_emblem_share": 0.2,
      "max_center_emblem_run": 1,
      "max_emblem_like_share": 0.4,
      "max_emblem_like_run": 2
    }
  }
}
```

旧版 Schema 1.1 项目可省略 `shot_bridge`。需要显式决策时，每个非 board Beat 须同时具备 `director.visual_job` 与 `scene.composition`。

## Visual Jobs

Visual job 是感知动词，不是镜头模板：

`introduce`、`reveal`、`compare`、`conflict`、`classify`、`process`、
`transform`、`accumulate`、`cause_effect`、`inspect`、`question`、`resolve`、
`reflect`、`conclude`。

每个 job 解析为抽象构图维度上的偏好值。
这些偏好指导推荐并产生警告；从不注入题材内容。

## 原子构图语法

### 感知质量（Perceptual mass）

- `mass_count`：`single` | `dual` | `multiple`
- `hierarchy`：`single-dominant` | `primary-secondary` | `balanced` |
  `progressive` | `distributed`

感知质量是可读视觉单元，不是物体计数。

### 空间组织

- `spatial_relation`：`clustered` | `separated` | `overlapped` | `enclosing` |
  `nested` | `sequential`
- `flow.axis`：`none` | `horizontal` | `vertical` | `diagonal` | `radial` |
  `depth`
- `flow.polarity`：`none` | `unidirectional` | `bidirectional` | `convergent` |
  `divergent` | `cyclic`
- `flow.strength`：`0` 到 `1` 的数值

当 `flow.axis` 为 `none` 时，`flow.polarity` 与 `flow.strength` 须为
`none` 与 `0`。已声明方向时不得使用 `polarity: "none"`。

### Balance、深度与密度

- `balance.x`：`-1` 到 `1`
- `balance.y`：`-1` 到 `1`
- `depth`：`flat` | `layered` | `deep`
- `density`：`0` 到 `1` 的数值
- `negative_space.region`：`none` | `left` | `right` | `top` | `bottom` |
  `center` | `between` | `around`
- `negative_space.ratio`：`0` 到 `0.8` 的数值

`balance` 是资产画布上完整主体的 alpha 加权视觉中心。单侧 `negative_space.region` 是画布级空白，不是主体内洞。因此声明的 balance 与画布级 negative space 不能占同侧。若意图空洞在主体内部，使用 `nested`、`enclosing` 或其他空间关系。

资产 balance 是内部构图决策，不是无条件指令要求完整资产在最终视频舞台上偏移。HyperFrames 适配器测量已接受 PNG 的 alpha 质心与不透明包围盒，再将可见主体置于 Beat 的舞台锚点。已编写的 `layout.x` / `layout.y`、卡片遮挡策略、props 或声明的 handoff 可在另一视觉消费者实际使用该空间时移动完整主体。无此类消费者时，透明 padding 不得让可见主体悬在空舞台上方或侧面。

职责划分（强制执行）：

| 层 | 拥有 | 不得拥有 |
| --- | --- | --- |
| `scene.composition.balance` | 资产/prompt 内 alpha 加权质量 | 最终舞台 `left/top`、卡片默认轨道 |
| `beat.layout` | 舞台静息姿态（`x/y/anchor/scale`） | 资产内质量 |
| Occlusion / props | 临时清场与支持拓扑 | 永久装饰性悬挂 |

默认卡片轨道为 `right`，除非作者设置 `card.anchor`。不要从 `composition.balance` 推断卡片侧。优先用 `shift_scene` / `split_stage` / `deemphasize_scene` 清侧卡片，同时 layout 静息姿态保持 `x:0,y:0` 附近。

### 边界与裁切

- `boundary.behavior`：`closed` | `authored-termination` | `dissipative` |
  `frame-continuous`
- `boundary.termination_owner`：仅 `authored-termination` 必填
- `crop`：`whole` | `intentional-partial` | `frame-fill`

边界行为描述可见几何如何结束：

- `closed`：作者轮廓在资产内完成。
- `authored-termination`：硬终止有声明的语义所有者。
- `dissipative`：连续性在到达资产边界前减弱。
- `frame-continuous`：图像与批准视频帧共享同一边界。

enclosed 资产需要 `crop: "whole"`，不能使用
`frame-continuous`。full-image 场景不能使用 enclosed 的 `whole` 策略。

## Beat 结构

```json
{
  "director": {
    "visual_job": "compare"
  },
  "scene": {
    "composition": {
      "mass_count": "dual",
      "hierarchy": "balanced",
      "spatial_relation": "separated",
      "flow": {
        "axis": "horizontal",
        "polarity": "bidirectional",
        "strength": 0.75
      },
      "balance": {
        "x": 0,
        "y": 0
      },
      "depth": "flat",
      "negative_space": {
        "region": "between",
        "ratio": 0.25
      },
      "density": 0.5,
      "boundary": {
        "behavior": "closed"
      },
      "crop": "whole",
      "rationale": "Why these parameters serve the perceptual job."
    }
  }
}
```

此例仅含构图语法。实际题材在 prompt 绑定阶段来自 Beat 内容载荷。

## 推荐

`recommendCompositionPlans()` 从 visual-job 配置生成确定性参数组合。
它评分感知契合度并惩罚已用构图签名。

推荐是候选，不是批准。它从不编辑 `beats.json`。

canonical 签名在测量重复前对连续值分桶：

```text
mass | hierarchy | relation | flow | balance | depth |
negative-space | density | boundary | crop
```

全片质量检查覆盖：

- 主导精确签名占比；
- 连续相同签名；
- 单维度长期停滞。

## 序列规划

`planStoryboardCompositions()` 用确定性 beam search 一起规划非 board Beat。它不修改 storyboard。

序列分数组合：

- visual-job 契合；
- 相邻构图距离；
- 转场距离目标；
- 卡片侧清场；
- 重复签名惩罚；
- 连续居中 balance 惩罚；
- 连续中心徽章风险惩罚。

`compositionDistance()` 测量每个原子维度的归一化差异。接近零表示空间语法视觉相似；更大值表示更强结构变化。

`centerEmblemRisk()` 组合居中 balance、质量结构、hierarchy、
relation、flow、negative space、depth 与 boundary behavior。单独居中不是失败。仅当多个徽章式信号重合时风险上升。它还单独报告 `emblem_like`，因为把封闭贴纸移离中心并不能阻止其像徽章。

`analyzeCompositionSequence()` 报告：

- 居中占比与最长居中连续段；
- 高中心徽章风险占比与连续段；
- 徽章式结构占比与连续段（含离中心贴纸）；
- 主导签名占比；
- 平均与最小相邻距离；
- 各主要维度的主导占比。

`selectDiverseCompositionSamples()` 在构图距离上做最远点采样。从实际序列选小验证集，而非固定镜头原型。

生成的 enclosed PNG 用 alpha 加权质心、不透明包围盒、边缘留白与单侧画布空间回查声明计划。此检查不能推断叙事意义，但能抓住 prompt 说左/右而生成主体仍回中心的常见失败。

## Core 与 Recipe

人类友好名称可将多个维度打包为可选 recipe。
recipe 不是 Schema 枚举，不得作为带主体的 prompt 契约出现。

```text
core grammar: stable, abstract, renderer-neutral
recipe: optional named parameter bundle
fixture: concrete test or reference annotation
scene payload: actual Beat content
```

添加 recipe 从不添加新 core 维度。仅当维度可独立观察、可独立变化且无法用现有参数表示时才添加。

## 参考隔离

参考图仅可用于：

- 标注空间参数；
- 测试边界验收；
- 比较构图签名；
- 验证 prompt 与渲染回归。

参考主体、道具、地点与风格母题不得成为 core 枚举值、推荐先验或通用 prompt 名词。

## Prompt 契约

bridge 编译器发出操作性几何：

- 感知质量数量与 hierarchy；
- 空间关系；
- flow 轴、极性与强度；
- balance、depth、density 与 negative space；
- boundary 与 crop 行为。

它不发出实现示例。scene payload 稍后由 prompt builder 追加。

## 扩展测试

添加 core 值前须验证：

1. 描述几何或注意力，而非题材。
2. 独立于主题、镜头与 motion。
3. 无关内容的两 Beat 可使用同一值。
4. 改变它产生可观察的构图差异。
5. 现有值无法表达同一决策。

任一条件失败则保留在 recipe、fixture 或 scene payload，而非 core bridge。
