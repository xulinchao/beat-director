# Codex Image-Gen 集成

Codex `image-gen` 是默认 `full-image` 资产后端。它是 Agent 工具，不是本地可执行文件，也不是 Node 脚本可调用的 API。

```text
approved beats.json
  -> npm run assets:plan
  -> storyboard/image-jobs.json
  -> Codex image-gen executes jobs in order
    -> approved assets/characters/... and assets/scenes/... paths
  -> npm run assets verifies current input hashes
  -> existing HyperFrames builder and renderer
```

## 工作流原则

本地实现保持资产工作流确定性：

- 一个项目级角色池；
- 场景生成前可复用角色参考表；
- 每 Beat 一个 keyframe/full-image 任务；
- 生成前审核成本门禁；
- 稳定输出路径与 job id；
- 输入 hash 与参考图 hash 用于陈旧资产检测；
- 每 job 状态：`ready`、`waiting-for-reference`、`stale` 或 `complete`；
- 生成报告仍是 `beats.json` 的可丢弃投影。

## Agent 执行契约

显式批准后：

1. 运行 `npm run assets:plan`。
2. 读取 `storyboard/image-jobs.json`。
3. 在 `full-image-scene` jobs 之前执行 `character-reference` jobs。
4. 对 `operation: "edit-with-references"`，在 image-gen 调用中包含每个现有 `reference_files` 路径。
5. 将图像保存到确切的项目相对 `output` 路径。
6. 重新生成标记 `stale` 的 jobs；跳过标记 `complete` 的 jobs。
7. build 前运行 `npm run assets` 验证完成。

job manifest 是派生的。切勿手改；修订 `beats.json`、重新生成中文审核、批准新 hash、再跑 plan。

适配器回归检查：

```powershell
node scripts/codex-imagegen-compat-test.mjs
```
