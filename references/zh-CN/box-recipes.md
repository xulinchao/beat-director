# BOX Recipes

BOX recipe 是 BeatDirector 的**包装容器分镜 recipe 卡**。

BOX 是用冲击呈现想法的动画容器：文字、图像、数字或简单曲线。更接近游戏 UI「BOX」或 Shotcraft lens recipe，而非静态标签。

```text
energy_direction + energy_band  →  pick recipe
theme overlay / component_skin  →  how the box looks
recipe                          →  how the box hits, holds, and queues
```

仅上游提炼：[video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) recipe 卡形状（意图、能量、时长、陷阱）。在 BD schema + GSAP 实现。不要 vendor Remotion demo。

## 是什么 / 不是什么

| 层 | 职责 | 示例 |
| --- | --- | --- |
| `cards[]` type | 记住什么结构 | `concept`, `list`, `contrast` |
| Theme skin | 材质 / 透明度 / 角 | `cut-label`, `paper-slip` |
| BOX recipe | 动能包装模式 | `slam-stack` |

- 当 beat 需要**分阶段冲击**（念头 → 欲望 → 本能），而非一张过载 list dump 时，优先 BOX recipe。
- 单张耐久板面书写足够时继续用普通 `cards[]`。
- 透明度/实心遵循主题可读性。Recipe 不禁止半透明皮肤。

今日状态：**创作契约 + 注册表 timing**（`src/motion-system/box-recipes.mjs`）。完整 `boxes[]` → GSAP 编译器另议。此前将 recipe 展开为符合 timing 表的普通 `cards[]` + motion。纳入规则：`references/recipe-intake.md`。

## 决策顺序

1. 设 `director.energy_direction` 与 `director.energy_band`（`references/energy-system.md`）。
2. 问：此 beat 需要容器表演，还是单卡？
3. 若是，从目录选 `recipe`。
4. 填 `items`（≤5；优先 3）。每项对齐口播时间。
5. 皮肤交给已解析主题。不要 per recipe 发明第二套视觉系统。

## Schema 字段（草案）

每 beat 可选数组。与 `cards[]` 并行；使用时可替代逐步卡片计划。

```json
{
  "boxes": [
    {
      "id": "box_desire_stack",
      "recipe": "slam-stack",
      "payload": "text",
      "anchor": "center",
      "x": 0,
      "y": 0,
      "width": 420,
      "occlusion_strategy": "shift_scene",
      "items": [
        {
          "id": "item_1",
          "kind": "text",
          "title": "念头",
          "lines": ["一个闪过的想法"],
          "at": 0.4
        },
        {
          "id": "item_2",
          "kind": "text",
          "title": "欲望",
          "lines": ["想抓住它"],
          "at": 1.6
        },
        {
          "id": "item_3",
          "kind": "text",
          "title": "本能",
          "lines": ["身体先动了"],
          "at": 2.8
        }
      ],
      "recipe_params": {
        "hold_after_hit": 0.55,
        "enter_duration": 0.28,
        "settle": true
      }
    }
  ]
}
```

### 字段说明

| 字段 | 必填 | 含义 |
| --- | --- | --- |
| `id` | yes | HTML / 时间轴稳定 id |
| `recipe` | yes | 目录键，如 `slam-stack` |
| `payload` | yes | 主载荷：`text` \| `image` \| `number` \| `curve` |
| `items` | yes | 有序载荷；每项落地一次 |
| `items[].kind` | yes | 与 `payload` 同枚举，或 recipe 允许时混合 |
| `items[].at` | yes | 自 beat 起点秒数，该项击打时刻 |
| `items[].title` / `lines` | for text | 可见文案；无英文元标签 |
| `items[].image_file` | for image | 项目相对资产 |
| `items[].value` | for number | 显示数字 / 单位稍后拆分 |
| `anchor` / `x` / `y` / `width` | no | 舞台放置；默认居中教学盒 |
| `occlusion_strategy` | no | 与 cards 同词汇 |
| `recipe_params` | no | 仅在 recipe 允许旋钮内覆盖 |

验证方向（接入后）：

- `recipe` 须为已知目录 id。
- 项数与 `at` 间距须满足 recipe 最小 hold。
- `director.energy_direction` / `energy_band` 应与 recipe 能量门禁兼容。

## Recipe 卡格式

本文件每个 recipe 同形（Shotcraft 启发，BD 自有）：

```text
id / one-liner
when to use
energy gate (direction + band)
duration budget
item rules
timing table (GSAP-facing)
pitfalls
fallback expansion (until compiler exists)
```

---

## 目录

### `slam-stack`

**一句话：** 同级想法逐一 slam；每次击打 hold；前项软化让新项拥有舞台。

**何时用：**

- 口播列举 2–5 个须按序理解的同级概念（念头 / 欲望 / 本能）。
- 能量是冲击或分阶段 build，非平静 quote reveal。
- 单张 `list` 卡会像 dump；拆 beat 会打断口播链。

**能量门禁：**

| 兼容 | 优先 |
| --- | --- |
| `energy_direction`：`slam` 或 `build` | punchy 教学用 `slam`；积累比震惊重要时用 `build` |
| `energy_band`：`medium` 或 `high` | 仅影片峰值用 `high`；否则 `medium` |

不要用于 `breathe` 桥梁或长 `quote` 阅读。

**时长预算（单 beat 内）：**

| 阶段 | 典型 |
| --- | --- |
| 每项 enter | 0.22–0.32s（`power4.out` 或坚实 scale settle） |
| 每次击打后 hold | 下一项开始前 ≥0.45s medium / ≥0.60s high |
| 软化前项 | 0.20–0.30s 与下一 enter 重叠（opacity/scale down，非 exit-off） |
| 最终 hold | 最后一项落地后 ≥0.70s |
| 3 项总计 | 常占 beat 3.0–5.0s；不要压到 <2.2s |

**项规则：**

- 优先 **3** 项；允许 2 或 5；尽量避免 4（奇数规则）。
- 每项一个记忆单元：短标题 + ≤2 行。
- 默认 payload `text`。`number` 可作标题级数字。`image` 仅当图是概念标记，非第二场景。
- 保持一个共享舞台槽（通常 center 或右轨）。不要把每项 teleport 到新角。

**Timing 表（编译器目标）：**

| 步骤 | 动作 |
| --- | --- |
| `at[i]` | 项 `i` 以 slap/scale 入场（约 1.12 → 1.0） |
| `at[i] + enter` | 可选 1–2 帧 settle |
| 直到 `at[i+1] - 0.05` | 真可读 hold；无竞争 prop 入场 |
| 近 `at[i+1]` | 项 `i` deemphasize（如 opacity → 0.35–0.55，scale → 0.92）同时 `i+1` slam |
| 最后一项后 | Hold；仅随 beat handoff 退出 |

在 beat 级映射五阶段：重复 mini-enter 活在 `hold` / `emphasis` 内；beat `enter` 仍先建立微场景。

**陷阱：**

- 机关枪：hold 未完下一项已开始 → 教学变噪声。
- 所有项同全重量可见 → 重量预算破（见 `energy-rhythm.md`）。
- 短片两次 `slam-stack` 作 hero → 第二击更弱；第二次降为安静 list。
- 静态 `layout.x` 偏置「腾位」→ 用 `occlusion_strategy` motion。
- 项上英文元标签（`01 / instinct`）→ 可见面禁止。

**回退展开（BOX 编译器存在前）：**

发出 N 张 mini `cards[]`（通常 `concept`），同锚点，错开 `start` = 各 `items[].at`，`motion.enter = slap`，场景 `occlusion_strategy` 对组设一次。文案与 hold timing 与本 recipe 一致。

**Shotcraft 表亲（仅概念）：** `slam-entrance-moves`、`list-stack-press`（落地重量）、蒙太奇「punch 后 hold」。非 1:1 移植。

---

## 选 Recipe

| Beat 需求 | 从哪开始 |
| --- | --- |
| 同级术语按序 slam | `slam-stack` |
| 单个命名想法，一击 | 普通 `cards[]` + `slap`（尚无 BOX） |
| 平静定义 / 引用 | 普通 `cards[]` + `reveal` |
| X 与 Y 共存 | 普通 `contrast` 卡计划（未来：`versus-hold` recipe） |

发明一次性时间轴代码前先向本目录加 recipe。新 recipe 需要：能量门禁、hold 预算、陷阱与回退展开。

## 相关

- `references/energy-system.md` — recipe 选择前的 direction + band
- `references/energy-rhythm.md` — 消化窗口与重量预算
- `references/cards.md` — 结构类型与皮肤
- `references/motion-system.md` — 五阶段编译器契约
- `docs/upstreams/video-shotcraft.zh-CN.md` — 上游边界
