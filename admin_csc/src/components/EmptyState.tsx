import React from 'react';
import App3DIcon, { type Icon3DName } from './App3DIcon';

interface EmptyStateProps {
  icon: Icon3DName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div
      style={{
        padding: '44px 20px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
      }}
    >
      <div
        className="royal-icon-badge royal-icon-badge-lg"
        style={{
          background: 'var(--primary-muted)',
          marginBottom: '6px',
          width: '62px',
          height: '62px',
          borderRadius: '16px',
        }}
      >
        <App3DIcon name={icon} size={40} />
      </div>
      <h3
        style={{
          margin: 0,
          fontSize: '16px',
          fontWeight: 700,
          color: 'var(--text-primary)',
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          style={{
            margin: 0,
            maxWidth: '420px',
            fontSize: '13px',
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
          }}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          className="btn-primary"
          onClick={onAction}
          style={{
            marginTop: '10px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <App3DIcon name="plus" size={16} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};

export default EmptyState;
