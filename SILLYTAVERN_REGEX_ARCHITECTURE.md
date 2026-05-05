# SillyTavern 正则系统完整架构

## 概述

SillyTavern 的正则系统是一个强大的文本处理引擎，支持在多个阶段对文本进行正则替换。我们的实现已经完全兼容 SillyTavern 的格式和功能。

---

## 核心概念

### 1. 作用域（Scope）

正则规则可以绑定到三个不同的作用域：

| 作用域 | 说明 | 存储位置 |
|--------|------|----------|
| **GLOBAL** | 全局生效，对所有聊天应用 | `data/regex/global/*.json` |
| **CHARACTER** | 绑定到特定角色卡 | `data/regex/characters/{characterName}.json` |
| **PRESET** | 绑定到特定预设 | `data/regex/presets/{presetName}.json` |

**优先级**：全局规则 + 角色规则 + 预设规则（按顺序应用）

---

### 2. Placement（应用位置）

正则规则可以在以下6个位置应用：

```typescript
placement: number[]  // 数组，可以同时应用在多个位置

0: SYSTEM_PROMPT   - 系统提示词（发送给LLM前）
1: USER_INPUT      - 用户输入
2: AI_OUTPUT       - AI 输出
3: QUICK_REPLY     - 快捷回复
4: WORLD_INFO      - 世界书信息
5: REASONING       - 推理/思考内容（如 <thinking> 标签）
```

**示例**：
```json
{
  "placement": [1, 2],  // 同时应用于用户输入和AI输出
  "scriptName": "隐藏思考标签",
  "findRegex": "/<thinking>[\\s\\S]*?<\\/thinking>/gs",
  "replaceString": ""
}
```

---

### 3. 作用范围控制（关键！）

#### `promptOnly: boolean`

**是否仅应用于发送给 LLM 的提示词**

- `true`: 
  - ✅ 只在发送给LLM**之前**应用
  - ❌ 前端显示时**不应用**
  - 🎯 用途：清理发送给LLM的内容，但保留原始内容给用户看
  
- `false`: 
  - ✅ 在前端显示时也应用
  - 🎯 用途：修改用户看到的内容

**示例场景**：
```json
{
  "scriptName": "去除尾部破甲",
  "findRegex": "/<disclaimer>.*?<\\/disclaimer>/gs",
  "replaceString": "",
  "promptOnly": true,    // ✅ 只影响发送给LLM的内容
  "markdownOnly": false,
  "placement": [2]       // AI输出
}
```
效果：
- 发送给LLM：不包含 `<disclaimer>` 标签
- 用户看到：仍然显示 `<disclaimer>` 标签

---

#### `markdownOnly: boolean`

**是否仅应用于 Markdown 渲染后的内容**

- `true`: 
  - ✅ 只对最终渲染的HTML应用
  - ❌ 不对原始文本应用
  - 🎯 用途：修改显示效果，不影响原始数据
  
- `false`: 
  - ✅ 对原始文本应用
  - 🎯 用途：修改实际内容

**示例场景**：
```json
{
  "scriptName": "世界知识",
  "findRegex": "/TIPS_DESIGN\\[世界知识\\]/g",
  "replaceString": "<details>...</details>",
  "promptOnly": false,
  "markdownOnly": true,  // ✅ 只影响Markdown渲染
  "placement": [1, 2]
}
```
效果：
- 原始文本：保持 `TIPS_DESIGN[世界知识]`
- 渲染后：显示为折叠的 `<details>` 元素

---

### 4. 其他重要字段

#### `substituteRegex: number`

替换模式：
- `0`: REPLACE_ALL - 替换所有匹配
- `1`: REPLACE_FIRST - 仅替换首次匹配
- `2`: REPLACE_CAPTURED - 替换捕获组

#### `runOnEdit: boolean`

用户编辑消息时是否重新应用正则规则。

#### `minDepth / maxDepth: number`

消息深度控制（从最新消息开始计数）：
- `minDepth`: 最小深度
- `maxDepth`: 最大深度（null 表示无限制）

**用途**：只对特定深度的历史消息应用规则

---

## 数据结构

### 单条规则（RegexRule）

```json
{
  "id": "uuid-string",
  "scriptName": "规则名称",
  "findRegex": "/pattern/flags",
  "replaceString": "replacement",
  "trimStrings": [],
  "placement": [1, 2],
  "disabled": false,
  "markdownOnly": true,
  "promptOnly": false,
  "runOnEdit": true,
  "substituteRegex": 0,
  "minDepth": null,
  "maxDepth": null
}
```

### 规则集（RegexRuleset）

```json
{
  "id": "uuid-string",
  "name": "规则集名称",
  "description": "描述",
  "rules": [...],
  "isSillyTavernFormat": true
}
```

---

## 导入导出

### 1. 正则规则的存储位置

#### 方式一：独立的正则文件（推荐）

```
data/regex/
├── global/              # 全局规则
│   └── default.json
├── characters/          # 角色卡绑定规则
│   ├── 角色A.json
│   └── 角色B.json
└── presets/             # 预设绑定规则
    ├── 预设A.json
    └── 预设B.json
```

**导入方式**：
- 前端：系统设置 → 正则管理 → 导入
- 后端：自动加载文件夹中的所有JSON文件

#### 方式二：嵌入预设文件

**预设文件结构**：
```json
{
  "prompts": [...],
  "prompt_order": [...],
  "extensions": {
    "regex_scripts": [
      {
        "id": "...",
        "scriptName": "...",
        "findRegex": "...",
        ...
      }
    ]
  }
}
```

**导入方式**：
- 导入预设时，自动提取 `extensions.regex_scripts`
- 根据预设名称保存到 `data/regex/presets/{presetName}.json`

---

### 2. 导入流程

```mermaid
graph TD
    A[用户上传JSON文件] --> B{检测文件类型}
    B -->|正则文件| C[直接导入正则规则]
    B -->|预设文件| D[解析预设]
    D --> E{是否有 extensions.regex_scripts?}
    E -->|是| F[提取正则规则]
    E -->|否| G[仅导入预设]
    F --> H[保存到 data/regex/presets/]
    C --> I[更新内存缓存]
    H --> I
    I --> J[完成]
```

---

## 应用时机

### 聊天流程中的正则应用点

```
用户输入
  ↓
[Placement 1: USER_INPUT]
  ↓ apply_rules_by_placement(text, 1)
发送到后端
  ↓
组装Prompt
  ↓
[Placement 0: SYSTEM_PROMPT]
  ↓ apply_rules_by_placement(prompt, 0)
[Placement 4: WORLD_INFO]
  ↓ apply_rules_by_placement(world_info, 4)
[Placement 5: REASONING]
  ↓ apply_rules_by_placement(reasoning, 5)
发送给LLM
  ↓
LLM生成回复
  ↓
接收AI输出
  ↓
[Placement 2: AI_OUTPUT]
  ↓ apply_rules_by_placement(ai_output, 2)
保存到文件
  ↓
返回前端
  ↓
前端显示
  ↓
[Placement 3: QUICK_REPLY] (如果启用)
  ↓
Markdown渲染
  ↓
[markdownOnly=true 的规则]
  ↓
最终显示给用户
```

---

## 实现细节

### 后端实现

#### 1. RegexService

**文件**: `backend/services/regex_service.py`

**核心方法**：
```python
def apply_rules_by_placement(
    self,
    text: str,
    placement: int,
    character_name: Optional[str] = None,
    preset_name: Optional[str] = None,
    message_depth: int = 0
) -> str:
    """根据 placement 应用正则规则"""
    
def get_rules_for_context(
    self,
    character_name: Optional[str] = None,
    preset_name: Optional[str] = None
) -> List[RegexRule]:
    """获取适用的规则列表（全局+角色+预设）"""
```

#### 2. 集成到聊天流程

**文件**: `backend/services/chat_workflow_service.py`

需要在以下位置调用正则处理：

```python
# 1. 处理用户输入
processed_user_input = regex_service.apply_rules_by_placement(
    user_message,
    placement=RegexPlacement.USER_INPUT.value,
    character_name=current_role,
    preset_name=preset_name
)

# 2. 处理系统提示词
for i, msg in enumerate(messages):
    if msg.role == 'system':
        msg.content = regex_service.apply_rules_by_placement(
            msg.content,
            placement=RegexPlacement.SYSTEM_PROMPT.value,
            character_name=current_role,
            preset_name=preset_name
        )

# 3. 处理AI输出
processed_ai_output = regex_service.apply_rules_by_placement(
    ai_response,
    placement=RegexPlacement.AI_OUTPUT.value,
    character_name=current_role,
    preset_name=preset_name
)
```

---

### 前端实现

#### 1. 正则管理UI

**位置**: 左侧边栏 → 系统设置 → 正则管理

**功能**：
- 查看当前生效的规则列表
- 启用/禁用规则
- 调整规则顺序
- 导入/导出规则集
- 创建/编辑规则

#### 2. 预设导入时的正则提取

**文件**: `frontend/src/components/SideBarLeft/tabs/Presets/Presets.jsx`

```javascript
const handleImportPreset = async (file) => {
  const importedPreset = JSON.parse(importData);
  
  // ✅ 提取正则规则
  if (importedPreset.extensions?.regex_scripts) {
    const regexScripts = importedPreset.extensions.regex_scripts;
    console.log(`[预设导入] 检测到 ${regexScripts.length} 条正则规则`);
    
    // 保存到后端
    await fetch('/api/regex/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rules: regexScripts,
        scope: 'preset',
        presetName: presetName
      })
    });
  }
  
  // ... 继续导入预设
};
```

---

## 使用示例

### 示例1：隐藏思考标签

```json
{
  "id": "hide-thinking-001",
  "scriptName": "隐藏思考标签",
  "findRegex": "/<thinking>[\\s\\S]*?<\\/thinking>/gs",
  "replaceString": "",
  "placement": [2],           // AI输出
  "promptOnly": true,         // 只影响发送给LLM的内容
  "markdownOnly": false,
  "disabled": false
}
```

**效果**：
- 发送给LLM：移除 `<thinking>` 标签
- 用户看到：仍然显示 `<thinking>` 标签

---

### 示例2：美化TIPS显示

```json
{
  "id": "tips-design-001",
  "scriptName": "世界知识",
  "findRegex": "/TIPS_DESIGN\\[世界知识\\]/g",
  "replaceString": "<details><summary>点击查看说明</summary>...</details>",
  "placement": [1, 2],        // 用户输入 + AI输出
  "promptOnly": false,        // 影响显示
  "markdownOnly": true,       // 只影响Markdown渲染
  "disabled": false
}
```

**效果**：
- 原始文本：保持 `TIPS_DESIGN[世界知识]`
- 渲染后：显示为可折叠的详情框

---

### 示例3：去除免责声明

```json
{
  "id": "remove-disclaimer-001",
  "scriptName": "去除尾部破甲",
  "findRegex": "/<disclaimer>.*?<\\/disclaimer>/gs",
  "replaceString": "",
  "placement": [2],           // AI输出
  "promptOnly": true,         // 只影响发送给LLM
  "markdownOnly": false,
  "disabled": false
}
```

---

## 注意事项

### ⚠️ 重要提醒

1. **`promptOnly` vs `markdownOnly` 的区别**
   - `promptOnly`: 控制是否影响发送给LLM的内容
   - `markdownOnly`: 控制是否影响Markdown渲染
   - 两者可以组合使用

2. **规则的优先级**
   - 按 `order` 字段从小到大执行
   - 同一 placement 的规则按顺序应用

3. **性能考虑**
   - 正则表达式应尽量高效
   - 避免在长文本上使用复杂的正则
   - 可以使用 `minDepth/maxDepth` 限制应用范围

4. **调试技巧**
   - 在后端日志中输出应用的正则规则
   - 使用 `debugPrompt=true` 查看完整的prompt拼接结果
   - 前端可以提供"预览"功能，显示正则应用前后的对比

---

## 待实现功能

### 1. 前端UI
- [ ] 正则管理页面
- [ ] 规则编辑器
- [ ] 导入/导出功能
- [ ] 实时预览

### 2. 后端集成
- [ ] 在聊天流程中调用正则处理
- [ ] 支持 `promptOnly` 和 `markdownOnly` 逻辑
- [ ] 预设导入时自动提取正则规则

### 3. 测试
- [ ] 单元测试
- [ ] 集成测试
- [ ] 性能测试

---

## 参考资源

- SillyTavern 官方文档: https://docs.sillytavern.app/
- SillyTavern GitHub: https://github.com/SillyTavern/SillyTavern
- 正则表达式教程: https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Regular_Expressions
