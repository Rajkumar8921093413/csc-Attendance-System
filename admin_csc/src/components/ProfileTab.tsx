import React, { useState, useEffect } from 'react';
import { Save, Lock, Mail, User as UserIcon, LogIn, Activity } from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { User } from '../types';

interface ProfileTabProps {
  currentUser: User | null;
  triggerToast?: (message: string, type?: 'success' | 'info') => void;
}

const ProfileTab: React.FC<ProfileTabProps> = ({ currentUser, triggerToast }) => {
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setEmail(currentUser.email);
    }
  }, [currentUser]);

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword && newPassword !== confirmPassword) {
      if (triggerToast) triggerToast("New passwords do not match", "info");
      return;
    }

    if (newPassword && !currentPassword) {
      if (triggerToast) triggerToast("Current password is required to set a new password", "info");
      return;
    }

    setLoading(true);
    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const token = sessionStorage.getItem('csc_token');
      
      const response = await fetch(`${API_BASE}/api/me/credentials`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email,
          current_password: currentPassword,
          new_password: newPassword
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update credentials');
      }

      if (triggerToast) triggerToast("Credentials updated successfully. Please use them for next login.", "success");
      
      // Clear password fields on success
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
    } catch (err: any) {
      if (triggerToast) triggerToast(err.message, "info");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-transition" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <div className="page-title-section" style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '24px', marginBottom: '32px' }}>
        <div>
          <h1 className="page-title" style={{ fontSize: '28px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="user-male-circle" size={28} />
            </span>
            <span>Personal Profile</span>
          </h1>
          <p className="page-subtitle" style={{ fontSize: '14px', marginTop: '4px' }}>Manage your account settings, login details, and system security preferences.</p>
        </div>
      </div>
      
      <div className="responsive-sidebar-grid" style={{ gap: '32px' }}>
        
        {/* Left Column: Profile Card */}
        <div className="glass-panel" style={{ 
          padding: '32px 24px', 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          textAlign: 'center',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)'
        }}>
          <div style={{ 
            width: '100px', 
            height: '100px', 
            borderRadius: '28px', 
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: '#ffffff', 
            fontSize: '36px', 
            fontWeight: '800', 
            marginBottom: '20px', 
            boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15)',
            border: '2px solid rgba(255,255,255,0.1)' 
          }}>
            {currentUser ? currentUser.name.split(' ').map((w: string) => w[0]).join('').substring(0,2).toUpperCase() : 'U'}
          </div>
          <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '4px', letterSpacing: '-0.5px' }}>
            {currentUser ? currentUser.name : 'Guest User'}
          </h2>
          <span style={{ 
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '20px',
            background: 'rgba(56, 189, 248, 0.15)',
            color: 'var(--accent-cyan)',
            fontSize: '11px', 
            fontWeight: '700', 
            textTransform: 'uppercase', 
            letterSpacing: '1px', 
            marginBottom: '28px' 
          }}>
            {currentUser ? currentUser.role + ' Access' : 'No Access'}
          </span>

          <div style={{ 
            width: '100%', 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '16px', 
            fontSize: '13px', 
            borderTop: '1px solid var(--border-glass)', 
            paddingTop: '24px', 
            textAlign: 'left' 
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <UserIcon size={14} /> Username
              </span>
              <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{currentUser?.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Activity size={14} /> Account Status
              </span>
              <span style={{ 
                color: 'var(--success)', 
                fontWeight: '600', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px',
                background: 'rgba(34, 197, 94, 0.1)',
                padding: '2px 8px',
                borderRadius: '12px'
              }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)' }}></div>
                Active
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Security Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div className="glass-panel" style={{ padding: '32px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <App3DIcon name="lock" size={20} /> Security &amp; Authentication
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '28px' }}>
              Update your email address or password. For security reasons, you must provide your current password to make changes.
            </p>
            
            <form onSubmit={handleUpdateCredentials} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="form-group">
                <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px', display: 'block' }}>Email Address / Username</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: 'var(--text-muted)' }} />
                  <input 
                    type="email" 
                    className="glass-input" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ paddingLeft: '48px', height: '46px', fontSize: '14px' }}
                    required
                  />
                </div>
              </div>

              <div className="responsive-grid-2" style={{ gap: '20px' }}>
                <div className="form-group">
                  <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px', display: 'block' }}>New Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: 'var(--text-muted)' }} />
                    <input 
                      type="password" 
                      className="glass-input" 
                      placeholder="Leave blank to keep current"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      style={{ paddingLeft: '48px', height: '46px', fontSize: '14px' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px', display: 'block' }}>Confirm New Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: 'var(--text-muted)' }} />
                    <input 
                      type="password" 
                      className="glass-input" 
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      style={{ paddingLeft: '48px', height: '46px', fontSize: '14px' }}
                    />
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ 
                marginTop: '12px', 
                paddingTop: '24px', 
                borderTop: '1px solid var(--border-glass)' 
              }}>
                <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--danger)', marginBottom: '8px', display: 'block' }}>
                  Current Password *
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: 'var(--text-muted)' }} />
                  <input 
                    type="password" 
                    className="glass-input" 
                    placeholder="Required to save any changes"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    style={{ paddingLeft: '48px', height: '46px', fontSize: '14px', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="submit" className="btn-primary" disabled={loading} style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px', 
                  height: '46px', 
                  padding: '0 24px', 
                  fontSize: '14px',
                  fontWeight: '600'
                }}>
                  <Save size={18} /> {loading ? 'Saving Changes...' : 'Update Credentials'}
                </button>
              </div>
            </form>
          </div>

          <div className="glass-panel" style={{ padding: '24px 32px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <LogIn size={16} color="var(--text-muted)" /> Recent Login Activity
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="activity-row" style={{ 
                padding: '12px 16px', 
                background: 'rgba(0,0,0,0.1)', 
                borderRadius: '12px', 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', display: 'block' }}>Successful Login</span>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Authorized via secure credentials</div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '12px' }}>
                  <span style={{ color: 'var(--success)', fontWeight: '600' }}>Active Session</span>
                  <div style={{ color: 'var(--text-muted)', fontSize: '10px', marginTop: '2px' }}>IP: 127.0.0.1</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ProfileTab;
