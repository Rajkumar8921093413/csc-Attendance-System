import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X, User, Phone, BookOpen, MapPin, Calendar, MessageSquare,
  Edit3, GraduationCap, CheckCircle, Clock, Share2, MessageCircle
} from 'lucide-react';
import type { DirectEnquiry } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
import App3DIcon from './App3DIcon';
import { buildBirthdayWhatsAppUrl, isBirthdayToday } from '../utils/whatsappDirect';
import { sendBirthdayWhatsApp } from '../services/whatsappService';

interface DirectEnquiryViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  enquiry: DirectEnquiry | null;
  onEdit: (enquiry: DirectEnquiry) => void;
  onConvertToAdmission: (enquiry: DirectEnquiry) => void;
  onSendWhatsApp?: (enquiry: DirectEnquiry) => void;
  isSendingWhatsApp?: boolean;
  instituteName?: string;
  onNotify?: (message: string, type?: 'success' | 'info') => void;
  onRefreshBirthdays?: () => Promise<void> | void;
}

const getStatusBadgeStyle = (status: string) => {
  switch (status) {
    case 'New':
      return { bg: 'var(--primary-muted)', border: 'var(--primary-glow)', color: 'var(--primary)' };
    case 'Follow_up':
      return { bg: 'var(--warning-badge-bg)', border: 'var(--warning-badge-border)', color: 'var(--warning)' };
    case 'Interested':
      return { bg: 'var(--info-badge-bg)', border: 'var(--info-badge-border)', color: 'var(--accent-cyan)' };
    case 'Admitted':
      return { bg: 'var(--success-badge-bg)', border: 'var(--success-badge-border)', color: 'var(--success)' };
    case 'Dropped':
      return { bg: 'var(--danger-badge-bg)', border: 'var(--danger-badge-border)', color: 'var(--danger)' };
    default:
      return { bg: 'var(--primary-muted)', border: 'var(--border-glass)', color: 'var(--text-secondary)' };
  }
};

const DirectEnquiryViewModal: React.FC<DirectEnquiryViewModalProps> = ({
  isOpen,
  onClose,
  enquiry,
  onEdit,
  onConvertToAdmission,
  onSendWhatsApp,
  isSendingWhatsApp = false,
  instituteName,
  onNotify,
  onRefreshBirthdays,
}) => {
  const [sendingBdayWa, setSendingBdayWa] = useState(false);
  const [bdayWished, setBdayWished] = useState(false);
  useEscapeKey(isOpen && !!enquiry, onClose);

  useEffect(() => {
    setBdayWished(false);
  }, [enquiry?.id]);

  if (!isOpen || !enquiry) return null;

  const handleAutoBirthdayWish = async () => {
    if (sendingBdayWa) return;
    setSendingBdayWa(true);
    try {
      const res = await sendBirthdayWhatsApp('direct_enquiry', enquiry.id);
      onNotify?.(
        res.message || `Birthday wish sent to ${enquiry.name}!`,
        res.whatsapp?.status === 'already_sent' ? 'info' : 'success'
      );
      setBdayWished(true);
      await onRefreshBirthdays?.();
    } catch (err: any) {
      onNotify?.(err?.message || 'Failed to send birthday wish.', 'info');
    } finally {
      setSendingBdayWa(false);
    }
  };

  const badge = getStatusBadgeStyle(enquiry.lead_status);
  const isAdmitted = enquiry.lead_status === 'Admitted' || !!enquiry.converted_student_id;

  return createPortal(
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3000,
        padding: '16px',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '820px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '24px',
          position: 'relative',
          borderRadius: '16px',
          background: 'var(--bg-card)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '12px',
            borderBottom: '1px solid var(--border-glass)',
            paddingBottom: '16px',
            marginBottom: '20px',
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '21px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, overflowWrap: 'anywhere' }}>
                {enquiry.name}
              </h2>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  background: badge.bg,
                  border: `1px solid ${badge.border}`,
                  color: badge.color,
                }}
              >
                {enquiry.lead_status.replace('_', ' ')}
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '6px',
                  background: 'var(--primary-muted)',
                  color: 'var(--primary)',
                  fontFamily: 'monospace',
                }}
              >
                {enquiry.enquiry_code}
              </span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '6px 0 0 0', overflowWrap: 'anywhere' }}>
              {enquiry.category} {enquiry.interested_course ? `• Interested in ${enquiry.interested_course}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button"
            style={{ background: 'transparent', border: '1px solid var(--border-glass)' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Info Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '16px',
            marginBottom: '20px',
            minWidth: 0,
          }}
        >
          {/* Card 1: Personal & Contact */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} /> Visitor & Contact
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Primary Mobile:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Phone size={12} color="var(--primary)" /> {enquiry.mobile}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Alternate Mobile:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{enquiry.alternate_mobile || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Email:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{enquiry.email || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Gender / DOB:</span>
                <span style={{ color: 'var(--text-primary)' }}>
                  {enquiry.gender || '—'} {enquiry.dob ? `(${String(enquiry.dob).slice(0, 10)})` : ''}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Parent / Guardian:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>
                  {enquiry.father_guardian_name || '—'} {enquiry.father_guardian_mobile ? `(${enquiry.father_guardian_mobile})` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Course Interest */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <BookOpen size={14} /> Academic & Course Interest
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Category:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{enquiry.category}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Institution / Company:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{enquiry.qualification_institution || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Class / Degree / Role:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{enquiry.standard_course || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Interested Course:</span>
                <span style={{ color: 'var(--accent-cyan)', fontWeight: 600, overflowWrap: 'anywhere' }}>
                  {enquiry.interested_course || enquiry.interested_package?.package_name || '—'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Preferred Timing:</span>
                <span style={{ color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> {enquiry.preferred_timing || 'Flexible'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Source & Pipeline */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Share2 size={14} /> Source & Follow-up
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Enquiry Date:</span>
                <span style={{ color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> {enquiry.enquiry_date ? String(enquiry.enquiry_date).slice(0, 10) : '—'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Enquiry Source:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{enquiry.enquiry_source}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Referred By:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{enquiry.referred_by || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Handled By:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{enquiry.handled_by || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Next Follow-up:</span>
                <span style={{ color: 'var(--warning)', fontWeight: 600 }}>
                  {enquiry.next_follow_up_date ? String(enquiry.next_follow_up_date).slice(0, 10) : 'Not Scheduled'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Location & Notes */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={14} /> Address & Notes
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Area / City:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{enquiry.area_city || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Pincode:</span>
                <span style={{ color: 'var(--text-primary)' }}>{enquiry.pincode || '—'}</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Address:</span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                  {enquiry.address || '—'}
                </span>
              </div>
              <div style={{ borderTop: '1px dashed var(--border-glass)', paddingTop: '8px', marginTop: '4px' }}>
                <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <MessageSquare size={12} /> Notes:
                </span>
                <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                  {enquiry.notes || 'No counseling notes recorded.'}
                </span>
              </div>
            </div>
            {isAdmitted && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  background: 'var(--success-badge-bg)',
                  border: '1px solid var(--success-badge-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: 'var(--success)',
                  fontSize: '12px',
                }}
              >
                <CheckCircle size={14} /> Converted to enrolled student (ID #{enquiry.converted_student_id})
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            borderTop: '1px solid var(--border-glass)',
            paddingTop: '16px',
          }}
        >
          <button type="button" onClick={onClose} className="tab-button">
            Close
          </button>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {isBirthdayToday(enquiry.dob) && (enquiry.mobile || enquiry.father_guardian_mobile) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const phone = enquiry.mobile || enquiry.father_guardian_mobile || '';
                    const waUrl = buildBirthdayWhatsAppUrl(enquiry.name, phone, instituteName);
                    if (waUrl) window.open(waUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="btn-secondary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <App3DIcon name="whatsapp" size={16} /> Manual WhatsApp
                </button>
                {bdayWished ? (
                  <span
                    title="Already wished via Auto WhatsApp today"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      background: 'var(--success-badge-bg)',
                      border: '1px solid var(--success-badge-border)',
                      color: 'var(--success)',
                    }}
                  >
                    Wished ✓
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={sendingBdayWa}
                    onClick={handleAutoBirthdayWish}
                    className="btn-secondary"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      borderColor: 'rgba(16, 185, 129, 0.5)',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      color: '#ffffff',
                    }}
                  >
                    {sendingBdayWa ? <span className="spinner spinner-sm" /> : <App3DIcon name="whatsapp" size={16} />}
                    {sendingBdayWa ? 'Sending...' : 'Auto Send Wish'}
                  </button>
                )}
              </>
            )}
            {onSendWhatsApp && (
              <button
                type="button"
                disabled={isSendingWhatsApp}
                onClick={() => onSendWhatsApp(enquiry)}
                className="btn-secondary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: 'rgba(16, 185, 129, 0.45)',
                  color: '#10b981',
                  background: 'rgba(16, 185, 129, 0.1)',
                }}
              >
                {isSendingWhatsApp ? <span className="spinner spinner-sm" /> : <MessageCircle size={15} />}
                {isSendingWhatsApp ? 'Sending...' : 'Send WhatsApp'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(enquiry);
              }}
              className="tab-button"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Edit3 size={15} /> Edit Enquiry
            </button>
            {!isAdmitted && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConvertToAdmission(enquiry);
                }}
                className="btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  borderColor: '#059669',
                }}
              >
                <GraduationCap size={16} /> Convert to Admission
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DirectEnquiryViewModal;
