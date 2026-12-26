import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import AppLoader from './AppLoader';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  useEscapeKey(isOpen && !isLoading, onCancel);

  if (!isOpen) return null;

  const accentColor =
    variant === 'danger'
      ? 'var(--danger)'
      : variant === 'warning'
      ? 'var(--warning)'
      : 'var(--primary)';

  const badgeBg =
    variant === 'danger'
      ? 'var(--danger-badge-bg)'
      : variant === 'warning'
      ? 'var(--warning-badge-bg)'
      : 'var(--primary-muted)';

  const confirmBtnStyle: React.CSSProperties =
    variant === 'danger'
      ? {
          background: 'var(--danger)',
          color: '#ffffff',
          border: '1px solid var(--danger)',
          boxShadow: '0 4px 12px var(--danger-glow)',
        }
      : variant === 'warning'
      ? {
          background: 'var(--warning)',
          color: 'var(--btn-primary-text)',
          border: '1px solid var(--warning)',
          boxShadow: '0 4px 12px var(--warning-glow)',
        }
      : {
          background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)',
          color: 'var(--btn-primary-text)',
          border: '1px solid var(--primary)',
          boxShadow: '0 4px 12px var(--primary-glow)',
        };

  return createPortal(
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
      style={{
        zIndex: 4000,
        backgroundColor: 'var(--bg-modal-overlay)',
      }}
    >
      <div
        className="glass-panel"
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '430px',
          padding: '24px',
          background: 'var(--bg-modal)',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-lg)',
          borderRadius: '16px',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          aria-label="Close confirmation dialog"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            padding: '4px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', paddingRight: '24px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: badgeBg,
              color: accentColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {variant === 'primary' ? <HelpCircle size={22} /> : <AlertTriangle size={22} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3
              id="confirm-dialog-title"
              style={{
                margin: 0,
                fontSize: '17px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                lineHeight: 1.3,
              }}
            >
              {title}
            </h3>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: '13.5px',
                lineHeight: 1.55,
                color: 'var(--text-secondary)',
                overflowWrap: 'anywhere',
              }}
            >
              {message}
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '22px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
            disabled={isLoading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={onConfirm}
            disabled={isLoading}
            style={confirmBtnStyle}
          >
            {isLoading && <AppLoader variant="button" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
