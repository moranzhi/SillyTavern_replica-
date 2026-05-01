// frontend-react/src/components/SideBarLeft/SideBarLeft.jsx
import React from 'react';
import './SideBarLeft.css';
import { useSideBarLeftStore } from '../../Store/indexStore';
import usePresetStore from '../../Store/SideBarLeft/PresetSlice';
import Gallery from './tabs/Gallery';
import CharacterCard from './tabs/CharacterCard';
import ApiConfig from './tabs/ApiConfig';
import Presets from './tabs/Presets';
import WorldBook from './tabs/WorldBook';

const SideBarLeft = () => {
  const { activeTab, tabs, setActiveTab } = useSideBarLeftStore();
  const { fetchPresets } = usePresetStore();

  // 处理标签切换
  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    
    // 如果切换到预设标签，刷新预设列表
    if (tabId === 'presets') {
      fetchPresets();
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
      </div>
    </div>
  );
};

export default SideBarLeft;
