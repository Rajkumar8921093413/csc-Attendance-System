import React from 'react';
import App3DIcon from './App3DIcon';
import type { ToastConfig } from '../types';

interface ToastNotificationProps {
  toast: ToastConfig;
}

const ToastNotification: React.FC<ToastNotificationProps> = ({ toast }) => {
  if (!toast.show) return null;

  const variantClass =
    toast.type === 'success'
      ? 'toast-success'
      : toast.type === 'warning'
      ? 'toast-warning'
      : 'toast-info';

  const iconName =
    toast.type === 'success'
      ? 'ok'
      : toast.type === 'warning'
      ? 'error'
      : 'info';

  return (
    <div className={`toast ${variantClass}`} role="status" aria-live="polite">
      <span className="toast-icon-badge" style={{ background: 'transparent' }}>
        <App3DIcon name={iconName} size={20} />
      </span>
      <span className="toast-msg">{toast.message}</span>
      <span key={`${toast.type}-${toast.message}`} className="toast-progress" />
    </div>
  );
};

export default ToastNotification;
