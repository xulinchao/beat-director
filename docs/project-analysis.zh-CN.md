# BeatDirector 项目深度分析

## 一、项目定位

BeatDirector 是一个**把已配音的 SRT 字幕和音频转换为可审核、可修改、可复现的视频工程**的自动化导演系统。它不是通用视频编辑器，而是一个面向"口播知识视频"的确定性分镜编译器。

核心价值主张：
- 不把每条字幕机械地当成一个镜头
- `beats.json` 作为唯一真源，保存导演、视觉、UI 和动画全部决策
- 绘图与渲染前必须通过人工审核门控
- 用确定性 GSAP 动画替代生成式视频作为主时间轴

## 二、架构设计

### 2.1 门控流水线

项目最核心的设计原则是**严格门控**（gated pipeline）：

```
SRT/音频 → beats.json → 中文 review → 用户明确批准 → assets → 人眼验图 → build → validate → validate:visual → render
```

每个阶段有明确的停止条件：
- review 通过前不生成资产
- 批准只授权当前 storyboard 哈希生成资产，不代表图片验收
- `beats.json` 修改后必须重新 review 并取得新批准
- 每张主图和 sequential 单元未验收时不 build
- 视觉问题未修复时不 render

### 2.2 目录结构

| 目录 | 职责 |
|------|------|
| `src/core/` | 渲染器无关的领域核心：Storyboard 水合、Schema 契约、Shot Bridge、资产质量 |
| `src/motion-system/` | 五阶段动效语法、GSAP 编译器、Recipe 注册表、注意力接力 |
| `src/visual-system/` | 视觉预设、Token、主题包、CSS 桥接、美学质量检查 |
| `src/components/` | 语义化视频 UI 组件（卡片层、道具层、舞台布局） |
| `src/adapters/` | imagegen（Codex 图像生成）、enclosed（微场景后端）、HyperFrames 边界 |
| `src/workflows/` | 审核与管线用例（review、视觉审计、contact sheet） |
| `src/cli/` | `beat-director` 命令行入口 |
| `scripts/` | 稳定兼容入口（pipeline、validate、generate 等） |
| `references/zh-CN/` | 渐进式中文参考文档（Schema 字段名仍为英文） |
| `tests/` | 单元测试与集成测试 |
| `workspaces/` | 运行时工作空间（每个视频项目独立） |

### 2.3 数据模型

项目核心数据结构是 `beats.json`（Schema 1.1），它是所有派生物的唯一真源：

**项目级**：`schema_version`、`canvas`、`mode`（enclosed/full-image）、`visual_system`、`directing_plan`

**Beat 级**（每幕）：
- 时间：`start`/`end`（绝对 SRT 时间）
- 导演：`intent`、`visual_event`、`director.visual_job`、`director.unit_plan`、`director.continuity`、`director.energy_direction`/`energy_band`
- 场景：`scene.type`（micro_scene/full_frame/board）、`scene.composition`（构图语法）
- 图层：`props[]`（道具）、`cards[]`（卡片）、`effects[]`（特效）
- 动效：`motion`（五阶段：enter/hold/emphasis/exit/handoff）
- 转场：`transition_in`

## 三、核心子系统

### 3.1 导演系统（Director System）

基于"Occam 脊柱"——每个 Beat 只答三个问题：

1. **这一幕让观众懂什么？** → `intent` + `visual_event`
2. **按 cue 时间戳，谁先谁后、各怎么动？** → `scene` + `props[]`/`cards[]` 的时间与 motion
3. **下一幕接着演还是换场？** → `continuity` + `transition_in`

决策顺序设计精巧：第一轮只答三问，初审通过后、最终批准前再展开 `visual_job` → `unit_plan` → `continuity` → `composition` → `energy`。这避免了过早陷入细节。

**Unit Plan** 是关键分叉：
- `integrated`：意义在单帧成立 → 一张微场景 PNG
- `sequential`：需按时间分阶段 → 多张 enclosed PNG，各 `start` 写为 cue 相对 Beat 起点的秒数

**Continuity** 控制幕间连续性：
- `carry`：同一阵容/场所继续
- `transform`：同一骨架，一处变化
- `new`：有意重置
- `none`：仅用于冷开场

### 3.2 Shot Bridge（镜头桥接）

这是项目最独特的设计之一——将"镜头为什么存在"（叙事目的）与"画面空间怎么排"（构图语法）分离扩展：

```
director.visual_job（14种叙事任务）
  ↕
scene.composition（抽象空间参数）
  = mass_count / hierarchy / spatial_relation / flow / balance
  + depth / negative_space / density / boundary / crop
```

关键原则：**不在构图词汇中编码主体、道具、地点、主题名或参考图母题**。桥接只负责资产内空间语法与反重复。

系统包含完整的构图谱（14种视觉任务 × 各自首选参数）、兼容性评分、序列规划器（beam search + 多样性选择）和中心徽章风险检测。

### 3.3 能量系统（Energy System）

六向动能方向 × 三档能量带：

| 方向 | 感受 | 触发 |
|------|------|------|
| `slam` | 冲击↓ | 震撼数字、硬转折 |
| `reveal` | 揭示→ | 新信息出现 |
| `build` | 聚合↑ | 累积、递进 |
| `breathe` | 呼吸 | 反思、平静 |
| `flow` | 流动 | 过程、连续 |
| `contrast` | 对立 | A/B 对比 |

| 频段 | intensity | 感受 |
|------|-----------|------|
| `high` | 0.22–0.40 | 冲击、重量感 |
| `medium` | 0.10–0.22 | 清晰教学 |
| `low` | 0.04–0.10 | 高级平静 |

能量带通过 `motionDefaultsFromEnergy` 播种 motion 默认值，显式 `beat.motion.*` 始终覆盖。卡片入场由独立的卡片动效表管理（`card_type` × `band`）。

### 3.4 动效系统（Motion System）

**五阶段动效契约**：enter → hold → emphasis → exit → handoff

GSAP 时间轴编译器（`hyperframes-timeline.mjs`，约790行）是整个系统的核心输出端：
- 同步、paused、seek-safe
- 注册为 `window.__timelines["main"]`
- 不动画布局属性（用 transform 替代）
- 不使用无种子随机、时钟或无限循环

**注意力接力**（Attention Relay）是最高级别运动纪律：
- 任意时刻一个主要运动焦点 + 最多一个次要静态焦点
- 主图高强度运动时卡片不入场
- 道具执行关键动作时主图进入 `near_still`
- 编译器自动降级同时入场的竞争者

**Recipe 注册表**（确定性语义动画）：
- 数字：`number-reveal`（数值增长、单位错时、百分比进度、落定强调）
- 列举：`list-sequence`（逐项出现、当前强调、已讲弱化）
- 对比：`contrast-sequence`（左右/上下分区、A/B 接棒、结论落定）
- 语义关系（9种）：process-flow、cause-effect、converge-center、diverge-branches、filter-pass、hierarchy-expand、turn-reframe、quote-emphasis、question-hold
- BOX 包装：`slam-stack`（分阶段堆叠）

### 3.5 视觉系统（Visual System）

**三套预设**：
- `editorial-minimal`：现代编辑式知识口播（默认）
- `paper-explainer`：纸本阅读与文学解说
- `cinematic-narrative`：全图电影叙事

**三套主题包**：
- `neutral-editorial`：中性编辑插画
- `ink-paper-contemplative`：水墨沉思
- `cut-paper-narrative`：剪纸叙事

**主题色彩契约**确保图片 prompt、CSS 组件和 GSAP 动画共享同一语义色板：
- 一个主强调色贯穿全片
- 组件不得自行发明颜色，只消费主题角色
- 同一时刻只有当前视觉焦点使用主要强调色

### 3.6 资产管线

两种视觉模式对应不同的资产后端：

**full-image**：`scene.type=full_frame`，用 Codex image-gen 任务队列生成完整画面
**enclosed**：`scene.type=micro_scene`，生成透明背景 PNG，每个视觉元素独立成图，支持 Alpha 质量检测和光学居中

资产状态追踪：
- 每个 job 有 `input_sha256` 哈希
- storyboard 变更后自动标记 stale
- 支持增量生成（只重跑变化的 job）

### 3.7 视觉审计层

合成后的五层验证：

1. **每幕稳定帧**：采样入场完成后的静态帧
2. **关键词同步帧**：数字/列表项/对比词出现前后帧
3. **转场边界帧**：仅 carry/transform 边界
4. **DOM 文字溢出检测**：scrollWidth > clientWidth
5. **独立视觉审核包**：可交给独立 Agent 的中文审核契约与证据清单

缓存策略：只重跑发生变化的 Beat，缓存键 = storyboard hash + index.html hash + 采样计划 hash。

## 四、工程实践

### 4.1 技术栈

- Node.js ≥ 20，ESM
- 纯 JavaScript（.mjs），无 TypeScript
- GSAP 3.14.2（确定性动画引擎）
- HyperFrames 0.7.68（渲染器）
- Node.js 内置 `node:test` 测试框架
- 无外部运行时依赖（除 GSAP/HyperFrames）

### 4.2 确定性原则

项目极度重视确定性：
- 所有 motion 基于显式参数，不用无种子随机
- 时间轴 paused + seek-safe（任意时间点可定位）
- 哈希覆盖完整规范化模型（视觉、导演、UI、motion 变更都使批准失效）
- 构图序列规划器使用 beam search 保证可复现

### 4.3 知识上游管理

项目对外部知识来源有严格边界：

- **OpenMontage**（AGPL-3.0）：只读参考，不复制源码/prompt/组件，独立用 JavaScript 重实现
- **video-shotcraft**（Apache-2.0）：只借鉴 recipe 组织和 impact/hold 语法，不 vendor Remotion demo
- 所有外部概念遵循 `external-knowledge-intake.md` 协议：先案例、后证据、一个概念一个变更集

### 4.4 渐进式文档

`references/zh-CN/` 采用渐进式披露设计——默认只读根 `SKILL.md`，卡住时再按阶段打开对应文件。这避免了上下文膨胀。

## 五、测试覆盖

测试文件约1950行，覆盖：
- Schema 1.1 水合不变异
- 能量带播种与显式覆盖
- Shot Bridge 14种视觉任务全量验证
- 构图序列规划器确定性
- 注意力接力派生
- 数字/列举/对比/语义 Recipe 注册与渲染
- 主题色彩契约
- Alpha 质量门禁
- 视觉审计缓存
- 归档语义层字段警告

## 六、当前状态与边界

### 已完成
- Schema 1.1 冻结，不新增核心字段
- 主题色彩契约、注意力接力
- 数字/列举/对比/九类关系 Recipe
- 稳定帧、关键词同步、独立审核包、转场边界、增量审片缓存
- 根 Skill 精简

### 明确不做
- 不开发正式网页工作台、数据库、登录或多人协作
- 不接入外部 TTS、音乐、视频模型或素材 API
- 不复制 OpenMontage 或 VibeFrame 源码
- 不接入视频主视图
- 不引入 Remotion 模板或固定手绘/ZINE 风格
- 暂未选择正式开源许可证

## 七、评价

BeatDirector 是一个设计极其精密的系统，它把"口播知识视频制作"这个看似创意的工作，拆解为一系列可审核、可复现的确定性步骤。其核心创新在于：

1. **门控流水线**把人类判断保留在关键决策点，同时自动化其余部分
2. **Shot Bridge**将叙事意图与空间语法分离，使构图可推理、可验证
3. **能量系统**把"感觉"转化为可编译的数值参数
4. **注意力接力**作为编译约束而非 Schema 字段，从现有图层推导焦点交接
5. **Recipe 注册表**把语义动画模式化为确定性编译单元

这些设计使它既不是"一键生成视频"的黑盒，也不是"万能视频编辑器"的大杂烩，而是一个有明确领域边界、有导演理论支撑的专业工具。
