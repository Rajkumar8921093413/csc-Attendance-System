import React from 'react';

export interface AppLoaderProps {
  variant?: 'button' | 'inline' | 'section';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  minHeight?: string | number;
  className?: string;
}

const AppLoader: React.FC<AppLoaderProps> = ({
  variant = 'inline',
  label,
  size,
  minHeight,
  className = '',
}) => {
  const resolvedSize = size ?? (variant === 'button' ? 'sm' : variant === 'section' ? 'lg' : 'sm');

  if (variant === 'button') {
    return (
      <span
        className={`app-loader-ring app-loader-ring-${resolvedSize} app-loader-button ${className}`}
        role="status"
        aria-label={label || 'Loading'}
      />
    );
  }

  if (variant === 'section') {
    return (
      <div
        className={`app-loader-section ${className}`}
        style={minHeight !== undefined ? { minHeight } : undefined}
        role="status"
      >
        <div className="app-loader-orbital">
          <span className={`app-loader-ring app-loader-ring-${resolvedSize}`} />
          <span className="app-loader-ring-core" />
        </div>
        {label && <span className="app-loader-label">{label}</span>}
      </div>
    );
  }

  return (
    <span className={`app-loader-inline ${className}`} role="status">
      <span className={`app-loader-ring app-loader-ring-${resolvedSize}`} />
      {label && <span className="app-loader-label">{label}</span>}
    </span>
  );
};

export default AppLoader;
