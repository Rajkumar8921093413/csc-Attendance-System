import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, Plus, Trash2, User, DollarSign, Camera } from 'lucide-react';
import { offerService } from '../services/offerService';
import { packageService } from '../services/packageService';
import { batchService } from '../services/batchService';
import type { Offer } from '../types';
import SearchableSelect from './SearchableSelect';
import OfferModal from './OfferModal';
import PackageModal from './PackageModal';
import StudentPhotoModal from './StudentPhotoModal';
import AppLoader from './AppLoader';
import App3DIcon from './App3DIcon';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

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
    full_name: `${studentData.first_name || ''} ${studentData.last_name || ''}`.trim(),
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
    offer_id: studentData.offer_id ? studentData.offer_id.toString() : '',
    package_id: studentData.package_id ? studentData.package_id.toString() : '',
    batch_ids: (studentData.batches || []).map((b: any) => b.id.toString()),
    enrollment_no_staff: (studentData.enrollment_no && studentData.enrollment_no.length >= 5) ? studentData.enrollment_no.slice(5) : '',
    common_ent_no: studentData.common_ent_no || '',
    status: studentData.status || 'Active',
    status_reason: studentData.status_reason || '',
    transfer_to: studentData.transfer_to || '',
    certificate_status: studentData.certificate_status || 'Not Issued',
    manual_discount: '',
    merit_mark: '',
    initial_payment_amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_mode: 'Cash',
    reference_no: '',
  });

  const [baseAmount, setBaseAmount] = useState(0);
  const [totalDiscount, setTotalDiscount] = useState(0);
  const [netPayable, setNetPayable] = useState(0);
  const [hasExistingFeeForPackage, setHasExistingFeeForPackage] = useState(false);

  const [siblings, setSiblings] = useState<any[]>(studentData.siblings || []);
  const [documentFiles, setDocumentFiles] = useState<{file: File, name: string}[]>([]);
  const [existingDocuments] = useState<any[]>(studentData.documents || []);
  const [deletedDocumentIds, setDeletedDocumentIds] = useState<number[]>([]);
  const [deletePhoto, setDeletePhoto] = useState<boolean>(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [packageSearchTerm, setPackageSearchTerm] = useState('');

  useEffect(() => {
    let feeExists = false;
    if (formData.package_id && studentData.fees) {
      feeExists = studentData.fees.some((fee: any) => fee.package_id.toString() === formData.package_id.toString());
    }
    setHasExistingFeeForPackage(feeExists);

    if (formData.package_id && !feeExists) {
      const selectedPackage = packages.find(p => p.id.toString() === formData.package_id);
      const selectedOffer = offers.find(o => o.id.toString() === formData.offer_id);
      
      let base = selectedPackage ? (selectedPackage.final_amount || 0) : 0;
      let manual = parseFloat(formData.manual_discount as string) || 0;
      let offerDisc = 0;

      if (selectedOffer) {
        if (selectedOffer.is_merit_based && formData.merit_mark) {
          const mark = parseFloat(formData.merit_mark as string);
          let brackets = [];
          if (typeof selectedOffer.merit_brackets === 'string') {
            try { brackets = JSON.parse(selectedOffer.merit_brackets); } catch(e) {}
          } else if (Array.isArray(selectedOffer.merit_brackets)) {
            brackets = selectedOffer.merit_brackets;
          }
          
          for (const b of brackets) {
            if (mark >= b.from_mark && mark <= b.to_mark) {
              offerDisc = base * (b.percentage / 100);
              break;
            }
          }
        } else if (!selectedOffer.is_merit_based) {
          offerDisc = base * ((Number(selectedOffer.discount_percentage) || 0) / 100);
        }
      }

      const totalD = manual + offerDisc;
      const net = Math.max(0, base - totalD);
      
      setBaseAmount(base);
      setTotalDiscount(totalD);
      setNetPayable(net);
    }
  }, [formData.package_id, formData.offer_id, formData.manual_discount, formData.merit_mark, packages, offers, studentData.fees]);

  useEffect(() => {
    if (show) {
      const fetchEnrollmentData = async () => {
        try {
          const [offersData, batchesData] = await Promise.all([
            offerService.getOffers(),
            batchService.getBatchesList()
          ]);
          const offersArray = Array.isArray(offersData) ? offersData : (offersData.data || []);
          setOffers(offersArray.filter((offer: Offer) => offer.status === 'Active' || offer.id === studentData.offer_id));
          setBatches(batchesData.filter((b: any) => b.status === 'Active' || (studentData.batches && studentData.batches.some((sb: any) => sb.id === b.id))));
        } catch (err) {
          console.error('Failed to load enrollment data', err);
        }
      };
      fetchEnrollmentData();
    }
  }, [show, studentData.offer_id, studentData.batches]);

  useEffect(() => {
    if (!show) return;
    const fetchPackages = async () => {
      try {
        const packRes = await packageService.getPackagesList(packageSearchTerm);
        // if editing student already has a package that isn't in search results, we should keep it
        if (studentData.package_id && !packRes.some(p => p.id.toString() === studentData.package_id.toString())) {
           // We might not have the full object here, but we can rely on the existing packages array if we append
        }
        setPackages(prev => {
           const existing = prev.find(p => p.id.toString() === studentData.package_id?.toString());
           if (existing && !packRes.some(p => p.id.toString() === existing.id.toString())) {
             return [existing, ...packRes];
           }
           return packRes;
        });
      } catch (err) {
        console.error("Failed to fetch packages", err);
      }
    };
    const timer = setTimeout(fetchPackages, 300);
    return () => clearTimeout(timer);
  }, [packageSearchTerm, show, studentData.package_id]);

  const handleOfferSuccess = (newOffer: Offer) => {
    setOffers(prev => [...prev, newOffer]);
    setFormData(prev => ({ ...prev, offer_id: newOffer.id.toString() }));
  };

  const handlePackageSuccess = (newPackage: any) => {
    setPackages(prev => [...prev, newPackage]);
    setFormData(prev => ({ ...prev, package_id: newPackage.id.toString() }));
  };

  const getEnrollmentPrefix = () => {
    const d = new Date();
    const yy = d.getFullYear().toString().slice(-2);
    const mm = (d.getMonth() + 1).toString().padStart(2, '0');
    
    let offerInitial = 'O';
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
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(show && !isSubmitting && !isOfferModalOpen && !isPackageModalOpen, onClose);
  useFormHotkeys({
    isOpen: show && !isOfferModalOpen && !isPackageModalOpen,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'select-multiple') {
      const selectedOptions = Array.from((e.target as HTMLSelectElement).selectedOptions, option => option.value);
      setFormData(prev => ({ ...prev, [name]: selectedOptions }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedFullName = formData.full_name.trim();
    if (!cleanedFullName || !formData.mobile) {
      triggerToast('Please fill out required core fields (Full Name, Mobile)', 'info');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const payload = new FormData();
      
      // Append standard fields
      Object.entries(formData).forEach(([key, value]) => {
        if (key === 'batch_ids') {
          payload.append('batch_ids', JSON.stringify(formData.batch_ids));
        } else if (key !== 'full_name' && value !== undefined && value !== null && key !== 'enrollment_no_staff') {
          payload.append(key, value as string);
        }
      });

      payload.append('full_name', cleanedFullName);
      payload.append('first_name', cleanedFullName);
      payload.append('last_name', '');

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

  return createPortal(
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      style={{ zIndex: 2000, backgroundColor: 'var(--bg-modal-overlay)' }}
    >
      <div
        className="glass-panel modern-modal-shell page-transition"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '860px', maxWidth: '95vw' }}
      >
        {/* Header */}
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <App3DIcon name="edit" size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Edit Student Profile
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                {studentData.student_code} {studentData.enrollment_no ? `• ${studentData.enrollment_no}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close edit student modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* Personal Info */}
            <div className="form-section-card" style={{ marginBottom: 0 }}>
              <h4 className="form-section-title">
                <span className="form-section-num">1</span>
                <span>Personal Information &amp; Photo</span>
              </h4>
              
              {/* Profile Photo Upload */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '24px', padding: '16px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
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
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative' }}>
                      <input type="file" accept="image/*" onChange={(e) => { if (e.target.files && e.target.files[0]) { setPhotoFile(e.target.files[0]); setDeletePhoto(true); } }} style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                      <button type="button" className="glass-btn glass-btn-sm">Choose Photo</button>
                    </div>
                    <button
                      type="button"
                      className="glass-btn glass-btn-sm"
                      onClick={() => setIsPhotoModalOpen(true)}
                    >
                      <Camera size={14} /> Capture via Webcam
                    </button>
                    {(!deletePhoto && studentData.photo) || photoFile ? (
                      <button type="button" onClick={() => { setDeletePhoto(true); setPhotoFile(null); }} className="btn-danger glass-btn-sm">
                        <Trash2 size={14} /> Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="responsive-grid-2">
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    name="full_name"
                    className="glass-input"
                    placeholder="Enter student's full name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                  />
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
                  <div className="form-group">
                    <label className="form-label">Account Status</label>
                    <select name="status" className="glass-input" value={formData.status} onChange={handleChange} style={{ borderColor: formData.status === 'Completed' ? 'var(--accent-purple)' : formData.status === 'Transfer' ? 'var(--accent-orange)' : formData.status === 'Dropout' ? 'var(--accent-pink)' : 'var(--success)', color: formData.status === 'Completed' ? 'var(--accent-purple)' : formData.status === 'Transfer' ? 'var(--accent-orange)' : formData.status === 'Dropout' ? 'var(--accent-pink)' : 'var(--success)', fontWeight: 'bold' }}>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="Transfer">Transfer</option>
                      <option value="Dropout">Dropout</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Certificate Status</label>
                    <select name="certificate_status" className="glass-input" value={formData.certificate_status} onChange={handleChange} style={{ borderColor: formData.certificate_status === 'Issued' ? 'var(--success)' : 'rgba(255, 255, 255, 0.1)', color: formData.certificate_status === 'Issued' ? 'var(--success)' : 'var(--text-primary)', fontWeight: 'bold' }}>
                      <option value="Not Issued">Not Issued</option>
                      <option value="Issued">Issued</option>
                    </select>
                  </div>
                </div>
                {(formData.status === 'Transfer' || formData.status === 'Dropout') && (
                  <div className="form-group responsive-grid-2" style={{ gridColumn: '1 / -1', background: 'rgba(239, 68, 68, 0.05)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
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
            <div className="form-section-card" style={{ marginBottom: 0 }}>
              <h4 className="form-section-title">
                <span className="form-section-num">2</span>
                <span>Educational / Professional Details</span>
              </h4>
              <div className="responsive-grid-2">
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
            <div className="form-section-card" style={{ marginBottom: 0 }}>
              <h4 className="form-section-title">
                <span className="form-section-num">3</span>
                <span>Parents, Guardian &amp; Address</span>
              </h4>
              <div className="responsive-grid-2">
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
            <div className="form-section-card" style={{ marginBottom: 0 }}>
              <h4 className="form-section-title">
                <span className="form-section-num">4</span>
                <span>Enrollment, Package &amp; Batches</span>
              </h4>
              
              <div className="responsive-grid-2" style={{ marginBottom: '16px' }}>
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

              <div className="responsive-grid-2" style={{ marginBottom: '16px' }}>
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="form-label" style={{ margin: 0 }}>Enrolled Package</label>
                    <button 
                      type="button"
                      onClick={() => setIsPackageModalOpen(true)}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                    >
                      <Plus size={14} /> Add Package
                    </button>
                  </div>
                  <SearchableSelect
                    name="package_id"
                    value={formData.package_id}
                    onChange={(val) => setFormData(prev => ({ ...prev, package_id: val }))}
                    placeholder="-- Select a Package --"
                    options={[
                      { value: '', label: '-- None (Lead only) --' },
                      ...packages.map(p => ({ value: p.id.toString(), label: p.package_name }))
                    ]}
                    isAsync={true}
                    onSearchChange={setPackageSearchTerm}
                  />
                </div>
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="form-label" style={{ margin: 0 }}>Assigned Offer</label>
                    <button 
                      type="button"
                      onClick={() => setIsOfferModalOpen(true)}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                    >
                      <Plus size={14} /> Add Offer
                    </button>
                  </div>
                  <select name="offer_id" className="glass-input" value={formData.offer_id} onChange={handleChange}>
                    <option value="">-- No Offer Selected --</option>
                    {offers.map(offer => (
                      <option key={offer.id} value={offer.id}>{offer.offer_name} {offer.is_merit_based ? '(Merit Based)' : `(${offer.discount_percentage}% OFF)`}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="form-group">
                <label className="form-label">Assign to Batch(es)</label>
                <span style={{fontSize:'10px', color:'var(--text-muted)'}}>Hold Ctrl/Cmd to select multiple</span>
                <select name="batch_ids" className="glass-input" multiple value={formData.batch_ids} onChange={handleChange} style={{height: '100px', marginTop: '4px'}}>
                  {batches
                    .filter(batch => {
                      if (!formData.package_id) return true;
                      const selectedPackage = packages.find(p => p.id.toString() === formData.package_id);
                      if (!selectedPackage) return true;
                      const packageCourseIds = selectedPackage.courses?.map((c:any) => c.id.toString()) || [];
                      return packageCourseIds.includes(batch.course_id?.toString());
                    })
                    .map(batch => (
                    <option key={batch.id} value={batch.id.toString()}>{batch.batch_name} ({batch.trainer?.name})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Initial Payment Details (Dynamic) */}
            {formData.package_id && !hasExistingFeeForPackage && (
              <>
                {studentData.package_id && formData.package_id.toString() !== studentData.package_id.toString() && (
                  <div className="fade-in" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.3)', marginBottom: '24px', fontSize: '14px', lineHeight: '1.5' }}>
                    <strong>⚠️ Data Loss Warning:</strong> You are changing the enrolled package. Saving this will <strong>permanently delete</strong> the old fee ledger and any associated payments, and start fresh with this new package.
                  </div>
                )}
                <div className="glass-panel" style={{ padding: '24px', border: '1px solid rgba(16, 185, 129, 0.3)', background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.05) 0%, rgba(0,0,0,0) 100%)', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', color: 'var(--success)' }}>
                    <DollarSign size={20} />
                    <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Initial Payment Details</h3>
                  </div>

                {/* Discount Configuration */}
                <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Manual Discount (₹)</label>
                    <input type="number" className="glass-input" name="manual_discount" value={formData.manual_discount} onChange={handleChange} placeholder="0" min="0" />
                  </div>
                  {formData.offer_id && offers.find(o => o.id.toString() === formData.offer_id) && !offers.find(o => o.id.toString() === formData.offer_id)?.is_merit_based && (
                    <div className="form-group" style={{ flex: 1 }}>
                      <label>Discount Offer</label>
                      <div style={{ padding: '10px 16px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)', fontWeight: '600' }}>
                        Auto-applied: {offers.find(o => o.id.toString() === formData.offer_id)?.discount_percentage}% OFF
                      </div>
                    </div>
                  )}
                  {formData.offer_id && offers.find(o => o.id.toString() === formData.offer_id)?.is_merit_based && (
                    <div className="form-group" style={{ flex: 1 }}>
                      <label>Student Merit Mark / Score</label>
                      <input type="number" className="glass-input" style={{ borderColor: 'var(--accent-purple)' }} name="merit_mark" value={formData.merit_mark} onChange={handleChange} placeholder="e.g. 85" min="0" max="100" />
                      <span style={{ fontSize: '11px', color: 'var(--accent-purple)', marginTop: '4px', display: 'block' }}>Discount will calculate automatically based on brackets.</span>
                    </div>
                  )}
                </div>

                {/* Mini Receipt Ledger */}
                <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', paddingBottom: '20px', borderBottom: '1px dashed var(--border-glass)' }}>
                  <div style={{ flex: 1, background: 'var(--bg-main)', border: '1px solid var(--border-glass)', padding: '12px 16px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Base Fee</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{baseAmount}</div>
                  </div>
                  <div style={{ flex: 1, background: 'var(--bg-main)', border: '1px solid var(--border-glass)', padding: '12px 16px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Discount Applied</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--success)' }}>-₹{totalDiscount}</div>
                  </div>
                  <div style={{ flex: 1, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px 16px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--success)', fontWeight: '600' }}>Net Payable</div>
                    <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--success)' }}>₹{netPayable}</div>
                  </div>
                </div>

                {/* Payment Entry Form */}
                <div className="responsive-grid-4">
                  <div className="form-group">
                    <label>Initial Payment (₹)</label>
                    <input type="number" className="glass-input" style={{ borderColor: 'rgba(16, 185, 129, 0.4)' }} name="initial_payment_amount" value={formData.initial_payment_amount} onChange={handleChange} placeholder="0" min="0" max={netPayable} />
                  </div>
                  <div className="form-group">
                    <label>Payment Date</label>
                    <input type="date" className="glass-input" name="payment_date" value={formData.payment_date} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label>Payment Mode</label>
                    <select className="glass-input" name="payment_mode" value={formData.payment_mode} onChange={handleChange}>
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Reference No (Optional)</label>
                    <input type="text" className="glass-input" name="reference_no" value={formData.reference_no} onChange={handleChange} placeholder="Txn ID / Cheque No" />
                  </div>
                </div>
              </div>
              </>
            )}

            {/* Existing Fee Ledger Info Message */}
            {formData.package_id && hasExistingFeeForPackage && (
              <div className="glass-panel fade-in" style={{ padding: '24px', border: '1px solid rgba(56, 189, 248, 0.3)', background: 'linear-gradient(145deg, rgba(56, 189, 248, 0.05) 0%, rgba(0,0,0,0) 100%)', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: 'var(--primary)' }}>
                  <DollarSign size={20} />
                  <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Fee Ledger Generated</h3>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0, lineHeight: '1.6' }}>
                  A fee ledger for the assigned package has already been generated. <strong>Initial Payment Details</strong> are hidden during edit. To modify the manual discount or add a new payment, please navigate to the <strong>Fees & Payments</strong> section in the student's Enrolled Profile page.
                </p>
              </div>
            )}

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
                    <div key={idx} style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>Sibling #{idx + 1}</h4>
                        <button type="button" onClick={() => removeSibling(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 0 }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="responsive-grid-3" style={{ gap: '12px' }}>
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
                    <div key={doc.id} style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'var(--bg-main)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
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
                    <div key={idx} style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'var(--bg-main)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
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
          <div className="modern-modal-footer">
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Shortcut: <kbd className="kbd-hint">Ctrl ↵</kbd> to save changes
            </span>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button type="button" onClick={onClose} className="glass-btn" disabled={isSubmitting}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                {isSubmitting ? (
                  <AppLoader variant="button" />
                ) : <Save size={16} />}
                Save Changes
              </button>
            </div>
          </div>
        </form>

      </div>

      <StudentPhotoModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        studentName={formData.full_name.trim()}
        onSelectFile={(file) => {
          setPhotoFile(file);
          setDeletePhoto(true);
        }}
        triggerToast={(msg, type) => triggerToast(msg, type === 'warning' ? 'info' : type)}
      />

      <OfferModal 
        show={isOfferModalOpen}
        editingOffer={null}
        onClose={() => setIsOfferModalOpen(false)}
        onSuccess={handleOfferSuccess}
        triggerToast={triggerToast}
      />

      <PackageModal 
        show={isPackageModalOpen}
        editingPackage={null}
        onClose={() => setIsPackageModalOpen(false)}
        onSubmit={async (data) => {
          try {
            const newPackage = await packageService.createPackage(data);
            handlePackageSuccess(newPackage);
            triggerToast(`Package "${newPackage.package_name}" successfully created!`, 'success');
            setIsPackageModalOpen(false);
          } catch (error: any) {
            triggerToast(error.message || 'Failed to create package.', 'info');
          }
        }}
        triggerToast={triggerToast}
      />
    </div>,
    document.body
  );
};

export default StudentEditModal;
