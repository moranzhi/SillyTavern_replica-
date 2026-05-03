// frontend-react/src/components/SideBarLeft/SideBarLeft.jsx
import React from 'react';
import './SideBarLeft.css';
import { useSideBarLeftStore } from '../../Store/indexStore';
import usePresetStore from '../../Store/SideBarLeft/PresetSlice';
import useApiConfigStore from '../../Store/SideBarLeft/ApiConfigSlice';
import Gallery from './tabs/Gallery';
import CharacterCard from './tabs/CharacterCard';
import ApiConfig from './tabs/ApiConfig';
import Presets from './tabs/Presets';
import WorldBook from './tabs/WorldBook';
import TokenUsage from './tabs/TokenUsage/TokenUsage';

const SideBarLeft = () => {
  const { activeTab, tabs, setActiveTab } = useSideBarLeftStore();
  const { fetchPresets } = usePresetStore();
  const { fetchProfiles } = useApiConfigStore();

  // 处理标签切换
  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    
    // 如果切换到预设标签，刷新预设列表
    if (tabId === 'presets') {
      fetchPresets();
    }
    
    // 如果切换到API配置标签，刷新配置文件列表
    if (tabId === 'api') {
      fetchProfiles();
    }
  };

  return (
    <div className="sidebar-left">
      <div className="sidebar-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => handleTabClick(tab.id)}
            title={tab.title}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="sidebar-content">
        {activeTab === 'gallery' && <Gallery />}
        {activeTab === 'character' && <CharacterCard />}
        {activeTab === 'api' && <ApiConfig />}
        {activeTab === 'presets' && <Presets />}
        {activeTab === 'worldbook' && <WorldBook />}
        {activeTab === 'tokenUsage' && <TokenUsage />}
      </div>
    </div>
  );
};

export default SideBarLeft;
