# 外部案例：story-to-handdrawn-video 的整页手绘母图

来源与固定版本：

- 本地只读参考：`I:\Project\Git\story-to-handdrawn-video`
- 关键证据：`skill-package/story-to-handdrawn-video/SKILL.md`、`scripts/story-to-video.mjs`、`src/Scene.tsx`、`src/LayerWipe.tsx`
- 许可证：参考项目声明 MIT；BeatDirector 仅独立吸收机制，不复制源码、提示词或素材。

观察到的生产失败：

- BeatDirector 的 enclosed 路径把主微场景、props 和卡片拆成独立资产，再分别进入舞台。
- 当不同资产的线条、留白和材质没有共同母图时，合成会出现“阶段线”“贴纸感”和视觉重心突然跳变。

BeatDirector 已有覆盖：

- `visual_system.visual_language`、主题色契约、角色参考、透明资产验收和 attention relay 已覆盖部分一致性问题。
- full-image 已能承载完整画面，但现有 Prompt 没有把“同一张手绘页、同一位画者、同一母图”明确写成生成契约。

具名本地缺口：

- `handdrawn-integrated-page`：整页手绘母图配方。

选择层级：

- L2 可选行为；作为 theme pack + prompt recipe + image-job 连续性参考，不进入 Schema 1.1。

采用原则：

1. 非 board 镜头使用 full-image；一 Beat 先生成一张完整可读的故事页。
2. 人物、道具、地面和环境线索在同一张图中完成；不把它们写成透明贴纸集合。
3. 线条、填色、露白和安全边界写成可执行的笔触规则，而不是只写“手绘”。
4. 后续镜头可参考前一张已生成画面，但只继承画手、角色比例、色板和材质，不复制构图。

新增：

- `src/visual-system/handdrawn-page-recipe.mjs`
- `handdrawn-integrated-page` theme pack
- full-image Prompt 的整页母图约束
- 适配器对前一张 full-frame 资产的连续性引用
- full-image/enclosed 模式冲突质量门禁

明确不新增：

- 不新增 `beats.json` 字段。
- 不引入 Remotion 或外部渲染运行时。
- 不改变现有 enclosed、cards、HyperFrames 时间轴和 workspace。
- 不复制参考项目的 style library、prompt 文本或图片。

## 后续采用：enclosed 留白单动作支线

对照实际抽帧后，确认参考项目最值得吸收的不是“整页母图”本身，而是它的
构图纪律：每镜一个动作、一个主体、少量必要符号，以及让文字承担解释职责。
因此新增独立配方 `handdrawn-layered-enclosed`：

- 仍走 `enclosed`，保留 scene、props、cards、caption 各层的可动性；
- 出图提示压缩环境和机位描述，只保留动作成立所需的最小舞台；
- 默认最多一个 prop，概念/列表/对比等信息转交中文 cards/caption；
- 不改变任何现有主题的色彩、材质或画风，也不覆盖已经生成的 workspace。

这是构图支线，不是对 `handdrawn-integrated-page` 的覆盖；后者继续专门负责
用户主动选择的 full-image 整页母图。

回退：

- 未选择该主题时，Prompt、资产 job 和渲染路径保持原有行为。
- 选择后仍可回退到现有 full-image 主题；canonical storyboard 只需重新生成 review 并获得新的用户批准。

删除路径：

- 删除该 theme pack、recipe 模块、image-job 连续性分支、质量门禁和测试即可，不需要迁移 Schema。

状态：

- adopted（L2，可选配方；以全量测试为准）。
