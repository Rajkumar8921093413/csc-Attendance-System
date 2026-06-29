import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import cscLogo from '../assets/csc-logo.png';

interface LoginViewProps {
  onLogin: (email: string, password: string) => void;
  onForgotTrigger: () => void;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin, onForgotTrigger }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(email, password);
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
        <h1 className="login-title-h1">CSC Academy</h1>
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

          <button type="submit" className="login-submit-btn">
            <span>Secure Authorization</span>
          </button>
        </form>

        <div className="login-help-card">
          <div className="login-help-title">Seeded Demo Credentials</div>
          <div className="login-help-item">
            <span>Admin Login:</span>
            <span className="login-help-val">admin / password</span>
          </div>
          <div className="login-help-item">
            <span>Staff Login:</span>
            <span className="login-help-val">staff / password</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginView;

