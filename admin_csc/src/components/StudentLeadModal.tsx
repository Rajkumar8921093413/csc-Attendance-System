import React, { useState, useEffect } from 'react';
import { X, Save, User, School, Phone, Users, Plus, Trash2, Hash } from 'lucide-react';
import type { StudentLead, StudentLeadSibling } from '../types';
import {
  STUDENT_LEAD_CLASS_OPTIONS,
  STUDENT_LEAD_STANDARD_LABELS,
  getClassPrefixFromStandard,
} from '../constants/studentLeadClasses';

interface StudentLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead?: StudentLead | null;
  onSave: (data: Partial<StudentLead> & { siblings?: any[] }) => Promise<void>;
  existingSchools?: string[];
  existingStandards?: string[];
}

const StudentLeadModal: React.FC<StudentLeadModalProps> = ({
  isOpen,
  onClose,
  lead,
  onSave,
  existingSchools = [],
  existingStandards: _existingStandards = [],
}) => {
  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    school_name: '',
    standard: '',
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

  const [siblings, setSiblings] = useState<Partial<StudentLeadSibling>[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
      setSiblings(
        lead.siblings && lead.siblings.length > 0
          ? lead.siblings.map(s => ({
              sibling_name: s.sibling_name,
              age: s.age ?? '',
              sex: s.sex || 'Male',
              education_details: s.education_details || '',
            }))
          : []
      );
    } else {
      setFormData({
        name: '',
        dob: '',
        gender: 'Male',
        school_name: '',
        standard: '',
        section: '',
        father_guardian_name: '',
        father_guardian_mobile: '',
        residential_address: '',
        pincode: '',
        student_mobile_number: '',
        instagram_id: '',
        lead_status: 'New',
        notes: '',
      });
      setSiblings([]);
    }
    setError(null);
  }, [lead, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const addSibling = () => {
    setSiblings(prev => [
      ...prev,
      { sibling_name: '', age: '', sex: 'Male', education_details: '' },
    ]);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Student name is required');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({
        ...formData,
        siblings: siblings as any,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save student lead');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="modal-overlay" 
      style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        width: '100vw', 
        height: '100vh', 
        zIndex: 2000, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        backdropFilter: 'blur(8px)', 
        backgroundColor: 'var(--bg-modal-overlay)' 
      }}
    >
      <div 
        className="glass-panel" 
        style={{ 
          width: '95%', 
          maxWidth: '900px', 
          maxHeight: '90vh', 
          overflowY: 'auto', 
          padding: '28px', 
          position: 'relative',
          borderRadius: '16px',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <School size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                {lead ? 'Edit School Student Lead' : 'New School Student Lead / Pre-Admission'}
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                Enter prospective student details collected from schools before admission.
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="tab-button" 
            style={{ padding: '8px', borderRadius: '8px' }}
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', marginBottom: '20px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* SECTION 1: Basic Information */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#38bdf8', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={16} /> Basic Student Information
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Student Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="e.g. John Doe / Karthik R"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Date of Birth
                </label>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Gender
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Student Mobile Number
                </label>
                <input
                  type="text"
                  name="student_mobile_number"
                  value={formData.student_mobile_number}
                  onChange={handleChange}
                  placeholder="e.g. 9876543210"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Instagram ID
                </label>
                <input
                  type="text"
                  name="instagram_id"
                  value={formData.instagram_id}
                  onChange={handleChange}
                  placeholder="e.g. @karthik_official"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Lead Status
                </label>
                <select
                  name="lead_status"
                  value={formData.lead_status}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                >
                  <option value="New">New</option>
                  <option value="Follow_up">Follow-up</option>
                  <option value="Interested">Interested</option>
                  <option value="Admitted">Admitted</option>
                  <option value="Dropped">Dropped</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 2: School & Academic Details */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#38bdf8', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <School size={16} /> School & Class Details
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  School Name
                </label>
                <input
                  type="text"
                  name="school_name"
                  list="school-suggestions"
                  value={formData.school_name}
                  onChange={handleChange}
                  placeholder="e.g. St. Xavier Hr Sec School"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
                <datalist id="school-suggestions">
                  {existingSchools.map((s, idx) => (
                    <option key={idx} value={s} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Standard / Class
                </label>
                <select
                  name="standard"
                  value={formData.standard}
                  onChange={handleChange}
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                >
                  <option value="">-- Select Standard / Class --</option>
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

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Admit Card Number (Auto-Generated)
                </label>
                {(() => {
                  const selectedPrefix = getClassPrefixFromStandard(formData.standard);
                  const existingPrefix = getClassPrefixFromStandard(lead?.standard);
                  let displayText = 'Select Standard / Class to auto-generate';
                  let badgeColor = 'var(--text-muted)';

                  if (lead?.admit_card_number && selectedPrefix && selectedPrefix === existingPrefix) {
                    displayText = lead.admit_card_number;
                    badgeColor = '#34d399';
                  } else if (selectedPrefix) {
                    displayText = lead?.admit_card_number && selectedPrefix !== existingPrefix
                      ? `New ${selectedPrefix}xxxx on save (was ${lead.admit_card_number})`
                      : `Auto-generated on save (e.g. ${selectedPrefix}0001)`;
                    badgeColor = '#38bdf8';
                  }

                  return (
                    <div
                      className="glass-input"
                      style={{
                        width: '100%',
                        marginTop: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        color: badgeColor,
                        fontWeight: 600,
                        backgroundColor: 'var(--bg-main)',
                        cursor: 'default',
                        minHeight: '40px',
                      }}
                    >
                      <Hash size={14} style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: '13px' }}>{displayText}</span>
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Section
                </label>
                <input
                  type="text"
                  name="section"
                  value={formData.section}
                  onChange={handleChange}
                  placeholder="e.g. A / B / C"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: Parent / Guardian & Address */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#38bdf8', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={16} /> Parent / Guardian & Address Details
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Father / Guardian Name
                </label>
                <input
                  type="text"
                  name="father_guardian_name"
                  value={formData.father_guardian_name}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Kumar"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Father / Guardian Mobile Number
                </label>
                <input
                  type="text"
                  name="father_guardian_mobile"
                  value={formData.father_guardian_mobile}
                  onChange={handleChange}
                  placeholder="e.g. 9840123456"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Pincode
                </label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="e.g. 600001"
                  className="glass-input"
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>
            </div>

            <div style={{ marginTop: '16px' }}>
              <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Residential Address
              </label>
              <textarea
                name="residential_address"
                value={formData.residential_address}
                onChange={handleChange}
                rows={2}
                placeholder="Door No, Street Name, Village/Town, City..."
                className="glass-input"
                style={{ width: '100%', marginTop: '4px' }}
              />
            </div>

            <div style={{ marginTop: '16px' }}>
              <label className="form-label" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Internal Notes / Follow-up remarks
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={2}
                placeholder="Interested in Python course / Called on Monday..."
                className="glass-input"
                style={{ width: '100%', marginTop: '4px' }}
              />
            </div>
          </div>

          {/* SECTION 4: Siblings Information */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#38bdf8', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={16} /> Brothers / Sisters (Siblings Details)
              </h3>
              <button
                type="button"
                onClick={addSibling}
                className="tab-button"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '6px 12px' }}
              >
                <Plus size={14} /> Add Sibling
              </button>
            </div>

            {siblings.length === 0 ? (
              <div style={{ padding: '16px', borderRadius: '8px', border: '1px dashed var(--border-glass)', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                No siblings added. Click "Add Sibling" if this student has brothers or sisters.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {siblings.map((sib, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 1fr 2fr auto',
                      gap: '12px',
                      alignItems: 'center',
                      padding: '12px',
                      background: 'var(--bg-main)',
                      borderRadius: '8px',
                      border: '1px solid var(--border-glass)',
                    }}
                  >
                    <div>
                      <input
                        type="text"
                        placeholder="Sibling Name"
                        value={sib.sibling_name || ''}
                        onChange={e => updateSibling(index, 'sibling_name', e.target.value)}
                        className="glass-input"
                        style={{ width: '100%' }}
                        required
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        placeholder="Age"
                        value={sib.age || ''}
                        onChange={e => updateSibling(index, 'age', e.target.value)}
                        className="glass-input"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div>
                      <select
                        value={sib.sex || 'Male'}
                        onChange={e => updateSibling(index, 'sex', e.target.value)}
                        className="glass-input"
                        style={{ width: '100%' }}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="Education / Standard (e.g. 8th Std)"
                        value={sib.education_details || ''}
                        onChange={e => updateSibling(index, 'education_details', e.target.value)}
                        className="glass-input"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => removeSibling(index)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.15)',
                          border: 'none',
                          color: '#f87171',
                          padding: '8px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                        title="Remove Sibling"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="tab-button"
              style={{ padding: '10px 20px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="tab-button active"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px' }}
            >
              <Save size={16} />
              {isSubmitting ? 'Saving...' : lead ? 'Update Lead' : 'Save Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentLeadModal;
