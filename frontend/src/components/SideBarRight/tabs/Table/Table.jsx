import React, { useState, useEffect } from 'react';
import { useTableStore } from '../../../../Store/SideBarRight';
import './Table.css';

const Table = () => {
  // ✅ 从 Zustand store 获取状态和方法
  const { 
    tags,
    isLoading,
    currentRole,
    currentChat,
    loadTags,
    updateTags,
    addTag,
    deleteTag,
    moveLeft,
    moveRight,
    editTag,
    refresh
  } = useTableStore();

  // 本地 UI 状态（不需要持久化）
  const [editingIndex, setEditingIndex] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [newTagInput, setNewTagInput] = useState('');

  // 监听角色/聊天变化，自动加载数据
  useEffect(() => {
    if (currentRole) {
      loadTags(currentRole, currentChat);
    }
  }, [currentRole, currentChat, loadTags]);

  // 开始编辑标签
  const handleStartEdit = (index, value) => {
    setEditingIndex(index);
    setEditValue(value);
  };

  // 保存编辑
  const handleSaveEdit = () => {
    if (editingIndex === null) return;
    
    editTag(editingIndex, editValue);
    setEditingIndex(null);
    setEditValue('');
  };

  // 取消编辑
  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditValue('');
  };

  // 添加新标签（支持批量输入）
  const handleAddTag = () => {
    const input = newTagInput.trim();
    if (!input) return;

    // 智能分割：支持空格、逗号、分号作为分隔符
    const newTagsList = input
      .split(/[\s,;，；]+/)
      .filter(tag => tag.trim() !== '')
      .map(tag => tag.trim());

    addTag(newTagsList);
    setNewTagInput('');
  };

  // 如果没有角色，显示提示
  if (!currentRole) {
    return (
      <div className="table-panel">
        <div className="tab-header">
          <span className="title-text">动态表格</span>
        </div>
        <div className="empty-table">
          <p>📊</p>
          <p>请选择一个角色</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-panel">
      <div className="tab-header">
        <span className="title-text">动态表格</span>
        <div className="header-actions">
          <span className="table-info">
            {tags.length} 个标签
          </span>
          <button 
            className="refresh-btn"
            onClick={refresh}
            disabled={isLoading}
            title="刷新数据"
          >
            {isLoading ? '⏳' : '🔄'}
          </button>
        </div>
      </div>

      <div className="table-container">
        {/* 标签列表 */}
        <div className="tags-container">
          {tags.length === 0 ? (
            <div className="no-tags-hint">
              暂无标签，请在下方添加
            </div>
          ) : (
            tags.map((tag, index) => (
              <div 
                key={index} 
                className={`tag-item ${editingIndex === index ? 'editing' : ''}`}
              >
                {editingIndex === index ? (
                  // 编辑模式
                  <div className="tag-edit-container">
                    <input
                      type="text"
                      className="tag-edit-input"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveEdit();
                        if (e.key === 'Escape') handleCancelEdit();
                      }}
                      onBlur={handleSaveEdit}
                      autoFocus
                    />
                  </div>
                ) : (
                  // 显示模式
                  <>
                    <span 
                      className="tag-text"
                      onDoubleClick={() => handleStartEdit(index, tag)}
                      title="双击编辑"
                    >
                      {tag}
                    </span>
                    <div className="tag-actions">
                      <button 
                        className="tag-action-btn move-left"
                        onClick={() => moveLeft(index)}
                        disabled={index === 0}
                        title="左移"
                      >
                        ◀
                      </button>
                      <button 
                        className="tag-action-btn move-right"
                        onClick={() => moveRight(index)}
                        disabled={index === tags.length - 1}
                        title="右移"
                      >
                        ▶
                      </button>
                      <button 
                        className="tag-action-btn delete"
                        onClick={() => deleteTag(index)}
                        title="删除"
                      >
                        ✕
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* 添加新标签输入框 */}
        <div className="add-tag-container">
          <input
            type="text"
            className="add-tag-input"
            placeholder="输入标签（支持空格/逗号分隔多个）..."
            value={newTagInput}
            onChange={(e) => setNewTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTag();
            }}
          />
          <button 
            className="add-tag-btn"
            onClick={handleAddTag}
            disabled={!newTagInput.trim()}
          >
            + 添加
          </button>
        </div>
      </div>
    </div>
  );
};

export default Table;
