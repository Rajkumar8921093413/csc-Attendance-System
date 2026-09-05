import React from 'react';
import { Download, X } from 'lucide-react';
import cscLogo from '../assets/csc-logo.png';

interface InstallPwaModalProps {
  onInstall: () => void;
  onClose: () => void;
}

const InstallPwaModal: React.FC<InstallPwaModalProps> = ({ onInstall, onClose }) => {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '400px',
        position: 'relative',
        padding: '32px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <button 
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer'
          }}
        >
          <X size={20} />
        </button>

        <div style={{
          width: '72px',
          height: '72px',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '16px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: '20px',
          border: '1px solid var(--border-glass)'
        }}>
          <img src={cscLogo} alt="App Logo" style={{ width: '48px', height: '48px', objectFit: 'contain' }} />
        </div>

        <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', color: 'var(--text-primary)' }}>Install App</h3>
        <p style={{ margin: '0 0 24px 0', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Install the CSC Attendance System on your device for quick and easy access, even offline!
        </p>

        <button 
          onClick={onInstall}
          className="btn-primary"
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '8px',
            padding: '12px',
            fontSize: '15px'
          }}
        >
          <Download size={18} />
          Download & Install
        </button>
      </div>
    </div>
  );
};

export default InstallPwaModal;
