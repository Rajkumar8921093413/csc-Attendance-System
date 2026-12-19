import React, { useState, useEffect } from 'react';
import { X, Save, Lock, Mail } from 'lucide-react';
import type { StaffMember } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface ChangePasswordModalProps {
  show: boolean;
  staff: StaffMember | null;
  onClose: () => void;
  onSubmit: (id: string, payload: { email: string; password?: string }) => Promise<void>;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ show, staff, onClose, onSubmit, triggerToast }) => {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  useEscapeKey(show, onClose);

  useEffect(() => {
    if (show && staff) {
      setEmail(staff.email || '');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [show, staff]);

  if (!show || !staff) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      triggerToast('Email/Username is required.', 'info');
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      triggerToast('Passwords do not match.', 'info');
      return;
    }
    if (newPassword && newPassword.length < 6) {
      triggerToast('Password must be at least 6 characters long.', 'info');
      return;
    }

    setLoading(true);
    try {
      await onSubmit(staff.id, {
        email: email.trim(),
        password: newPassword ? newPassword : undefined
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-overlay">
      <div className="glass-panel page-transition" style={{ width: '480px', padding: '32px' }}>
        <div className="forgot-header">
          <h3 className="forgot-title">Reset Staff Credentials</h3>
          <button className="forgot-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="forgot-description" style={{ marginBottom: '24px' }}>
          Change the login credentials for <strong>{staff.name}</strong>. If you leave the password field blank, their password will remain unchanged.
        </p>

        <form onSubmit={handleSubmit} className="login-form" style={{ gap: '16px' }}>
          <div className="login-form-group">
            <label className="login-label">Username / Email</label>
            <div className="login-input-wrapper">
              <Mail className="login-input-icon" />
              <input 
                type="email" 
                className="glass-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">New Password (Optional)</label>
            <div className="login-input-wrapper">
              <Lock className="login-input-icon" />
              <input 
                type="password" 
                className="glass-input"
                placeholder="Leave blank to keep current"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Confirm New Password</label>
            <div className="login-input-wrapper">
              <Lock className="login-input-icon" />
              <input 
                type="password" 
                className="glass-input"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button type="submit" className="btn-primary" disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Save size={16} /> {loading ? 'Saving...' : 'Save Credentials'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
