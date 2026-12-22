import React, { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Check } from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { User } from '../types';
import { ROYAL_THEME_PALETTES, type ThemeMode, type ThemePalette } from '../constants/themes';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  biometricActive: boolean;
  setBiometricActive: (active: boolean) => void;

  geminiAiActive: boolean;
  setGeminiAiActive: (active: boolean) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  palette: ThemePalette;
  setPalette: (palette: ThemePalette) => void;
  currentUser: User | null;
  setActiveTab: (tab: string) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  biometricActive,
  setBiometricActive,

  geminiAiActive,
  setGeminiAiActive,
  theme,
  setTheme,
  palette,
  setPalette,
  currentUser,
  setActiveTab,
  triggerToast
}) => {
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleGlobalSearchShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTypingField =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !isTypingField) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleGlobalSearchShortcut);
    return () => document.removeEventListener('keydown', handleGlobalSearchShortcut);
  }, []);

  useEffect(() => {
    if (!isThemeOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setIsThemeOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsThemeOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isThemeOpen]);

  const activePaletteMeta = ROYAL_THEME_PALETTES.find(p => p.id === palette) || ROYAL_THEME_PALETTES[0];
  const activeDotColor = theme === 'dark' ? activePaletteMeta.nightAccent : activePaletteMeta.dayAccent;

  return (
    <header className="header">
      <div className="header-search">
        <App3DIcon name="search" size={17} className="header-search-icon" />
        <input 
          ref={searchInputRef}
          type="text" 
          placeholder="Search students, staff, batches..." 
          className="glass-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <kbd className="header-search-kbd">Ctrl K</kbd>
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
            <App3DIcon name="fingerprint" size={18} className={biometricActive ? 'pulse-indicator' : ''} />
            <span>Biometric: {biometricActive ? 'Online' : 'Offline'}</span>
            <span className={`status-dot ${biometricActive ? 'active' : ''}`}></span>
          </div>

          <div 
            className={`status-badge ${geminiAiActive ? 'active' : ''}`}
            onClick={() => { 
              setGeminiAiActive(!geminiAiActive); 
              triggerToast(`Gemini Core is now ${!geminiAiActive ? 'Online' : 'Offline'}.`, 'info'); 
            }}
            style={{ cursor: 'pointer' }}
          >
            <App3DIcon name="ai" size={18} className={geminiAiActive ? 'pulse-indicator' : ''} />
            <span>Gemini: {geminiAiActive ? 'Online' : 'Offline'}</span>
            <span className={`status-dot ${geminiAiActive ? 'active' : ''}`}></span>
          </div>
        </div>

        {/* Royal Theme Palette Picker + Day/Night Toggle */}
        <div ref={themeMenuRef} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="icon-button"
            onClick={() => setIsThemeOpen(v => !v)}
            title={`Royal Theme: ${activePaletteMeta.name}`}
            aria-label="Choose Royal Theme Palette"
            style={{
              borderColor: isThemeOpen ? 'var(--primary)' : undefined,
              color: isThemeOpen ? 'var(--primary)' : undefined,
            }}
          >
            <App3DIcon name="paint-palette" size={21} />
            <span
              style={{
                position: 'absolute',
                bottom: '5px',
                right: '5px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: activeDotColor,
                border: '1.5px solid var(--bg-card)',
              }}
            />
          </button>

          <button
            type="button"
            className="icon-button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={theme === 'dark' ? 'Switch to Bright Day Mode' : 'Switch to Luminous Night Mode'}
            aria-label="Toggle Day / Night Mode"
          >
            <App3DIcon name={theme === 'dark' ? 'sun' : 'crescent-moon'} size={21} />
          </button>

          {isThemeOpen && (
            <div className="theme-popover" role="dialog" aria-label="Royal Theme Selector">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                  paddingBottom: '8px',
                  borderBottom: '1px solid var(--border-glass)',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.2px' }}>
                  Royal Theme Studio
                </span>
                <div
                  style={{
                    display: 'inline-flex',
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: '9999px',
                    padding: '2px',
                    gap: '2px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 9px',
                      borderRadius: '9999px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: theme === 'light' ? 'var(--primary)' : 'transparent',
                      color: theme === 'light' ? 'var(--btn-primary-text)' : 'var(--text-muted)',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <Sun size={12} /> Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 9px',
                      borderRadius: '9999px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: theme === 'dark' ? 'var(--primary)' : 'transparent',
                      color: theme === 'dark' ? 'var(--btn-primary-text)' : 'var(--text-muted)',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <Moon size={12} /> Night
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {ROYAL_THEME_PALETTES.map(p => {
                  const isActive = palette === p.id;
                  const sidebarColor = theme === 'dark' ? p.nightSidebar : p.daySidebar;
                  const accentColor = theme === 'dark' ? p.nightAccent : p.dayAccent;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`theme-swatch-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        setPalette(p.id);
                        setIsThemeOpen(false);
                        triggerToast(`Switched palette to ${p.name}`, 'info');
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                          <span
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              background: sidebarColor,
                              border: '1.5px solid var(--bg-card)',
                              display: 'inline-block',
                            }}
                          />
                          <span
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              background: accentColor,
                              border: '1.5px solid var(--bg-card)',
                              marginLeft: '-5px',
                              display: 'inline-block',
                            }}
                          />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.name}
                          </div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.tagline}
                          </div>
                        </div>
                      </div>
                      {isActive && <Check size={15} color="var(--primary)" style={{ flexShrink: 0 }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Notifications Alert Bell */}
        <button className="icon-button" onClick={() => triggerToast('Check alerts logs in Broadcast module.', 'info')}>
          <App3DIcon name="bell" size={21} />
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
