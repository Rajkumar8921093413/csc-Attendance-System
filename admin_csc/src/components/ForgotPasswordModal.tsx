import React, { useState } from 'react';
import { X, Mail } from 'lucide-react';

interface ForgotPasswordModalProps {
  show: boolean;
  onClose: () => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ show, onClose, triggerToast }) => {
  const [email, setEmail] = useState('');

  if (!show) return null;

  const handleSubmit = () => {
    if (!email.trim()) {
      triggerToast('Please enter your email.', 'info');
      return;
    }
    onClose();
    setEmail('');
    triggerToast('Mock reset link has been dispatched to email inbox!', 'success');
  };

  return (
    <div className="forgot-overlay">
      <div className="glass-panel forgot-card page-transition">
        <div className="forgot-header">
          <h3 className="forgot-title">Credential Recovery</h3>
          <button className="forgot-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="forgot-description">
          Enter your registered academic email address below. We will send a secure password reset link to your inbox.
        </p>
        <div className="login-form" style={{ gap: '14px' }}>
          <div className="login-form-group">
            <label className="login-label">Registered Email</label>
            <div className="login-input-wrapper">
              <Mail className="login-input-icon" />
              <input 
                type="email" 
                placeholder="e.g., admin@example.com" 
                className="glass-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <button 
            className="login-submit-btn" 
            onClick={handleSubmit}
          >
            <span>Request Reset Link</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
