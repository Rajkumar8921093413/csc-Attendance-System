import React, { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Check, Menu } from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import AiMascotAvatar from './AiMascotAvatar';
import type { User, BirthdayItem } from '../types';
import type { PosItem } from '../services/posService';
import { ROYAL_THEME_PALETTES, type ThemeMode, type ThemePalette } from '../constants/themes';
import { buildBirthdayWhatsAppUrl } from '../utils/whatsappDirect';
import { sendBirthdayWhatsApp, sendAllBirthdaysWhatsApp } from '../services/whatsappService';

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
  onToggleSidebar?: () => void;
  todayBirthdays?: BirthdayItem[];
  onOpenBirthdayProfile?: (item: BirthdayItem) => void;
  onRefreshBirthdays?: () => Promise<void> | void;
  lowStockItems?: PosItem[];
  onQuickRestockItem?: (item: PosItem) => void;
  instituteName?: string;
}

const getBirthdaySourceLabel = (type: BirthdayItem['type']) => {
  switch (type) {
    case 'student':
      return { label: 'Student', bg: 'var(--success-badge-bg)', color: 'var(--success)' };
    case 'school_lead':
      return { label: 'School Lead', bg: 'var(--info-badge-bg)', color: 'var(--accent-cyan)' };
    case 'direct_enquiry':
      return { label: 'Direct Enquiry', bg: 'var(--primary-muted)', color: 'var(--primary)' };
  }
};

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
  triggerToast,
  onToggleSidebar,
  todayBirthdays = [],
  onOpenBirthdayProfile,
  onRefreshBirthdays,
  lowStockItems = [],
  onQuickRestockItem,
  instituteName,
}) => {
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isBirthdayOpen, setIsBirthdayOpen] = useState(false);
  const [isLowStockOpen, setIsLowStockOpen] = useState(false);
  const [sendingBirthdayKey, setSendingBirthdayKey] = useState<string | null>(null);
  const [isSendingAllBirthdays, setIsSendingAllBirthdays] = useState(false);
  const [localWishedKeys, setLocalWishedKeys] = useState<Record<string, boolean>>({});
  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const birthdayMenuRef = useRef<HTMLDivElement | null>(null);
  const lowStockMenuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const hasUnwishedBirthday = todayBirthdays.some(
    (b) => Boolean(b.phone) && !b.wished_today && !localWishedKeys[`${b.type}:${b.id}`]
  );

  const handleAutoSendSingleBirthday = async (e: React.MouseEvent, item: BirthdayItem) => {
    e.stopPropagation();
    const key = `${item.type}:${item.id}`;
    if (sendingBirthdayKey || isSendingAllBirthdays) return;
    setSendingBirthdayKey(key);
    try {
      const res = await sendBirthdayWhatsApp(item.type, item.id);
      if (res.whatsapp?.status === 'already_sent') {
        triggerToast(`Birthday wish already sent to ${item.name} today.`, 'info');
      } else {
        triggerToast(res.message || `Birthday wish sent to ${item.name}!`, 'success');
      }
      setLocalWishedKeys((prev) => ({ ...prev, [key]: true }));
      await onRefreshBirthdays?.();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to send WhatsApp birthday wish.', 'info');
    } finally {
      setSendingBirthdayKey(null);
    }
  };

  const handleAutoSendAllBirthdays = async () => {
    if (isSendingAllBirthdays || !hasUnwishedBirthday) return;
    setIsSendingAllBirthdays(true);
    try {
      const res = await sendAllBirthdaysWhatsApp();
      triggerToast(
        res.message || `Sent ${res.sent_count} birthday wish(es).`,
        res.sent_count > 0 ? 'success' : 'info'
      );
      const nextMap: Record<string, boolean> = {};
      for (const r of res.results || []) {
        if (r.status === 'sent' || r.status === 'already_sent') {
          nextMap[`${r.type}:${r.id}`] = true;
        }
      }
      setLocalWishedKeys((prev) => ({ ...prev, ...nextMap }));
      await onRefreshBirthdays?.();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to send bulk birthday wishes.', 'info');
    } finally {
      setIsSendingAllBirthdays(false);
    }
  };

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

  useEffect(() => {
    if (!isBirthdayOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (birthdayMenuRef.current && !birthdayMenuRef.current.contains(event.target as Node)) {
        setIsBirthdayOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsBirthdayOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBirthdayOpen]);

  useEffect(() => {
    if (!isLowStockOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (lowStockMenuRef.current && !lowStockMenuRef.current.contains(event.target as Node)) {
        setIsLowStockOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLowStockOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLowStockOpen]);

  const activePaletteMeta = ROYAL_THEME_PALETTES.find(p => p.id === palette) || ROYAL_THEME_PALETTES[0];
  const activeDotColor = theme === 'dark' ? activePaletteMeta.nightAccent : activePaletteMeta.dayAccent;

  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
        {onToggleSidebar && (
          <button
            type="button"
            className="header-menu-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle Navigation Menu"
            title="Toggle Navigation Menu"
          >
            <Menu size={19} />
          </button>
        )}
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
            <AiMascotAvatar size={20} variant="head" animated={false} isOffline={!geminiAiActive} />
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

        {/* Low Stock POS Alert Popover */}
        <div ref={lowStockMenuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className={`icon-button ${lowStockItems.length > 0 ? 'birthday-bell-btn has-birthdays' : ''}`}
            onClick={() => {
              setIsThemeOpen(false);
              setIsBirthdayOpen(false);
              setIsLowStockOpen((prev) => !prev);
            }}
            title={lowStockItems.length > 0 ? `${lowStockItems.length} Low Stock Item(s)` : 'POS Stock Alerts'}
            aria-label="POS Low Stock Alerts"
          >
            <App3DIcon name="layers" size={20} />
            {lowStockItems.length > 0 && (
              <span className="birthday-badge-count">{lowStockItems.length}</span>
            )}
          </button>

          {isLowStockOpen && (
            <div className="birthday-popover" role="dialog" aria-label="Low Stock Inventory Alerts">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  paddingBottom: '10px',
                  marginBottom: '10px',
                  borderBottom: '1px solid var(--border-glass)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <App3DIcon name={lowStockItems.length > 0 ? 'error' : 'ok'} size={18} />
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Low Stock Alerts (&lt;= 10)
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: lowStockItems.length > 0 ? 'var(--danger-badge-bg)' : 'var(--success-badge-bg)',
                      color: lowStockItems.length > 0 ? 'var(--danger)' : 'var(--success)',
                    }}
                  >
                    {lowStockItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsLowStockOpen(false);
                    setActiveTab('pos');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--primary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Open POS →
                </button>
              </div>

              {lowStockItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 10px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  All inventory items are well stocked.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '320px', overflowY: 'auto' }} className="custom-scrollbar">
                  {lowStockItems.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '10px 11px',
                        borderRadius: '11px',
                        background: 'var(--danger-badge-bg)',
                        border: '1px solid var(--danger-badge-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--danger)', fontWeight: 700, marginTop: '2px' }}>
                          {item.item_code} &bull;{' '}
                          {item.current_stock <= 0
                            ? `0 ${item.unit} left • Out of stock`
                            : `${item.current_stock} ${item.unit} left • ${Math.max(0, item.low_stock_threshold - item.current_stock)} below min`}
                          {(item.effective_packages_count ?? 0) > 1
                            ? ` • Shared: ${item.effective_packages_count} pkgs`
                            : ''}
                        </div>
                      </div>
                      {onQuickRestockItem && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsLowStockOpen(false);
                            onQuickRestockItem(item);
                          }}
                          className="btn-primary"
                          style={{ padding: '5px 10px', fontSize: '11px', flexShrink: 0 }}
                        >
                          Quick Restock
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Today's Birthdays & Notifications Bell */}
        <div ref={birthdayMenuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className={`icon-button birthday-bell-btn ${todayBirthdays.length > 0 ? 'has-birthdays' : ''}`}
            onClick={() => {
              setIsThemeOpen(false);
              setIsLowStockOpen(false);
              setIsBirthdayOpen((prev) => !prev);
            }}
            title={todayBirthdays.length > 0 ? `${todayBirthdays.length} Birthday(s) Today!` : "Today's Birthdays & Alerts"}
            aria-label="Today's Birthdays and Notifications"
          >
            <App3DIcon name="bell" size={21} />
            {todayBirthdays.length > 0 && (
              <span className="birthday-badge-count">{todayBirthdays.length}</span>
            )}
          </button>

          {isBirthdayOpen && (
            <div className="birthday-popover" role="dialog" aria-label="Today's Birthdays">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  paddingBottom: '10px',
                  marginBottom: '10px',
                  borderBottom: '1px solid var(--border-glass)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <App3DIcon name="star" size={19} />
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Today&apos;s Birthdays
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: todayBirthdays.length > 0 ? 'var(--danger-badge-bg)' : 'var(--primary-muted)',
                      color: todayBirthdays.length > 0 ? 'var(--danger)' : 'var(--primary)',
                    }}
                  >
                    {todayBirthdays.length}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {hasUnwishedBirthday && (
                    <button
                      type="button"
                      onClick={handleAutoSendAllBirthdays}
                      disabled={isSendingAllBirthdays}
                      className="btn-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 9px',
                        fontSize: '11px',
                        fontWeight: 700,
                        borderColor: 'rgba(16, 185, 129, 0.45)',
                        color: '#10b981',
                        background: 'rgba(16, 185, 129, 0.12)',
                      }}
                    >
                      {isSendingAllBirthdays ? <AppLoader variant="button" /> : <App3DIcon name="whatsapp" size={14} />}
                      <span>{isSendingAllBirthdays ? 'Sending...' : 'Send All Auto'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsBirthdayOpen(false);
                      setActiveTab('notifications');
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--primary)',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Alerts →
                  </button>
                </div>
              </div>

              {todayBirthdays.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '22px 10px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No birthdays today
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }} className="custom-scrollbar">
                  {todayBirthdays.map((item) => {
                    const srcBadge = getBirthdaySourceLabel(item.type);
                    const waUrl = item.phone ? buildBirthdayWhatsAppUrl(item.name, item.phone, instituteName) : null;
                    const itemKey = `${item.type}:${item.id}`;
                    const isWished = Boolean(item.wished_today || localWishedKeys[itemKey]);
                    const isSendingThis = sendingBirthdayKey === itemKey;
                    return (
                      <div
                        key={itemKey}
                        onClick={() => {
                          setIsBirthdayOpen(false);
                          onOpenBirthdayProfile?.(item);
                        }}
                        style={{
                          padding: '10px 11px',
                          borderRadius: '11px',
                          background: 'var(--bg-main)',
                          border: '1px solid var(--border-glass)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  color: 'var(--text-primary)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.name}
                              </span>
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '1px 7px',
                                  borderRadius: '999px',
                                  background: srcBadge.bg,
                                  color: srcBadge.color,
                                }}
                              >
                                {srcBadge.label}
                              </span>
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                              {item.age_turning !== null && item.age_turning > 0
                                ? `Turning ${item.age_turning} today`
                                : 'Birthday today'}{' '}
                              • {item.phone || 'No phone'}
                            </div>
                          </div>
                        </div>

                        {item.phone && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            {waUrl && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.open(waUrl, '_blank', 'noopener,noreferrer');
                                }}
                                className="btn-secondary"
                                title={`Open WhatsApp to send custom message to ${item.name}`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  flex: 1,
                                  justifyContent: 'center',
                                }}
                              >
                                <App3DIcon name="whatsapp" size={14} />
                                <span>Manual</span>
                              </button>
                            )}

                            {isWished ? (
                              <span
                                onClick={(e) => e.stopPropagation()}
                                title="Already wished via Auto WhatsApp today"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '5px',
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  fontWeight: 800,
                                  borderRadius: '8px',
                                  background: 'var(--success-badge-bg)',
                                  border: '1px solid var(--success-badge-border)',
                                  color: 'var(--success)',
                                  flex: 1,
                                  cursor: 'default',
                                }}
                              >
                                Wished ✓
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isSendingThis || isSendingAllBirthdays}
                                onClick={(e) => handleAutoSendSingleBirthday(e, item)}
                                title={`Auto-send official birthday template to ${item.name}`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '5px',
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  borderRadius: '8px',
                                  border: '1px solid rgba(16, 185, 129, 0.5)',
                                  background: 'linear-gradient(135deg, #10b981, #059669)',
                                  color: '#ffffff',
                                  cursor: isSendingThis ? 'wait' : 'pointer',
                                  flex: 1,
                                }}
                              >
                                {isSendingThis ? <AppLoader variant="button" /> : <App3DIcon name="whatsapp" size={14} />}
                                <span>{isSendingThis ? 'Sending...' : 'Auto'}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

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
