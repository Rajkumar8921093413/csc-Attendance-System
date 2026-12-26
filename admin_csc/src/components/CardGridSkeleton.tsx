import React from 'react';

interface CardGridSkeletonProps {
  count?: number;
  columns?: number;
  height?: number;
}

const CardGridSkeleton: React.FC<CardGridSkeletonProps> = ({
  count = 6,
  columns = 3,
  height = 150,
}) => {
  const minCardWidth = columns <= 2 ? '320px' : columns >= 4 ? '220px' : '270px';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minCardWidth}), 1fr))`,
        gap: '20px',
      }}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={`card-skeleton-${idx}`}
          className="glass-panel shimmer-wrapper"
          style={{
            padding: '22px',
            minHeight: `${height}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              className="skeleton-bar"
              style={{ width: '42px', height: '42px', borderRadius: '11px', flexShrink: 0 }}
            />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="skeleton-bar" style={{ width: '68%', height: '14px' }} />
              <div className="skeleton-bar" style={{ width: '44%', height: '10px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="skeleton-bar" style={{ width: '92%', height: '11px' }} />
            <div className="skeleton-bar" style={{ width: '74%', height: '11px' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div className="skeleton-bar" style={{ width: '38%', height: '12px' }} />
            <div className="skeleton-bar" style={{ width: '26%', height: '24px', borderRadius: '8px' }} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default CardGridSkeleton;
