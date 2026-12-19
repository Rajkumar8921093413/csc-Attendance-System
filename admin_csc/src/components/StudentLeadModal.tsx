import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Save,
  User,
  School,
  Phone,
  Users,
  Plus,
  Trash2,
  Hash,
  Lock,
  Unlock,
  CheckCircle,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Zap,
  History,
  ArrowRight,
} from 'lucide-react';
import type { StudentLead, StudentLeadSibling } from '../types';
import {
  STUDENT_LEAD_CLASS_OPTIONS,
  STUDENT_LEAD_STANDARD_LABELS,
  getClassPrefixFromStandard,
} from '../constants/studentLeadClasses';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface StudentLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead?: StudentLead | null;
  onSave: (data: Partial<StudentLead> & { siblings?: any[] }) => Promise<StudentLead | void>;
  existingSchools?: string[];
  existingStandards?: string[];
}

interface SessionSavedItem {
  id: number;
  name: string;
  standard: string;
  admit_card_number: string | null;
  school_name?: string | null;
}

const createEmptyForm = (standardValue = '') => ({
  name: '',
  dob: '',
  gender: 'Male' as 'Male' | 'Female' | 'Other',
  school_name: '',
  standard: standardValue,
  section: '',
  father_guardian_name: '',
  father_guardian_mobile: '',
  residential_address: '',
  pincode: '',
  student_mobile_number: '',
  instagram_id: '',
  lead_status: 'New' as 'New' | 'Follow_up' | 'Interested' | 'Admitted' | 'Dropped',
  notes: '',
});

const StudentLeadModal: React.FC<StudentLeadModalProps> = ({
  isOpen,
  onClose,
  lead,
  onSave,
  existingSchools = [],
  existingStandards: _existingStandards = [],
}) => {
  const isEditMode = Boolean(lead);

  const [formData, setFormData] = useState(createEmptyForm());
  useEscapeKey(isOpen, onClose);
  const [siblings, setSiblings] = useState<Partial<StudentLeadSibling>[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fast-Entry State (Group Lock + Last Saved Admit Card + Session History)
  const [isGroupLocked, setIsGroupLocked] = useState(true);
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [showSiblings, setShowSiblings] = useState(false);
  const [lastSavedLead, setLastSavedLead] = useState<SessionSavedItem | null>(null);
  const [sessionHistory, setSessionHistory] = useState<SessionSavedItem[]>([]);
  const [recentSchools, setRecentSchools] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const modalCardRef = useRef<HTMLDivElement>(null);
  const modalOverlayRef = useRef<HTMLDivElement>(null);

  const focusNameInput = useCallback((preventScroll = false) => {
    setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll });
    }, 60);
  }, []);

  const scrollModalToTop = useCallback((smooth = true) => {
    const behavior = smooth ? 'smooth' : 'auto';
    if (modalOverlayRef.current) {
      modalOverlayRef.current.scrollTo({ top: 0, behavior });
    }
    if (modalCardRef.current) {
      modalCardRef.current.scrollTo({ top: 0, behavior });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    if (lead) {
      setFormData({
        name: lead.name || '',
        dob: lead.dob ? lead.dob.split('T')[0] : '',
        gender: lead.gender || 'Male',
        school_name: lead.school_name || '',
        standard: lead.standard || '',
        section: lead.section || '',
        father_guardian_name: lead.father_guardian_name || '',
        father_guardian_mobile: lead.father_guardian_mobile || '',
        residential_address: lead.residential_address || '',
        pincode: lead.pincode || '',
        student_mobile_number: lead.student_mobile_number || '',
        instagram_id: lead.instagram_id || '',
        lead_status: lead.lead_status || 'New',
        notes: lead.notes || '',
      });
      const existingSibs =
        lead.siblings && lead.siblings.length > 0
          ? lead.siblings.map(s => ({
              sibling_name: s.sibling_name,
              age: s.age ?? '',
              sex: s.sex || 'Male',
              education_details: s.education_details || '',
            }))
          : [];
      setSiblings(existingSibs);
      setShowSiblings(existingSibs.length > 0);
      setShowMoreFields(Boolean(lead.instagram_id || lead.notes || lead.lead_status !== 'New'));
    } else {
      setFormData(prev => createEmptyForm(isGroupLocked ? prev.standard : ''));
      setSiblings([]);
      setShowSiblings(false);
      setShowMoreFields(false);
      setLastSavedLead(null);
      setTimeout(() => scrollModalToTop(false), 10);
      focusNameInput(true);
    }
    setError(null);
  }, [lead, isOpen, focusNameInput, scrollModalToTop]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const addSibling = () => {
    setShowSiblings(true);
    setSiblings(prev => [...prev, { sibling_name: '', age: '', sex: 'Male', education_details: '' }]);
  };

  const updateSibling = (index: number, field: keyof StudentLeadSibling, value: any) => {
    setSiblings(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeSibling = (index: number) => {
    setSiblings(prev => prev.filter((_, i) => i !== index));
  };

  const handleCopyAdmitCard = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(prev => (prev === code ? null : prev)), 1500);
    } catch {
      // clipboard fallback ignored
    }
  };

  const submitLead = async (keepOpenForNext: boolean) => {
    if (isSubmitting) return;
    if (!formData.name.trim()) {
      setError('Student Name is required.');
      scrollModalToTop(true);
      focusNameInput(true);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const saved = await onSave({
        ...formData,
        name: formData.name.trim(),
        school_name: formData.school_name.trim(),
        siblings: siblings.filter(s => s.sibling_name && String(s.sibling_name).trim() !== '') as any,
      });

      const schoolVal = formData.school_name.trim();
      if (schoolVal) {
        setRecentSchools(prev => [schoolVal, ...prev.filter(s => s.toLowerCase() !== schoolVal.toLowerCase())].slice(0, 5));
      }

      if (keepOpenForNext && !isEditMode) {
        const entrySummary: SessionSavedItem = {
          id: saved?.id || Date.now(),
          name: saved?.name || formData.name.trim(),
          standard: saved?.standard || formData.standard || 'Unassigned',
          admit_card_number: saved?.admit_card_number || null,
          school_name: saved?.school_name || schoolVal || null,
        };
        setLastSavedLead(entrySummary);
        setSessionHistory(prev => [entrySummary, ...prev].slice(0, 6));

        const keptStandard = isGroupLocked ? formData.standard : '';
        setFormData(createEmptyForm(keptStandard));
        setSiblings([]);
        setShowSiblings(false);
        // Auto-scroll to top immediately so operator sees Admit Card without mouse, while keeping cursor in Student Name
        setTimeout(() => scrollModalToTop(true), 20);
        focusNameInput(true);
      } else {
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save student lead.');
      scrollModalToTop(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitLead(!isEditMode);
  };

  const handleModalKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      submitLead(!isEditMode);
    }
  };

  if (!isOpen) return null;

  const selectedPrefix = getClassPrefixFromStandard(formData.standard);
  const existingPrefix = getClassPrefixFromStandard(lead?.standard);

  let admitPreviewText = 'Select Group to auto-generate';
  let admitBadgeColor = 'var(--text-muted)';
  if (lead?.admit_card_number && selectedPrefix && selectedPrefix === existingPrefix) {
    admitPreviewText = lead.admit_card_number;
    admitBadgeColor = 'var(--success)';
  } else if (selectedPrefix) {
    admitPreviewText =
      lead?.admit_card_number && selectedPrefix !== existingPrefix
        ? `New ${selectedPrefix}xxxx on save (was ${lead.admit_card_number})`
        : `Auto: ${selectedPrefix}xxxx`;
    admitBadgeColor = 'var(--primary)';
  }

  return createPortal(
    <div
      ref={modalOverlayRef}
      className="modal-overlay"
      onKeyDown={handleModalKeyDown}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 3000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        backgroundColor: 'var(--bg-modal-overlay)',
        padding: '16px',
      }}
    >
      <div
        ref={modalCardRef}
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '940px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '20px 24px',
          position: 'relative',
          borderRadius: '16px',
          border: '1px solid var(--border-glass)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
          background: 'var(--bg-card)',
        }}
      >
        {/* HEADER */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
            borderBottom: '1px solid var(--border-glass)',
            paddingBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                flexShrink: 0,
              }}
            >
              {isEditMode ? <School size={20} /> : <Zap size={20} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '19px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  {isEditMode ? 'Edit School Student Lead' : 'New School Student Lead — Fast Entry'}
                </h2>
                {!isEditMode && sessionHistory.length > 0 && (
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: '9999px',
                      background: 'var(--success-badge-bg)',
                      border: '1px solid var(--success-badge-border)',
                      color: 'var(--success)',
                    }}
                  >
                    Session Saved: {sessionHistory.length}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                {isEditMode
                  ? 'Update lead details and sibling records.'
                  : 'Lock your notebook Group (Standard / Class) once, type student details & hit Ctrl+Enter to save and move to the next student.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            tabIndex={-1}
            className="icon-button"
            style={{ width: '34px', height: '34px' }}
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* BIG HIGHLIGHTED ADMIT CARD RESULT BANNER (Operator's own saved entry only) */}
        {!isEditMode && lastSavedLead && (
          <div
            style={{
              marginBottom: '16px',
              padding: '14px 18px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(6, 182, 212, 0.12))',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <CheckCircle size={24} style={{ color: 'var(--success)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--success)' }}>
                  Saved Successfully — Write Admit Card in Notebook:
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-primary)', marginTop: '2px', overflowWrap: 'anywhere' }}>
                  <strong>{lastSavedLead.name}</strong>
                  {lastSavedLead.school_name ? ` • ${lastSavedLead.school_name}` : ''}
                  {lastSavedLead.standard ? ` • ${lastSavedLead.standard}` : ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: 'var(--bg-main)',
                  border: '1.5px solid var(--success)',
                  fontFamily: 'monospace',
                  fontSize: '22px',
                  fontWeight: 800,
                  letterSpacing: '1px',
                  color: 'var(--success)',
                  lineHeight: 1.1,
                }}
              >
                {lastSavedLead.admit_card_number || 'NO CODE'}
              </div>
              {lastSavedLead.admit_card_number && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => handleCopyAdmitCard(lastSavedLead.admit_card_number!)}
                  className="btn-secondary"
                  style={{ height: '38px', padding: '0 12px', fontSize: '12px' }}
                  title="Copy Admit Card Number"
                >
                  {copiedCode === lastSavedLead.admit_card_number ? (
                    <>
                      <Check size={14} style={{ color: 'var(--success)' }} /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copy
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* STICKY NOTEBOOK GROUP BAR (Standard / Class Lock) */}
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 14px',
            borderRadius: '12px',
            background: 'var(--bg-main)',
            border: isGroupLocked && formData.standard ? '1px solid var(--primary)' : '1px solid var(--border-glass)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: '12px',
              alignItems: 'end',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <label
                className="form-label"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <School size={13} /> Notebook Group (Standard / Class)
              </label>
              <select
                name="standard"
                value={formData.standard}
                onChange={handleChange}
                className="glass-input"
                style={{ width: '100%', marginTop: '5px', height: '38px', fontSize: '13.5px', fontWeight: 600 }}
              >
                <option value="">-- Select Group / Standard --</option>
                {STUDENT_LEAD_CLASS_OPTIONS.map(opt => (
                  <option key={opt.code} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
                {formData.standard && !STUDENT_LEAD_STANDARD_LABELS.includes(formData.standard) && (
                  <option value={formData.standard}>{formData.standard} (Existing)</option>
                )}
              </select>
            </div>

            <div style={{ minWidth: 0 }}>
              <label className="form-label" style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Admit Card Preview
              </label>
              <div
                className="glass-input"
                style={{
                  width: '100%',
                  marginTop: '5px',
                  height: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: admitBadgeColor,
                  fontWeight: 700,
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  background: 'var(--bg-card)',
                }}
              >
                <Hash size={14} style={{ flexShrink: 0 }} />
                <span>{admitPreviewText}</span>
              </div>
            </div>

            {!isEditMode && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setIsGroupLocked(v => !v)}
                  className="btn-secondary"
                  style={{
                    height: '38px',
                    width: '100%',
                    justifyContent: 'center',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    background: isGroupLocked ? 'var(--primary-muted)' : 'transparent',
                    borderColor: isGroupLocked ? 'var(--primary)' : 'var(--border-glass)',
                    color: isGroupLocked ? 'var(--primary)' : 'var(--text-secondary)',
                  }}
                  title="Keep this Standard/Class selected after Save & Add Next"
                >
                  {isGroupLocked ? <Lock size={14} /> : <Unlock size={14} />}
                  <span>{isGroupLocked ? 'Group Locked for Next Entry' : 'Group Unlocked (Auto-Clear)'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: 'var(--danger-badge-bg)',
              border: '1px solid var(--danger-badge-border)',
              color: 'var(--danger)',
              marginBottom: '14px',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit}>
          {/* ROW 1: Student Core Identity */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} /> 1. Student Details
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Student Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Type student full name"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px', fontWeight: 600 }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Date of Birth
                </label>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Gender (Press M / F / O)
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* ROW 2: Variable School + Section + Student Mobile */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  School Name (Autocomplete)
                </label>
                <input
                  type="text"
                  name="school_name"
                  list="school-suggestions"
                  value={formData.school_name}
                  onChange={handleChange}
                  placeholder="Start typing school name..."
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
                <datalist id="school-suggestions">
                  {existingSchools.map((s, idx) => (
                    <option key={idx} value={s} />
                  ))}
                </datalist>
              </div>

              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Section
                </label>
                <input
                  type="text"
                  name="section"
                  value={formData.section}
                  onChange={handleChange}
                  placeholder="e.g. A / B / C"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Student Mobile Number
                </label>
                <input
                  type="text"
                  name="student_mobile_number"
                  value={formData.student_mobile_number}
                  onChange={handleChange}
                  placeholder="10-digit student mobile"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
              </div>
            </div>

            {/* Quick-Tap Recent Schools from this session */}
            {!isEditMode && recentSchools.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Recent Schools:</span>
                {recentSchools.map(sch => (
                  <button
                    key={sch}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setFormData(prev => ({ ...prev, school_name: sch }))}
                    style={{
                      fontSize: '11px',
                      padding: '3px 9px',
                      borderRadius: '9999px',
                      border:
                        formData.school_name === sch
                          ? '1px solid var(--primary)'
                          : '1px solid var(--border-glass)',
                      background:
                        formData.school_name === sch ? 'var(--primary-muted)' : 'var(--bg-main)',
                      color: formData.school_name === sch ? 'var(--primary)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    {sch}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ROW 3: Parent & Pincode + Address */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Phone size={14} /> 2. Parent / Guardian & Address
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Father / Guardian Name
                </label>
                <input
                  type="text"
                  name="father_guardian_name"
                  value={formData.father_guardian_name}
                  onChange={handleChange}
                  placeholder="Father or guardian name"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Father / Guardian Mobile
                </label>
                <input
                  type="text"
                  name="father_guardian_mobile"
                  value={formData.father_guardian_mobile}
                  onChange={handleChange}
                  placeholder="10-digit parent mobile"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Pincode
                </label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="e.g. 600001"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '38px' }}
                />
              </div>
            </div>

            <div style={{ marginTop: '10px' }}>
              <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Residential Address
              </label>
              <input
                type="text"
                name="residential_address"
                value={formData.residential_address}
                onChange={handleChange}
                placeholder="Door No, Street Name, Village/Town, City..."
                className="glass-input"
                style={{ width: '100%', marginTop: '4px', height: '38px' }}
              />
            </div>
          </div>

          {/* COMPACT TOGGLE BAR: Siblings & Optional Fields (Keep Tab flow ultra fast!) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'var(--bg-main)',
              border: '1px solid var(--border-glass)',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                tabIndex={-1}
                onClick={addSibling}
                className="btn-secondary"
                style={{ height: '32px', padding: '0 10px', fontSize: '12px' }}
              >
                <Plus size={13} /> Add Sibling {siblings.length > 0 ? `(${siblings.length})` : ''}
              </button>

              {siblings.length > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowSiblings(v => !v)}
                  className="tab-button"
                  style={{ padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Users size={13} /> {showSiblings ? 'Hide Siblings' : 'Show Siblings'}
                </button>
              )}
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowMoreFields(v => !v)}
              className="tab-button"
              style={{ padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              {showMoreFields ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              <span>{showMoreFields ? 'Hide Instagram / Status / Notes' : 'Instagram / Status / Notes (Optional)'}</span>
            </button>
          </div>

          {/* COLLAPSIBLE SIBLINGS */}
          {showSiblings && siblings.length > 0 && (
            <div style={{ marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {siblings.map((sib, index) => (
                <div
                  key={index}
                  className="responsive-lead-sibling-row"
                  style={{
                    padding: '10px',
                    background: 'var(--bg-main)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-glass)',
                  }}
                >
                  <input
                    type="text"
                    placeholder="Sibling Name"
                    value={sib.sibling_name || ''}
                    onChange={e => updateSibling(index, 'sibling_name', e.target.value)}
                    className="glass-input"
                    style={{ width: '100%', height: '34px' }}
                  />
                  <input
                    type="number"
                    placeholder="Age"
                    value={sib.age || ''}
                    onChange={e => updateSibling(index, 'age', e.target.value)}
                    className="glass-input"
                    style={{ width: '100%', height: '34px' }}
                  />
                  <select
                    value={sib.sex || 'Male'}
                    onChange={e => updateSibling(index, 'sex', e.target.value)}
                    className="glass-input"
                    style={{ width: '100%', height: '34px' }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Education / Class"
                    value={sib.education_details || ''}
                    onChange={e => updateSibling(index, 'education_details', e.target.value)}
                    className="glass-input"
                    style={{ width: '100%', height: '34px' }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => removeSibling(index)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: 'none',
                      color: '#f87171',
                      padding: '7px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                    title="Remove Sibling"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* COLLAPSIBLE OPTIONAL FIELDS */}
          {showMoreFields && (
            <div
              style={{
                marginBottom: '14px',
                padding: '12px',
                borderRadius: '10px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                gap: '12px',
              }}
            >
              <div>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Instagram ID
                </label>
                <input
                  type="text"
                  name="instagram_id"
                  value={formData.instagram_id}
                  onChange={handleChange}
                  placeholder="@username"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '36px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Lead Status
                </label>
                <select
                  name="lead_status"
                  value={formData.lead_status}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '36px' }}
                >
                  <option value="New">New</option>
                  <option value="Follow_up">Follow-up</option>
                  <option value="Interested">Interested</option>
                  <option value="Admitted">Admitted</option>
                  <option value="Dropped">Dropped</option>
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="form-label" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Internal Notes / Remarks
                </label>
                <input
                  type="text"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Optional follow-up notes..."
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px', height: '36px' }}
                />
              </div>
            </div>
          )}

          {/* MY SESSION HISTORY STRIP (Only operator's own entries — prevents mix-up across 5+ staff) */}
          {!isEditMode && sessionHistory.length > 0 && (
            <div
              style={{
                marginBottom: '14px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
              }}
            >
              <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <History size={13} color="var(--primary)" /> Your Recent Entries (This Session — Safe from Other Users)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {sessionHistory.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => item.admit_card_number && handleCopyAdmitCard(item.admit_card_number)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-glass)',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                    }}
                    title="Click to copy Admit Card Number"
                  >
                    <span style={{ maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </span>
                    <ArrowRight size={11} color="var(--text-muted)" />
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--success)' }}>
                      {item.admit_card_number || '—'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* FOOTER ACTIONS */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              borderTop: '1px solid var(--border-glass)',
              paddingTop: '14px',
            }}
          >
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              {!isEditMode ? (
                <>
                  Shortcut: <kbd style={{ padding: '2px 6px', borderRadius: '4px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', fontSize: '11px' }}>Ctrl + Enter</kbd> for Save &amp; Add Next
                </>
              ) : (
                'Editing existing lead record'
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                tabIndex={-1}
                onClick={onClose}
                disabled={isSubmitting}
                className="tab-button"
                style={{ padding: '9px 18px' }}
              >
                {isEditMode ? 'Cancel' : 'Close'}
              </button>

              {!isEditMode ? (
                <>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => submitLead(false)}
                    className="btn-secondary"
                    style={{ padding: '9px 16px' }}
                  >
                    <Save size={15} /> Save &amp; Close
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary"
                    style={{ padding: '9px 20px' }}
                  >
                    {isSubmitting ? <span className="spinner spinner-sm" /> : <Zap size={16} />}
                    {isSubmitting ? 'Saving...' : 'Save & Add Next'}
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary"
                  style={{ padding: '9px 22px' }}
                >
                  {isSubmitting ? <span className="spinner spinner-sm" /> : <Save size={16} />}
                  {isSubmitting ? 'Updating...' : 'Update Lead'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default StudentLeadModal;
