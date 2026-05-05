# 重roll功能改进说明

## 修改概述

本次修改主要解决了以下问题：

1. **修复右键菜单问题**：当 swipe 消失时，右键菜单不能取消
2. **改变重roll行为**：在目标消息的 swipe 数组中添加新版本（模仿 SillyTavern 的行为）
3. **改进箭头按钮样式**：模仿 SillyTavern 在气泡栏的最左最右半透明悬浮

## 具体修改内容

### 1. ChatBox.jsx 修改

#### 1.1 重roll函数修改
- **行为**：调用 `sendMessage(userMessage.mes, message.floor)` 传入 targetFloor，触发在目标消息的swipe数组中添加新版本的逻辑

```javascript
// 重roll时传入 targetFloor
await sendMessage(userMessage.mes, message.floor);  // 传入 targetFloor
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

#### 2.1 恢复 sendMessage 中的重roll逻辑
重roll模式会：
- 不创建新的用户消息
- 使用目标楼层作为助手楼层
- 在 WebSocket complete 事件中，将新生成的内容添加到目标消息的 swipes 数组中

```javascript
if (isReroll) {
  // 重roll模式：不创建新用户消息楼层，直接使用目标楼层的上一条用户消息
  assistantFloor = targetFloor;
  nextFloor = targetFloor;
  
  // 不添加新的用户消息，只准备更新 AI 消息
  set({ isGenerating: true, wsConnection: null });
} else {
  // 正常模式：创建新的用户消息和 AI 消息
  nextFloor = get().getNextFloor(messages);
  userFloor = nextFloor;
  assistantFloor = nextFloor + 1;
  
  set({
    isGenerating: true,
    wsConnection: null,
    messages: [...messages, { /* 新用户消息 */ }]
  });
}
```

#### 2.2 恢复 WebSocket 消息处理中的重roll特殊逻辑
- 在 chunk 事件中，重roll模式会更新目标消息的 mes 字段（临时显示）
- 在 complete 事件中，重roll模式会将新生成的内容添加到目标消息的 swipes 数组中

```javascript
// complete 事件中的重roll处理
if (isReroll) {
  const existingSwipes = msg.swipes || [];
  const currentMes = msg.mes;
  
  let updatedSwipes = [...existingSwipes];
  if (!updatedSwipes.includes(currentMes)) {
    updatedSwipes.push(currentMes);
  }
  
  updatedSwipes.push(assistantMessage);
  
  return {
    ...msg,
    mes: assistantMessage,
    swipes: updatedSwipes,
    swipe_id: updatedSwipes.length - 1
  };
}
```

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
1. 右键菜单在滚动时不会自动关闭
2. Swipe 按钮样式不够美观，不符合 SillyTavern 的风格

### 修改后的效果
1. **重roll行为更符合预期**：每次重roll都会在目标消息的 swipe 数组中添加新版本
2. **右键菜单更稳定**：滚动时会自动关闭，避免界面混乱
3. **Swipe 按钮更美观**：半透明悬浮效果，左右分布，模仿 SillyTavern 的设计

## 技术细节

### 重roll的工作流程

SillyTavern 的重roll行为是：
- 忽略当前 AI 回复
- 使用上一条用户消息重新发送给 LLM
- 在目标消息的 swipe 数组中添加新生成的版本

这样做的好处：
1. **保持消息历史清晰**：每次重roll都在同一楼层添加新版本
2. **便于比较**：可以通过 swipe 切换查看不同版本的回复
3. **符合用户预期**：重roll就是“再来一次”，生成新的备选回复

### Swipe 功能的作用

Swipe 功能用于：
- 手动切换同一消息的多个版本
- 重roll时添加新的版本
- 通过 API 或其他方式添加的多个版本

## 测试建议

1. **测试重roll功能**：
   - 右键点击 AI 消息，选择“重roll”
   - 观察是否在目标消息的 swipe 数组中添加了新版本
   - 确认可以通过 swipe 按钮切换不同版本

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
   - 确认重roll后是否添加了新的 swipe 版本

## 相关文件

- `frontend/src/components/Mid/ChatBox/ChatBox.jsx`
- `frontend/src/Store/Mid/ChatBoxSlice.jsx`
- `frontend/src/components/Mid/ChatBox/ChatBox.css`
- `frontend/src/styles/context-menu.css`
