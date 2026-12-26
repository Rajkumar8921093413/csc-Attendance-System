import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import type { PosServiceRecord } from '../../services/posService';

interface ServiceTimelineModalProps {
  service: PosServiceRecord | null;
  onClose: () => void;
  onEditClick: (service: PosServiceRecord) => void;
}

const getServiceBadge = (status: string) => {
  switch (status) {
    case 'Completed':
      return { bg: 'var(--success-badge-bg)', border: 'var(--success-badge-border)', color: 'var(--success)' };
    case 'In Progress':
      return { bg: 'var(--info-badge-bg)', border: 'var(--info-badge-border)', color: 'var(--accent-cyan)' };
    case 'Scrapped':
      return { bg: 'var(--danger-badge-bg)', border: 'var(--danger-badge-border)', color: 'var(--danger)' };
    default:
      return { bg: 'var(--warning-badge-bg)', border: 'var(--warning-badge-border)', color: 'var(--warning)' };
  }
};

const ServiceTimelineModal: React.FC<ServiceTimelineModalProps> = ({ service, onClose, onEditClick }) => {
  useEscapeKey(Boolean(service), onClose);

  if (!service) return null;

  const badge = getServiceBadge(service.status);

  return createPortal(
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3250,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div className="modern-modal-shell" style={{ maxWidth: '640px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="clock" size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  {service.asset_name}
                </h2>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 9px',
                    borderRadius: '999px',
                    background: badge.bg,
                    border: `1px solid ${badge.border}`,
                    color: badge.color,
                  }}
                >
                  {service.status}
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                {service.service_code} • {service.asset_category} {service.asset_tag ? `• Tag: ${service.asset_tag}` : ''}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button">
            <X size={18} />
          </button>
        </div>

        <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Asset & Cost Overview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '10px' }}>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Vendor</div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '3px' }}>{service.vendor_name}</div>
              {service.vendor_phone && <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{service.vendor_phone}</div>}
            </div>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Service Cost</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--primary)', marginTop: '3px', fontVariantNumeric: 'tabular-nums' }}>
                ₹{Number(service.service_cost || 0).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '11.5px', color: service.payment_status === 'Paid' ? 'var(--success)' : 'var(--warning)' }}>
                {service.payment_status}
              </div>
            </div>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Schedule</div>
              <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '3px' }}>
                Sent: {service.sent_out_date?.split('T')[0]}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                {service.returned_date ? `Returned: ${service.returned_date.split('T')[0]}` : `Expected: ${service.expected_return_date?.split('T')[0] || '—'}`}
              </div>
            </div>
          </div>

          {service.work_done_notes && (
            <div style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                Work Done Summary
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{service.work_done_notes}</div>
            </div>
          )}

          {/* Maintenance History Timeline */}
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', margin: '0 0 12px 0' }}>
              Maintenance History Timeline ({service.logs?.length || 0})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(service.logs || []).map((log) => {
                const st = getServiceBadge(log.status);
                return (
                  <div
                    key={log.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                      borderLeft: `4px solid ${st.color}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: st.color }}>{log.status}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {new Date(log.created_at).toLocaleString('en-IN')} {log.logger?.name ? `• ${log.logger.name}` : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', marginTop: '6px' }}>{log.remarks}</div>
                    {log.cost_delta !== null && log.cost_delta !== undefined && Number(log.cost_delta) !== 0 && (
                      <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--primary)', marginTop: '4px' }}>
                        Cost update: {Number(log.cost_delta) > 0 ? `+₹${log.cost_delta}` : `₹${log.cost_delta}`}
                      </div>
                    )}
                  </div>
                );
              })}
              {(!service.logs || service.logs.length === 0) && (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '18px' }}>
                  No timeline entries logged yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="modern-modal-footer" style={{ justifyContent: 'space-between' }}>
          <button type="button" onClick={onClose} className="btn-secondary">
            Close
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onClose();
              onEditClick(service);
            }}
          >
            <App3DIcon name="edit" size={16} />
            <span>Update Status / Complete</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ServiceTimelineModal;
