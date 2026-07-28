# 能量系统

BeatDirector 的动画脊柱。语义说**记什么**；能量说**打多狠**以及**停多久**。

上游提炼（只读概念，独立重实现）：

- V1 `energy-to-visual`：六种动能方向。
- [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)：recipe 卡上的 `能量: 高|中|低`、impact + hold 预算、一种技法作 hero 至多一次、全片能量曲线。

不要导入 Remotion demo。将能量映射到 BD motion 阶段 + 卡片/支持层 motion，再用 GSAP 编译。

```text
narration function → energy_direction + energy_band
→ enter / hold / emphasis choices
→ BOX recipe when staged packaging is needed (`references/box-recipes.md`)
```

## 每 Beat 必填决策

写 `motion` 或 cards 之前，先设两者：

| 字段 | 位置 | 取值 |
| --- | --- | --- |
| `director.energy_direction` | 每 beat | `slam` `reveal` `build` `breathe` `flow` `contrast` |
| `director.energy_band` | 每 beat | `high` `medium` `low` |

`motion.intensity`（0–1）是编译器数值幅度。建议：

| Band | 典型 `motion.intensity` | 感受 |
| --- | --- | --- |
| `low` | 0.04–0.10 | 高级平静；位移小；少 overshoot |
| `medium` | 0.10–0.22 | 清晰教学动效；可读 slap |
| `high` | 0.22–0.40 | 冲击、推开、score-slam 重量感 |

**编译路径：** `hydrateBeat` 应用 `motionDefaultsFromEnergy`，使 band/direction 播种 `intensity`、`enter_duration` 与 ease。卡片入场由卡片动效表单独播种（`card_type` × band，`src/motion-system/card-motion-table.mjs`）。显式 `beat.motion.*` / `card.motion.*` 始终覆盖。

Hydrate 通过 `src/motion-system/energy-defaults.mjs` 将 band（及轻度 direction 微调）作为**默认值**应用。显式 `beat.motion.*` 始终优先。多 Beat 板缺少能量会触发质量警告。

同一语义类型可有不同能量。数字可以是 `slam`（「快 100 倍」）或 `flow`（「13 年 → 现在」）。按该行在片中的**任务**判断，而非词性。

## 六个方向

### `slam` — 冲击↓

**身体感受：** 有重量落下。观众一怔或绷紧。

**触发：** 挑战性问题、震撼数字、高潮句、铺垫后的硬转折。

**视觉 / 动效：**

- 一个主导元素；可能时留 ≥40% 空白。
- 快速入场（`power4.out` / 真「下落」用 ease-in，非 ease-out「放置」）。
- **冲击后 hold** ≥0.6s（中等教学卡）；影片高潮/品牌锁定 ≥1.0s（Shotcraft R1 精神）。
- 可选微小 settle（scale 1.08→1.0）。除非 taste 允许俏皮，否则不要 bounce。

**阶段映射：** 短 enter → 长 hold → 可选 emphasis 闪 → 柔和 handoff。

**Shotcraft 表亲（仅概念）：** `slam-entrance-moves`、`cel-flash-stomp`、`drop-blackout-slam`。

### `reveal` — 揭示→

**身体感受：** 答案出现；幕布揭开；满足感。

**触发：** 命名（「它叫 X」）、定义落地、隐喻兑现、首次书名/作者。

**视觉 / 动效：** 较慢 enter（0.5–0.8s），blur/mask/描入，背景更静。有权威感但不 slap。

**阶段映射：** 耐心 enter → 清晰 hold → 命名词轻度 emphasis。

### `build` — 积累↑

**身体感受：** 再来一个，又一个；期待延续。

**触发：** 第一/二/三、步骤、证据堆叠、时间线里程碑。

**视觉 / 动效：** 错开入场；下一项落地时前项软化或压缩（重量转移）。每项入场对齐口播。不要一次 dump 整堆。

**阶段映射：** 单 Beat 内重复 mini enter；每次 mini-hit 下一项前短 hold（≥0.35s）。

**Shotcraft 表亲：** `list-stack-press`（堆叠按压 = 重量）、`domino-cascade`（因果链，≤3 层）。

### `breathe` — 呼吸○

**身体感受：** 消化、等待、柔和过渡。

**触发：** 转场、铺垫句、「现在我们…」、不必记结构的内容。

**视觉 / 动效：** 漂浮/淡入；微场景或 BG 承载生命；少卡或无卡。优先 low band。

**阶段映射：** 柔和 enter → `near_still` hold → 无 emphasis。

### `flow` — 流动~

**身体感受：** 方向与连续，而非孤立击打。

**触发：** 历史、迁移、趋势、因为→所以（路径比 punch 重要）。

**视觉 / 动效：** 滑动、推动、沿时间生长、旧出/新进同向。动画时长跟踪口播；避免瞬时 pop。

**阶段映射：** 连续 hold motion（`slow_pan_*`、轻柔漂移）可主导；enter 次要。

### `contrast` — 对比⇄

**身体感受：** 两个并存想法之间的张力。

**触发：** X 对 Y、不是 X 而是 Y、过去对现在、假对真。

**视觉 / 动效：** 先示 A，hold；再 B（更强 hold）；终态两者仍可读。不要一起 slam。

**阶段映射：** enter A → hold → B 作为 emphasis enter → 双 hold。

## 能量曲线（全片）

提炼自 Shotcraft 分镜实践：

```text
low / medium open → medium 教学与短 high 交替 → punch 间 breathe → 高潮附近峰值 → 收束 settle
```

规则：

- 全片 **high `slam`** 时刻：通常 ≤2–3。三次相同重击会互相抵消。
- 任何 high impact 之后，下一竞争层入场前预算**真静止**。
- 宁慢勿「机关枪」。Shotcraft 历史：反馈几乎总要慢/hold，几乎从不要加速。

项目 taste 拨盘 `visual_system.taste_profile.motion_intensity` 设定 `high` 出现频率的**上限**；不替代每 Beat direction。

## 映射到现有 BD Motion

| Energy | 优先 `motion.enter` | 优先 `motion.hold` | Card motion |
| --- | --- | --- | --- |
| `slam` | `fade_scale` / 坚实 scale settle | `near_still` | 仅 `high` band 用 `slap`（见卡片表） |
| `reveal` | `fade` / 柔和 scale | `near_still` | 整卡 `reveal` |
| `build` | 短 fade | 项间 `near_still` | 整卡 `reveal`（集合）；逐步仅 opt-in `stagger_list` |
| `breathe` | `fade` | `gentle_float` / `near_still` | 常无卡 |
| `flow` | 有则方向 slide | `slow_pan_*` / push | 轻轨道文字 |
| `contrast` | 顺序 reveal | `near_still` | 整卡 `reveal` / 配对行 |

**卡片入场由卡片表选择，不单靠能量：** `card_type` 选动作（「这句在干什么」），`energy_band` 选数字（时长、行节奏、落地 rest）。见 `references/cards.md` 与 `src/motion-system/card-motion-table.mjs`。显式 `card.motion.*` 始终优先。

五阶段仍强制（`enter → hold → emphasis → exit → handoff`）。能量在这些阶段内选**权重与时长**，不是第二套时间轴。

## Agent 清单

1. 为本 beat 命名 `energy_direction` 与 `energy_band`。
2. 确认 direction 匹配该行在片中的功能（非仅关键词）。
3. 排队下一张卡/prop 前，预算冲击后 hold。
4. 检查最近 3–4 beat：避免永远 flat medium，避免 slam 刷屏。
5. 再选卡片类型 / 遮挡 / GSAP 参数。

全片 timing 法则详情：`references/energy-rhythm.md`。
