# 动效库

BeatDirector 的动效库是一个精选的、可复用的支持层动画 Recipe 集合。它借鉴 motion-anything 的 `intent_keywords`、`avoid_when` 和 `restraint` 思路，但不搬运其实现，也不增加 Schema 1.1 字段。

## 调用方式

在 `cards[]` 的现有 `variant` 字段中使用 `motion:<recipe-id>`：

```json
{
  "id": "key-point",
  "type": "principle",
  "variant": "motion:stamp-pop",
  "title": "核心结论",
  "lines": ["先解决真正的问题"]
}
```

代码侧可以使用：

```js
import { applyMotionRecipe, recommendMotionRecipe } from "beat-director";

const recipeId = recommendMotionRecipe(card, beat.director);
const plannedCard = applyMotionRecipe(card, recipeId);
```

显式 Recipe 优先于推荐；如果没有明确动效意图，保留普通 `reveal`，不要为了“丰富”而堆动效。

## 当前精选目录

| Recipe | 适合 | 避免 |
| --- | --- | --- |
| `fade-up` | 普通解释、轻量入场 | 强调结论 |
| `slide-left` / `slide-right` | 有方向的接力、侧栏卡片 | 没有空间方向 |
| `stamp-pop` | 警告、结论、印章式落定 | 低能量说明 |
| `spring-pop` | 活泼概念、轻量 callout | 严肃段落、重复弹性 |
| `typewriter-reveal` | 记录、日志、引用、逐行出现 | 长段落 |
| `marker-sweep` | 单条主张、划重点 | 整张卡都是重点 |
| `cascade-lines` | 步骤、过程、逐项说明 | 集合型列表 |
| `split-lines` | A/B 对比、两侧关系 | 单一信息单元 |
| `focus-pulse` | 问题、注意、局部聚焦 | 装饰性提醒 |
| `quote-breath` | 金句、引用、结尾停顿 | 普通解释句 |
| `flip-in` | 转折、换个角度、翻页感 | 手绘整页风格 |
| `underline-sweep` | 结论落笔、下划线强调 | 已有复杂装饰线 |
| `stack-deal` | 集合卡片、成组信息 | 单个卡片、步骤列表 |
| `word-focus` | 关键词接力、逐项聚焦 | 所有行同等重要 |

## 接入规则

- 每个 Recipe 必须有 `intent_keywords`、`avoid_when`、`restraint`、分能量档 timing 和可测试的编译效果。
- Recipe 只编译到现有 `enter`、`stagger`、transform、opacity 及少量安全的视觉属性；不在 workspace 写一次性 GSAP。
- 单个 Beat 最多一个强强调 Recipe；`max_per_film` 由质量检查发出超量警告。
- 现有 `number-reveal`、`list-sequence`、`contrast-sequence` 和 semantic Recipe 继续优先，它们是结构化信息动画，不被基础动效覆盖。
- 生成 review 时显示 `motion:<recipe-id>`；图片验收和 HyperFrames 验证仍然是必经门禁。

## 选择顺序

```text
语义结构 Recipe
  -> 专用数字/列表/对比/关系动画
  -> 动效库 Recipe
  -> 普通 reveal/fade
```

动效库的目标是减少重复设计，不是让每一张卡都动得显眼。

