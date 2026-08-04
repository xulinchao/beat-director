# 对比动画 Recipe

对比不是把两张卡同时摆出来，而是让观众依次看懂 A、B，再看见两者关系。

## `contrast-sequence`

当 `card.type` 为 `contrast` 且 `lines` 恰好包含两个非空项目时自动启用：

```json
{
  "type": "contrast",
  "title": "真正的平衡是主动取舍",
  "lines": ["只追求产量", "为创造留出空间"],
  "variant": "left-right"
}
```

- `lines[0]`：甲侧。
- `lines[1]`：乙侧。
- `title`：可选的最终关系或结论；在两侧完成后接管焦点。
- 默认布局：`left-right`。
- 上下布局：`variant` 使用 `top-bottom`、`split-vertical` 或 `stacked`。
- 显式左右布局：`variant` 可使用 `left-right` 或 `split-horizontal`。

对比卡少于或多于两侧会阻断质量检查。结论不要作为第三个 `line`；写入 `title`，或另起结论卡。

## 动画顺序

```text
分界建立
→ 甲侧进入并成为主焦点
→ 甲侧弱化
→ 乙侧进入并接管焦点
→ 可选结论进入，两侧转为证据
```

两侧不同时进行高强度运动。Recipe 只消费主题语义色：底板使用 `surface-muted`，分界使用 `border`，当前侧强调线与结论使用 `accent` / `accent-soft`。不得为 A/B 随机生成两种强色。

## 适用边界

适合：

- 「不是 A，而是 B」。
- 旧方法与新方法。
- 成本与收益、现状与目标等成对关系。

不适合：

- 三项以上并列；使用集合列表或拆 Beat。
- 有明确步骤先后的 A → B；使用 `list-sequence`，后续再使用流程 Recipe。
- 原因触发结果；后续使用因果 Recipe，不能用并列对比冒充因果。

## 验收

1. 甲、乙两侧文本完整且没有第三侧。
2. 乙侧出现前不可泄露。
3. 乙侧进入时甲侧已经停止主要运动并弱化。
4. 有结论时，两侧在结论入场前完成并转为次要证据。
5. 最终帧仍能一眼辨认 A/B 关系，文字不溢出、主视图已让位。
