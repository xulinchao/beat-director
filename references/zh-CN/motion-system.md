# 动效系统

先选动能意图：`references/energy-system.md`（`energy_direction` + `energy_band`）。全片 timing：`references/energy-rhythm.md`。

再用五个阶段表达每个主动画：

```text
enter -> hold -> emphasis -> exit -> handoff
```

能量选择各阶段**多狠、多久**。阶段仍是编译器契约。

## 阶段角色

- `enter`：建立主视觉。
- `hold`：保持可读生命，不抢注意力。
- `emphasis`：突出一个计划时刻。
- `exit`：仅最终 Beat，除非明确要求。
- `handoff`：下一转场拥有离场 Scene。

## Timing

- 首次入场略偏移，而非所有 motion 恰好在零秒开始。
- 退出短于入场。
- UI stagger 序列保持在 500ms 内。
- 按叙事重量变化时长与 easing。
- 项目限制在两到三种转场族。

## Easing

- 入场：`power3.out`、`power4.out` 或平静 `sine.out`。
- 退出：`.in`。
- 状态间移动：`.inOut`。
- 仅机械或时间理由充分时用 linear。
- 除非批准风格明确俏皮，否则不用 bounce、elastic 或强 overshoot。

## HyperFrames 契约

- 同步构建一条暂停时间轴。
- 注册 `window.__timelines["main"]`。
- 用 `data-duration` 作为 composition 时长。
- 所有循环有限。
- 不用时钟、无种子随机、异步构建或独立渲染关键 GSAP tween。
- 优先 transform 与 opacity；不动画 layout 属性。
- 优先显式 `fromTo` 状态。
- Scene 转场与内部入场不要对同一 transform 应用两次。
