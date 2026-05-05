# 重roll功能改进说明

## 修改概述

本次修改主要解决了以下问题：

1. **修复右键菜单问题**：当 swipe 消失时，右键菜单不能取消
2. **改变重roll行为**：从添加 swipe 版本改为发送新消息（模仿 SillyTavern 的行为）
3. **改进箭头按钮样式**：模仿 SillyTavern 在气泡栏的最左最右半透明悬浮

## 具体修改内容

### 1. ChatBox.jsx 修改

#### 1.1 重roll函数修改
- **原行为**：调用 `sendMessage(userMessage.mes, message.floor)` 传入 targetFloor，触发 swipe 添加逻辑
- **新行为**：调用 `sendMessage(userMessage.mes)` 不传入 targetFloor，创建新的消息对

```javascript
// 修改前
await sendMessage(userMessage.mes, message.floor);  // 传入 targetFloor

// 修改后
await sendMessage(userMessage.mes);  // 不传入 targetFloor，创建新消息
```

#### 1.2 右键菜单关闭逻辑增强
添加了滚动监听，防止滚动时菜单不关闭：

```javascript
if (contextMenu.visible) {
  document.addEventListener('mousedown', handleClickOutside);
  // ✅ 添加滚动监听，防止滚动时菜单不关闭
  document.addEventListener('scroll', closeContextMenu, true);
}
```

### 2. ChatBoxSlice.jsx 修改

#### 2.1 简化 sendMessage 逻辑
移除了重roll模式的特殊处理，现在无论是否重roll，都创建新的消息对：

```javascript
// 修改前：根据 isReroll 分别处理
if (isReroll) {
  // 重roll模式：更新现有消息
} else {
  // 正常模式：创建新消息
}

// 修改后：统一创建新消息
nextFloor = get().getNextFloor(messages);
userFloor = nextFloor;
assistantFloor = nextFloor + 1;
```

#### 2.2 移除 WebSocket 消息处理中的重roll特殊逻辑
- 移除了 chunk 事件中的重roll特殊处理
- 移除了 complete 事件中的 swipes 数组更新逻辑
- 统一使用正常的消息创建流程

### 3. ChatBox.css 修改

#### 3.1 Swipe 控制按钮样式改进
模仿 SillyTavern 的半透明悬浮效果：

```css
.swipe-controls {
  justify-content: space-between; /* ✅ 左右分布 */
  width: 100%; /* ✅ 占满宽度 */
}

.swipe-button {
  background: rgba(255, 255, 255, 0.15); /* ✅ 半透明背景 */
  backdrop-filter: blur(8px); /* ✅ 毛玻璃效果 */
  opacity: 0.7; /* ✅ 默认半透明 */
}

.swipe-button:hover:not(:disabled) {
  opacity: 1; /* ✅ hover 时完全不透明 */
}
```

#### 3.2 深色主题适配
```css
[data-color-theme='dark'] .swipe-button {
  background: rgba(0, 0, 0, 0.3);
  border-color: rgba(255, 255, 255, 0.1);
}
```

## 用户体验改进

### 修改前的问题
1. 重roll会在当前消息添加新的 swipe 版本，导致消息历史混乱
2. 右键菜单在滚动时不会自动关闭
3. Swipe 按钮样式不够美观，不符合 SillyTavern 的风格

### 修改后的效果
1. **重roll行为更符合预期**：每次重roll都会创建新的消息对，保持消息历史的清晰
2. **右键菜单更稳定**：滚动时会自动关闭，避免界面混乱
3. **Swipe 按钮更美观**：半透明悬浮效果，左右分布，模仿 SillyTavern 的设计

## 技术细节

### 为什么改为发送新消息？

SillyTavern 的重roll行为是：
- 忽略当前 AI 回复
- 使用上一条用户消息重新发送给 LLM
- 创建新的消息对（用户消息 + AI 回复）

这样做的好处：
1. **保持消息历史清晰**：每次重roll都是独立的消息对
2. **便于回溯**：可以看到所有尝试过的回复
3. **符合用户预期**：重roll就是"再来一次"，而不是"替换当前回复"

### Swipe 功能的保留

虽然重roll不再使用 swipe，但 swipe 功能仍然保留用于：
- 手动切换已有的多个版本
- 通过 API 或其他方式添加的多个版本
- 未来可能的其他用途

## 测试建议

1. **测试重roll功能**：
   - 右键点击 AI 消息，选择"重roll"
   - 观察是否创建了新的消息对
   - 确认旧消息保持不变

2. **测试右键菜单**：
   - 打开右键菜单后滚动页面
   - 确认菜单是否自动关闭

3. **测试 Swipe 按钮**：
   - 检查按钮是否左右分布
   - 检查半透明效果是否正常
   - 检查 hover 效果是否流畅

4. **测试键盘快捷键**：
   - 使用左右箭头键切换 swipe
   - 确认最后一个版本时按右键是否触发重roll

## 相关文件

- `frontend/src/components/Mid/ChatBox/ChatBox.jsx`
- `frontend/src/Store/Mid/ChatBoxSlice.jsx`
- `frontend/src/components/Mid/ChatBox/ChatBox.css`
- `frontend/src/styles/context-menu.css`
