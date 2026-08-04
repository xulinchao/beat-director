# 合成后视觉审片

`npm run validate:visual` 在一次 Playwright 会话中检查合成后的确定性时间轴。它不会修改 `beats.json`，也不能替代人眼判断。

## 当前输出

```text
snapshots/
├─ visual-collisions.json
├─ scene-rest-audit.json
├─ scene-rest-contact-sheet.png
├─ scene-rest/<storyboard-hash>/
│  └─ 每个 Beat 一张稳定帧
├─ first-appearance-audit.json
└─ first-appearance/<storyboard-hash>/
   └─ 支持层出现前/后帧
```

## 每幕稳定帧

每个 Beat 默认取一张合成后稳定帧：

1. 等待主场景、道具和卡片的主要入场完成。
2. 避开下一幕转场开始后的重叠区。
3. 最后一幕避开片尾淡出。
4. 短 Beat 无法同时满足时，退回中间帧。
5. Beat 显式提供绝对时间 `export.snapshot_at` 时，以导演指定时间为准。

稳定帧用于逐幕检查最终构图、文字、误遮挡、主次焦点和画面任务。`scene-rest-contact-sheet.png` 把所有稳定帧按时间顺序排在一张图上，用于检查全片节奏和视觉重复。

## 首次出现前后帧

卡片和道具在 Beat 内晚于零秒出现时，验证器默认采样：

- 出现前约 1 秒。
- 出现后约 0.5 秒。

前帧必须不可见，后帧必须可见。短生命周期图层会自动把后帧收进有效时间窗。

## 运行顺序

```text
build
→ validate
→ validate:visual
→ 人眼查看 scene-rest-contact-sheet.png
→ 修正受影响 Beat
→ 重新 review / approve（若 beats.json 改动）
→ render
```

`render` 命令会自动执行视觉校验，但正式出片前仍建议单独运行一次 `validate:visual`，先审接触表再承担完整渲染成本。

## 职责边界

确定性检查负责：

- Beat 在采样时间是否正确可见。
- 元素出界、字幕安全区、异常碰撞和首次出现时序。
- 稳定帧与审片接触表是否完整生成。

人眼负责：

- 是否挡脸或遮住关键动作。
- 重叠是否具有叙事目的。
- 当前焦点是否足够明显。
- 美术是否统一，镜头是否完成导演任务。

文字溢出、关键词级同步、独立视觉审核包和 `carry/transform` 边界帧仍按优化计划逐项进入，不在本阶段混合实现。
