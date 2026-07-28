# BeatDirector 迁移与重构报告

> 历史记录。当前产品仅接受 Schema 1.1；Schema 1.0 读兼容与 `migrate-storyboard` 已移除。
>
> 报告日期：2026-07-23  
> 新仓库：`I:\Project\beat-director`  
> 旧工程：`I:\Project\HyperFrames\video-storyboard-designer-v2`（保留原状，仅作为人工备份）  
> 结论：核心重构、双模式临时集成验证和 Skill 校验均已完成；未推送 GitHub，等待用户审核。

## 一、执行结论

本次不是把旧目录换个名字，而是把已经跑通的能力重新划分为可维护的产品模块。新仓库可以独立完成：

```text
SRT＋音频
→ beats.json（唯一真源）
→ 中文分镜审核
→ 哈希批准
→ 素材计划或素材接入
→ HyperFrames HTML＋GSAP
→ 结构、运行时、布局、运动和美感验证
→ MP4 渲染入口
```

迁移完成后的关键结果：

- `beats.json` 升级为 Schema 1.1，同时兼容读取 1.0。
- 导演计划、视觉系统、UI 规则、运动语法均进入可审核真源。
- `full-image` 与 `enclosed` 继续走不同素材逻辑，但统一回到 HyperFrames。
- 中文审核展示项目目标、画布理由、导演计划、风格理由、逐 Beat 场景、文字、动画、转场、Prompt 和质量警告。
- 三套原创视觉预设、令牌驱动组件、五阶段动画语法和美感门禁已经落地。
- OpenMontage 只作为锁定版本的只读知识参考；未复制其源码、Prompt、样式或运行时。
- VibeFrame 没有进入新仓库，也不是依赖、适配器或备用执行路径。
- `fixtures/` 与 `workspaces/` 只保留 `.gitkeep`，没有迁移真实素材、音视频、缓存或历史产物。

本次没有调用外部图片、TTS、音乐或视频 API，没有生成正式素材，也没有渲染正式 MP4。当前交付是可运行的核心系统与视觉系统 V1，不是最终美术定稿。

## 二、迁移前后架构

### 迁移前

旧工程的 Skill、工作流脚本、生成模板、样式和验证规则集中在同一层级。它能够运行，但存在三个维护问题：

1. Agent 使用说明与产品代码边界不清。
2. 样式和动画主要靠模板硬编码，规则无法作为独立领域能力复用。
3. 已安装 Skill、旧工程和运行 workspace 容易发生版本分叉。

### 迁移后

```text
beat-director/
├─ src/
│  ├─ core/               # 真源、Schema、哈希、迁移、质量规则、Prompt
│  ├─ workflows/          # 中文审核等工作流
│  ├─ visual-system/      # 风格预设、令牌、CSS Bridge、美感检查
│  ├─ motion-system/      # 运动语法与 HyperFrames/GSAP 时间线
│  ├─ components/         # 视频 UI 与视觉层
│  ├─ adapters/           # imagegen、enclosed、hyperframes 边界
│  ├─ cli/                # 正式 CLI
│  └─ upstreams/          # 只读上游记录
├─ scripts/               # workspace 兼容命令与测试工具
├─ references/            # Agent 按需阅读的专业规则
├─ agents/                # Skill 展示元数据
├─ tests/                 # Node 原生测试
├─ docs/                  # 上游说明与交付报告
├─ fixtures/              # 目前为空
├─ workspaces/            # 目前为空且被忽略
├─ SKILL.md
├─ AGENTS.md
├─ README.zh-CN.md
└─ package.json
```

选择单仓库、单 Node 包，是为了把当前复杂度限制在真正需要的地方。现阶段没有数据库、云端服务或多产品发布需求，拆 Monorepo 只会增加构建、版本和依赖管理成本。

## 三、文件与模块迁移映射

| 旧职责 | 新位置 | 重构结果 |
|---|---|---|
| storyboard 读写与哈希 | `src/core/storyboard-io.mjs` | 真源读写和稳定哈希集中管理 |
| storyboard 契约 | `src/core/storyboard-contract.mjs` | Schema 1.0/1.1 校验和规范化边界明确 |
| 质量分析 | `src/core/storyboard-quality.mjs` | 结构、导演、节奏和美感规则汇总 |
| 旧生成模板 | `src/adapters/hyperframes/`、`src/components/` | 文档、Clip 和视觉组件分离 |
| 样式硬编码 | `src/visual-system/` | 预设、设计令牌、CSS Variables 和质量检查独立 |
| 动画硬编码 | `src/motion-system/` | 五阶段运动语法编译为可 seek 的 GSAP 时间线 |
| 图片任务 | `src/adapters/imagegen/` | 仍使用 Codex image-gen 任务队列，不要求 API Key |
| 微场景素材 | `src/adapters/enclosed/` | 保留自有 HTML/GSAP 分层路线 |
| 中文审核 | `src/workflows/storyboard-review.mjs` | 输出可读 Markdown，并保留网页数据所需结构 |
| workspace 命令 | `scripts/*.mjs` | 保留 `npm run review/build/validate/render` 兼容方式 |
| 正式产品命令 | `src/cli/beat-director.mjs` | 提供统一的 `beat-director` 命令入口 |
| OpenMontage 参考 | `src/upstreams/openmontage.json`、`docs/upstreams/` | 固定提交、记录文件哈希，只报告差异 |

旧工程的真实 workspace、渲染视频、上传内容、缓存、`.deps` 和 `.pnpm-store` 均未复制。

## 四、beats.json Schema 1.1

### 唯一真源原则

项目 workspace 内的 `storyboard/beats.json` 仍是唯一真源。中文审核、素材清单、HyperFrames HTML 和最终视频都是派生产物，不能反过来成为第二份业务事实。

批准哈希基于规范化后的完整 1.1 数据计算。因此以下任何修改都会自动使旧批准失效：

- 导演计划；
- 风格理由和视觉令牌；
- Beat 内容、镜头、动画、转场；
- Prompt、画布、素材路径或布局；
- Hero `shot_spec`。

### 项目级 directing_plan

项目级导演计划统一描述开场策略、Hero Beat、允许的转场词汇、节奏规则和最终定格。它解决了过去“逐镜头都能解释，但整条视频没有导演意图”的问题。

### 项目级 visual_system

视觉系统只在项目级保存一次。风格预设是初始输入，解析后的令牌快照进入 `beats.json`，从而保证审核后即使代码中的预设升级，旧项目也不会静默变样。

当前令牌覆盖：

- 颜色、强调色和表面层；
- 字体层级与最小字号；
- 间距、留白和安全边距；
- 圆角、边框、阴影和纹理；
- 动画强度、默认缓动与转场词汇；
- 构图规则、禁止项和质量规则。

### Beat 级导演信息

普通 Beat 只要求明确视觉事件、景别、构图、镜头运动、镜头理由和叙事作用，避免为了“字段完整”制造无效摄影术语。

Hero Beat 增加完整 `shot_spec`：

- 主体及身份锚点；
- 主体动作和动作顺序；
- 环境与场景动态；
- 前景、中景、背景和空间位置；
- 景别、机位、角度、焦点、景深和摄影机运动；
- Overlay 与空间景深分开描述。

### 兼容与迁移

- 1.0 文件读取后只在内存中规范化为 1.1，不改写原文件。
- `beat-director migrate-storyboard` 默认只预览。
- 使用 `--write` 时先创建备份，再显式写入 1.1。
- 稳定哈希测试覆盖了“视觉系统改变后批准必然失效”。

## 五、导演、视觉、美感、UI 与动画

### 导演系统

导演系统采用“项目先定整体，Beat 再定执行”的两层结构。开场、Hero、节奏、转场词汇和结尾先建立约束，单镜头只在约束中做选择。质量分析器会检查：

- 第一镜头是否过长、首帧是否缺少视觉事件；
- Hero 是否缺少完整镜头描述；
- 连续景别、运动或时长是否过度重复；
- Hero 与相邻镜头是否过于相似；
- 转场种类是否失控；
- 镜头理由是否只是“好看、电影感”等不可执行描述；
- 图片 Prompt 是否缺少主体、动作、空间或摄影机信息。

### Visual System V1

首版提供三套独立原创预设：

| 预设 | 适用内容 | 设计取向 |
|---|---|---|
| `editorial-minimal` | 现代拆书、知识口播 | 编辑式网格、少量强调色、清晰信息层级 |
| `paper-explainer` | 文学、古文、阅读内容 | 纸张触感、克制边框、偏阅读体验 |
| `cinematic-narrative` | full-image 氛围叙事 | 画面优先、字幕式 UI、低干扰叠层 |

预设不只是一组颜色。它同时约束布局、字体、形状、纹理、图片 Prompt 一致性锚点、动画强度、转场词汇、禁止项和质量门禁。

Visual System 通过 CSS Variables Bridge 进入 HyperFrames。这样组件只消费语义令牌，不需要知道自己处于哪种风格。

### 视频 UI 组件

组件层已覆盖标题、概念、定义、引用、对比、列表/步骤、证据/数据、警告、提问、结尾关注卡、字幕和小标签等语义类型。

结构与皮肤分离：同一份 `contrast` 数据可以由不同视觉系统渲染为编辑卡、纸张卡或电影字幕式布局。每一帧继续遵守一个主视觉锚点、最多一个次级焦点，避免“场景、字幕、卡片、装饰同时抢注意力”。

### Motion System

动画模型从单个 `fade`、`slide` 名称升级为：

```text
enter → hold → emphasis → exit → handoff
```

每个阶段可以声明持续时间、缓动、强度、方向、起止状态、语音同步时间、目标层级和允许组合。编译器保持：

- `window.__timelines["main"]` 契约；
- 时间线 paused、确定性、可 seek；
- 同一时刻只有一个主要运动焦点；
- 非最终镜头由下一个转场接管离场；
- 移动不使用默认线性缓动；
- UI 支持 stagger、reveal、handoff 和 progressive reveal；
- 全片核心转场控制在两至三种。

### 美感门禁

除原有结构、安全区、碰撞和产物一致性外，新增：

- 色彩对比度与最小字号；
- 配色数量和强调色纪律；
- 主视觉与 UI 焦点竞争；
- 信息密度和留白；
- 景别、运动、时长和转场变化；
- full-image 非预期白边；
- enclosed 主场景在分配区域内居中；
- 画布比例理由和风格理由；
- Prompt 可执行性。

结构错误和严重美感问题会阻断批准；主观性较强的问题进入中文审核警告，由用户决定是否调整。

## 六、双模式与 HyperFrames

```text
                         ┌─ full-image
beats.json → 模式路由 ──┤   └─ Codex image-gen 任务队列
                         └─ enclosed
                             └─ 自有微场景分层素材
                                  ↓
                         HyperFrames HTML＋GSAP
                                  ↓
                         check / validate / render
```

`full-image` 使用完整画面和 `object-fit: cover`，质量检查同时验证画布覆盖，防止窄图造成左右白边。`enclosed` 使用 contain 语义和分配区域，验证主场景是否在该区域居中，而不是错误地强制所有素材都以整张画布为中心。

两条路线不依赖外部绘图 API。图片任务可以交给 Codex image-gen 执行，素材未完成时构建门禁会阻止继续生成错误视频。

## 七、OpenMontage 采用与拒绝

OpenMontage 许可证为 AGPL-3.0。BeatDirector 没有复制其 Python、React、Remotion、Markdown、Prompt 原文、YAML 风格包或样式文件，而是基于通用导演概念独立设计数据模型和 JavaScript 实现。

| OpenMontage 能力 | BeatDirector 决策 | 独立实现位置 |
|---|---|---|
| Scene Director | 采用导演分层思想 | `directing_plan`、`director` |
| Hero Frame | 采用重点镜头思想 | `hero_beat_ids`、`shot_spec` |
| 五维镜头描述 | 采用分层可执行描述 | `shot-prompt-builder.mjs` |
| Shot Prompt Builder | 独立重写 | `src/core/shot-prompt-builder.mjs` |
| Style Playbook | 采用“项目级视觉规则”思想 | `src/visual-system/` |
| 颜色、字体、对比度验证 | 独立实现 | `aesthetic-quality.mjs` |
| 镜头变化检查 | 独立实现 | `storyboard-quality.mjs` |
| 场景节奏对齐 | 独立实现 | 导演质量规则和运动 Landmark |
| HyperFrames Style Bridge | 独立实现 | `style-bridge.mjs`、`hyperframes-style.mjs` |
| UI 组件类型 | 仅参考常见语义分类 | `src/components/` |
| Animation Pipeline | 提取通用运动原则 | `src/motion-system/` |
| Backlot 看板 | 仅参考未来信息架构 | 本报告第十一节 |
| Python 总流水线 | 拒绝接入 | 无 |
| TTS、音乐、视频模型和素材 API | 拒绝接入 | 无 |
| Remotion 渲染器 | 拒绝接入 | 无 |
| ComfyUI、GPU、供应商工具 | 拒绝接入 | 无 |

只读上游记录：

- 仓库：`calesthio/OpenMontage`
- 锁定提交：`e0bfcb44a64b5b71ad69a375be86d08cd6ab2881`
- 本地参考目录：`I:\Project\Git\OpenMontage`
- 检查结果：当前提交匹配；选定参考文件 `10/10` 存在；复制文件数 `0`

`upstream-check` 只读取 Git 提交和选定文件哈希，生成差异报告。OpenMontage 不是 submodule、npm 依赖、运行时依赖，也不会在每次创作时被读取。

## 八、VibeFrame 结论

新仓库没有 VibeFrame 源码、依赖、适配器、CLI 或隐藏备用路径。它曾经有价值的通用思想——完整画面、摄影机运动、结构化 Prompt——已经用 BeatDirector 自己的模型实现，因此继续保留 VibeFrame 只会增加用户无法使用的 API 路线和维护复杂度。

结论是删除接入、保留独立能力，不保留“以后也许启动”的未完成方案。

## 九、CLI 与兼容工作流

正式 CLI：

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
beat-director migrate-storyboard
beat-director upstream-check
```

workspace 内继续兼容：

```text
npm run review
npm run approve
npm run build
npm run validate
npm run validate:visual
npm run check
npm run render
```

CLI 只是调用领域模块，不把核心结果锁在终端文本中。中文审核和质量诊断都可以继续转换为网页数据。

## 十、测试与真实结果

测试日期为 2026-07-23，使用本机 Node.js 和已有 HyperFrames/GSAP 运行时，不下载外部依赖、不调用昂贵绘图、不渲染正式视频。

| 检查 | 命令或方式 | 结果 |
|---|---|---|
| 迁移基线 | 旧工程 `node scripts/self-test.mjs` | 通过 |
| 新仓库自检 | `npm run self-test` | 通过 |
| Codex image-gen 兼容 | `npm run compat:imagegen` | 通过 |
| Node 测试 | `npm test` | 8/8 通过 |
| 完整检查 | `npm run check:all` | 通过 |
| JavaScript 语法 | 对全部 `.mjs/.js` 执行 `node --check` | 40/40 通过 |
| Skill 结构 | skill-creator `quick_validate.py` | `Skill is valid!` |
| OpenMontage 上游 | `beat-director upstream-check` | 提交匹配，10/10 文件存在，复制 0 |
| full-image 集成 | create→review→approve→assets→build→validate→HyperFrames check | 通过 |
| enclosed 集成 | create→review→approve→assets→build→validate→HyperFrames check | 通过 |

Node 测试覆盖：

- Schema 1.0 无副作用规范化为 1.1；
- 视觉系统变化导致批准哈希失效；
- 五层镜头 Prompt；
- 三套原创视觉预设和 CSS Variables；
- Hero 镜头缺少 `shot_spec` 时阻断；
- 显式迁移预览、备份和写入；
- full-image 临时全流程；
- enclosed 临时全流程。

两种模式的 HyperFrames 精确检查结果相同：

- Lint：`0 errors / 0 warnings / 4 infos`
- Runtime：`0 errors / 0 warnings`
- Layout：`0 issues across 9 samples`
- Motion：`0 errors / 0 warnings`
- 最终状态：`Check passed`

四条 info 来自不可交互的装饰层使用 `pointer-events: none`，不影响渲染。编译器另提示 `Microsoft YaHei`、`Source Han Sans SC/Serif SC` 没有确定性字体映射；本机可回退显示，但正式跨机器渲染前应加入项目自带字体或明确字体映射。占位测试没有文字节点，因此 HyperFrames 的运行时 WCAG 文本统计为 `0/0`；BeatDirector 自身仍会在真源层执行颜色对比和字号规则。

## 十一、未来网页审核系统草图

本次没有开发正式网页，但数据和模块边界已经为网页准备：

```text
┌──────────────────────────────────────────────────────────┐
│ 项目总览：平台 / 画布 / 时长 / 当前哈希 / 批准状态       │
├───────────────────────┬──────────────────────────────────┤
│ 导演计划              │ 视觉系统                         │
│ 开场 / Hero / 节奏    │ 风格理由 / 色彩 / 字体 / 禁止项  │
├───────────────────────┴──────────────────────────────────┤
│ Beat 列表                                                 │
│ [场景] [文字/UI] [运动五阶段] [转场] [Prompt] [素材状态]  │
├──────────────────────────────────────────────────────────┤
│ 动画时间线 / 语音 Landmark / 镜头变化                    │
├──────────────────────────────────────────────────────────┤
│ 错误、严重警告、普通建议                                  │
├──────────────────────────────────────────────────────────┤
│                    退回修改     批准当前哈希              │
└──────────────────────────────────────────────────────────┘
```

后续网页不应直接编辑派生 HTML，而应修改 `beats.json` 对应字段、重新生成中文审核，并重新计算批准哈希。

## 十二、未完成事项与风险

以下项目有意留到下一阶段，不属于本次缺陷：

- 尚未用用户新的真实 SRT、音频和正式图片做端到端视觉验收。
- 尚未调用 Codex image-gen 生成正式镜头图。
- 尚未渲染 MP4，也未检查真实编码、音画同步和平台上传效果。
- 三套风格是 V1 设计系统，不代表最终美术风格已经定稿。
- 中文字体需要在正式跨机器渲染前做确定性资产化。
- 美感规则能发现常见问题，但不能替代用户对镜头情绪、叙事准确性和风格偏好的审核。
- 正式网页工作台、数据库、登录、云端协作和多人审批尚未开发。
- 新仓库暂未添加开源许可证。
- 新版 Skill 尚未安装到全局，避免在用户审核前替换旧版本。

## 十三、建议的下一阶段

1. 用户先审核本仓库结构、本报告和中文审核格式。
2. 提供一份新的真实 SRT 与音频，分别选择一个主模式进行完整测试。
3. 在素材生成前先审核 `beats.json` 和中文分镜，重点修改第一镜头、Hero、风格理由、视觉事件和动画焦点。
4. 生成少量代表性素材，先看快照和接触表，再决定是否批量生成。
5. 完成 HyperFrames check、视觉检查和 MP4 渲染，记录真实问题。
6. 将最小、可复现且已验证的项目提升到 `fixtures/`。
7. 真实项目稳定后，再决定中文字体资产、网页审核器和正式开源许可证。
8. 用户确认后再安装新版 Skill、提交并推送 GitHub。

## 十四、最终验收结论

按照本次计划的边界，BeatDirector 已经从“可跑的旧 Skill 工程”重构为“拥有导演、视觉、美感、UI、动画和验证体系的独立产品核心”。

已满足：

- 新仓库独立运行；
- 旧 Schema 可读；
- 中文审核覆盖导演、风格、UI、动画与质量决定；
- full-image / enclosed 均生成有效 HyperFrames HTML；
- 自动测试、真实 HyperFrames 检查和 Skill 校验通过；
- 无 VibeFrame、OpenMontage 源码、真实 workspace、缓存、音视频或密钥进入新仓库；
- 旧工程未作为运行依赖；
- 未自动提交或推送 GitHub。

下一步不应继续大规模改架构，而应使用一份新的真实素材跑完整流程，以镜头审核和最终视频结果驱动下一轮细节优化。
