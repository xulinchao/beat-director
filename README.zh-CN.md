# BeatDirector

BeatDirector 把已经配音完成的 SRT 和音频转换为可审核、可修改、可复现的视频工程。

```text
SRT＋音频
→ beats.json 唯一真源
→ 中文审核与批准
→ full-image / enclosed
→ 素材
→ HyperFrames＋GSAP
→ 验证与 MP4
```

## 核心特点

- 不把每一条字幕机械地当成一个镜头。
- `beats.json` 同时保存导演、视觉、UI 和动画决定。
- 绘图与渲染前必须通过人工审核。
- full-image 使用 Codex image-gen 任务队列，不要求外部绘图 API。
- enclosed 使用自己的微场景与 HTML/GSAP 逻辑。
- Visual System 统一颜色、字体、组件、运动和质量规则。
- Shot Bridge 把“镜头为什么存在”与抽象空间语法分开扩展；核心只包含视觉质量、层级、关系、流动、留白和边界等参数，不吸收参考图题材。
- OpenMontage 只作为版本锁定的只读知识参考，不是运行依赖。

## 快速开始

```powershell
cd I:\Project\beat-director
node src\cli\beat-director.mjs create demo --srt I:\path\input.srt --audio I:\path\audio.mp3
cd workspaces\demo
npm install
```

完成 `storyboard/beats.json` 后：

```powershell
npm run review
```

阅读 `storyboard/review.zh-CN.md`，修改不满意的镜头。明确批准后再继续：

```powershell
npm run approve
npm run assets:plan
npm run assets
npm run build
npm run validate
npm run check
npm run validate:visual
npm run render
```

## CLI

```text
beat-director create
beat-director status
beat-director review
beat-director approve
beat-director assets-plan
beat-director assets
beat-director build
beat-director validate
beat-director check
beat-director render
beat-director recommend-style
beat-director recommend-composition
beat-director plan-compositions
beat-director upstream-check
```

`beats.json` 必须是 Schema 1.1。项目不再读取或迁移 Schema 1.0。

## 当前边界

- 不开发正式网页工作台、数据库、登录或多人协作。
- 不接入外部 TTS、音乐、视频模型或素材 API。
- 不复制 OpenMontage 或 VibeFrame 源码。
- 暂未选择正式开源许可证。

详细迁移结果见：

- `docs/reports/migration-report.zh-CN.md`
- `docs/reports/migration-report.zh-CN.html`
