import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import App3DIcon from './App3DIcon';
import cscLogo from '../assets/csc-logo.png';
import type { InstituteProfile } from '../types';

interface LoginViewProps {
  onLogin: (email: string, password: string) => void;
  onForgotTrigger: () => void;
  isLoading?: boolean;
  instituteProfile?: InstituteProfile;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin, onForgotTrigger, isLoading, instituteProfile }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoading) {
      onLogin(email, password);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-glow-1"></div>
      <div className="login-glow-2"></div>
      <div className="login-grid"></div>

      <div className="login-split-shell page-transition">
        <div className="login-brand-panel">
          <div className="login-brand-top">
            <div className="login-logo" style={{ marginBottom: 4 }}>
              <img
                src={instituteProfile?.logoUrl || cscLogo}
                alt={instituteProfile?.name ? `${instituteProfile.name} Logo` : 'Institute Logo'}
                onError={(e) => {
                  if (e.currentTarget.src !== cscLogo) {
                    e.currentTarget.src = cscLogo;
                  }
                }}
              />
            </div>
            <span className="login-brand-badge">Mayiladuthurai • ISO 9001:2015 Certified</span>
            <h1 className="login-brand-title">{instituteProfile?.name || 'CSC Computer Software College'}</h1>
            <p className="login-brand-sub">
              Unified workspace for daily attendance, enquiries, admissions, and fee administration.
            </p>
          </div>

          <div className="login-highlights">
            <div className="login-highlight-item">
              <span className="login-highlight-icon">
                <App3DIcon name="fingerprint" size={22} />
              </span>
              <span>Biometric &amp; Smart Attendance</span>
            </div>
            <div className="login-highlight-item">
              <span className="login-highlight-icon">
                <App3DIcon name="graduation-cap" size={22} />
              </span>
              <span>Leads, Admissions &amp; Fees Ledger</span>
            </div>
            <div className="login-highlight-item">
              <span className="login-highlight-icon">
                <App3DIcon name="whatsapp" size={22} />
              </span>
              <span>Automated WhatsApp Notifications</span>
            </div>
          </div>
        </div>

        <div className="login-form-panel">
          <h2 className="login-title-h1" style={{ textAlign: 'left', marginBottom: 6 }}>Welcome back</h2>
          <p className="login-subtitle-p" style={{ textAlign: 'left', marginBottom: 24 }}>
            Sign in to your admin or staff workspace
          </p>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="login-form-group">
              <label className="login-label">Username / Email</label>
              <div className="login-input-wrapper">
                <App3DIcon name="mail" size={17} className="login-input-icon" />
                <input
                  type="text"
                  placeholder="Enter admin or staff email"
                  className="glass-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="login-form-group">
              <label className="login-label">Password</label>
              <div className="login-input-wrapper">
                <App3DIcon name="lock" size={17} className="login-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="glass-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="login-options" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="login-forgot-btn" onClick={onForgotTrigger}>
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="login-submit-btn"
              disabled={isLoading}
              style={{ opacity: isLoading ? 0.7 : 1, cursor: isLoading ? 'not-allowed' : 'pointer' }}
            >
              {isLoading && (
                <span
                  className="spinner spinner-sm"
                  style={{ width: 15, height: 15, borderWidth: 2, borderTopColor: 'transparent', borderColor: 'var(--btn-primary-text)' }}
                />
              )}
              <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginView;
