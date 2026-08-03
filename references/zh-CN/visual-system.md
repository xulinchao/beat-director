# 视觉系统

BeatDirector 将可复用 preset 解析为项目级快照，存入 `beats.json`。

## Presets

- `editorial-minimal`：现代读书笔记与知识口播。
- `paper-explainer`：文学、古典文本与阅读类内容。
- `cinematic-narrative`：全画幅氛围与场域主导叙述。

Preset 是 BeatDirector 原创起点。审核时可在必要时修改已解析的快照。

## Tokens

Token 用于：

- color（色彩）
- typography（字体）
- spacing（间距）
- shape（形状）
- texture（质感）
- motion（动效）

当 token 能表达时，不要在单个 Beat 里硬编码新卡片色或字体。

颜色 token 会进一步编译成[主题色彩契约](./theme-contract.md)。生成图片、背景、卡片、文字、道具和转场必须消费同一套语义角色；组件皮肤不得另藏局部色板。

## Component Skin

卡片语义与视觉皮肤分离：

```text
contrast data + editorial skin
contrast data + paper skin
contrast data + cinematic skin
```

意义保持稳定，皮肤可更换。

## 质量门禁

- 正文/背景对比须达 WCAG AA。
- 视频正文至少 28px，除非有充分理由。
- 一个主锚点，至多一个次要焦点。
- 避免多个支持层同时争夺注意力。
- 全画幅场景保持 cover 裁切。
- 无对手 enclosed 微场景在其分配区域内光学居中。
- 记录风格理由与权衡。

「多加装饰」的泛化建议不得覆盖本项目的焦点层级。
