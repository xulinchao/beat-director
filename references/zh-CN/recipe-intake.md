# Recipe 纳入协议

如何从 Shotcraft Gallery **无工程漂移**地增长 BOX / motion recipe。

目标：稳定手感、小目录、每个新 recipe 由文档 + 代码常量 + 测试锁定。

## 何时看 Gallery

风格/主题锁定后（`visual_system` / theme pack），且 beat 的 `energy_direction` + `energy_band` 已设：

```text
need staged packaging?
  no  → plain cards[] is enough
  yes → check local catalog (box-recipes.md + src/motion-system/box-recipes.mjs)
        missing? → optional Gallery browse for cousins
        match intent? → distill into ONE new BD recipe
```

不要每个项目扫全部 106 张 Shotcraft 卡。仅当本地目录无法表达该击打时才浏览。

Gallery：https://vincentwei1021.github.io/video-shotcraft/

## 硬规则（反漂移）

1. **移植参数，永不 vendor 运行时。** 不导入 Remotion，不为 Shotcraft 做运行时适配器。但数字须来自源码：Shotcraft 为 Apache-2.0，将调参值译入 GSAP 允许且预期。
2. **声称纳入前须读确切 demo 源码。** recipe 卡给语义；demo TSX 持有调参真值（ease、帧比、已知陷阱参数）。帧 → 秒（30fps），`Easing.in(quad)` → `power2.in` 等。在 recipe 文档记录源卡 + demo 文件路径。只读 markdown 卡**不算**完成提炼。
3. **每次变更集一个 recipe**，除非用户明确要求批量。
4. **文档先于代码。** 先将 recipe 卡加入 `references/box-recipes.md`（能量门禁、hold 预算、陷阱、回退）。
5. **接着注册表。** 将 timing 常量加入 `src/motion-system/box-recipes.mjs`（id + holds + enters）。魔法数字不能只在 Agent 散文里。
6. **声称前测试。** 单元测试断言注册表数字与能量门禁。`npm test` 须通过。
7. **编译器稍后。** 注册表 + 文档 + 测试存在前不要为 recipe 扩展 HyperFrames 时间轴。此前回退 = 按 recipe 卡展开为 `cards[]`。
8. **仅表亲备注。** Shotcraft 名记为「cousins（参数已移植，无代码依赖）」— 非依赖。
9. **目录冻结默认。** 优先复用 `slam-stack` / 普通 cards。新 recipe 须解决具名教学缺口。

## 测试阶梯（必填）

| 步骤 | 内容 | 通过标准 |
| --- | --- | --- |
| T0 Docs | `box-recipes.md` 条目完整 | 能量门禁、时长、陷阱、回退 |
| T1 Registry | `box-recipes.mjs` 常量 | id 列出；holds/enters 为数字 |
| T2 Unit | `tests/core.test.mjs`（或专用） | 断言注册表 + energy→motion 映射 |
| T3 Self-check | `npm.cmd run check:all` | 绿 |
| T4 Optional smoke | 临时 workspace **仅一 beat** | review 显示 energy；build HTML；不要求全片 |

多数纳入 T3 后停止。仅当对照 HyperFrames seek 验证新动能手感时做 T4。

## 能量路径（已在编译器）

`director.energy_band` / `energy_direction` → `hydrateBeat` 内 `motionDefaultsFromEnergy` → `motion.intensity` / enter timing。

作者 `beat.motion.*` 始终优先于能量默认。

质量警告：

- ≥3 beat 板缺少 energy
- 超过 3 次 `high`+`slam` 峰值

## BOX 路径（分阶段）

```text
today:   docs + registry + card fallback
next:    boxes[] hydrate validation
later:   GSAP compiler for slam-stack item gaps
```

不要在 `motion-system/` + HyperFrames 适配器外实现第二套动画系统。

## 纳入清单（复制到 PR / 会话备注）

```text
[ ] Style/theme already approved for the project
[ ] Energy fields named for the target beat
[ ] Local catalog checked first
[ ] Gallery cousin named (or "none — original")
[ ] box-recipes.md updated
[ ] box-recipes.mjs updated
[ ] unit test added/updated
[ ] check:all green
[ ] No Remotion / no vendor path
[ ] Fallback expansion written for Agent use
```

## 拒绝这些漂移

- 因「Gallery 有」就加 recipe
- 未经 BD hold 语义就将 Shotcraft 帧数编码为必填 HF 行为
- 永不进注册表的 per-workspace 一次性 GSAP
- 为外国运行时增长适配器
