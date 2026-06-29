import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2 } from 'lucide-react';
import { offerService } from '../services/offerService';
import type { Offer } from '../types';

interface StudentEditModalProps {
  show: boolean;
  studentData: any;
  onClose: () => void;
  onSave: (id: string, updatedData: any) => Promise<void>;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const StudentEditModal: React.FC<StudentEditModalProps> = ({ show, studentData, onClose, onSave, triggerToast }) => {
  if (!show || !studentData) return null;

  const [formData, setFormData] = useState({
    first_name: studentData.first_name || '',
    last_name: studentData.last_name || '',
    gender: studentData.gender || 'Male',
    dob: studentData.dob ? new Date(studentData.dob).toISOString().split('T')[0] : '',
    mobile: studentData.mobile || '',
    email: studentData.email || '',
    category: studentData.category || 'School',
    school_college_name: studentData.school_college_name || '',
    company_name: studentData.company_name || '',
    standard: studentData.standard || '',
    manager_name: studentData.manager_name || '',
    father_name: studentData.father_name || '',
    father_mobile: studentData.father_mobile || '',
    temp_address: studentData.temp_address || '',
    offer_id: studentData.offer_id || ''
  });

  const [siblings, setSiblings] = useState<any[]>(studentData.siblings || []);
  const [offers, setOffers] = useState<Offer[]>([]);

  useEffect(() => {
    if (show) {
      const fetchOffers = async () => {
        try {
          const data = await offerService.getOffers();
          setOffers(data.filter((offer: Offer) => offer.status === 'Active' || offer.id === studentData.offer_id));
        } catch (err) {
          console.error('Failed to load offers', err);
        }
      };
      fetchOffers();
    }
  }, [show, studentData.offer_id]);

  const addSibling = () => {
    setSiblings([...siblings, { sibling_name: '', relationship: '', dob: '', category: 'School', school_company: '', standard: '', manager_name: '', mobile: '' }]);
  };

  const updateSibling = (index: number, field: string, value: string) => {
    const newSiblings = [...siblings];
    newSiblings[index][field] = value;
    setSiblings(newSiblings);
  };

  const removeSibling = (index: number) => {
    setSiblings(siblings.filter((_, i) => i !== index));
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.first_name || !formData.last_name || !formData.mobile) {
      triggerToast('Please fill out required core fields (Name, Mobile)', 'info');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const payload = { ...formData, siblings };
      await onSave(studentData.id, payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="forgot-overlay" style={{ zIndex: 2000 }}>
      <div className="glass-panel page-transition" style={{ width: '800px', maxWidth: '95vw', maxHeight: '90vh', padding: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {/* Header */}
        <div style={{ height: '64px', borderBottom: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', background: 'var(--bg-card)' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>Edit Student Profile</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{studentData.student_code}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Personal Info */}
            <div>
              <h4 style={{ fontSize: '14px', color: 'var(--primary)', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Personal Information</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input type="text" name="first_name" className="glass-input" value={formData.first_name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input type="text" name="last_name" className="glass-input" value={formData.last_name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile *</label>
                  <input type="tel" name="mobile" className="glass-input" value={formData.mobile} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" name="email" className="glass-input" value={formData.email} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" name="dob" className="glass-input" value={formData.dob} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select name="gender" className="glass-input" value={formData.gender} onChange={handleChange}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Category / Sub-Details */}
            <div>
              <h4 style={{ fontSize: '14px', color: 'var(--primary)', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Educational / Professional Details</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select name="category" className="glass-input" value={formData.category} onChange={handleChange}>
                    <option value="School">School</option>
                    <option value="College">College</option>
                    <option value="Employee">Employee</option>
                    <option value="Business">Business</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {formData.category === 'School' || formData.category === 'College' ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Institute Name</label>
                      <input type="text" name="school_college_name" className="glass-input" value={formData.school_college_name} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Standard / Year</label>
                      <input type="text" name="standard" className="glass-input" value={formData.standard} onChange={handleChange} />
                    </div>
                  </>
                ) : formData.category === 'Employee' || formData.category === 'Business' ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">{formData.category === 'Business' ? 'Business Name' : 'Company Name'}</label>
                      <input type="text" name="company_name" className="glass-input" value={formData.company_name} onChange={handleChange} />
                    </div>
                    {formData.category === 'Employee' && (
                      <div className="form-group">
                        <label className="form-label">Manager Name</label>
                        <input type="text" name="manager_name" className="glass-input" value={formData.manager_name} onChange={handleChange} />
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            </div>

            {/* Guardian & Address */}
            <div>
              <h4 style={{ fontSize: '14px', color: 'var(--primary)', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Additional Information</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Father's Name</label>
                  <input type="text" name="father_name" className="glass-input" value={formData.father_name} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Father's Mobile</label>
                  <input type="text" name="father_mobile" className="glass-input" value={formData.father_mobile} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Address</label>
                  <textarea name="temp_address" className="glass-input" style={{ minHeight: '80px', resize: 'vertical' }} value={formData.temp_address} onChange={handleChange} />
                </div>
              </div>
            </div>

            {/* Offer / Enrollment Configuration */}
            <div>
              <h4 style={{ fontSize: '14px', color: 'var(--primary)', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Enrollment Configuration (Offer)</h4>
              <div className="form-group">
                <label className="form-label">Assigned Offer</label>
                <select name="offer_id" className="glass-input" value={formData.offer_id} onChange={handleChange}>
                  <option value="">-- No Offer Selected --</option>
                  {offers.map(offer => (
                    <option key={offer.id} value={offer.id}>{offer.offer_name} {offer.is_merit_based ? '(Merit Based)' : `(${offer.discount_percentage}% OFF)`}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Siblings Details */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--primary)', margin: 0 }}>Siblings Details</h4>
                <button type="button" className="btn-secondary" onClick={addSibling} style={{ padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Plus size={14} /> Add Sibling
                </button>
              </div>
              
              {siblings.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic' }}>No sibling records added.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {siblings.map((sib, idx) => (
                    <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>Sibling #{idx + 1}</h4>
                        <button type="button" onClick={() => removeSibling(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 0 }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                        <input type="text" className="glass-input" placeholder="Sibling Name" value={sib.sibling_name} onChange={(e) => updateSibling(idx, 'sibling_name', e.target.value)} />
                        <input type="text" className="glass-input" placeholder="Relationship (e.g. Brother)" value={sib.relationship || ''} onChange={(e) => updateSibling(idx, 'relationship', e.target.value)} />
                        <select className="glass-input" value={sib.category} onChange={(e) => updateSibling(idx, 'category', e.target.value)}>
                          <option value="School">School</option>
                          <option value="College">College</option>
                          <option value="Employee">Employee</option>
                        </select>
                        <input type="text" className="glass-input" placeholder="School/College/Company" value={sib.school_company} onChange={(e) => updateSibling(idx, 'school_company', e.target.value)} style={{ gridColumn: 'span 2' }} />
                        <input type="text" className="glass-input" placeholder="Standard/Department" value={sib.standard} onChange={(e) => updateSibling(idx, 'standard', e.target.value)} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
          </div>

          {/* Footer Actions */}
          <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-glass)', background: 'var(--bg-card)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button type="button" onClick={onClose} className="tab-button" disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="tab-button active" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} disabled={isSubmitting}>
              {isSubmitting ? (
                <div className="pulse-indicator" style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(255, 255, 255, 0.3)', borderTopColor: '#fff', animation: 'spin 1s linear infinite' }}></div>
              ) : <Save size={16} />}
              Save Changes
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default StudentEditModal;
