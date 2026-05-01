1// frontend-react/src/components/SideBarLeft/tabs/CharacterCard/CharacterCard.jsx
import React, { useState, useEffect, useRef, useCallback, memo } from 'react'; // ✅ 保留 useState 用于 exportFormat
import { useCharacterStore, useCharacterCardUIStore } from '../../../../Store/SideBarLeft'; // ✅ 新增
import useChatBoxStore from '../../../../Store/Mid/ChatBoxSlice';
import './CharacterCard.css';

// 优化的角色卡片项组件 - 使用 memo 和 useCallback
const CharacterItem = memo(({ character, isSelected, onSelect }) => {
  const handleImageError = useCallback((e) => {
    e.target.style.display = 'none';
    e.target.nextSibling.style.display = 'flex';
  }, []);

  const handleClick = useCallback(() => {
    onSelect(character);
  }, [onSelect, character]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(character);
    }
  }, [onSelect, character]);

  return (
    <div 
      className={`character-item ${isSelected ? 'selected' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
    >
      {/* 角色头像 */}
      <div className="character-avatar-wrapper">
        {character.avatarPath ? (
          <img
            src={character.avatarPath}
            alt={character.name}
            className="character-avatar-img"
            onError={handleImageError}
            loading="lazy" // 懒加载图片
          />
        ) : null}
        <div className="character-avatar-placeholder" style={{ display: character.avatarPath ? 'none' : 'flex' }}>
          {character.name.charAt(0).toUpperCase()}
        </div>
      </div>

      {/* 角色信息 */}
      <div className="character-info">
        <div className="character-name">{character.name}</div>
        {character.description && (
          <div className="character-desc">{character.description.substring(0, 50)}...</div>
        )}
        {character.tags && character.tags.length > 0 && (
          <div className="character-tags">
            {character.tags.slice(0, 3).map(tag => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // 自定义比较函数，只在必要时重新渲染
  return prevProps.character.id === nextProps.character.id && 
         prevProps.isSelected === nextProps.isSelected;
});

CharacterItem.displayName = 'CharacterItem';

const CharacterCard = () => {
  const {
    characters,
    selectedCharacter,
    isLoading,
    error,
    characterChats,
    fetchCharacters,
    selectCharacter,
    deleteCharacter,
    exportCharacterAsPng,
    fetchCharacterChats
  } = useCharacterStore();

  // ✅ 从 CharacterCardUIStore 获取 UI 状态
  const {
    filterTag,
    isEditing,
    editForm,
    currentPage,
    pageSize,
    setFilterTag,
    clearFilter,
    startEditing,
    cancelEditing,
    updateEditForm,
    setCurrentPage,
    setPageSize,
    nextPage,
    prevPage
  } = useCharacterCardUIStore();

  const [exportFormat, setExportFormat] = useState('png'); // 导出格式: 'png' 或 'json'
  const fileInputRef = useRef(null);
  const clickTimeoutRef = useRef(null);

  // 加载角色列表
  useEffect(() => {
    fetchCharacters();
    
    // 清理函数
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  // 获取所有唯一的 tags
  const allTags = [...new Set(characters.flatMap(char => char.tags || []))];

  // 过滤角色
  const filteredCharacters = filterTag
    ? characters.filter(char => (char.tags || []).includes(filterTag))
    : characters;

  // ✅ 计算当前页和总页数
  const totalPages = Math.ceil(filteredCharacters.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentPageCharacters = filteredCharacters.slice(startIndex, endIndex);

  // 处理导入文件
  const handleImport = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const { importCharacter } = useCharacterStore.getState();
      await importCharacter(file);
      
      // 清空文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      console.error('导入失败:', err);
    }
  };

  // 触发文件选择
  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  // 新建角色
  const handleCreate = async () => {
    const name = prompt('请输入角色名称:');
    if (!name) return;

    try {
      const { createCharacter } = useCharacterStore.getState();
      await createCharacter({
        name,
        description: '',
        personality: '',
        scenario: '',
        first_mes: '',
        mes_example: '',
        categories: [],
        tags: []  // ✅ 使用标签数组
      });
    } catch (err) {
      console.error('创建失败:', err);
    }
  };

  // 删除角色
  const handleDelete = async (name) => {
    if (!confirm(`确定要删除角色 "${name}" 吗？这将删除所有聊天记录！`)) {
      return;
    }

    try {
      await deleteCharacter(name);
    } catch (err) {
      console.error('删除失败:', err);
    }
  };

  // 导出角色
  const handleExport = async (name, format = 'png') => {
    try {
      if (format === 'json') {
        // JSON导出：获取角色数据并下载
        const response = await fetch(`/api/characters/${encodeURIComponent(name)}`);
        if (!response.ok) throw new Error('获取角色数据失败');
        
        const characterData = await response.json();
        
        // 创建JSON文件并下载
        const dataStr = JSON.stringify(characterData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        console.log('JSON导出成功');
      } else {
        // PNG导出：调用后端API
        const response = await fetch(`/api/characters/${encodeURIComponent(name)}/export/png`, {
          method: 'POST'
        });
        
        if (!response.ok) throw new Error('导出PNG失败');
        
        // 下载文件
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name}.png`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        console.log('PNG导出成功');
      }
    } catch (err) {
      console.error('导出失败:', err);
      alert('导出失败: ' + err.message);
    }
  };

  // 选择角色并切换到该角色的最后聊天记录
  const handleSelectCharacter = useCallback(async (character) => {
    console.log('[CharacterCard] 点击角色:', character.name);
    
    // 清除之前的定时器，防止重复点击
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    
    // 设置防抖，避免快速连续点击
    clickTimeoutRef.current = setTimeout(async () => {
      // 使用 requestAnimationFrame 优化UI响应
      requestAnimationFrame(async () => {
        selectCharacter(character);
        
        // 进入编辑模式
        startEditing(character); // ✅ 使用 store 方法
        
        // 获取该角色的聊天列表，并自动切换到最后一个聊天
        try {
          const response = await fetch(`/api/chat/${encodeURIComponent(character.name)}`);
          if (response.ok) {
            const chats = await response.json();
            if (chats.length > 0) {
              // 有聊天记录，切换到最后一个
              const lastChat = chats[chats.length - 1].chat_name;
              
              // 先设置角色和聊天，这会触发 ChatBoxStore 的监听器自动加载聊天历史
              useChatBoxStore.getState().setChatBoxRoleAndChat(character.name, lastChat);
              
              console.log(`[CharacterCard] 已切换到角色 ${character.name} 的聊天: ${lastChat}`);
            } else {
              // 没有聊天记录，只设置角色，不创建聊天文件
              // 聊天文件将在用户发送第一条消息时创建
              console.log(`[CharacterCard] 角色 ${character.name} 没有聊天，等待用户发送第一条消息...`);
              
              // 只设置角色，不设置聊天（currentChat 为 null）
              // ChatBox 会显示开场白（临时消息），但不会保存到文件
              useChatBoxStore.getState().setChatBoxRoleAndChat(character.name, null);
            }
          }
        } catch (error) {
          console.error('[CharacterCard] 获取聊天列表失败:', error);
        }
        
        console.log('[CharacterCard] 已进入编辑模式');
      });
    }, 50); // 50ms 防抖延迟
  }, [selectCharacter]);

  // 退出编辑模式
  const handleCancelEdit = () => {
    cancelEditing(); // ✅ 使用 store 方法
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    if (!editForm || !selectedCharacter) return;
    
    try {
      const { updateCharacter } = useCharacterStore.getState();
      await updateCharacter(selectedCharacter.name, editForm);
      cancelEditing(); // ✅ 使用 store 方法
    } catch (err) {
      console.error('保存失败:', err);
      alert('保存失败: ' + err.message);
    }
  };

  // 处理表单字段变化
  const handleFormChange = (field, value) => {
    updateEditForm(field, value); // ✅ 使用 store 方法
  };

  return (
    <div className="character-card-content">
      {/* 标题栏 */}
      <div className="tab-header">
        <span className="title-text">角色卡</span>
      </div>

      {/* 操作按钮 */}
      <div className="tab-actions">
        <button className="action-btn" onClick={handleCreate}>+ 新建</button>
        <button className="action-btn" onClick={triggerImport}>📥 导入</button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.json"
          style={{ display: 'none' }}
          onChange={handleImport}
        />
      </div>

      {/* Tag 筛选器 */}
      {allTags.length > 0 && (
        <div className="tag-filter">
          <button
            className={`tag-btn ${!filterTag ? 'active' : ''}`}
            onClick={() => setFilterTag('')}
          >
            全部
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              className={`tag-btn ${filterTag === tag ? 'active' : ''}`}
              onClick={() => setFilterTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* 加载状态 */}
      {isLoading && (
        <div className="loading-message">
          加载中...
        </div>
      )}

      {/* 编辑模式 */}
      {isEditing && selectedCharacter && editForm && (
        <div className="character-edit-panel">
          <div className="edit-header">
            <span className="edit-title">编辑角色: {selectedCharacter.name}</span>
            <div className="edit-actions">
              <select 
                className="export-format-selector"
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
              >
                <option value="png">🖼️ 图片</option>
                <option value="json">📄 JSON</option>
              </select>
              <button className="edit-btn export" onClick={() => handleExport(selectedCharacter.name, exportFormat)}>📤 导出</button>
              <button className="edit-btn delete" onClick={() => handleDelete(selectedCharacter.name)}>🗑️ 删除</button>
              <button className="edit-btn save" onClick={handleSaveEdit}>💾 保存</button>
              <button className="edit-btn cancel" onClick={handleCancelEdit}>❌ 取消</button>
            </div>
          </div>
          
          <div className="edit-form">
            <div className="form-group">
              <label>角色名称</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
                placeholder="角色名称"
              />
            </div>
            
            <div className="form-group">
              <label>描述</label>
              <textarea
                value={editForm.description}
                onChange={(e) => handleFormChange('description', e.target.value)}
                placeholder="角色描述"
                rows={6}
              />
            </div>
            
            <div className="form-group">
              <label>性格</label>
              <textarea
                value={editForm.personality}
                onChange={(e) => handleFormChange('personality', e.target.value)}
                placeholder="角色性格"
                rows={3}
              />
            </div>
            
            <div className="form-group">
              <label>场景</label>
              <textarea
                value={editForm.scenario}
                onChange={(e) => handleFormChange('scenario', e.target.value)}
                placeholder="场景设定"
                rows={3}
              />
            </div>
            
            <div className="form-group">
              <label>开场白</label>
              <textarea
                value={editForm.first_mes}
                onChange={(e) => handleFormChange('first_mes', e.target.value)}
                placeholder="第一条消息"
                rows={4}
              />
            </div>
            
            <div className="form-group">
              <label>对话示例</label>
              <textarea
                value={editForm.mes_example}
                onChange={(e) => handleFormChange('mes_example', e.target.value)}
                placeholder="对话示例"
                rows={4}
              />
            </div>
            
            <div className="form-group">
              <label>标签 (用逗号分隔)</label>
              <input
                type="text"
                value={editForm.tags.join(', ')}
                onChange={(e) => handleFormChange('tags', e.target.value.split(',').map(t => t.trim()).filter(t => t))}
                placeholder="标签1, 标签2, 标签3"
              />
            </div>
            
            <div className="form-group">
              <label>动态表格标签 (SillyTavern 关键字机制)</label>
              <input
                type="text"
                value={editForm.tags?.join(', ') || ''}
                onChange={(e) => {
                  // 支持多种分隔符：逗号、分号、空格
                  const tagsList = e.target.value
                    .split(/[,;\s]+/)
                    .map(tag => tag.trim())
                    .filter(tag => tag !== '');
                  handleFormChange('tags', tagsList);
                }}
                placeholder="力量:80, 敏捷:65, 智力:90, HP:100"
              />
              <small className="form-hint">每个标签是一个键值对，用逗号/分号/空格分隔。双击右侧表格中的标签可编辑。</small>
            </div>
          </div>
        </div>
      )}

      {/* 角色卡片列表 */}
      {!isLoading && !isEditing && (
        <>
          <div className="character-list">
            {currentPageCharacters.length === 0 ? (
              <div className="empty-message">
                {filterTag ? '没有符合筛选的角色' : '暂无角色，请导入或创建'}
              </div>
            ) : (
              currentPageCharacters.map(char => (
                <CharacterItem
                  key={char.id}
                  character={char}
                  isSelected={selectedCharacter?.id === char.id}
                  onSelect={handleSelectCharacter}
                />
              ))
            )}
          </div>
          
          {/* 分页控件 */}
          {totalPages > 1 && (
            <div className="pagination-controls">
              <button 
                className="pagination-btn"
                onClick={prevPage} // ✅ 使用 store 方法
                disabled={currentPage === 1}
              >
                上一页
              </button>
              
              <span className="pagination-info">
                第 {currentPage} / {totalPages} 页
              </span>
              
              <button 
                className="pagination-btn"
                onClick={nextPage} // ✅ 使用 store 方法
                disabled={currentPage === totalPages}
              >
                下一页
              </button>
              
              <select 
                className="page-size-selector"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))} // ✅ 使用 store 方法
              >
                <option value={8}>8条/页</option>
                <option value={12}>12条/页</option>
                <option value={20}>20条/页</option>
                <option value={50}>50条/页</option>
              </select>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CharacterCard;
