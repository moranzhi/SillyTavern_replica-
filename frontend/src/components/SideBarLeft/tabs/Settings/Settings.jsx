import React, { useState, useEffect } from 'react';
import './Settings.css';

/**
 * 系统设置组件
 * 
 * 按功能分页展示：
 * - 正则规则设置
 * - 思考标签配置
 * - 其他系统设置
 */
const Settings = () => {
  const [activeTab, setActiveTab] = useState('regex');
  const [settings, setSettings] = useState({
    thinkingTagPrefix: '<thinking>',
    thinkingTagSuffix: '</thinking>',
    currentPresetName: null
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // 加载系统设置
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/regex/settings');
      const data = await response.json();
      
      if (data.success) {
        setSettings(data.settings);
      }
    } catch (error) {
      console.error('加载系统设置失败:', error);
      showMessage('error', '加载设置失败');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/regex/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });
      
      const data = await response.json();
      
      if (data.success) {
        showMessage('success', '设置已保存');
      } else {
        showMessage('error', '保存失败');
      }
    } catch (error) {
      console.error('保存设置失败:', error);
      showMessage('error', '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleInputChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="settings-container">
      {/* 标题 */}
      <div className="settings-header">
        <h2>系统设置</h2>
      </div>

      {/* 消息提示 */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* 分页标签 */}
      <div className="settings-tabs">
        <button
          className={`tab-button ${activeTab === 'regex' ? 'active' : ''}`}
          onClick={() => setActiveTab('regex')}
        >
          正则规则
        </button>
        <button
          className={`tab-button ${activeTab === 'thinking' ? 'active' : ''}`}
          onClick={() => setActiveTab('thinking')}
        >
          思考标签
        </button>
        <button
          className={`tab-button ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          通用设置
        </button>
      </div>

      {/* 内容区域 */}
      <div className="settings-content">
        {loading && <div className="loading">加载中...</div>}

        {/* 正则规则设置 */}
        {activeTab === 'regex' && (
          <div className="settings-section">
            <h3>正则规则管理</h3>
            <p className="section-description">
              管理文本处理规则，支持 SillyTavern 格式导入
            </p>
            
            <div className="setting-item">
              <label>规则文件位置</label>
              <code>data/regex/</code>
              <ul className="file-structure">
                <li>📁 global/ - 全局规则</li>
                <li>📁 characters/ - 角色卡规则</li>
                <li>📁 presets/ - 预设规则</li>
              </ul>
            </div>

            <div className="setting-item">
              <label>导入规则</label>
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  
                  const formData = new FormData();
                  formData.append('file', file);
                  
                  try {
                    const response = await fetch('/api/regex/import', {
                      method: 'POST',
                      body: formData
                    });
                    
                    const data = await response.json();
                    if (data.success) {
                      showMessage('success', data.message);
                    } else {
                      showMessage('error', '导入失败');
                    }
                  } catch (error) {
                    showMessage('error', '导入失败');
                  }
                }}
              />
              <small>支持 SillyTavern 格式的规则文件</small>
            </div>

            <div className="setting-item">
              <button className="btn-primary" onClick={() => window.open('/api/regex/export/global', '_blank')}>
                导出全局规则
              </button>
            </div>
          </div>
        )}

        {/* 思考标签配置 */}
        {activeTab === 'thinking' && (
          <div className="settings-section">
            <h3>思考标签配置</h3>
            <p className="section-description">
              配置 AI 推理/思考内容的标记标签
            </p>
            
            <div className="setting-item">
              <label htmlFor="thinking-prefix">前缀</label>
              <input
                id="thinking-prefix"
                type="text"
                value={settings.thinkingTagPrefix}
                onChange={(e) => handleInputChange('thinkingTagPrefix', e.target.value)}
                placeholder="<thinking>"
              />
              <small>默认值：&lt;thinking&gt;</small>
            </div>

            <div className="setting-item">
              <label htmlFor="thinking-suffix">后缀</label>
              <input
                id="thinking-suffix"
                type="text"
                value={settings.thinkingTagSuffix}
                onChange={(e) => handleInputChange('thinkingTagSuffix', e.target.value)}
                placeholder="</thinking>"
              />
              <small>默认值：&lt;/thinking&gt;</small>
            </div>

            <div className="setting-item preview">
              <label>预览效果</label>
              <div className="preview-box">
                <div className="original">
                  <strong>原始内容：</strong>
                  <p>这是回复 {settings.thinkingTagPrefix}思考过程{settings.thinkingTagSuffix} 继续</p>
                </div>
                <div className="processed">
                  <strong>处理后：</strong>
                  <p>这是回复  继续</p>
                </div>
              </div>
            </div>

            <div className="setting-item">
              <button className="btn-primary" onClick={saveSettings} disabled={loading}>
                {loading ? '保存中...' : '保存设置'}
              </button>
            </div>
          </div>
        )}

        {/* 通用设置 */}
        {activeTab === 'general' && (
          <div className="settings-section">
            <h3>通用设置</h3>
            <p className="section-description">
              其他系统级配置
            </p>
            
            <div className="setting-item">
              <label htmlFor="current-preset">当前预设</label>
              <input
                id="current-preset"
                type="text"
                value={settings.currentPresetName || ''}
                onChange={(e) => handleInputChange('currentPresetName', e.target.value || null)}
                placeholder="未选择"
              />
              <small>影响全局正则规则的启用</small>
            </div>

            <div className="setting-item">
              <button className="btn-primary" onClick={saveSettings} disabled={loading}>
                {loading ? '保存中...' : '保存设置'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
