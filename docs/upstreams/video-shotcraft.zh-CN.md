# video-shotcraft 只读上游说明

## 关系

BeatDirector 把 [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) 当作只读知识参考，不把它作为 HyperFrames 插件、Remotion 运行时或可热插拔动画包。

- 仓库：`https://github.com/Vincentwei1021/video-shotcraft`
- Gallery：`https://vincentwei1021.github.io/video-shotcraft/`
- 许可证：Apache-2.0

## 已蒸馏进 BD

| Shotcraft 概念 | BD 落点 |
| --- | --- |
| 配方卡 `能量: 高/中/低` | `director.energy_band` → hydrate `motionDefaultsFromEnergy` |
| 冲击入场 + 落定 hold / 宁慢勿快 | `references/energy-rhythm.md`；`box-recipes` hold 预算 |
| 全片能量曲线、重拳次数上限 | quality `energy_high_slam_spam`；Energy Curve 文档 |
| 一种手法全片只当一次主角 | `energy-rhythm.md` §12；intake 限制一次加一张 |
| 堆叠有重量 / 因果连锁 ≤3 级 | `slam-stack` registry + docs |
| Gallery 选片 → 读卡 → 自实现 | `references/recipe-intake.md` 测试阶梯 |
| 单张 recipe 级参数表 | `references/box-recipes.md` + `src/motion-system/box-recipes.mjs` |
| deck-deal-flyin 逐项节拍（8f 飞行 + settle、错峰递加速） | 卡片 `stagger_list` 入场（GSAP stagger ease 软化版）+ `CARD_BAND_TIMING` 间隔 |
| slam-entrance「hold ≥45f、重拳 hold 翻倍」判例 | `CARD_BAND_TIMING.high.hold_after = 1.5s`；quality `card_gap_too_tight` / `card_landing_no_rest` |
| 卡语义 → demo 源码才是参数真相 | intake 硬规则 2：必须读 demo TSX 并记录移植数值来源 |

## 可继续蒸馏（未做）

- `boxes[]` → GSAP 编译器（registry 已有 `slam-stack` 常数）
- 更多 BOX 配方（严格按 intake 一张一张加）
- 卡点 BGM / SFX 句式（riser→impact→sparkle）
- 产品宣传片专属运镜（PageCam 2.5D）——口播 enclosed 路径非默认

## 明确拒绝

- 把 Shotcraft Remotion 组件当 HyperFrames 适配器
- 为每个外部动画库写 runtime adapter
- 把 Gallery 配方原样当 `beats.json` 字段

## 落地顺序（约定）

1. 能量与节奏 references（已完成）
2. BOX 字段 + `slam-stack` 文档/registry（已完成）
3. `energy_band` → hydrate 默认运动（已完成）
4. `boxes[]` → GSAP（未做；cards 回退）
5. 上游只作对照，不进仓库 runtime
