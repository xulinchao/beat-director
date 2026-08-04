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
├─ keyword-sync-audit.json
├─ keyword-contact-sheet.png
├─ keyword-sync/<storyboard-hash>/
│  └─ 关键词出现前/后帧
├─ transition-boundary-audit.json
├─ transition-contact-sheet.png
├─ transition-boundary/<storyboard-hash>/
│  └─ carry / transform 边界前后帧
├─ first-appearance-audit.json
├─ first-appearance/<storyboard-hash>/
│  └─ 支持层出现前/后帧
├─ visual-review-package.json
├─ review-instructions.zh-CN.md
└─ visual-audit-cache.json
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

## 关键词同步前后帧

验证器会从现有卡片和 Recipe 编译结果中提取数字、单位、列表项、对比项、结论、标题和正文，不给 Schema 增加关键词时间字段。每一项都记录：

```text
画面文字
→ 对应口播短语
→ 预计源时间
→ 编译后的动画出现时间
→ 出现前/后截图
```

当画面文字能在 `beat.text` 中精确匹配时，预计源时间按它在 Beat 文本中的字符位置线性估算；这是 SRT 句级时间上的近似值，不是假装存在的词级时间戳。不能精确匹配的总结性标题或改写文案，退回现有卡片/Recipe 编译时间，并在 JSON 中标为 `compiled-animation`。

默认在预计源时间前 `0.75` 秒和后 `0.5` 秒采样。前帧不能提前露出内容，后帧必须可见且文字正确。数字增长允许前帧已开始变化，但不能提前显示最终值。

`keyword-contact-sheet.png` 将每个关键词的前后帧并排显示，同时标明口播估时与动画时间，供人眼判断估时误差和语义改写是否合理。

## carry / transform 转场边界

验证器只为 `director.continuity` 等于 `carry` 或 `transform` 的切点生成边界证据：

- 边界前帧：上一 Beat 仍可见。
- 边界后帧：下一 Beat 已进入可见状态。
- `carry` 由人眼确认角色、道具、场所或图示骨架仍可辨认。
- `transform` 由人眼确认同一骨架发生可见变化，而不是两个无关画面的淡化。

数学检测只保证前后证据存在且对应 Beat 可见；是否真的“同一对象延续/变化”必须查看 `transition-contact-sheet.png`。

## 文字边界与可读性

稳定帧和关键词后帧会读取真实 DOM 尺寸：

- `scrollWidth > clientWidth` 或 `scrollHeight > clientHeight`：文字溢出，确定性失败。
- 文字离开画布或卡片容器：确定性失败。
- 正文、字幕或核心数字小于 `18px`：警告，交给人眼确认是否可读。

这里只判断浏览器中的几何事实；异常断句、视觉层级和“虽然没溢出但仍难读”继续由人眼审核。

## 运行顺序

```text
build
→ validate
→ validate:visual
→ 人眼查看 scene-rest-contact-sheet.png
→ 人眼查看 keyword-contact-sheet.png
→ 人眼查看 transition-contact-sheet.png
→ 修正受影响 Beat
→ 重新 review / approve（若 beats.json 改动）
→ render
```

`render` 命令会自动执行视觉校验，但正式出片前仍建议单独运行一次 `validate:visual`，先审接触表再承担完整渲染成本。

## 增量审片缓存

`visual-audit-cache.json` 为每个 Beat 分别记录输入键和实际截图路径。输入键包括：

```text
审片/渲染运行时代码哈希
+ canvas / visual_system / source
+ 当前 Beat 内容
+ 当前 Beat 资产内容哈希
+ 稳定帧、关键词和首次出现采样计划
```

再次运行时：

- 完全相同的 storyboard 且所有派生产物仍存在：直接复用整次审片，不启动 Chromium。
- 只修改部分 Beat：复用其他 Beat 的截图和报告，只 seek、检查并截图变化 Beat。
- 转场边界只有在前后两个 Beat 的键都未变化时才复用。
- 全局 CSS、时间轴、组件或验证器代码变化：运行时哈希改变，全部 Beat 自动失效。
- 图片文件内容改变：引用该图片的 Beat 自动失效。

缓存只复用派生审片证据，不绕过 review、approval 或图片验收，也不会把旧 storyboard 哈希伪装成当前结果。

## 独立视觉审核包

`visual-review-package.json` 将本次 storyboard hash、逐幕稳定帧、最小叙事目标、关键词前后帧和技术问题合并成一个证据清单。`review-instructions.zh-CN.md` 是可以直接交给独立 Agent 的中文审核契约。

独立审核者只看合成结果和最小叙事目标，不读取生成提示词、实现代码或坐标推导过程。它不能修改或批准 `beats.json`，只返回：

- `pass` 或 `revise`。
- 明确的 Beat 和可见证据。
- `blocking`、`major` 或 `minor` 严重度。
- 最小修改建议。

审核重点包括主锚点、挡脸与误遮挡、关系指向、元素可感知性、文字可读性、图片脏边/水印/错误文字、主题一致性和本幕视觉任务。合理且有叙事目的的重叠不能仅因矩形相交被判错。

审核包同时包含稳定帧、关键词证据和 `carry/transform` 转场边界证据。

## 职责边界

确定性检查负责：

- Beat 在采样时间是否正确可见。
- 元素出界、文字溢出、字幕安全区、异常碰撞和首次出现时序。
- 可精确匹配关键词的口播估时与动画前后状态。
- `carry/transform` 边界前后 Beat 是否具有可见证据。
- 稳定帧与审片接触表是否完整生成。

人眼负责：

- 是否挡脸或遮住关键动作。
- 重叠是否具有叙事目的。
- 当前焦点是否足够明显。
- 美术是否统一，镜头是否完成导演任务。

数学检测不能判断两个生成图中的角色是否真正同一；连续性语义仍由独立视觉审核确认。
