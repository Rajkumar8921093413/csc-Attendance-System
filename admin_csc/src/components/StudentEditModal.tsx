import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, User } from 'lucide-react';
import { offerService } from '../services/offerService';
import { packageService } from '../services/packageService';
import { batchService } from '../services/batchService';
import type { Offer, PackageItem } from '../types';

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
    religion: studentData.religion || '',
    community: studentData.community || '',
    aadhar_card_no: studentData.aadhar_card_no || '',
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
    guardian_name: studentData.guardian_name || '',
    guardian_occupation: studentData.guardian_occupation || '',
    temp_address: studentData.temp_address || '',
    offer_id: studentData.offer_id || '',
    package_id: studentData.package_id || '',
    batch_id: (studentData.batches && studentData.batches.length > 0) ? studentData.batches[0].id : '',
    enrollment_no_staff: (studentData.enrollment_no && studentData.enrollment_no.length >= 5) ? studentData.enrollment_no.slice(5) : '',
    common_ent_no: studentData.common_ent_no || '',
    status: studentData.status || 'Active',
    status_reason: studentData.status_reason || '',
    transfer_to: studentData.transfer_to || ''
  });

  const [siblings, setSiblings] = useState<any[]>(studentData.siblings || []);
  const [documentFiles, setDocumentFiles] = useState<{file: File, name: string}[]>([]);
  const [existingDocuments] = useState<any[]>(studentData.documents || []);
  const [deletedDocumentIds, setDeletedDocumentIds] = useState<number[]>([]);
  const [deletePhoto, setDeletePhoto] = useState<boolean>(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [batches, setBatches] = useState<any[]>([]);

  useEffect(() => {
    if (show) {
      const fetchEnrollmentData = async () => {
        try {
          const [offersData, packagesData, batchesData] = await Promise.all([
            offerService.getOffers(),
            packageService.getPackages(),
            batchService.getBatches()
          ]);
          setOffers(offersData.filter((offer: Offer) => offer.status === 'Active' || offer.id === studentData.offer_id));
          setPackages(packagesData);
          setBatches(batchesData.filter(b => b.status === 'Active' || (studentData.batches && studentData.batches.some((sb: any) => sb.id === b.id))));
        } catch (err) {
          console.error('Failed to load enrollment data', err);
        }
      };
      fetchEnrollmentData();
    }
  }, [show, studentData.offer_id, studentData.batches]);

  const getEnrollmentPrefix = () => {
    const d = new Date();
    const yy = d.getFullYear().toString().slice(-2);
    const mm = (d.getMonth() + 1).toString().padStart(2, '0');
    
    let offerInitial = 'N';
    if (formData.offer_id) {
      const selectedOffer = offers.find(o => o.id.toString() === formData.offer_id);
      if (selectedOffer && selectedOffer.offer_name) {
        offerInitial = selectedOffer.offer_name.charAt(0).toUpperCase();
      }
    }
    
    return `${yy}${mm}${offerInitial}`;
  };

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

  const addDocument = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        name: file.name
      }));
      setDocumentFiles([...documentFiles, ...newFiles]);
    }
  };

  const removeDocument = (index: number) => {
    setDocumentFiles(documentFiles.filter((_, i) => i !== index));
  };

  const updateDocumentName = (index: number, newName: string) => {
    const updated = [...documentFiles];
    updated[index].name = newName;
    setDocumentFiles(updated);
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
      const payload = new FormData();
      
      // Append standard fields
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== 'enrollment_no_staff') {
          payload.append(key, value as string);
        }
      });

      if (formData.enrollment_no_staff) {
        payload.append('enrollment_no', getEnrollmentPrefix() + formData.enrollment_no_staff);
      } else {
        payload.append('enrollment_no', ''); // Clear if empty
      }

      if (siblings.length > 0) {
        payload.append('siblings', JSON.stringify(siblings));
      }

      documentFiles.forEach((doc, i) => {
        payload.append('documents[]', doc.file);
        payload.append(`document_names[${i}]`, doc.name);
      });

      if (deletePhoto) {
        payload.append('delete_photo', 'true');
      }
      if (photoFile) {
        payload.append('photo', photoFile);
      }
      if (deletedDocumentIds.length > 0) {
        payload.append('deleted_document_ids', JSON.stringify(deletedDocumentIds));
      }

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
              
              {/* Profile Photo Upload */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '24px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--bg-main)', overflow: 'hidden', border: '2px solid var(--border-glass)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {!deletePhoto && studentData.photo ? (
                    <img src={`${import.meta.env.VITE_API_BASE || ''}/storage/${studentData.photo}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : photoFile ? (
                    <img src={URL.createObjectURL(photoFile)} alt="New Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <User size={32} color="var(--text-muted)" />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <h5 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>Profile Photo</h5>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>Upload a new photo, or delete the existing one.</p>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ position: 'relative' }}>
                      <input type="file" accept="image/*" onChange={(e) => { if (e.target.files && e.target.files[0]) { setPhotoFile(e.target.files[0]); setDeletePhoto(true); } }} style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                      <button type="button" className="tab-button active" style={{ padding: '6px 12px', fontSize: '12px' }}>Choose Photo</button>
                    </div>
                    {(!deletePhoto && studentData.photo) || photoFile ? (
                      <button type="button" onClick={() => { setDeletePhoto(true); setPhotoFile(null); }} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', color: '#ef4444' }}>
                        <Trash2 size={14} style={{ marginRight: '4px' }} /> Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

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
                <div className="form-group">
                  <label className="form-label">Religion</label>
                  <input type="text" name="religion" className="glass-input" value={formData.religion} onChange={handleChange} placeholder="e.g. Hindu" />
                </div>
                <div className="form-group">
                  <label className="form-label">Community</label>
                  <input type="text" name="community" className="glass-input" value={formData.community} onChange={handleChange} placeholder="e.g. BC" />
                </div>
                <div className="form-group">
                  <label className="form-label">Aadhar Card No</label>
                  <input type="text" name="aadhar_card_no" className="glass-input" value={formData.aadhar_card_no} onChange={handleChange} placeholder="XXXX XXXX XXXX" />
                </div>
                <div className="form-group">
                  <label className="form-label">Account Status</label>
                  <select name="status" className="glass-input" value={formData.status} onChange={handleChange} style={{ borderColor: formData.status === 'Completed' ? 'var(--accent-purple)' : formData.status === 'Transfer' ? 'var(--accent-orange)' : formData.status === 'Dropout' ? 'var(--accent-pink)' : 'var(--success)', color: formData.status === 'Completed' ? 'var(--accent-purple)' : formData.status === 'Transfer' ? 'var(--accent-orange)' : formData.status === 'Dropout' ? 'var(--accent-pink)' : 'var(--success)', fontWeight: 'bold' }}>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Transfer">Transfer</option>
                    <option value="Dropout">Dropout</option>
                  </select>
                </div>
                {(formData.status === 'Transfer' || formData.status === 'Dropout') && (
                  <div className="form-group" style={{ gridColumn: '1 / -1', background: 'rgba(239, 68, 68, 0.05)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group" style={{ margin: 0, gridColumn: formData.status === 'Dropout' ? '1 / -1' : 'auto' }}>
                      <label className="form-label">Reason for {formData.status === 'Transfer' ? 'Transfer' : 'Dropout'}</label>
                      <input type="text" className="glass-input" name="status_reason" value={formData.status_reason} onChange={handleChange} placeholder="e.g. Relocating to another city" />
                    </div>
                    {formData.status === 'Transfer' && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Transfer To (Institute / Location)</label>
                        <input type="text" className="glass-input" name="transfer_to" value={formData.transfer_to} onChange={handleChange} placeholder="e.g. ABC College, Chennai" />
                      </div>
                    )}
                  </div>
                )}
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
                <div className="form-group">
                  <label className="form-label">Guardian Name</label>
                  <input type="text" name="guardian_name" className="glass-input" value={formData.guardian_name} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Guardian / Father Occupation</label>
                  <input type="text" name="guardian_occupation" className="glass-input" value={formData.guardian_occupation} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Address</label>
                  <textarea name="temp_address" className="glass-input" style={{ minHeight: '80px', resize: 'vertical' }} value={formData.temp_address} onChange={handleChange} />
                </div>
              </div>
            </div>

            {/* Offer / Enrollment Configuration */}
            <div>
              <h4 style={{ fontSize: '14px', color: 'var(--primary)', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Enrollment Configuration</h4>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Enrollment No (Staff 4-digits)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ padding: '10px 14px', background: 'var(--primary)', color: '#fff', borderRadius: '8px', fontWeight: 'bold' }}>
                      {getEnrollmentPrefix()}
                    </span>
                    <input type="text" name="enrollment_no_staff" className="glass-input" value={formData.enrollment_no_staff} onChange={handleChange} placeholder="7526" maxLength={4} style={{ flex: 1 }} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Common Ent No</label>
                  <input type="text" name="common_ent_no" className="glass-input" value={formData.common_ent_no} onChange={handleChange} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Enrolled Package</label>
                  <select name="package_id" className="glass-input" value={formData.package_id} onChange={handleChange}>
                    <option value="">-- No Package Selected --</option>
                    {packages.map(pkg => (
                      <option key={pkg.id} value={pkg.id}>{pkg.package_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Offer</label>
                  <select name="offer_id" className="glass-input" value={formData.offer_id} onChange={handleChange}>
                    <option value="">-- No Offer Selected --</option>
                    {offers.map(offer => (
                      <option key={offer.id} value={offer.id}>{offer.offer_name} {offer.is_merit_based ? '(Merit Based)' : `(${offer.discount_percentage}% OFF)`}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assign to Batch</label>
                  <select name="batch_id" className="glass-input" value={formData.batch_id} onChange={handleChange}>
                    <option value="">-- No Batch Assigned --</option>
                    {batches
                      .filter(batch => !formData.package_id || batch.package_id.toString() === formData.package_id)
                      .map(batch => (
                      <option key={batch.id} value={batch.id}>{batch.batch_name} ({batch.trainer?.name})</option>
                    ))}
                  </select>
                </div>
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

            {/* Existing Documents */}
            {existingDocuments.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--primary)', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>Manage Existing Documents</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {existingDocuments.filter(doc => !deletedDocumentIds.includes(doc.id)).map(doc => (
                    <div key={doc.id} style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{doc.document_name}</div>
                        <a href={`${import.meta.env.VITE_API_BASE || ''}/storage/${doc.file_path}`} target="_blank" rel="noreferrer" style={{ fontSize: '11px', color: 'var(--primary)', textDecoration: 'none' }}>View File</a>
                      </div>
                      <button type="button" onClick={() => setDeletedDocumentIds([...deletedDocumentIds, doc.id])} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '8px' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {existingDocuments.filter(doc => !deletedDocumentIds.includes(doc.id)).length === 0 && (
                     <p style={{ color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic' }}>All existing documents marked for deletion.</p>
                  )}
                </div>
              </div>
            )}

            {/* Documents Upload */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--primary)', margin: 0 }}>Append Documents & Certificates</h4>
                <div style={{ position: 'relative' }}>
                  <input type="file" multiple onChange={addDocument} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                  <button type="button" className="btn-secondary" style={{ padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', pointerEvents: 'none' }}>
                    <Plus size={14} /> Upload Documents
                  </button>
                </div>
              </div>
              
              {documentFiles.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic' }}>No new documents to upload.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {documentFiles.map((doc, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                      <div style={{ flex: 1 }}>
                        <input type="text" className="glass-input" value={doc.name} onChange={(e) => updateDocumentName(idx, e.target.value)} placeholder="Document Title (e.g. 10th Marksheet)" style={{ marginBottom: '4px' }} />
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{doc.file.name} ({(doc.file.size / 1024).toFixed(1)} KB)</div>
                      </div>
                      <button type="button" onClick={() => removeDocument(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '8px' }}>
                        <Trash2 size={16} />
                      </button>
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
