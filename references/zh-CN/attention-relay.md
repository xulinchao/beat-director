# 注意力接力

注意力接力负责把同一 Beat 内的主场景、道具和卡片编排成一条可验证的运动焦点序列：

```text
任意时刻：一个主要运动焦点，最多一个次要静态焦点
```

它是从现有 `start`、`duration`、`motion`、`energy_band` 和 `visual_job` 派生的编译结果，不写入 `beats.json`，也不增加 `focus_owner` 字段。

## 编译规则

1. 主场景先建立视觉锚点。
2. 道具和卡片的 `start` 保持作者写下的口播同步时间，不自动整体后移。
3. 每个支持层只在主要入场动作期间拥有运动焦点；落定后变成静态支持层。
4. 后一个支持层开始入场时，前一个主运动窗口立即交棒并强制落定。
5. 两层同一时刻入场时，只保留一个主运动焦点；卡片优先，另一层静态出现，并在审核中提示作者错开时间。
6. `board` 镜中同一时间、共同声明 `serves: "cast"` 的道具视为一个演员群，可以共同建立一个主锚点。
7. 支持层接管时，主场景的持续运动最多保留 `near_still`，强度上限为 `0.08`。
8. 主场景入场尚未完成就遇到支持层时，编译器缩短场景入场，而不延迟支持层的口播同步点。
9. 主场景关键帧与支持层主动作时间重叠属于阻塞问题，必须由导演重新排时间；前后接棒不受影响。

## `visual_job` 的作用

`introduce`、`reveal`、`inspect`、`reflect` 等场景主导任务中，道具接管时主场景只轻度降低注意力。

`compare`、`conflict`、`classify`、`process`、`transform`、`accumulate`、`cause_effect`、`question`、`resolve`、`conclude` 等关系或信息主导任务中，道具接管时主场景进一步弱化。

这只影响接力时的舞台状态，不改变图片内部构图，也不从 `composition.balance` 推导焦点位置。

## 审核提示

- `attention_simultaneous_entry_demoted`：同起点的演员被降为静态次焦点。
- `attention_motion_window_truncated`：前一个入场动作被后一个演员提前接棒。
- `attention_scene_enter_shortened`：主场景入场因支持层到达而缩短。
- `attention_scene_keyframes_conflict`：主场景关键动作与支持层动作冲突，为阻塞错误。

这些提示要求优先修正 `start` 或 motion。不要用增加装饰、随机方向或更复杂布局来掩盖焦点冲突。
