# OpenMontage 只读上游说明

## 关系

BeatDirector 把 OpenMontage 当作只读知识参考，不把它作为代码、运行时、子模块或素材生成依赖。

- 仓库：`https://github.com/calesthio/OpenMontage.git`
- 许可证：AGPL-3.0
- 参考提交：`e0bfcb44a64b5b71ad69a375be86d08cd6ab2881`

## 独立实现的概念

- Hero Frame 和完整镜头说明
- 主观风格词转成可见参数
- 分层 Shot Prompt
- 景别、运动和时长变化检查
- Visual System 与 CSS 变量桥接
- 语音时间与动画 Landmark 对齐思想
- 审核看板的信息架构

这些能力均用 BeatDirector 自己的数据模型和 JavaScript 重新实现，没有复制 OpenMontage 源码、Prompt 原文、YAML 风格包或 React 组件。

## 明确拒绝

- Python 总流水线
- Remotion 渲染器
- Backlot 服务端
- TTS、音乐、视频和素材供应商
- ComfyUI、GPU 与外部模型工具

## 更新方法

```powershell
node src\cli\beat-director.mjs upstream-check --path I:\Project\Git\OpenMontage
```

命令只读取 Git 提交和选定文件哈希，输出 `copied_files: 0`。发现更新后先人工分析，再决定是否独立实现新的规则。
