import React from 'react';

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
}

const WIDTH_PRESETS = ['76%', '58%', '84%', '46%', '68%', '72%', '52%'];

const TableSkeleton: React.FC<TableSkeletonProps> = ({ rows = 6, columns = 7 }) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={`skeleton-row-${rowIdx}`} className="table-skeleton-row" aria-hidden="true">
          {Array.from({ length: columns }).map((__, colIdx) => {
            const width =
              colIdx === columns - 1
                ? '36px'
                : WIDTH_PRESETS[(rowIdx * 3 + colIdx) % WIDTH_PRESETS.length];
            return (
              <td key={`skeleton-cell-${rowIdx}-${colIdx}`}>
                <div
                  className="skeleton-bar shimmer-wrapper"
                  style={{
                    width,
                    margin: colIdx === columns - 1 ? '0 auto' : undefined,
                  }}
                />
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
};

export default TableSkeleton;
