import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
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

  return (
    <div className={`toast ${variantClass}`} role="status" aria-live="polite">
      <span className="toast-icon-badge">
        {toast.type === 'success' ? (
          <CheckCircle2 size={16} />
        ) : toast.type === 'warning' ? (
          <AlertCircle size={16} />
        ) : (
          <Info size={16} />
        )}
      </span>
      <span className="toast-msg">{toast.message}</span>
      <span key={`${toast.type}-${toast.message}`} className="toast-progress" />
    </div>
  );
};

export default ToastNotification;
