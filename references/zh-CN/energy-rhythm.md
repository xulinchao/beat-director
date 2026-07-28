# 能量节奏

建立在 `references/energy-system.md` 之上的全片 timing 法则。

这些规则区分「可读」与「抓人」。与卡片皮肤透明度、主题材质无关。

上游提炼：V1 `advanced-rhythm.md` + Shotcraft 美学节奏（锁定后 hold、非线性速度、宁慢、一种 hero 技法）。

## 1. 预期 → 打破 → 兑现

两次相似入场后，观众预期第三次。每 4–5 个 micro-move 打破一次模式（不同 ease、用静止代替 slap，或通过中心改变方向）。

## 2. 奇数计数

同级项优先 3 或 5，而非 4 或 6。若原文天然四项，排成 `1+3` 或 `3+1`。

## 3. 视觉重量预算

任意共享帧：至多**两个**重元素（大字、高饱和、slam 卡）。hook / 高潮可用**一个**超重元素。加重须调暗、缩小或移开其他元素（`deemphasize_scene`、`shift_scene`）。

## 4. 认知消化窗口

信息密度上升后，冻结竞争动效：

| 事件 | 最少静止 / 柔和 hold |
| --- | --- |
| 新概念命名 | 0.5–1.0s |
| 数字 / KPI | 1.0–1.5s |
| 逻辑转折 | 1.5–2.0s |
| 情绪 slam / 高潮句 | 2.0–3.0s |

简单桥梁（`breathe`）**不需要**长冻结；保持环境生命（`near_still` / gentle float）。

Shotcraft 对齐：品牌/锁定 hold ≥1s；批量 motion 最后一项落地后 rest ≥0.5s；重 slam hold 常为正常教学 hold 的约 2 倍。

## 5. 时长对比

相邻 beat 不应感觉一样长。可能时 aim ≥30% 时长差（如 3s 然后 5s，而非 4s 然后 5s）。短 punch 与可消化 medium 交替。

## 6. 密度守恒

全片张弛交替：

```text
hook high → setup medium → turn high → proof medium → climax high-but-sparse → close medium/low
```

眼睛不能一直最大张力。高潮常为**低视觉杂乱 + 高 energy_band**，而非更多物体。

## 7. 黄金静帧

真静止（>2s 几乎无视觉变化）至多保留三处：

1. hook 落地后。
2. 高潮句后。
3. 收束 ask / CTA 前。

其余地方避免 >~1.5s 死冻，除非 `breathe` 有意且环境 motion 仍在。

## 8. 运动方向连续

眼有惯性。若上次入场来自左侧，下次应来自左侧或从中心生长。要反向须插入中心 scale 桥梁。

## 9. 快入慢出

自然运动不对称：

- Enter：`power3.out` / `power4.out`（真 slam 下落可用 ease-in）。
- Exit：`.in` 族；避免利落 `.out` 退出显得被切断。

## 10. 同槽冷却

不要连续两次在完全相同屏幕槽位放竞争文字。交替 center / 左轨 / 右轨 / 上呼出，让工作记忆清空。

## 11. 信息分层

不是每句都值得结构卡。字幕承载词句；HyperFrames 承载场景与耐久包装。过渡句用 `breathe`，让高潮 beat 保留能量预算。

## 12. 每段影片一种 Hero 技法

提炼自 Shotcraft P4：签名动作（stack-press、透视 slam、黑场 burst）每片（或每大 act）**至多一次**作 hero。重复同一高技法会让每次击打更轻。

## 13. 宁慢勿快

不确定时降一档 energy band 或加 0.3–0.5s hold。初剪几乎总是太快。

## 快速诊断

| 问题 | 查规则 |
| --- | --- |
| 平 / 无聊 | 1, 5, 6, 12 |
| 跟不上 | 4, 8, 10, 11 |
| 廉价 / PPT 感 | 3, 9, 非线性 easing、机关枪 stagger |
| 击打不落地 | 4, 7, `slam` 后缺 hold |
| 结构糊 | 2, 11, 12 |
