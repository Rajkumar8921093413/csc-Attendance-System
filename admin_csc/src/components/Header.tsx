import React from 'react';
import { Search, Fingerprint, Eye, Sun, Moon, Bell, Sparkles } from 'lucide-react';
import type { User } from '../types';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  biometricActive: boolean;
  setBiometricActive: (active: boolean) => void;
  faceAiActive: boolean;
  setFaceAiActive: (active: boolean) => void;
  geminiAiActive: boolean;
  setGeminiAiActive: (active: boolean) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  currentUser: User | null;
  setActiveTab: (tab: string) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  biometricActive,
  setBiometricActive,
  faceAiActive,
  setFaceAiActive,
  geminiAiActive,
  setGeminiAiActive,
  theme,
  setTheme,
  currentUser,
  setActiveTab,
  triggerToast
}) => {
  return (
    <header className="header">
      <div className="header-search">
        <Search className="header-search-icon" />
        <input 
          type="text" 
          placeholder="Search students, staff, batches..." 
          className="glass-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="header-actions">
        {/* AI and Biometric Hardware simulator status indicators */}
        <div className="system-status">
          <div 
            className={`status-badge ${biometricActive ? 'active' : ''}`}
            onClick={() => { 
              setBiometricActive(!biometricActive); 
              triggerToast(`Biometric Scanner is now ${!biometricActive ? 'Online' : 'Offline'}.`, 'info'); 
            }}
            style={{ cursor: 'pointer' }}
          >
            <Fingerprint size={14} className={biometricActive ? 'pulse-indicator' : ''} />
            <span>Biometric: {biometricActive ? 'Online' : 'Offline'}</span>
            <span className={`status-dot ${biometricActive ? 'active' : ''}`}></span>
          </div>
          <div 
            className={`status-badge ${faceAiActive ? 'active' : ''}`}
            onClick={() => { 
              setFaceAiActive(!faceAiActive); 
              triggerToast(`Face Recognition AI is now ${!faceAiActive ? 'Enabled' : 'Disabled'}.`, 'info'); 
            }}
            style={{ cursor: 'pointer' }}
          >
            <Eye size={14} className={faceAiActive ? 'pulse-indicator' : ''} />
            <span>Face AI: {faceAiActive ? 'Enabled' : 'Disabled'}</span>
            <span className={`status-dot ${faceAiActive ? 'active' : ''}`}></span>
          </div>
          <div 
            className={`status-badge ${geminiAiActive ? 'active' : ''}`}
            onClick={() => { 
              setGeminiAiActive(!geminiAiActive); 
              triggerToast(`Gemini Core is now ${!geminiAiActive ? 'Online' : 'Offline'}.`, 'info'); 
            }}
            style={{ cursor: 'pointer' }}
          >
            <Sparkles size={14} className={geminiAiActive ? 'pulse-indicator' : ''} />
            <span>Gemini: {geminiAiActive ? 'Online' : 'Offline'}</span>
            <span className={`status-dot ${geminiAiActive ? 'active' : ''}`}></span>
          </div>
        </div>

        {/* Dark Mode Toggle */}
        <button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications Alert Bell */}
        <button className="icon-button" onClick={() => triggerToast('Check alerts logs in Broadcast module.', 'info')}>
          <Bell size={18} />
          <span className="badge-dot"></span>
        </button>

        {/* Profile badge */}
        <div className="user-profile" onClick={() => setActiveTab('profile')}>
          <div className="avatar-container">
            {currentUser ? currentUser.name.split(' ').map(w => w[0]).join('') : 'U'}
          </div>
          <div className="user-info">
            <span className="user-name">{currentUser ? currentUser.name : 'User'}</span>
            <span className="user-role">{currentUser ? currentUser.role + ' Access' : 'Guest'}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
