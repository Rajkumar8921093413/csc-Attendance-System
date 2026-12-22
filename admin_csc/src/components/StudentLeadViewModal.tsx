import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, School, User, Phone, Users, GraduationCap, Edit3, FileText, CheckCircle } from 'lucide-react';
import type { StudentLead } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
import App3DIcon from './App3DIcon';
import { buildBirthdayWhatsAppUrl, isBirthdayToday } from '../utils/whatsappDirect';
import { sendBirthdayWhatsApp } from '../services/whatsappService';

interface StudentLeadViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: StudentLead | null;
  onEdit: (lead: StudentLead) => void;
  onConvertToAdmission: (lead: StudentLead) => void;
  instituteName?: string;
  onNotify?: (message: string, type?: 'success' | 'info') => void;
  onRefreshBirthdays?: () => Promise<void> | void;
}

const StudentLeadViewModal: React.FC<StudentLeadViewModalProps> = ({
  isOpen,
  onClose,
  lead,
  onEdit,
  onConvertToAdmission,
  instituteName,
  onNotify,
  onRefreshBirthdays,
}) => {
  const [sendingBdayWa, setSendingBdayWa] = useState(false);
  const [bdayWished, setBdayWished] = useState(false);
  useEscapeKey(isOpen && !!lead, onClose);

  useEffect(() => {
    setBdayWished(false);
  }, [lead?.id]);

  if (!isOpen || !lead) return null;

  const handleAutoBirthdayWish = async () => {
    if (sendingBdayWa) return;
    setSendingBdayWa(true);
    try {
      const res = await sendBirthdayWhatsApp('school_lead', lead.id);
      onNotify?.(
        res.message || `Birthday wish sent to ${lead.name}!`,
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

  const isAdmitted = lead.lead_status === 'Admitted';
  const siblings = lead.siblings || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'New':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)' }}>New</span>;
      case 'Follow_up':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}>Follow-up</span>;
      case 'Interested':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.3)' }}>Interested</span>;
      case 'Admitted':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.3)' }}>Admitted</span>;
      case 'Dropped':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}>Dropped</span>;
      default:
        return <span className="status-badge">{status}</span>;
    }
  };

  return createPortal(
    <div 
      className="modal-overlay" 
      style={{ 
        position: 'fixed', 
        inset: 0, 
        width: '100%', 
        height: '100%', 
        zIndex: 3000, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        backdropFilter: 'blur(10px)', 
        backgroundColor: 'var(--bg-modal-overlay)',
        padding: '20px'
      }}
    >
      <div 
        className="glass-panel" 
        style={{ 
          width: '95%', 
          maxWidth: '800px', 
          maxHeight: '90vh', 
          overflowY: 'auto', 
          padding: '28px', 
          borderRadius: '16px',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-lg)',
          position: 'relative'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '20px', fontWeight: 700 }}>
              {lead.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  {lead.name}
                </h2>
                {getStatusBadge(lead.lead_status)}
                {lead.admit_card_number && (
                  <span style={{ fontSize: '12px', fontWeight: 700, background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.35)', padding: '2px 10px', borderRadius: '10px', letterSpacing: '0.5px' }}>
                    Admit Card: {lead.admit_card_number}
                  </span>
                )}
                <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.08)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '10px' }}>
                  ID #{lead.id}
                </span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                {lead.school_name || 'No School Specified'} • {lead.standard ? `${lead.standard}${lead.section ? ` (${lead.section})` : ''}` : 'General Inquiry'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="tab-button" style={{ padding: '8px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Content Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px', marginBottom: '20px', minWidth: 0 }}>
          {/* Card 1: Student Details */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', color: 'var(--primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} /> Student Profile
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Gender:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.gender || 'Not Specified'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Date of Birth:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.dob ? lead.dob.split('T')[0] : '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Student Mobile:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.student_mobile_number || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Instagram ID:</span>
                <span className="text-wrap-safe" style={{ color: '#e879f9', fontWeight: 500 }}>{lead.instagram_id || '—'}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Academic & School Details */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', color: 'var(--primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <School size={14} /> Academic Details
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>School Name:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500, textAlign: 'right' }}>
                  {lead.school_name || '—'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Admit Card No:</span>
                <span className="text-wrap-safe" style={{ color: lead.admit_card_number ? '#38bdf8' : 'var(--text-muted)', fontWeight: 700 }}>{lead.admit_card_number || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Standard / Class:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.standard || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Section:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.section || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Registered On:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                  {lead.created_at ? new Date(lead.created_at).toLocaleDateString() : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Parent & Contact Details */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', color: 'var(--primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Phone size={14} /> Parent / Guardian & Address
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Father / Guardian:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.father_guardian_name || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Parent Mobile:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.father_guardian_mobile || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Pincode:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lead.pincode || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Address:</span>
                <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: 500, textAlign: 'right' }}>
                  {lead.residential_address || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Notes & Conversion Info */}
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px', minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', color: 'var(--primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={14} /> Notes & Follow-up
            </h4>
            <div style={{ fontSize: '13px', color: 'var(--text-primary)', minHeight: '60px', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
              {lead.notes || <span style={{ color: 'var(--text-muted)' }}>No follow-up notes recorded.</span>}
            </div>
            {isAdmitted && (
              <div style={{ marginTop: '10px', padding: '8px 12px', borderRadius: '8px', background: 'var(--success-badge-bg)', border: '1px solid var(--success-badge-border)', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)', fontSize: '12px' }}>
                <CheckCircle size={14} /> Converted to enrolled student (ID #{lead.converted_student_id})
              </div>
            )}
          </div>
        </div>

        {/* SECTION: Siblings Details */}
        <div style={{ marginBottom: '24px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '18px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--primary)', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={16} /> Brothers / Sisters ({siblings.length})
          </h4>
          {siblings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '12px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No sibling records registered for this student.
            </div>
          ) : (
            <div className="table-responsive-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left', minWidth: '480px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '8px' }}>Sibling Name</th>
                    <th style={{ padding: '8px' }}>Gender</th>
                    <th style={{ padding: '8px' }}>Age</th>
                    <th style={{ padding: '8px' }}>Education / Class</th>
                  </tr>
                </thead>
                <tbody>
                  {siblings.map((sib, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                      <td style={{ padding: '8px', fontWeight: 500, color: 'var(--text-primary)' }}>{sib.sibling_name}</td>
                      <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{sib.sex || '—'}</td>
                      <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{sib.age ? `${sib.age} years` : '—'}</td>
                      <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{sib.education_details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
          <button type="button" onClick={onClose} className="tab-button">
            Close
          </button>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {isBirthdayToday(lead.dob) && (lead.student_mobile_number || lead.father_guardian_mobile) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const phone = lead.student_mobile_number || lead.father_guardian_mobile || '';
                    const waUrl = buildBirthdayWhatsAppUrl(lead.name, phone, instituteName);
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
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(lead);
              }}
              className="tab-button"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Edit3 size={15} /> Edit Lead
            </button>

            {!isAdmitted && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConvertToAdmission(lead);
                }}
                className="tab-button active"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  color: '#fff',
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

export default StudentLeadViewModal;
