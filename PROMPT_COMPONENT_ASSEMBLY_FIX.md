# 预设组件组装修复说明

## 问题描述

之前的实现中，`PromptAssembler` **完全没有使用预设组件（promptComponents）**，而是按照固定的 SillyTavern 规范组装提示词。这导致：

1. ❌ 用户自定义的预设组件被忽略
2. ❌ 预设中的自定义指令、系统提示等无法生效
3. ❌ 只能使用硬编码的组装逻辑，缺乏灵活性

---

## 修复方案

### 核心思路

**根据预设组件动态组装提示词**，而不是使用固定的 SillyTavern 规范。

### 架构设计

```
前端发送 presetConfig
    ↓
后端接收 promptComponents 数组
    ↓
检测是否有预设组件
    ├─ 有 → 使用 _assemble_prompt_from_components() 动态组装
    └─ 无 → 使用默认的 PromptAssembler（SillyTavern 规范）
```

---

## 实现细节

### 1. 修改 `_assemble_prompt()` 函数

**文件**: `backend/services/chat_workflow_service.py`

#### 修复前
```python
def _assemble_prompt(...):
    # ❌ 直接使用固定的 PromptAssembler
    messages = self.prompt_assembler.assemble(
        character=character,
        chat_history=chat_history,
        user_input=user_message,
        active_entries=active_entries,
        config=config
    )
    return messages
```

#### 修复后
```python
def _assemble_prompt(...):
    preset_config = request_data.get("presetConfig", {})
    prompt_components = preset_config.get("promptComponents", [])
    
    # ✅ 如果有预设组件，使用预设组件组装
    if prompt_components and len(prompt_components) > 0:
        return self._assemble_prompt_from_components(
            character,
            chat_history,
            user_message,
            active_entries,
            prompt_components,
            debug_prompt
        )
    else:
        # ✅ 否则使用默认的 SillyTavern 规范组装
        print(f"[PromptAssembler] ⚠️ 未检测到预设组件，使用默认SillyTavern规范")
        return self.prompt_assembler.assemble(...)
```

---

### 2. 新增 `_assemble_prompt_from_components()` 函数

**功能**：根据预设组件列表动态组装提示词

**流程**：
1. 过滤出启用的组件（`enabled=True`）
2. 按顺序处理每个组件
3. 替换模板变量（如 `{{char}}`, `{{description}}` 等）
4. 根据组件类型创建对应的消息（System/Human/AI）
5. 最后添加用户输入（如果还没有）

**代码示例**：
```python
def _assemble_prompt_from_components(...):
    messages = []
    
    # 按顺序处理每个启用的组件
    enabled_components = [comp for comp in prompt_components if comp.get('enabled', True)]
    
    for component in enabled_components:
        comp_name = component.get('name', 'Unknown')
        comp_type = component.get('type', 'text')
        comp_content = component.get('content', '')
        
        # 替换模板变量
        processed_content = self._process_component_content(
            comp_content,
            character,
            chat_history,
            user_message,
            active_entries
        )
        
        # 跳过空内容
        if not processed_content or processed_content.strip() == "":
            continue
        
        # 根据组件类型创建消息
        if comp_type == 'system':
            messages.append(SystemMessage(content=processed_content))
        elif comp_type == 'user':
            messages.append(HumanMessage(content=processed_content))
        elif comp_type == 'assistant':
            messages.append(AIMessage(content=processed_content))
        else:
            messages.append(SystemMessage(content=processed_content))
    
    # 最后添加用户输入
    if not messages or not isinstance(messages[-1], HumanMessage):
        messages.append(HumanMessage(content=user_message))
    
    return messages
```

---

### 3. 新增 `_process_component_content()` 函数

**功能**：处理组件内容，替换模板变量

**支持的变量**：

| 变量 | 说明 | 示例 |
|------|------|------|
| `{{char}}` | 角色名称 | `GPT` |
| `{{user}}` | 用户名称 | `User` |
| `{{description}}` | 角色描述 | `你是一个AI助手...` |
| `{{personality}}` | 角色性格 | `友好、专业` |
| `{{scenario}}` | 场景设定 | `在一个咖啡馆里` |
| `{{mes_example}}` | 对话示例 | `<START>\nUser: ...` |
| `{{first_mes}}` | 第一条消息 | `你好！我是...` |
| `{{history}}` | 聊天历史 | `User: ...\nGPT: ...` |
| `{{world_info}}` | 世界书信息 | `[世界观]\n...` |

**代码示例**：
```python
def _process_component_content(self, content, character, ...):
    # 替换角色相关变量
    content = content.replace('{{char}}', character.name)
    content = content.replace('{{description}}', character.description)
    content = content.replace('{{personality}}', character.personality)
    
    # 替换聊天历史
    if '{{history}}' in content:
        history_text = self._format_chat_history(chat_history)
        content = content.replace('{{history}}', history_text)
    
    # 替换世界书信息
    if '{{world_info}}' in content and active_entries:
        world_info_text = self._format_world_info(active_entries)
        content = content.replace('{{world_info}}', world_info_text)
    
    return content
```

---

### 4. 新增辅助函数

#### `_format_chat_history()`
格式化聊天历史为文本：
```
User: 你好
Assistant: 你好！有什么可以帮助你的吗？
User: 今天天气怎么样？
```

#### `_format_world_info()`
格式化世界书信息为文本：
```
[世界观]
这是一个奇幻世界...

[地点]
咖啡馆位于市中心...
```

---

## 调试输出

启用 `debugPrompt: true` 时，后端会输出详细的调试信息：

```
================================================================================
[Prompt Debug] 🧩 预设组件配置
================================================================================
[Prompt Debug] 组件数量: 6
  1. Main Prompt (enabled=True, type=system)
  2. Character Description (enabled=True, type=system)
  3. World Info (enabled=True, type=system)
  4. Chat History (enabled=True, type=text)
  5. Author's Note (enabled=True, type=system)
  6. Post-History Instructions (enabled=False, type=system)
================================================================================

[Prompt Debug] 🔄 开始组装 5 个启用的组件

[Prompt Debug] --- 组件 1: Main Prompt ---
  类型: system
  内容长度: 150 字符
  处理后长度: 150 字符
  完整内容:
  你是一个专业的角色扮演AI助手...

[Prompt Debug] --- 组件 2: Character Description ---
  类型: system
  内容长度: 300 字符
  处理后长度: 300 字符
  预览:
  [Character('GPT')]
  你是一个AI助手...
  ...

[Prompt Debug] ✅ 组装完成，总消息数: 5
================================================================================
```

---

## 预设组件数据结构

### 前端发送的格式

```javascript
presetConfig: {
  selectedPreset: "MyPreset",
  parameters: {
    temperature: 0.8,
    max_tokens: 2000
  },
  promptComponents: [
    {
      name: "Main Prompt",
      type: "system",
      content: "你是一个专业的角色扮演AI助手...",
      enabled: true,
      order: 0
    },
    {
      name: "Character Description",
      type: "system",
      content: "[Character('{{char}}')]\n{{description}}\n\nPersonality: {{personality}}",
      enabled: true,
      order: 1
    },
    {
      name: "Chat History",
      type: "text",
      content: "{{history}}",
      enabled: true,
      order: 2
    },
    {
      name: "User Input",
      type: "user",
      content: "",  // 空内容，后端会自动添加
      enabled: true,
      order: 3
    }
  ]
}
```

### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | string | 组件名称（用于显示和调试） |
| `type` | string | 消息类型：`system`, `user`, `assistant`, `text` |
| `content` | string | 组件内容，支持模板变量 |
| `enabled` | boolean | 是否启用该组件 |
| `order` | number | 组件的顺序（从小到大） |

---

## 测试步骤

### 1. 测试预设组件组装

1. 在前端选择一个包含多个组件的预设
2. 发送一条消息
3. 检查后端控制台输出：
   ```
   [Prompt Debug] 🧩 预设组件配置
   [Prompt Debug] 组件数量: 6
   [Prompt Debug] 🔄 开始组装 5 个启用的组件
   [Prompt Debug] ✅ 组装完成，总消息数: 5
   ```
4. 确认每个组件都被正确处理

### 2. 测试模板变量替换

1. 在预设组件中使用 `{{char}}`, `{{description}}` 等变量
2. 发送消息
3. 检查调试输出中的"处理后长度"和"完整内容"
4. 确认变量已被正确替换

### 3. 测试禁用组件

1. 在预设中禁用某个组件（`enabled: false`）
2. 发送消息
3. 检查调试输出，确认该组件被跳过

### 4. 测试回退机制

1. 选择一个没有预设组件的预设（或清空组件）
2. 发送消息
3. 检查后端日志：
   ```
   [PromptAssembler] ⚠️ 未检测到预设组件，使用默认SillyTavern规范
   ```
4. 确认使用了默认的 PromptAssembler

---

## 相关文件清单

### 后端文件
- `backend/services/chat_workflow_service.py`
  - 修改 `_assemble_prompt()` - 添加预设组件检测
  - 新增 `_assemble_prompt_from_components()` - 基于预设组件组装
  - 新增 `_process_component_content()` - 模板变量替换
  - 新增 `_format_chat_history()` - 格式化聊天历史
  - 新增 `_format_world_info()` - 格式化世界书信息

### 前端文件
- `frontend/src/Store/Mid/ChatBoxSlice.jsx`
  - 发送 `presetConfig.promptComponents` 到后端

---

## 注意事项

### ⚠️ 重要提醒

1. **组件顺序很重要**
   - 组件按 `order` 字段从小到大处理
   - 确保系统提示在聊天历史之前
   - 用户输入应该在最后

2. **模板变量的大小写**
   - 变量名区分大小写：`{{char}}` ≠ `{{Char}}`
   - 建议使用小写

3. **空内容的处理**
   - 内容为空的组件会被自动跳过
   - 可以用作占位符

4. **兼容性**
   - 如果没有预设组件，会自动回退到 SillyTavern 规范
   - 保证向后兼容

---

## 未来改进方向

1. **更多模板变量**
   - `{{date}}`: 当前日期
   - `{{time}}`: 当前时间
   - `{{random}}`: 随机数
   - `{{counter}}`: 计数器

2. **条件渲染**
   - 支持 `{{#if variable}}...{{/if}}` 语法
   - 根据条件显示/隐藏组件

3. **循环渲染**
   - 支持 `{{#each entries}}...{{/each}}` 语法
   - 遍历世界书条目

4. **自定义函数**
   - 支持调用 Python 函数处理内容
   - 例如：`{{uppercase text}}`, `{{lowercase text}}`

5. **性能优化**
   - 缓存模板替换结果
   - 避免重复计算
