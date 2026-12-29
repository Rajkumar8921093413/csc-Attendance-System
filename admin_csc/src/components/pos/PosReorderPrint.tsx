import React from 'react';
import type { PosItem } from '../../services/posService';
import type { InstituteProfile } from '../../types';

interface PosReorderPrintProps {
  items: PosItem[];
  instituteProfile?: InstituteProfile;
}

const PosReorderPrint: React.FC<PosReorderPrintProps> = ({ items, instituteProfile }) => {
  const instName = instituteProfile?.name || 'CSC Computer Education';
  const instAddress = instituteProfile?.address || 'Mayiladuthurai, Tamil Nadu, India';
  const instPhone = instituteProfile?.phone || '+91 75984 61840';
  const instLogo = instituteProfile?.logoUrl || '/csc-logo.png';

  const now = new Date();
  const printDate = `${String(now.getDate()).padStart(2, '0')}-${now.toLocaleString('en-US', {
    month: 'short',
  })}-${now.getFullYear()}`;

  const rows = items.map((item) => {
    const threshold = Number(item.low_stock_threshold ?? 10);
    const current = Number(item.current_stock ?? 0);
    const suggestedQty = Math.max(10, threshold * 2 - current);
    const unitCost = Number(item.default_unit_cost || 0);
    const estCost = suggestedQty * unitCost;
    return {
      ...item,
      suggestedQty,
      unitCost,
      estCost,
    };
  });

  const totalSuggestedUnits = rows.reduce((sum, r) => sum + r.suggestedQty, 0);
  const totalEstCost = rows.reduce((sum, r) => sum + r.estCost, 0);

  return (
    <div
      className="print-only print-container tax-invoice-sheet"
      style={{
        padding: '16px 20px',
        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
        color: '#111111',
        backgroundColor: '#ffffff',
        maxWidth: '794px',
        margin: '0 auto',
        fontSize: '11px',
        lineHeight: 1.4,
        boxSizing: 'border-box',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          borderBottom: '2px solid #111111',
          paddingBottom: '10px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img
            src={instLogo}
            alt={instName}
            style={{
              width: '50px',
              height: '50px',
              objectFit: 'contain',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              padding: '3px',
              background: '#ffffff',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#111111' }}>{instName}</div>
            <div style={{ fontSize: '11px', color: '#374151' }}>{instAddress}</div>
            <div style={{ fontSize: '11px', color: '#374151' }}>Phone: {instPhone}</div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '15px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            HEAD OFFICE STOCK REORDER SHEET
          </div>
          <div style={{ fontSize: '11px', marginTop: '4px' }}>
            <strong>Print Date:</strong> {printDate}
          </div>
          <div style={{ fontSize: '11px' }}>
            <strong>Total Low-Stock SKUs:</strong> {rows.length}
          </div>
        </div>
      </div>

      {/* Reorder Table */}
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          border: '1px solid #111111',
          marginBottom: '12px',
        }}
      >
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6' }}>
            <th style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'center', width: '40px' }}>Sl.No</th>
            <th style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'left', width: '82px' }}>Code</th>
            <th style={{ border: '1px solid #111111', padding: '6px 8px', textAlign: 'left' }}>Item Name</th>
            <th style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'left', width: '100px' }}>Category</th>
            <th style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'center', width: '74px' }}>Current Stock</th>
            <th style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'center', width: '64px' }}>Min Level</th>
            <th style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'center', width: '84px' }}>Suggested Order Qty</th>
            <th style={{ border: '1px solid #111111', padding: '6px 8px', textAlign: 'right', width: '92px' }}>Est. Cost (₹)</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} style={{ border: '1px solid #111111', padding: '14px', textAlign: 'center' }}>
                All inventory items are currently above minimum stock threshold.
              </td>
            </tr>
          ) : (
            rows.map((r, idx) => (
              <tr key={r.id}>
                <td style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'center' }}>{idx + 1}</td>
                <td style={{ border: '1px solid #111111', padding: '6px 7px', fontFamily: 'monospace', fontWeight: 700 }}>
                  {r.item_code}
                </td>
                <td style={{ border: '1px solid #111111', padding: '6px 8px', fontWeight: 600 }}>
                  {r.name}
                  {r.default_supplier ? (
                    <div style={{ fontSize: '9.5px', color: '#4b5563' }}>Supplier: {r.default_supplier}</div>
                  ) : null}
                </td>
                <td style={{ border: '1px solid #111111', padding: '6px 7px' }}>{r.category}</td>
                <td
                  style={{
                    border: '1px solid #111111',
                    padding: '6px 7px',
                    textAlign: 'center',
                    fontWeight: 800,
                  }}
                >
                  {r.current_stock} {r.unit}
                </td>
                <td style={{ border: '1px solid #111111', padding: '6px 7px', textAlign: 'center' }}>
                  {r.low_stock_threshold}
                </td>
                <td
                  style={{
                    border: '1px solid #111111',
                    padding: '6px 7px',
                    textAlign: 'center',
                    fontWeight: 800,
                  }}
                >
                  {r.suggestedQty}
                </td>
                <td style={{ border: '1px solid #111111', padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>
                  ₹{r.estCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            ))
          )}
          <tr style={{ backgroundColor: '#f3f4f6', fontWeight: 800 }}>
            <td colSpan={6} style={{ border: '1px solid #111111', padding: '7px 9px', textAlign: 'right' }}>
              TOTAL REORDER SUMMARY
            </td>
            <td style={{ border: '1px solid #111111', padding: '7px 7px', textAlign: 'center', fontSize: '12px' }}>
              {totalSuggestedUnits} Units
            </td>
            <td style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right', fontSize: '12px' }}>
              ₹{totalEstCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Summary Note & Signatures */}
      <div
        style={{
          border: '1px solid #111111',
          padding: '8px 11px',
          marginBottom: '22px',
          backgroundColor: '#fafafa',
          fontSize: '10.5px',
        }}
      >
        <strong>Reorder Formula:</strong> Suggested Order Qty = max(10, 2 &times; Minimum Level &minus; Current Stock). Estimated Cost is calculated from each item&apos;s default unit cost.
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '32px',
          marginTop: '34px',
        }}
      >
        <div style={{ width: '40%', textAlign: 'center' }}>
          <div style={{ borderTop: '1px solid #111111', paddingTop: '5px', fontSize: '11px', fontWeight: 700 }}>
            Prepared By
          </div>
        </div>
        <div style={{ width: '40%', textAlign: 'center' }}>
          <div style={{ borderTop: '1px solid #111111', paddingTop: '5px', fontSize: '11px', fontWeight: 700 }}>
            Approved By (Centre Head / Head Office)
          </div>
        </div>
      </div>
    </div>
  );
};

export default PosReorderPrint;
