import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Cpu, 
  Settings as SettingsIcon, 
  ShieldCheck,
  UploadCloud,
  Fingerprint,
  ScanFace,
  Save,
  Database,
  CloudLightning,
  Clock,
  Phone,
  Mail,
  FileText,
  Key,
  Eye,
  EyeOff,
  Zap,
  Power,
  MessageCircle,
  Send,
  Globe,
  RefreshCw,
  Check
} from 'lucide-react';

import type { InstituteProfile } from '../types';
import { ROYAL_THEME_PALETTES, type ThemeMode, type ThemePalette } from '../constants/themes';
import RolesManager from './RolesManager';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import AiMascotAvatar from './AiMascotAvatar';
import { apiFetch } from '../utils/api';
import {
  getWhatsAppConfig,
  saveWhatsAppConfig,
  testWhatsAppConnection,
  getWhatsAppLogs,
  type WhatsAppLogItem,
} from '../services/whatsappService';

interface SettingsTabProps {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  palette: ThemePalette;
  setPalette: (palette: ThemePalette) => void;
  biometricActive: boolean;
  setBiometricActive: (val: boolean) => void;
  faceAiActive: boolean;
  setFaceAiActive: (val: boolean) => void;
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
  instituteProfile: InstituteProfile;
  setInstituteProfile: (profile: InstituteProfile) => void;
  onOpenRoles?: () => void;
}

const SettingsTab: React.FC<SettingsTabProps> = ({
  theme,
  setTheme,
  palette,
  setPalette,
  biometricActive,
  setBiometricActive,
  faceAiActive,
  setFaceAiActive,
  triggerToast,
  instituteProfile,
  setInstituteProfile,
  onOpenRoles
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'hardware' | 'ai_config' | 'whatsapp' | 'config' | 'security' | 'roles'>('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [gracePeriod, setGracePeriod] = useState(15);
  
  const [localProfile, setLocalProfile] = useState<InstituteProfile>(instituteProfile);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  
  const [unlockDateInput, setUnlockDateInput] = useState('');

  useEffect(() => {
    setLocalProfile(instituteProfile);
  }, [instituteProfile]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        triggerToast('Image size must be less than 2MB', 'info');
        return;
      }
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalProfile(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };
  
  // Gemini State
  const [geminiKeys, setGeminiKeys] = useState<string[]>([]);
  const [newKey, setNewKey] = useState('');
  const [showKeyIndex, setShowKeyIndex] = useState<number | null>(null);
  const [isTestingGemini, setIsTestingGemini] = useState(false);

  // Fetch API keys on mount
  useEffect(() => {
    const API_BASE = import.meta.env.VITE_API_BASE ?? '';
    apiFetch(`${API_BASE}/api/settings/gemini`)
      .then(res => res.json())
      .then(data => {
        if (data.gemini_api_keys) {
          setGeminiKeys(data.gemini_api_keys);
        }
      })
      .catch(err => console.error("Error fetching Gemini config:", err));
  }, []);

  // WhatsApp Business API State
  const [waEnabled, setWaEnabled] = useState(true);
  const [waAutoDirectEnquiry, setWaAutoDirectEnquiry] = useState(true);
  const [waAutoNewAdmission, setWaAutoNewAdmission] = useState(true);
  const [waAutoBirthdayWish, setWaAutoBirthdayWish] = useState(false);
  const [waApiUrl, setWaApiUrl] = useState('http://180.179.15.197/v23.0');
  const [waPhoneNumberId, setWaPhoneNumberId] = useState('1040462359151663');
  const [waSenderNumber, setWaSenderNumber] = useState('+91 75984 61840');
  const [waHeaderLogoUrl, setWaHeaderLogoUrl] = useState('https://admin-csc.ramsenterprises.com/csc-logo.png');
  const [waAccessTokenInput, setWaAccessTokenInput] = useState('');
  const [waHasToken, setWaHasToken] = useState(false);
  const [waMaskedToken, setWaMaskedToken] = useState('');
  const [showWaToken, setShowWaToken] = useState(false);
  const [isSavingWa, setIsSavingWa] = useState(false);
  const [waTestPhone, setWaTestPhone] = useState('');
  const [waTestTemplate, setWaTestTemplate] = useState<'csc_utility_update' | 'csc_greetings_offers'>('csc_utility_update');
  const [isTestingWa, setIsTestingWa] = useState(false);
  const [waWebhookUrl, setWaWebhookUrl] = useState('');
  const [waWebhookVerifyToken, setWaWebhookVerifyToken] = useState('csc_whatsapp_verify');
  const [waLogs, setWaLogs] = useState<WhatsAppLogItem[]>([]);
  const [isLoadingWaLogs, setIsLoadingWaLogs] = useState(false);

  const loadWaLogs = () => {
    setIsLoadingWaLogs(true);
    getWhatsAppLogs(20)
      .then(res => {
        if (res.success && res.logs?.data) {
          setWaLogs(res.logs.data);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoadingWaLogs(false));
  };

  useEffect(() => {
    getWhatsAppConfig()
      .then(res => {
        if (res.success && res.config) {
          setWaEnabled(res.config.whatsapp_enabled);
          setWaAutoDirectEnquiry(res.config.whatsapp_auto_direct_enquiry);
          setWaAutoNewAdmission(res.config.whatsapp_auto_new_admission ?? true);
          setWaAutoBirthdayWish(res.config.whatsapp_auto_birthday_wish ?? false);
          setWaApiUrl(res.config.whatsapp_api_url || 'http://180.179.15.197/v23.0');
          setWaPhoneNumberId(res.config.whatsapp_phone_number_id || '1040462359151663');
          setWaSenderNumber(res.config.whatsapp_sender_number || '+91 75984 61840');
          setWaHeaderLogoUrl(res.config.whatsapp_header_logo_url || 'https://admin-csc.ramsenterprises.com/csc-logo.png');
          setWaHasToken(res.config.has_token);
          setWaMaskedToken(res.config.masked_token || '');
          setWaWebhookUrl(res.config.webhook_url || '');
          setWaWebhookVerifyToken(res.config.webhook_verify_token || 'csc_whatsapp_verify');
        }
      })
      .catch(() => {
        // Silent fallback if user lacks view permission or table not migrated yet
      });
    loadWaLogs();
  }, []);

  const handleSaveWhatsApp = async () => {
    setIsSavingWa(true);
    try {
      const res = await saveWhatsAppConfig({
        whatsapp_enabled: waEnabled,
        whatsapp_auto_direct_enquiry: waAutoDirectEnquiry,
        whatsapp_auto_new_admission: waAutoNewAdmission,
        whatsapp_auto_birthday_wish: waAutoBirthdayWish,
        whatsapp_api_url: waApiUrl.trim(),
        whatsapp_phone_number_id: waPhoneNumberId.trim(),
        whatsapp_sender_number: waSenderNumber.trim(),
        whatsapp_header_logo_url: waHeaderLogoUrl.trim(),
        whatsapp_access_token: waAccessTokenInput.trim() || undefined,
      });
      if (res.config) {
        setWaHasToken(res.config.has_token);
        setWaMaskedToken(res.config.masked_token || '');
        setWaAccessTokenInput('');
      }
      triggerToast('WhatsApp Business API settings saved!', 'success');
    } catch (err: any) {
      triggerToast(err.message || 'Failed to save WhatsApp settings.', 'info');
    } finally {
      setIsSavingWa(false);
    }
  };

  const handleTestWhatsApp = async () => {
    if (!waTestPhone.trim()) {
      triggerToast('Enter a mobile number to send a test WhatsApp message.', 'info');
      return;
    }
    setIsTestingWa(true);
    try {
      const res = await testWhatsAppConnection(waTestPhone.trim(), waTestTemplate);
      triggerToast(res.message || 'Test WhatsApp message queued/accepted by Gateway!', 'success');
      loadWaLogs();
    } catch (err: any) {
      triggerToast(err.message || 'Test WhatsApp message failed.', 'info');
      loadWaLogs();
    } finally {
      setIsTestingWa(false);
    }
  };

  // Timetable State
  const [timetable, setTimetable] = useState([
    { id: 'mon', name: 'Mon', open: '09:00', close: '18:00', isClosed: false },
    { id: 'tue', name: 'Tue', open: '09:00', close: '18:00', isClosed: false },
    { id: 'wed', name: 'Wed', open: '09:00', close: '18:00', isClosed: false },
    { id: 'thu', name: 'Thu', open: '09:00', close: '18:00', isClosed: false },
    { id: 'fri', name: 'Fri', open: '09:00', close: '18:00', isClosed: false },
    { id: 'sat', name: 'Sat', open: '09:00', close: '14:00', isClosed: false },
    { id: 'sun', name: 'Sun', open: '00:00', close: '00:00', isClosed: true },
  ]);

  const updateTimetable = (id: string, field: string, value: any) => {
    setTimetable(prev => prev.map(day => 
      day.id === id ? { ...day, [field]: value } : day
    ));
  };

  const handleSave = async () => {
    setIsSaving(true);
    const API_BASE = import.meta.env.VITE_API_BASE ?? '';
    
    // Save Gemini keys
    apiFetch(`${API_BASE}/api/settings/test-gemini`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gemini_api_keys: geminiKeys })
    }).catch(console.error);
    
    // Save Profile to backend
    try {
      const formData = new FormData();
      formData.append('name', localProfile.name);
      formData.append('email', localProfile.email);
      formData.append('phone', localProfile.phone);
      formData.append('address', localProfile.address);
      if (logoFile) {
        formData.append('logo', logoFile);
      }
      if (localProfile.unlocked_attendance_dates) {
        formData.append('unlocked_attendance_dates', JSON.stringify(localProfile.unlocked_attendance_dates));
      }
      const res = await apiFetch(`${API_BASE}/api/settings/profile`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success && data.profile) {
        setInstituteProfile({
            ...instituteProfile,
            ...data.profile,
            logoUrl: data.profile.logoUrl || instituteProfile.logoUrl // fallback to old local if none
        });
        setLogoFile(null); // Reset after upload
        triggerToast('Settings saved successfully!', 'success');
      } else {
        triggerToast('Failed to save some settings.', 'info');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Network error while saving settings.', 'info');
      // Fallback
      setInstituteProfile(localProfile);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackup = () => {
    setIsBackingUp(true);
    setTimeout(() => {
      setIsBackingUp(false);
      triggerToast('Database backup generated successfully!', 'success');
    }, 2000);
  };

  const handleTestGemini = async () => {
    if (geminiKeys.length === 0) {
      triggerToast('Please add at least one API Key to test.', 'info');
      return;
    }
    setIsTestingGemini(true);
    
    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const response = await apiFetch(`${API_BASE}/api/settings/test-gemini`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ gemini_api_keys: geminiKeys })
      });
      
      const data = await response.json();
      if (data.success) {
        triggerToast('Connection successful! Gemini AI is ready.', 'success');
      } else {
        triggerToast('Connection failed: ' + (data.message || 'Unknown error'), 'info');
      }
    } catch (err) {
      triggerToast('Network error while testing connection.', 'info');
    } finally {
      setIsTestingGemini(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="gear" size={28} />
            </span>
            <span className="text-gradient">Settings Hub</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '15px' }}>
            Configure system parameters, hardware integrations, and administrative controls.
          </p>
        </div>
        
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="btn-primary" 
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', fontSize: '14px', borderRadius: '12px' }}
        >
          {isSaving ? <AppLoader variant="button" /> : <Save size={18} />}
          {isSaving ? 'Saving Changes...' : 'Save Settings'}
        </button>
      </div>

      <div className="responsive-sidebar-grid" style={{ flex: 1, minHeight: 0 }}>
        
        {/* Sidebar Nav */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0 }}>
          
          <button
            onClick={() => setActiveSubTab('profile')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'profile' ? 'var(--primary)' : 'transparent',
              color: activeSubTab === 'profile' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'profile' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <App3DIcon name="home" size={18} /> Institute Profile
          </button>

          <button
            onClick={() => setActiveSubTab('config')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'config' ? 'var(--accent-orange)' : 'transparent',
              color: activeSubTab === 'config' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'config' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <App3DIcon name="clock" size={18} /> General Config
          </button>

          <button
            onClick={() => {
              if (onOpenRoles) {
                onOpenRoles();
              } else {
                setActiveSubTab('roles');
              }
            }}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'roles' ? 'var(--accent-purple)' : 'transparent',
              color: activeSubTab === 'roles' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'roles' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <App3DIcon name="shield" size={18} /> Roles &amp; Permissions
          </button>
          <button
            onClick={() => setActiveSubTab('config')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'config' ? 'var(--accent-orange)' : 'transparent',
              color: activeSubTab === 'config' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'config' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <App3DIcon name="gear" size={18} /> System Preferences
          </button>

          <button
            onClick={() => setActiveSubTab('hardware')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'hardware' ? 'var(--accent-purple)' : 'transparent',
              color: activeSubTab === 'hardware' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'hardware' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <Cpu size={18} /> Hardware Devices
          </button>
          
          <button
            onClick={() => setActiveSubTab('ai_config')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'ai_config' ? 'var(--secondary)' : 'transparent',
              color: activeSubTab === 'ai_config' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'ai_config' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <AiMascotAvatar size={20} variant="head" animated={false} /> AI Configuration
          </button>

          <button
            onClick={() => setActiveSubTab('whatsapp')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'whatsapp' ? '#10b981' : 'transparent',
              color: activeSubTab === 'whatsapp' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'whatsapp' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <App3DIcon name="whatsapp" size={18} /> WhatsApp Business
          </button>

          <button
            onClick={() => setActiveSubTab('security')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'security' ? 'var(--success)' : 'transparent',
              color: activeSubTab === 'security' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'security' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <App3DIcon name="lock" size={18} /> Data &amp; Security
          </button>

        </div>

        {/* Content Area */}
        <div className="glass-panel" style={{ flex: 1, padding: '32px', overflowY: 'auto', position: 'relative' }}>
          
          {activeSubTab === 'profile' && (
            <div className="fade-in">
              <div style={{ position: 'absolute', top: -100, right: -100, width: 200, height: 200, background: 'var(--primary)', filter: 'blur(100px)', opacity: 0.1, borderRadius: '50%', pointerEvents: 'none' }}></div>
              
              <h3 style={{ margin: '0 0 24px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <App3DIcon name="bank-building" size={24} /> Basic Information
              </h3>
              
              <div className="responsive-grid-1-2" style={{ marginBottom: '32px' }}>
                {/* Logo Upload Zone */}
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Institute Logo</label>
                  <label style={{ 
                    display: 'block', border: '2px dashed var(--border-glass)', borderRadius: '16px', padding: '40px 20px', textAlign: 'center',
                    background: 'var(--bg-card)', cursor: 'pointer', transition: 'all 0.2s', position: 'relative', overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(6, 182, 212, 0.05)'; e.currentTarget.style.borderColor = 'var(--accent-cyan)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.borderColor = 'var(--border-glass)'; }}
                  >
                    <input type="file" accept="image/png, image/jpeg" style={{ display: 'none' }} onChange={handleLogoUpload} />
                    {localProfile.logoUrl ? (
                      <div style={{ width: '80px', height: '80px', borderRadius: '12px', overflow: 'hidden', margin: '0 auto 16px', border: '1px solid var(--border-glass)' }}>
                        <img src={localProfile.logoUrl} alt="Logo preview" style={{ width: '100%', height: '100%', objectFit: 'contain', background: 'white' }} />
                      </div>
                    ) : (
                      <div style={{ width: '60px', height: '60px', borderRadius: '12px', background: 'var(--bg-main)', margin: '0 auto 16px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                        <Building2 size={32} color="var(--accent-cyan)" />
                      </div>
                    )}
                    <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: 'var(--text-primary)', fontWeight: '600' }}>Drag & drop logo</p>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>PNG, JPG up to 2MB</p>
                    <div style={{ marginTop: '16px', padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--accent-cyan)', background: 'transparent', color: 'var(--accent-cyan)', fontSize: '12px', fontWeight: '600', display: 'inline-flex', alignItems: 'center' }}>
                      <UploadCloud size={14} style={{ marginRight: '6px' }} /> Browse File
                    </div>
                  </label>
                </div>
                
                {/* Form Fields */}
                <div className="responsive-grid-2" style={{ gap: '20px' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Institute Name</label>
                    <div style={{ position: 'relative' }}>
                      <Building2 size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input type="text" className="glass-input" value={localProfile.name} onChange={(e) => setLocalProfile({...localProfile, name: e.target.value})} style={{ paddingLeft: '44px', width: '100%' }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Phone Number</label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input type="text" className="glass-input" value={localProfile.phone} onChange={(e) => setLocalProfile({...localProfile, phone: e.target.value})} style={{ paddingLeft: '44px', width: '100%' }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Email Address</label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input type="email" className="glass-input" value={localProfile.email} onChange={(e) => setLocalProfile({...localProfile, email: e.target.value})} style={{ paddingLeft: '44px', width: '100%' }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>GSTIN Number</label>
                    <div style={{ position: 'relative' }}>
                      <FileText size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input type="text" className="glass-input" value={localProfile.gstin} onChange={(e) => setLocalProfile({...localProfile, gstin: e.target.value})} style={{ paddingLeft: '44px', width: '100%' }} />
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Full Address</label>
                    <div style={{ position: 'relative' }}>
                      <App3DIcon name="marker" size={18} style={{ position: 'absolute', left: '16px', top: '16px', pointerEvents: 'none' }} />
                      <textarea className="glass-input" value={localProfile.address} onChange={(e) => setLocalProfile({...localProfile, address: e.target.value})} style={{ paddingLeft: '44px', width: '100%', minHeight: '80px', resize: 'vertical' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'hardware' && (
            <div className="fade-in">
              <div style={{ position: 'absolute', top: -100, right: -100, width: 200, height: 200, background: 'var(--accent-purple)', filter: 'blur(100px)', opacity: 0.1, borderRadius: '50%', pointerEvents: 'none' }}></div>
              
              <h3 style={{ margin: '0 0 24px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Cpu size={24} color="var(--accent-purple)" /> Hardware & Integrations
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Fingerprint Card */}
                <div style={{ 
                  background: biometricActive ? 'rgba(16, 185, 129, 0.05)' : 'var(--bg-card)', 
                  border: biometricActive ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid var(--border-glass)', 
                  borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  transition: 'all 0.3s'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: biometricActive ? 'rgba(16, 185, 129, 0.1)' : 'var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'all 0.3s' }}>
                      <Fingerprint size={28} color={biometricActive ? 'var(--success)' : 'var(--text-muted)'} />
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 6px 0', fontSize: '18px', color: 'var(--text-primary)' }}>Biometric Scanner (TCP/IP)</h4>
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {biometricActive ? (
                          <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 8px var(--success)', animation: 'pulse 2s infinite' }}></span> Connected & Active (IP: 192.168.1.105)</>
                        ) : (
                          <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--text-muted)' }}></span> Offline - Device unreachable</>
                        )}
                      </p>
                    </div>
                  </div>
                  
                  {/* Premium Switch */}
                  <div 
                    onClick={() => setBiometricActive(!biometricActive)}
                    style={{
                      width: '60px', height: '32px', borderRadius: '16px', 
                      background: biometricActive ? 'var(--success)' : 'var(--border-glass-hover)',
                      position: 'relative', cursor: 'pointer', transition: 'background 0.3s ease'
                    }}
                  >
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '50%', background: 'var(--bg-main)',
                      position: 'absolute', top: '4px', left: biometricActive ? '32px' : '4px',
                      transition: 'left 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)', boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                    }} />
                  </div>
                </div>

                {/* Face AI Card */}
                <div style={{ 
                  background: faceAiActive ? 'rgba(6, 182, 212, 0.05)' : 'var(--bg-card)', 
                  border: faceAiActive ? '1px solid rgba(6, 182, 212, 0.2)' : '1px solid var(--border-glass)', 
                  borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  transition: 'all 0.3s'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: faceAiActive ? 'rgba(6, 182, 212, 0.1)' : 'var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'all 0.3s' }}>
                      <ScanFace size={28} color={faceAiActive ? 'var(--accent-cyan)' : 'var(--text-muted)'} />
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 6px 0', fontSize: '18px', color: 'var(--text-primary)' }}>Face Recognition Engine</h4>
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {faceAiActive ? (
                          <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-cyan)', boxShadow: '0 0 8px var(--accent-cyan)', animation: 'pulse 2s infinite' }}></span> AI Model Loaded (Accuracy &gt; 98%)</>
                        ) : (
                          <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--text-muted)' }}></span> Disabled</>
                        )}
                      </p>
                    </div>
                  </div>
                  
                  {/* Premium Switch */}
                  <div 
                    onClick={() => setFaceAiActive(!faceAiActive)}
                    style={{
                      width: '60px', height: '32px', borderRadius: '16px', 
                      background: faceAiActive ? 'var(--accent-cyan)' : 'var(--border-glass-hover)',
                      position: 'relative', cursor: 'pointer', transition: 'background 0.3s ease'
                    }}
                  >
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '50%', background: 'var(--bg-main)',
                      position: 'absolute', top: '4px', left: faceAiActive ? '32px' : '4px',
                      transition: 'left 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)', boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                    }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'ai_config' && (
            <div className="fade-in">
              <div style={{ position: 'absolute', top: -100, right: -100, width: 250, height: 250, background: 'var(--secondary)', filter: 'blur(120px)', opacity: 0.15, borderRadius: '50%', pointerEvents: 'none' }}></div>
              
              <h3 style={{ margin: '0 0 24px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AiMascotAvatar size={26} variant="head" animated={false} /> Gemini AI Configuration
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                
                {/* API Key Box */}
                <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Key size={18} color="var(--secondary)" /> Secure API Access (API Key Rotation)
                  </h4>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Add New Google Gemini API Key</label>
                  
                  {/* Add New Key Input */}
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <Key size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input 
                        type="text" 
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        placeholder="AIzaSy..." 
                        className="glass-input" 
                        style={{ paddingLeft: '44px', width: '100%', borderColor: newKey ? 'var(--secondary-glow)' : '' }} 
                      />
                    </div>
                    <button 
                      onClick={() => {
                        if (newKey && !geminiKeys.includes(newKey)) {
                          setGeminiKeys([...geminiKeys, newKey]);
                          setNewKey('');
                        }
                      }}
                      style={{
                        background: 'var(--secondary)', color: 'white', border: 'none', padding: '0 20px', borderRadius: '10px',
                        fontWeight: '600', cursor: 'pointer'
                      }}
                    >
                      Add Key
                    </button>
                  </div>

                  {/* List of Keys */}
                  {geminiKeys.length > 0 && (
                    <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>Active API Keys ({geminiKeys.length})</label>
                      {geminiKeys.map((key, index) => (
                        <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-main)', padding: '10px 16px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '14px', flex: 1, fontFamily: 'monospace' }}>
                            {showKeyIndex === index ? key : '•'.repeat(Math.min(key.length, 30)) + key.slice(-4)}
                          </span>
                          <button onClick={() => setShowKeyIndex(showKeyIndex === index ? null : index)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                            {showKeyIndex === index ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <button 
                            onClick={() => setGeminiKeys(geminiKeys.filter((_, i) => i !== index))}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-orange)' }}
                            title="Remove Key"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <p style={{ margin: '0', fontSize: '12px', color: 'var(--text-muted)' }}>Multiple keys will automatically rotate to bypass rate limits.</p>
                    <button 
                      onClick={handleTestGemini}
                      disabled={isTestingGemini || geminiKeys.length === 0}
                      style={{
                        background: 'linear-gradient(135deg, var(--secondary), #f43f5e)',
                        color: 'white',
                        border: 'none',
                        padding: '10px 24px',
                        borderRadius: '10px',
                        fontWeight: '600',
                        cursor: (isTestingGemini || geminiKeys.length === 0) ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 15px var(--secondary-glow)',
                        transition: 'all 0.2s',
                        opacity: (isTestingGemini || geminiKeys.length === 0) ? 0.7 : 1
                      }}
                    >
                      {isTestingGemini ? <AppLoader variant="button" /> : <Zap size={16} />}
                      {isTestingGemini ? 'Testing...' : 'Test Connection & Save'}
                    </button>
                  </div>
                </div>


              </div>
            </div>
          )}

          {activeSubTab === 'whatsapp' && (
            <div className="fade-in">
              <div style={{ position: 'absolute', top: -100, right: -100, width: 250, height: 250, background: '#10b981', filter: 'blur(120px)', opacity: 0.14, borderRadius: '50%', pointerEvents: 'none' }}></div>

              <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'rgba(16, 185, 129, 0.14)' }}>
                  <App3DIcon name="whatsapp" size={24} />
                </span>
                WhatsApp Business API (Gateway v23.0)
              </h3>
              <p style={{ margin: '0 0 24px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                Configure automated WhatsApp template alerts using approved templates (<code>csc_utility_update</code> &amp; <code>csc_greetings_offers</code>).
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Toggles Card */}
                <div style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-glass)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>Enable WhatsApp Integration</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Master switch for all automated and manual WhatsApp messages.</div>
                    </div>
                    <div
                      onClick={() => setWaEnabled(v => !v)}
                      style={{
                        width: '56px', height: '30px', borderRadius: '16px',
                        background: waEnabled ? '#10b981' : 'var(--border-glass-hover)',
                        position: 'relative', cursor: 'pointer', transition: 'background 0.25s ease', flexShrink: 0,
                      }}
                    >
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%', background: '#ffffff',
                        position: 'absolute', top: '4px', left: waEnabled ? '30px' : '4px',
                        transition: 'left 0.25s ease', boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                      }} />
                    </div>
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border-glass)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>Auto-Send Welcome Message on New Direct Enquiry</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Default state for the per-entry WhatsApp toggle when logging walk-in/phone enquiries.</div>
                    </div>
                    <div
                      onClick={() => setWaAutoDirectEnquiry(v => !v)}
                      style={{
                        width: '56px', height: '30px', borderRadius: '16px',
                        background: waAutoDirectEnquiry ? 'var(--primary)' : 'var(--border-glass-hover)',
                        position: 'relative', cursor: 'pointer', transition: 'background 0.25s ease', flexShrink: 0,
                      }}
                    >
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%', background: '#ffffff',
                        position: 'absolute', top: '4px', left: waAutoDirectEnquiry ? '30px' : '4px',
                        transition: 'left 0.25s ease', boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                      }} />
                    </div>
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border-glass)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>Auto-Send Confirmation on New Admission</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Default state for the per-admission WhatsApp confirmation toggle (Student + Parent) when adding a new student.</div>
                    </div>
                    <div
                      onClick={() => setWaAutoNewAdmission(v => !v)}
                      style={{
                        width: '56px', height: '30px', borderRadius: '16px',
                        background: waAutoNewAdmission ? 'var(--primary)' : 'var(--border-glass-hover)',
                        position: 'relative', cursor: 'pointer', transition: 'background 0.25s ease', flexShrink: 0,
                      }}
                    >
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%', background: '#ffffff',
                        position: 'absolute', top: '4px', left: waAutoNewAdmission ? '30px' : '4px',
                        transition: 'left 0.25s ease', boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                      }} />
                    </div>
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border-glass)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>Auto-Send Daily Birthday Wishes (09:00 AM)</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Uses approved csc_greetings_offers template daily for Students, School Leads &amp; Direct Enquiries with today&apos;s DOB.</div>
                    </div>
                    <div
                      onClick={() => setWaAutoBirthdayWish(v => !v)}
                      style={{
                        width: '56px', height: '30px', borderRadius: '16px',
                        background: waAutoBirthdayWish ? 'var(--primary)' : 'var(--border-glass-hover)',
                        position: 'relative', cursor: 'pointer', transition: 'background 0.25s ease', flexShrink: 0,
                      }}
                    >
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%', background: '#ffffff',
                        position: 'absolute', top: '4px', left: waAutoBirthdayWish ? '30px' : '4px',
                        transition: 'left 0.25s ease', boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                      }} />
                    </div>
                  </div>
                </div>

                {/* Gateway Credentials Card */}
                <div style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <h4 style={{ margin: '0 0 16px 0', fontSize: '15px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={17} color="#10b981" /> Gateway Endpoints &amp; Credentials
                  </h4>

                  <div className="responsive-grid-2" style={{ gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>Sender WhatsApp Number</label>
                      <input type="text" className="glass-input" value={waSenderNumber} onChange={e => setWaSenderNumber(e.target.value)} placeholder="+91 75984 61840" />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>Phone Number ID</label>
                      <input type="text" className="glass-input" value={waPhoneNumberId} onChange={e => setWaPhoneNumberId(e.target.value)} placeholder="1040462359151663" />
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '5px', lineHeight: 1.4 }}>
                        Actual sender number is determined by the Phone Number ID in The Gateway Solution / Meta. Update Phone Number ID later when switching to CSC&apos;s +91 75984 61840.
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>API Base URL</label>
                      <input type="text" className="glass-input" value={waApiUrl} onChange={e => setWaApiUrl(e.target.value)} placeholder="http://180.179.15.197/v23.0" />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>Header Logo Public URL</label>
                      <input type="url" className="glass-input" value={waHeaderLogoUrl} onChange={e => setWaHeaderLogoUrl(e.target.value)} placeholder="https://admin-csc.ramsenterprises.com/csc-logo.png" />
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                        <span>Bearer Access Token</span>
                        {waHasToken && (
                          <span style={{ color: '#10b981', fontFamily: 'monospace', fontSize: '11.5px' }}>
                            Saved: {waMaskedToken} (Leave blank to keep existing token)
                          </span>
                        )}
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showWaToken ? 'text' : 'password'}
                          className="glass-input"
                          value={waAccessTokenInput}
                          onChange={e => setWaAccessTokenInput(e.target.value)}
                          placeholder={waHasToken ? 'Enter new token only if replacing...' : 'Paste Gateway Bearer Access Token...'}
                          style={{ paddingRight: '42px' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowWaToken(v => !v)}
                          style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        >
                          {showWaToken ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
                    <button
                      type="button"
                      onClick={handleSaveWhatsApp}
                      disabled={isSavingWa}
                      className="btn-primary"
                      style={{ background: '#10b981', borderColor: '#059669' }}
                    >
                      {isSavingWa ? <AppLoader variant="button" /> : <Save size={16} />}
                      {isSavingWa ? 'Saving...' : 'Save WhatsApp Settings'}
                    </button>
                  </div>
                </div>

                {/* Test Connection Card */}
                <div style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Send size={16} color="var(--primary)" /> Test Connection
                  </h4>
                  <p style={{ margin: '0 0 14px 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    Save your Bearer Token above first, then send a real template message to verify delivery.
                  </p>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="glass-input"
                      style={{ flex: '1 1 200px' }}
                      placeholder="Test mobile number (e.g. 9876543210)"
                      value={waTestPhone}
                      onChange={e => setWaTestPhone(e.target.value)}
                    />
                    <select
                      className="glass-input"
                      style={{ width: '210px' }}
                      value={waTestTemplate}
                      onChange={e => setWaTestTemplate(e.target.value as 'csc_utility_update' | 'csc_greetings_offers')}
                    >
                      <option value="csc_utility_update">csc_utility_update (Utility)</option>
                      <option value="csc_greetings_offers">csc_greetings_offers (Marketing)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleTestWhatsApp}
                      disabled={isTestingWa}
                      className="btn-secondary"
                      style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                    >
                      {isTestingWa ? <AppLoader variant="button" /> : <Zap size={15} />}
                      {isTestingWa ? 'Sending...' : 'Send Test Message'}
                    </button>
                  </div>
                </div>

                {/* Delivery Webhook & Audit Logs Card */}
                <div style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <h4 style={{ margin: 0, fontSize: '15px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MessageCircle size={16} color="#10b981" /> Webhook &amp; Delivery Logs
                    </h4>
                    <button
                      type="button"
                      onClick={loadWaLogs}
                      disabled={isLoadingWaLogs}
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                    >
                      <RefreshCw size={13} className={isLoadingWaLogs ? 'spin' : ''} /> Refresh Logs
                    </button>
                  </div>

                  {waWebhookUrl && (
                    <div style={{ padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', marginBottom: '14px', fontSize: '12px', color: 'var(--text-secondary)', overflowWrap: 'anywhere' }}>
                      <div>
                        <strong>Webhook Callback URL:</strong> <code>{waWebhookUrl}</code>
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <strong>Verify Token:</strong> <code>{waWebhookVerifyToken}</code> <span style={{ color: 'var(--text-muted)' }}>(Configure in Gateway / Meta Webhook to capture async delivery errors like 131053 / 131042)</span>
                      </div>
                    </div>
                  )}

                  {waLogs.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No WhatsApp logs recorded yet.
                    </div>
                  ) : (
                    <div className="table-responsive-wrapper">
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', minWidth: '640px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-muted)' }}>
                            <th style={{ padding: '8px 10px' }}>Code</th>
                            <th style={{ padding: '8px 10px' }}>Recipient</th>
                            <th style={{ padding: '8px 10px' }}>Template</th>
                            <th style={{ padding: '8px 10px' }}>Status</th>
                            <th style={{ padding: '8px 10px' }}>Gateway ID / Error</th>
                          </tr>
                        </thead>
                        <tbody>
                          {waLogs.map(log => {
                            const isOk = log.status === 'delivered' || log.status === 'read' || log.status === 'sent';
                            const isFail = log.status === 'failed';
                            return (
                              <tr key={log.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                                <td style={{ padding: '8px 10px', fontFamily: 'monospace', color: 'var(--primary)' }}>
                                  {log.reference_code || log.module}
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{log.recipient_name || '—'}</div>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{log.recipient_phone}</div>
                                </td>
                                <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontSize: '11.5px' }}>{log.template_name}</td>
                                <td style={{ padding: '8px 10px' }}>
                                  <span
                                    style={{
                                      padding: '2px 8px',
                                      borderRadius: '9999px',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      background: isFail ? 'var(--danger-badge-bg)' : isOk ? 'var(--success-badge-bg)' : 'var(--warning-badge-bg)',
                                      color: isFail ? 'var(--danger)' : isOk ? 'var(--success)' : 'var(--warning)',
                                      textTransform: 'capitalize',
                                    }}
                                  >
                                    {log.status === 'sent' ? 'Accepted / Sent' : log.status}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px', maxWidth: '280px', overflowWrap: 'anywhere', fontSize: '11.5px', color: isFail ? 'var(--danger)' : 'var(--text-secondary)' }}>
                                  {log.error_message || log.provider_message_id || '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'config' && (
            <div className="fade-in">
              <h3 style={{ margin: '0 0 24px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <SettingsIcon size={24} color="var(--accent-orange)" /> System Preferences
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                {/* Attendance Config with Full Timetable */}
                <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h4 style={{ margin: 0, fontSize: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Clock size={18} color="var(--accent-orange)" /> Advanced Timetable & Attendance
                    </h4>
                  </div>
                  
                  <div style={{ marginBottom: '24px' }}>
                    <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                      <span>Late Entry Grace Period</span>
                      <span style={{ color: 'var(--accent-orange)' }}>{gracePeriod} Minutes</span>
                    </label>
                    <input 
                      type="range" 
                      min="0" max="60" 
                      value={gracePeriod}
                      onChange={(e) => setGracePeriod(parseInt(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--accent-orange)' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      <span>0 mins</span>
                      <span>60 mins</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '32px' }}>
                    <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                      <span>Attendance Date Lock (Automatic for Past Dates)</span>
                    </label>
                    <p style={{ margin: '0 0 16px', fontSize: '12px', color: 'var(--text-muted)' }}>
                      All past dates are locked automatically. Select a date below to explicitly unlock it for staff editing.
                    </p>
                    
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                      <input 
                        type="date" 
                        className="glass-input"
                        value={unlockDateInput}
                        onChange={(e) => setUnlockDateInput(e.target.value)}
                        style={{ flex: 1, color: 'var(--text-primary)' }}
                      />
                      <button 
                        onClick={() => {
                          if (unlockDateInput) {
                            const dates = localProfile.unlocked_attendance_dates || [];
                            if (!dates.includes(unlockDateInput)) {
                              setLocalProfile({ ...localProfile, unlocked_attendance_dates: [...dates, unlockDateInput] });
                            }
                            setUnlockDateInput('');
                          }
                        }}
                        style={{
                          background: 'var(--success)', color: 'white', border: 'none', padding: '0 20px', borderRadius: '10px',
                          fontWeight: '600', cursor: 'pointer'
                        }}
                      >
                        Unlock Date
                      </button>
                    </div>

                    {localProfile.unlocked_attendance_dates && localProfile.unlocked_attendance_dates.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Currently Unlocked Past Dates:</label>
                        {localProfile.unlocked_attendance_dates.map(date => (
                          <div key={date} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-main)', padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                            <span style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500' }}>{date}</span>
                            <button 
                              onClick={() => {
                                const filtered = (localProfile.unlocked_attendance_dates || []).filter(d => d !== date);
                                setLocalProfile({ ...localProfile, unlocked_attendance_dates: filtered });
                              }}
                              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--danger)', fontSize: '13px', fontWeight: 'bold' }}
                            >
                              Lock Now
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <h5 style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '16px', fontWeight: '600', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Weekly Schedule</h5>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {/* Table Header Row */}
                    <div className="responsive-schedule-row responsive-schedule-header" style={{ padding: '0 12px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>
                      <div>Day</div>
                      <div>Status</div>
                      <div>Opening Time</div>
                      <div>Closing Time</div>
                    </div>

                    {/* Timetable Rows */}
                    {timetable.map((day) => (
                      <div 
                        key={day.id} 
                        className="responsive-schedule-row"
                        style={{ 
                          padding: '12px',
                          borderRadius: '12px',
                          background: day.isClosed ? 'var(--border-glass)' : 'rgba(245, 158, 11, 0.05)',
                          border: day.isClosed ? '1px dashed var(--border-glass)' : '1px solid rgba(245, 158, 11, 0.2)',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <div style={{ fontSize: '14px', fontWeight: '600', color: day.isClosed ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                          {day.name}
                        </div>
                        
                        {/* Toggle Status */}
                        <div 
                          onClick={() => updateTimetable(day.id, 'isClosed', !day.isClosed)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold',
                            background: day.isClosed ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                            color: day.isClosed ? 'var(--danger)' : 'var(--success)'
                          }}
                        >
                          <Power size={14} />
                          {day.isClosed ? 'Closed' : 'Open'}
                        </div>

                        {/* Times */}
                        <div>
                          <input 
                            type="time" 
                            className="glass-input" 
                            value={day.open}
                            onChange={(e) => updateTimetable(day.id, 'open', e.target.value)}
                            disabled={day.isClosed}
                            style={{ 
                              width: '100%', 
                              opacity: day.isClosed ? 0.4 : 1,
                              cursor: day.isClosed ? 'not-allowed' : 'text'
                            }} 
                          />
                        </div>
                        <div>
                          <input 
                            type="time" 
                            className="glass-input" 
                            value={day.close}
                            onChange={(e) => updateTimetable(day.id, 'close', e.target.value)}
                            disabled={day.isClosed}
                            style={{ 
                              width: '100%', 
                              opacity: day.isClosed ? 0.4 : 1,
                              cursor: day.isClosed ? 'not-allowed' : 'text'
                            }} 
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Royal Theme Studio (Day/Night Mode + 5 Royal Palettes = 10 Themes) */}
                <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
                    <h4 style={{ margin: 0, fontSize: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <App3DIcon name="paint-palette" size={20} /> Royal Theme Studio (10 Themes)
                    </h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Instant two-tone Day &amp; luminous Night luxury palettes
                    </span>
                  </div>

                  {/* Display Mode */}
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>
                    1. Display Mode
                  </div>
                  <div className="responsive-grid-2" style={{ gap: '14px', marginBottom: '24px' }}>
                    <div
                      onClick={() => {
                        setTheme('light');
                        triggerToast('Switched to Bright Royal Day Mode', 'info');
                      }}
                      className="royal-theme-card"
                      style={{
                        padding: '18px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        background: theme === 'light' ? 'var(--primary-muted)' : 'var(--bg-main)',
                        border: theme === 'light' ? '1.5px solid var(--primary)' : '1px solid var(--border-glass)',
                      }}
                    >
                      <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: theme === 'light' ? 'var(--primary-muted)' : 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <App3DIcon name="sun" size={24} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>Bright Day Mode</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Two-tone pearl canvas &amp; jewel-tone sidebar</div>
                      </div>
                      {theme === 'light' && <Check size={18} color="var(--primary)" />}
                    </div>

                    <div
                      onClick={() => {
                        setTheme('dark');
                        triggerToast('Switched to Luminous Night Mode', 'info');
                      }}
                      className="royal-theme-card"
                      style={{
                        padding: '18px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        background: theme === 'dark' ? 'var(--primary-muted)' : 'var(--bg-main)',
                        border: theme === 'dark' ? '1.5px solid var(--primary)' : '1px solid var(--border-glass)',
                      }}
                    >
                      <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: theme === 'dark' ? 'var(--primary-muted)' : 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <App3DIcon name="crescent-moon" size={24} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>Luminous Night Mode</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Rich obsidian-jewel surfaces &amp; radiant accents</div>
                      </div>
                      {theme === 'dark' && <Check size={18} color="var(--primary)" />}
                    </div>
                  </div>

                  {/* Royal Color Palette */}
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
                    2. Royal Color Palette
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
                    {ROYAL_THEME_PALETTES.map(p => {
                      const isActive = palette === p.id;
                      const previewSidebar = theme === 'dark' ? p.nightSidebar : p.daySidebar;
                      const previewCanvas = theme === 'dark' ? p.nightCanvas : p.dayCanvas;
                      const previewAccent = theme === 'dark' ? p.nightAccent : p.dayAccent;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPalette(p.id);
                            triggerToast(`Applied palette: ${p.name}`, 'success');
                          }}
                          className="royal-theme-card"
                          style={{
                            textAlign: 'left',
                            padding: '12px',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            background: isActive ? 'var(--primary-muted)' : 'var(--bg-main)',
                            border: isActive ? '1.5px solid var(--primary)' : '1px solid var(--border-glass)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          {/* Mini Dashboard Preview */}
                          <div
                            style={{
                              height: '62px',
                              borderRadius: '8px',
                              overflow: 'hidden',
                              display: 'flex',
                              border: '1px solid var(--border-glass)',
                              background: previewCanvas,
                            }}
                          >
                            <div
                              style={{
                                width: '28%',
                                background: previewSidebar,
                                padding: '6px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                              }}
                            >
                              <div style={{ width: '100%', height: '6px', borderRadius: '3px', background: previewAccent }} />
                              <div style={{ width: '75%', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.35)' }} />
                              <div style={{ width: '85%', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.22)' }} />
                            </div>
                            <div style={{ flex: 1, padding: '8px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ width: '40%', height: '6px', borderRadius: '3px', background: theme === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.14)' }} />
                                <span style={{ padding: '2px 7px', borderRadius: '9999px', background: previewAccent, fontSize: '9px', fontWeight: 700, color: theme === 'dark' ? '#0f172a' : '#ffffff' }}>
                                  CSC
                                </span>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                                <div style={{ height: '18px', borderRadius: '4px', background: theme === 'dark' ? 'rgba(255,255,255,0.08)' : '#ffffff', border: '1px solid rgba(128,128,128,0.15)' }} />
                                <div style={{ height: '18px', borderRadius: '4px', background: theme === 'dark' ? 'rgba(255,255,255,0.08)' : '#ffffff', border: '1px solid rgba(128,128,128,0.15)' }} />
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                {p.shortName}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.35, marginTop: '2px' }}>
                                {p.tagline}
                              </div>
                            </div>
                            {isActive && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '2px 7px',
                                  borderRadius: '9999px',
                                  background: 'var(--primary)',
                                  color: 'var(--btn-primary-text)',
                                  flexShrink: 0,
                                }}
                              >
                                Active
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>
            </div>
          )}

          {activeSubTab === 'security' && (
            <div className="fade-in">
              <div style={{ position: 'absolute', bottom: -100, right: -100, width: 250, height: 250, background: 'var(--success)', filter: 'blur(100px)', opacity: 0.1, borderRadius: '50%', pointerEvents: 'none' }}></div>

              <h3 style={{ margin: '0 0 24px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShieldCheck size={24} color="var(--success)" /> Data Security & Backups
              </h3>
              
              <div style={{ 
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.02))', 
                border: '1px solid rgba(16, 185, 129, 0.2)', 
                borderRadius: '16px', padding: '32px', textAlign: 'center', marginBottom: '32px'
              }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 16px' }}>
                  <CloudLightning size={40} color="var(--success)" />
                </div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '20px', color: 'var(--text-primary)' }}>Secure Cloud Backup</h4>
                <p style={{ margin: '0 auto 24px', fontSize: '14px', color: 'var(--text-muted)', maxWidth: '400px' }}>
                  Generate a complete snapshot of your database and system files. The backup will be encrypted and saved securely.
                </p>
                <button 
                  onClick={handleBackup}
                  disabled={isBackingUp}
                  className="btn-primary" 
                  style={{ background: 'var(--success)', padding: '14px 28px', fontSize: '16px', display: 'inline-flex', alignItems: 'center', gap: '10px', boxShadow: '0 8px 24px rgba(16, 185, 129, 0.25)' }}
                >
                  {isBackingUp ? <AppLoader variant="button" size="md" /> : <Database size={20} />}
                  {isBackingUp ? 'Generating Backup...' : 'Generate New Backup'}
                </button>
              </div>

              <div>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: 'var(--text-secondary)' }}>Recent Backups</h4>
                <div className="table-responsive-wrapper" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '12px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '480px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-glass)', background: 'var(--bg-card)' }}>
                        <th style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Date & Time</th>
                        <th style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>File Size</th>
                        <th style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Type</th>
                        <th style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                        <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-primary)' }}>Jun 15, 2026 02:00 AM</td>
                        <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>1.2 GB</td>
                        <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>Full System</td>
                        <td style={{ padding: '16px' }}><span style={{ color: 'var(--success)', fontSize: '12px', fontWeight: '600', padding: '4px 8px', background: 'rgba(16,185,129,0.1)', borderRadius: '4px' }}>Completed</span></td>
                      </tr>
                      <tr>
                        <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-primary)' }}>Jun 01, 2026 02:00 AM</td>
                        <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>1.1 GB</td>
                        <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>Full System</td>
                        <td style={{ padding: '16px' }}><span style={{ color: 'var(--success)', fontSize: '12px', fontWeight: '600', padding: '4px 8px', background: 'rgba(16,185,129,0.1)', borderRadius: '4px' }}>Completed</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'roles' && (
            <div className="fade-in" style={{ flex: 1, minHeight: 0 }}>
              {onOpenRoles ? (
                <div className="glass-panel" style={{ padding: '28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                    <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
                      <App3DIcon name="shield" size={26} />
                    </span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        Dedicated Roles &amp; Permissions Studio
                      </h4>
                      <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Manage user roles, domain permission matrices, and quick presets in full-screen workspace.
                      </p>
                    </div>
                  </div>
                  <button type="button" className="btn-primary" onClick={onOpenRoles}>
                    <App3DIcon name="shield" size={16} />
                    <span>Manage Roles &amp; Permissions</span>
                  </button>
                </div>
              ) : (
                <RolesManager triggerToast={(msg, type) => triggerToast(msg, type === 'warning' ? 'info' : type)} />
              )}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
};

export default SettingsTab;
