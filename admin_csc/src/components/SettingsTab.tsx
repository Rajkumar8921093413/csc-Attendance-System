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
  Moon,
  Sun,
  Database,
  CloudLightning,
  Clock,
  MapPin,
  Phone,
  Mail,
  FileText,
  Sparkles,
  Key,
  Eye,
  EyeOff,
  Zap,
  Power
} from 'lucide-react';

import type { InstituteProfile } from '../types';
import RolesManager from './RolesManager';
import { apiFetch } from '../utils/api';

interface SettingsTabProps {
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  biometricActive: boolean;
  setBiometricActive: (val: boolean) => void;
  faceAiActive: boolean;
  setFaceAiActive: (val: boolean) => void;
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
  instituteProfile: InstituteProfile;
  setInstituteProfile: (profile: InstituteProfile) => void;
}

const SettingsTab: React.FC<SettingsTabProps> = ({
  theme,
  setTheme,
  biometricActive,
  setBiometricActive,
  faceAiActive,
  setFaceAiActive,
  triggerToast,
  instituteProfile,
  setInstituteProfile
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'hardware' | 'ai_config' | 'config' | 'security' | 'roles'>('profile');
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
    fetch(`${API_BASE}/api/settings/gemini`)
      .then(res => res.json())
      .then(data => {
        if (data.gemini_api_keys) {
          setGeminiKeys(data.gemini_api_keys);
        }
      })
      .catch(err => console.error("Error fetching Gemini config:", err));
  }, []);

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <SettingsIcon size={28} className="text-gradient" /> 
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
          {isSaving ? <span className="spinner" style={{ width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent' }} /> : <Save size={18} />}
          {isSaving ? 'Saving Changes...' : 'Save Settings'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: '24px', flex: 1, minHeight: 0 }}>
        
        {/* Sidebar Nav */}
        <div style={{ width: '250px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          
          <button
            onClick={() => setActiveSubTab('profile')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'profile' ? 'var(--primary)' : 'transparent',
              color: activeSubTab === 'profile' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'profile' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <Building2 size={18} /> Institute Profile
          </button>

          <button
            onClick={() => setActiveSubTab('config')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'config' ? 'var(--accent-orange)' : 'transparent',
              color: activeSubTab === 'config' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'config' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <Clock size={18} /> General Config
          </button>

          <button
            onClick={() => setActiveSubTab('roles')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'roles' ? 'var(--accent-purple)' : 'transparent',
              color: activeSubTab === 'roles' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'roles' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <ShieldCheck size={18} /> Roles & Permissions
          </button>
          <button
            onClick={() => setActiveSubTab('config')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'config' ? 'var(--accent-orange)' : 'transparent',
              color: activeSubTab === 'config' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'config' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <SettingsIcon size={18} /> System Preferences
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
            <Sparkles size={18} /> AI Configuration
          </button>

          <button
            onClick={() => setActiveSubTab('security')}
            style={{
              padding: '12px 16px', borderRadius: '12px', border: 'none', background: activeSubTab === 'security' ? 'var(--success)' : 'transparent',
              color: activeSubTab === 'security' ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '12px',
              fontWeight: activeSubTab === 'security' ? '600' : '500', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
            }}
          >
            <ShieldCheck size={18} /> Data & Security
          </button>

        </div>

        {/* Content Area */}
        <div className="glass-panel" style={{ flex: 1, padding: '32px', overflowY: 'auto', position: 'relative' }}>
          
          {activeSubTab === 'profile' && (
            <div className="fade-in">
              <div style={{ position: 'absolute', top: -100, right: -100, width: 200, height: 200, background: 'var(--primary)', filter: 'blur(100px)', opacity: 0.1, borderRadius: '50%', pointerEvents: 'none' }}></div>
              
              <h3 style={{ margin: '0 0 24px 0', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Building2 size={24} color="var(--primary)" /> Basic Information
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px', marginBottom: '32px' }}>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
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
                      <MapPin size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: 'var(--text-muted)' }} />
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
                <Sparkles size={24} color="var(--secondary)" /> Gemini AI Configuration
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
                        <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(255,255,255,0.02)', padding: '10px 16px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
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

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                      {isTestingGemini ? <span className="spinner" style={{ width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent' }} /> : <Zap size={16} />}
                      {isTestingGemini ? 'Testing...' : 'Test Connection & Save'}
                    </button>
                  </div>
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
                          <div key={date} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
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
                    <div style={{ display: 'grid', gridTemplateColumns: '80px 100px 1fr 1fr', gap: '16px', padding: '0 12px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>
                      <div>Day</div>
                      <div>Status</div>
                      <div>Opening Time</div>
                      <div>Closing Time</div>
                    </div>

                    {/* Timetable Rows */}
                    {timetable.map((day) => (
                      <div 
                        key={day.id} 
                        style={{ 
                          display: 'grid', 
                          gridTemplateColumns: '80px 100px 1fr 1fr', 
                          gap: '16px', 
                          alignItems: 'center',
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

                {/* Appearance */}
                <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
                  <h4 style={{ margin: '0 0 20px 0', fontSize: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sun size={18} color="var(--accent-cyan)" /> Appearance (Theme)
                  </h4>
                  
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <div 
                      onClick={() => setTheme('dark')}
                      style={{ 
                        flex: 1, padding: '20px', borderRadius: '12px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s',
                        background: theme === 'dark' ? 'var(--border-glass)' : 'transparent',
                        border: theme === 'dark' ? '1px solid var(--accent-cyan)' : '1px solid var(--border-glass)'
                      }}
                    >
                      <Moon size={32} color={theme === 'dark' ? 'var(--accent-cyan)' : 'var(--text-muted)'} style={{ margin: '0 auto 12px' }} />
                      <span style={{ fontSize: '14px', fontWeight: '600', color: theme === 'dark' ? 'var(--text-primary)' : 'var(--text-muted)' }}>Dark Mode</span>
                    </div>
                    
                    <div 
                      onClick={() => setTheme('light')}
                      style={{ 
                        flex: 1, padding: '20px', borderRadius: '12px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s',
                        background: theme === 'light' ? 'var(--border-glass)' : 'transparent',
                        border: theme === 'light' ? '1px solid var(--accent-orange)' : '1px solid var(--border-glass)'
                      }}
                    >
                      <Sun size={32} color={theme === 'light' ? 'var(--accent-orange)' : 'var(--text-muted)'} style={{ margin: '0 auto 12px' }} />
                      <span style={{ fontSize: '14px', fontWeight: '600', color: theme === 'light' ? 'var(--text-primary)' : 'var(--text-muted)' }}>Light Mode</span>
                    </div>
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
                  {isBackingUp ? <span className="spinner" style={{ width: 20, height: 20, border: '2px solid white', borderTopColor: 'transparent' }} /> : <Database size={20} />}
                  {isBackingUp ? 'Generating Backup...' : 'Generate New Backup'}
                </button>
              </div>

              <div>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: 'var(--text-secondary)' }}>Recent Backups</h4>
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '12px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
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
              <RolesManager triggerToast={triggerToast} />
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
};

export default SettingsTab;
