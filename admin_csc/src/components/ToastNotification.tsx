import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import type { ToastConfig } from '../types';

interface ToastNotificationProps {
  toast: ToastConfig;
}

const ToastNotification: React.FC<ToastNotificationProps> = ({ toast }) => {
  if (!toast.show) return null;

  return (
    <div className={`toast ${toast.type === 'success' ? 'toast-success' : ''}`}>
      {toast.type === 'success' ? (
        <CheckCircle2 className="toast-icon pulse-indicator" size={20} />
      ) : (
        <AlertCircle size={20} />
      )}
      <span className="toast-msg">{toast.message}</span>
    </div>
  );
};

export default ToastNotification;
