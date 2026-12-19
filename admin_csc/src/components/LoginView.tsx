import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import cscLogo from '../assets/csc-logo.png';

interface LoginViewProps {
  onLogin: (email: string, password: string) => void;
  onForgotTrigger: () => void;
  isLoading?: boolean;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin, onForgotTrigger, isLoading }) => {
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

      <div className="glass-panel login-card page-transition">
        <div className="login-logo">
          <img src={cscLogo} alt="CSC Logo" />
        </div>
        <h1 className="login-title-h1">csc computer education</h1>
        <p className="login-subtitle-p">Computer Software College portal login</p>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-form-group">
            <label className="login-label">Username / Email</label>
            <div className="login-input-wrapper">
              <Mail className="login-input-icon" />
              <input 
                type="text" 
                placeholder="Enter admin or staff" 
                className="glass-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Password</label>
            <div className="login-input-wrapper">
              <Lock className="login-input-icon" />
              <input 
                type={showPassword ? "text" : "password"} 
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

          <button type="submit" className="login-submit-btn" disabled={isLoading} style={{ opacity: isLoading ? 0.7 : 1, cursor: isLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            {isLoading && <span className="spinner spinner-sm" style={{ width: 15, height: 15, borderWidth: 2, borderTopColor: 'transparent', borderColor: 'var(--btn-primary-text)' }} />}
            <span>{isLoading ? 'Authorizing...' : 'Secure Authorization'}</span>
          </button>
        </form>

      </div>
    </div>
  );
};

export default LoginView;

