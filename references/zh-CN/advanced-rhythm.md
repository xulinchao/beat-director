# 高级节奏

基础能量决策在 `references/energy-system.md`。  
这些规则区分「技术上在动」与「像人剪的」。

提炼自 V1 `advanced-rhythm` 与 video-shotcraft hold/能量预算实践。重实现为 BeatDirector 审核语言 — 非 Remotion 或 V1 HTML 工作流。

## A. 预期语法

### 1. 铺垫，再打破

两次相似柔和入场后，第三次可 slam。几次 slap 后，一次硬静止读作峰值。

经验：每 4–5 beat 有意改变一次入场族或 energy band。

### 2. 奇数更好落地

同级项优先 3 或 5，而非 4。若源有四项，跨 beat 拆成 `1+3` 或 `3+1`，而非平坦四堆。

### 3. 视觉重量守恒

每个屏上元素有重量。重元素入场时，另一须变轻（fade、缩小、移开、离开）。

近似重量：

| 元素 | 重量 |
| --- | --- |
| 大字 / high-band slam 卡 | heavy |
| 高饱和点缀 | heavy |
| 静息微场景 | medium |
| 小 prop / 安静标签 | light |
| 空舞台 / 纸 BG | light |

同一时刻：≤ 2 个 heavy。hook 与高潮可降至 **1**。

## B. 时间预算

### 4. 认知消化窗口

信息密度上升后给静止。密度 ↑ → 消化 ↑。

| 变化 | 冲击后建议静止 |
| --- | --- |
| 新概念 | 0.5–1.0s |
| 数字 / KPI | 1.0–1.5s |
| 逻辑转折 | 1.5–2.0s |
| 情绪 punch | 2.0–3.0s |

因此硬教学时刻要静，软桥梁应继续流动。

### 5. 时长对比

相邻 beat 时长近乎相等会显得机械。

偏好有意 spread（示例带，非硬法）：

- Punch / hook：约 2–4s
- 常规：约 4–7s
- 消化 / 引用：口播支持时约 8–14s

邻居间 aim 明显时长对比（音频允许时 ≥ ~30%）。质量已在三邻居近乎相同时警告。

### 6. 密度守恒

眼不能永远紧张。全片张弛交替：

```text
hook high → setup mid/low → turn high → proof mid with breathe → climax rare high + long hold → close mid/low
```

### 7. 黄金停顿槽

短片中，真长停顿（>2s 几乎无视觉变化）稀少且昂贵。优先用于：

1. hook 刚落地后
2. 高潮句刚后
3. 收束 call / 余味刚前

其余地方避免 >~1.5s 死冻，除非 `energy.direction` 明确为 `breathe` 且口播无新结构。

### 8. Hold/rest 帧预算（Shotcraft 偏置）

规划 motion 时**先预留 rest**：

- high-band impact 后：hold 来自 `energy.hold_after_s`（常 ≥ 0.7–1.0s）
- 一批支持层 motion 后：≥ 0.5s 真 rest
- 开场 hero 动作：教学层堆叠前给主场景存在时间

偏置：太快总要返工；太慢几乎从不。

## C. 运动连续

### 9. 方向惯性

若上一层从左侧入场，下一竞争入场不应突然从右侧来，除非有居中过渡 beat。

要改变方向：插入中心 scale/fade 桥梁。

### 10. 快入慢出

自然运动不对称：

- Enter：`power3.out` / `power4.out`
- Exit：`.in` 族

不要用利落 `.out` 退出显得被切断。

### 11. 同屏槽不能连续打两次

不要连续两次在同一锚点口袋放重卡到达。交替 center / 轨道 / yield，或改遮挡策略让眼清掉上次阅读。

## D. 叙事经济

### 12. 不是每行都值得视觉事件

外部字幕承载逐字口播。HyperFrames 承载感受与耐久结构。

桥梁用 `breathe` 或仅微场景，让高潮 beat 保留能量预算。

### 13. 书挡收束

结尾附近复用早期视觉 token（数字、问题形状、色温）。收束是能量动作，非装饰。

## 排障

| 问题 | 查规则 |
| --- | --- |
| 感觉平 | 1, 5, 6, energy curve |
| 观众跟不上 | 4, 8, 9, build hold-per-item |
| Motion 感觉不对 | 3, 10, 11 |
| 结构糊 | 2, 12, 13 |
| 机关枪卡片 | energy `build`/`slam` + rule 8 |

## 相关

- `references/energy-system.md` — direction / band / hold_after
- `references/rhythm.md` — 从 SRT 分组 Beat
- `references/motion-system.md` — 五阶段 GSAP 契约
- `src/core/storyboard-quality.mjs` — 自动时长 / motion 重复警告
