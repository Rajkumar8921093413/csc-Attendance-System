import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Save, Upload, Plus, Trash2, User, BookOpen, MapPin, Users, FileText, DollarSign, Camera } from 'lucide-react';
import App3DIcon from './App3DIcon';
import StudentPhotoModal from './StudentPhotoModal';
import { useFormHotkeys } from '../hooks/useFormHotkeys';
import { studentService } from '../services/studentService';
import { offerService } from '../services/offerService';
import { getWhatsAppDefaults } from '../services/whatsappService';
import { calculateCustomGST } from '../utils/gst';
import type { Offer, StudentLead, DirectEnquiry } from '../types';
import SearchableSelect from './SearchableSelect';
import OfferModal from './OfferModal';

import { batchService } from '../services/batchService';
import { packageService } from '../services/packageService';

interface StudentAddEditPageProps {
  onBack: () => void;
  onAddPackageTrigger?: () => void;
  initialLeadData?: StudentLead | null;
  initialDirectEnquiryData?: DirectEnquiry | null;
  triggerToast?: (message: string, type?: 'success' | 'info') => void;
}

const StudentAddEditPage: React.FC<StudentAddEditPageProps> = ({
  onBack,
  onAddPackageTrigger,
  initialLeadData,
  initialDirectEnquiryData,
  triggerToast,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info'>('success');
  const firstNameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useFormHotkeys({
    isOpen: true,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      firstNameInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, []);

  // Form State
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    gender: 'Male',
    religion: '',
    community: '',
    aadhar_card_no: '',
    dob: '',
    mobile: '',
    email: '',
    category: 'College',
    school_college_name: '',
    standard: '',
    company_name: '',
    manager_name: '',
    guardian_name: '',
    guardian_occupation: '',
    guardian_mobile: '',
    father_name: '',
    father_mobile: '',
    temp_address: '',
    perm_address: '',
    remarks: '',
    package_id: '',
    batch_ids: [] as string[],
    offer_id: '',
    enrollment_no_staff: '',
    common_ent_no: '',
    status: 'Active',
    initial_payment_amount: '',
    payment_mode: 'Cash',
    payment_date: new Date().toISOString().split('T')[0],
    reference_no: '',
    manual_discount: '',
    merit_mark: '',
    status_reason: '',
    transfer_to: '',
    lead_id: '',
    direct_enquiry_id: ''
  });

  const [offers, setOffers] = useState<Offer[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [packageSearchTerm, setPackageSearchTerm] = useState('');
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);

  // WhatsApp Admission Confirmation state
  const [waGlobalEnabled, setWaGlobalEnabled] = useState(true);
  const [waSenderNumber, setWaSenderNumber] = useState('+91 75984 61840');
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  const [sendWhatsAppParent, setSendWhatsAppParent] = useState(true);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const notify = (message: string, type: 'success' | 'info' = 'success') => {
    if (triggerToast) {
      triggerToast(message, type);
    } else {
      showToast(message, type);
    }
  };

  useEffect(() => {
    getWhatsAppDefaults()
      .then(res => {
        if (res.success) {
          setWaGlobalEnabled(res.whatsapp_enabled);
          setWaSenderNumber(res.whatsapp_sender_number || '+91 75984 61840');
          setSendWhatsApp(Boolean(res.whatsapp_enabled && (res.whatsapp_auto_new_admission ?? true)));
        }
      })
      .catch(() => {
        setWaGlobalEnabled(true);
        setSendWhatsApp(true);
      });
  }, []);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [offerRes, batchRes] = await Promise.all([
          offerService.getOffers(),
          batchService.getBatchesList()
        ]);
        const offersArray = Array.isArray(offerRes) ? offerRes : (offerRes.data || []);
        setOffers(offersArray.filter((offer: Offer) => offer.status === 'Active'));
        setBatches(batchRes);
      } catch (err) {
        console.error("Failed to load initial data", err);
      }
    };

    loadInitialData();
  }, []);

  useEffect(() => {
    if (initialLeadData) {
      const nameParts = (initialLeadData.name || '').trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '.';
      
      setFormData(prev => ({
        ...prev,
        first_name: firstName,
        last_name: lastName,
        gender: (initialLeadData.gender as any) || 'Male',
        dob: initialLeadData.dob ? initialLeadData.dob.split('T')[0] : '',
        category: 'School',
        school_college_name: initialLeadData.school_name || '',
        standard: initialLeadData.standard ? `${initialLeadData.standard}${initialLeadData.section ? ` - Sec ${initialLeadData.section}` : ''}` : '',
        father_name: initialLeadData.father_guardian_name || '',
        father_mobile: initialLeadData.father_guardian_mobile || '',
        guardian_name: initialLeadData.father_guardian_name || '',
        guardian_mobile: initialLeadData.father_guardian_mobile || '',
        mobile: initialLeadData.student_mobile_number || initialLeadData.father_guardian_mobile || '',
        perm_address: [initialLeadData.residential_address, initialLeadData.pincode ? `PIN: ${initialLeadData.pincode}` : ''].filter(Boolean).join(', '),
        temp_address: initialLeadData.residential_address || '',
        remarks: [
          initialLeadData.admit_card_number ? `Admit Card: ${initialLeadData.admit_card_number}` : '',
          initialLeadData.instagram_id ? `Instagram: ${initialLeadData.instagram_id}` : '',
        ].filter(Boolean).join(' | '),
        lead_id: initialLeadData.id ? initialLeadData.id.toString() : '',
      }));

      if (initialLeadData.siblings && initialLeadData.siblings.length > 0) {
        setSiblings(initialLeadData.siblings.map(s => ({
          sibling_name: s.sibling_name || '',
          relationship: s.sex === 'Female' ? 'Sister' : 'Brother',
          dob: '',
          category: 'School',
          school_company: initialLeadData.school_name || '',
          standard: s.education_details || (s.age ? `Age: ${s.age}` : ''),
          manager_name: '',
          mobile: ''
        })));
      }

      showToast(`Pre-filled details from school lead: ${initialLeadData.name}`, 'info');
    }
  }, [initialLeadData]);

  useEffect(() => {
    if (initialDirectEnquiryData) {
      const nameParts = (initialDirectEnquiryData.name || '').trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '.';

      const normalizedCategory = ['School', 'College', 'Employee'].includes(initialDirectEnquiryData.category)
        ? initialDirectEnquiryData.category
        : initialDirectEnquiryData.category === 'Job Seeker'
        ? 'Employee'
        : 'College';

      const fullAddress = [
        initialDirectEnquiryData.address,
        initialDirectEnquiryData.area_city,
        initialDirectEnquiryData.pincode ? `PIN: ${initialDirectEnquiryData.pincode}` : '',
      ]
        .filter(Boolean)
        .join(', ');

      setFormData(prev => ({
        ...prev,
        first_name: firstName,
        last_name: lastName,
        gender: (initialDirectEnquiryData.gender as any) || 'Male',
        dob: initialDirectEnquiryData.dob ? String(initialDirectEnquiryData.dob).split('T')[0] : '',
        mobile: initialDirectEnquiryData.mobile || initialDirectEnquiryData.father_guardian_mobile || '',
        email: initialDirectEnquiryData.email || '',
        category: normalizedCategory,
        school_college_name: normalizedCategory === 'Employee' ? '' : (initialDirectEnquiryData.qualification_institution || ''),
        company_name: normalizedCategory === 'Employee' ? (initialDirectEnquiryData.qualification_institution || '') : '',
        standard: initialDirectEnquiryData.standard_course || '',
        father_name: initialDirectEnquiryData.father_guardian_name || '',
        father_mobile: initialDirectEnquiryData.father_guardian_mobile || '',
        guardian_name: initialDirectEnquiryData.father_guardian_name || '',
        guardian_mobile: initialDirectEnquiryData.father_guardian_mobile || '',
        perm_address: fullAddress,
        temp_address: initialDirectEnquiryData.address || initialDirectEnquiryData.area_city || '',
        package_id: initialDirectEnquiryData.interested_package_id ? String(initialDirectEnquiryData.interested_package_id) : prev.package_id,
        remarks: [
          `Direct Enquiry: ${initialDirectEnquiryData.enquiry_code}`,
          initialDirectEnquiryData.interested_course ? `Interested: ${initialDirectEnquiryData.interested_course}` : '',
          initialDirectEnquiryData.enquiry_source ? `Source: ${initialDirectEnquiryData.enquiry_source}` : '',
          initialDirectEnquiryData.notes || '',
        ]
          .filter(Boolean)
          .join(' | '),
        direct_enquiry_id: initialDirectEnquiryData.id ? String(initialDirectEnquiryData.id) : '',
      }));

      showToast(`Pre-filled details from direct enquiry: ${initialDirectEnquiryData.name}`, 'info');
    }
  }, [initialDirectEnquiryData]);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const packRes = await packageService.getPackagesList(packageSearchTerm);
        setPackages(packRes);
      } catch (err) {
        console.error("Failed to fetch packages", err);
      }
    };
    const timer = setTimeout(fetchPackages, 300);
    return () => clearTimeout(timer);
  }, [packageSearchTerm]);

  const handleOfferSuccess = (newOffer: Offer) => {
    setOffers(prev => [...prev, newOffer]);
    setFormData(prev => ({ ...prev, offer_id: newOffer.id.toString() }));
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

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [documentFiles, setDocumentFiles] = useState<{ file: File; name: string }[]>([]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);
  const [siblings, setSiblings] = useState<any[]>([]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'select-multiple') {
      const selectedOptions = Array.from((e.target as HTMLSelectElement).selectedOptions, option => option.value);
      setFormData(prev => ({ ...prev, [name]: selectedOptions }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setPhotoFile(e.target.files[0]);
    }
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

  // Fee Calculations
  const selectedPackage = packages.find(p => p.id.toString() === formData.package_id);
  const selectedOffer = offers.find(o => o.id.toString() === formData.offer_id);
  
  const baseAmount = selectedPackage ? selectedPackage.final_amount : 0;
  const manualDiscount = Number(formData.manual_discount) || 0;
  let offerDiscount = 0;
  
  if (selectedOffer) {
    if (selectedOffer.is_merit_based && formData.merit_mark) {
      const mark = parseFloat(formData.merit_mark);
      if (Array.isArray(selectedOffer.merit_brackets)) {
        for (const bracket of selectedOffer.merit_brackets) {
          if (mark >= Number(bracket.from_mark) && mark <= Number(bracket.to_mark)) {
            offerDiscount = baseAmount * (Number(bracket.percentage) / 100);
            break;
          }
        }
      }
    } else if (!selectedOffer.is_merit_based) {
      offerDiscount = baseAmount * (Number(selectedOffer.discount_percentage || 0) / 100);
    }
  }
  const totalDiscount = manualDiscount + offerDiscount;
  const netPayable = baseAmount - totalDiscount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const payload = new FormData();
      
      // Append standard fields (exclude our custom UI fields for enrollment)
      Object.entries(formData).forEach(([key, value]) => {
        if (key === 'batch_ids') {
          payload.append('batch_ids', JSON.stringify(formData.batch_ids));
        } else if (value !== undefined && value !== null && value !== '' && key !== 'enrollment_no_staff') {
          payload.append(key, value as string);
        }
      });

      if (formData.enrollment_no_staff) {
        payload.append('enrollment_no', getEnrollmentPrefix() + formData.enrollment_no_staff);
      }

      if (photoFile) {
        payload.append('photo', photoFile);
      }

      if (siblings.length > 0) {
        payload.append('siblings', JSON.stringify(siblings));
      }

      documentFiles.forEach((doc, i) => {
        payload.append('documents[]', doc.file);
        payload.append(`document_names[${i}]`, doc.name);
      });

      const normalizeTen = (v: string) => v.replace(/\D/g, '').slice(-10);
      const rawParentPhone = formData.father_mobile.trim() || formData.guardian_mobile.trim();
      const hasDistinctParent =
        rawParentPhone !== '' &&
        normalizeTen(rawParentPhone) !== '' &&
        normalizeTen(rawParentPhone) !== normalizeTen(formData.mobile);

      payload.append('send_whatsapp', sendWhatsApp ? '1' : '0');
      payload.append(
        'send_whatsapp_parent',
        sendWhatsApp && hasDistinctParent && sendWhatsAppParent ? '1' : '0'
      );

      const res = await studentService.createStudent(payload);
      const fullName = `${formData.first_name.trim()} ${formData.last_name.trim()}`.trim() || 'Student';
      const waStatus = res?.whatsapp?.status;
      const parentSent = res?.whatsapp?.parent_result?.status === 'sent';

      if (waStatus === 'sent') {
        notify(
          parentSent
            ? `Admission saved for ${fullName}! WhatsApp confirmation sent to Student + Parent.`
            : `Admission saved for ${fullName}! WhatsApp confirmation sent.`,
          'success'
        );
      } else if (waStatus === 'failed') {
        notify(
          `Admission saved for ${fullName}, but WhatsApp failed: ${res.whatsapp?.error || 'Gateway error'}`,
          'info'
        );
      } else if (waStatus === 'skipped' && sendWhatsApp) {
        notify(
          `Admission saved for ${fullName}, but WhatsApp was skipped: ${res.whatsapp?.error || 'Check WhatsApp Settings'}`,
          'info'
        );
      } else {
        notify(`Admission saved for ${fullName}!`, 'success');
      }

      onBack(); // Return to list on success
    } catch (err: any) {
      setError(err.message || 'Failed to create student');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '40px', maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <button className="btn-secondary" onClick={onBack} style={{ padding: '8px' }}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="conference-call" size={28} />
            </span>
            <span>
              {initialLeadData
                ? 'Convert School Lead to Admission'
                : initialDirectEnquiryData
                ? 'Convert Direct Enquiry to Admission'
                : 'Add New Student'}
            </span>
          </h2>
          <p className="page-subtitle">
            {initialLeadData || initialDirectEnquiryData
              ? 'Review pre-filled candidate details and assign package / batch to finalize admission.'
              : 'Register a new student and enroll them in a batch.'}
          </p>
        </div>
      </div>

      {initialLeadData && (
        <div style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(56, 189, 248, 0.15))', border: '1px solid rgba(52, 211, 153, 0.3)', borderRadius: '12px', padding: '14px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#34d399', display: 'block' }}>
              🎓 Converting School Lead to Regular Admission
            </span>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Candidate: <strong>{initialLeadData.name}</strong> • School: <strong>{initialLeadData.school_name || 'N/A'}</strong> (All student & sibling information has been automatically loaded).
            </span>
          </div>
          <span style={{ fontSize: '12px', background: 'rgba(52, 211, 153, 0.2)', color: '#34d399', padding: '4px 10px', borderRadius: '12px', fontWeight: 600 }}>
            Lead #{initialLeadData.id}
          </span>
        </div>
      )}

      {initialDirectEnquiryData && (
        <div style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(56, 189, 248, 0.15))', border: '1px solid rgba(52, 211, 153, 0.3)', borderRadius: '12px', padding: '14px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#34d399', display: 'block' }}>
              🎓 Converting Direct Enquiry to Regular Admission
            </span>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Visitor: <strong>{initialDirectEnquiryData.name}</strong> • Interested: <strong>{initialDirectEnquiryData.interested_course || 'N/A'}</strong> • Mobile: <strong>{initialDirectEnquiryData.mobile}</strong>
            </span>
          </div>
          <span style={{ fontSize: '12px', background: 'rgba(52, 211, 153, 0.2)', color: '#34d399', padding: '4px 10px', borderRadius: '12px', fontWeight: 600 }}>
            {initialDirectEnquiryData.enquiry_code}
          </span>
        </div>
      )}

      {error && (
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '12px 16px', borderRadius: '8px', marginBottom: '24px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
          {error}
        </div>
      )}

      {toastMessage && (
        <div className="toast-notification fade-in" style={{ position: 'fixed', bottom: '20px', right: '20px', background: toastType === 'success' ? 'var(--success)' : 'var(--primary)', color: '#fff', padding: '12px 24px', borderRadius: '8px', zIndex: 1000 }}>
          {toastMessage}
        </div>
      )}

      <form ref={formRef} onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Personal Details Card */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', color: 'var(--primary)' }}>
              <User size={20} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Personal Details</h3>
            </div>
            
            <div className="responsive-grid-2">
              <div className="form-group">
                <label>First Name <span className="required-star">*</span></label>
                <input ref={firstNameInputRef} type="text" className="glass-input" name="first_name" required value={formData.first_name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Last Name <span className="required-star">*</span></label>
                <input type="text" className="glass-input" name="last_name" required value={formData.last_name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select className="glass-input" name="gender" value={formData.gender} onChange={handleChange}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Religion</label>
                <input type="text" className="glass-input" name="religion" value={formData.religion} onChange={handleChange} placeholder="e.g. Hindu" />
              </div>
              <div className="form-group">
                <label>Community</label>
                <input type="text" className="glass-input" name="community" value={formData.community} onChange={handleChange} placeholder="e.g. BC" />
              </div>
              <div className="form-group">
                <label>Aadhar Card No</label>
                <input type="text" className="glass-input" name="aadhar_card_no" value={formData.aadhar_card_no} onChange={handleChange} placeholder="XXXX XXXX XXXX" />
              </div>
              <div className="form-group">
                <label>Account Status</label>
                <select className="glass-input" name="status" value={formData.status} onChange={handleChange} style={{ borderColor: formData.status === 'Completed' ? 'var(--accent-purple)' : formData.status === 'Transfer' ? 'var(--accent-orange)' : formData.status === 'Dropout' ? 'var(--accent-pink)' : 'var(--success)', color: formData.status === 'Completed' ? 'var(--accent-purple)' : formData.status === 'Transfer' ? 'var(--accent-orange)' : formData.status === 'Dropout' ? 'var(--accent-pink)' : 'var(--success)', fontWeight: 'bold' }}>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Dropout">Dropout</option>
                </select>
              </div>
              {(formData.status === 'Transfer' || formData.status === 'Dropout') && (
                <div className="form-group responsive-grid-2" style={{ gridColumn: '1 / -1', background: 'rgba(239, 68, 68, 0.05)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                  <div className="form-group" style={{ margin: 0, gridColumn: formData.status === 'Dropout' ? '1 / -1' : 'auto' }}>
                    <label>Reason for {formData.status === 'Transfer' ? 'Transfer' : 'Dropout'}</label>
                    <input type="text" className="glass-input" name="status_reason" value={formData.status_reason} onChange={handleChange} placeholder="e.g. Relocating to another city" />
                  </div>
                  {formData.status === 'Transfer' && (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label>Transfer To (Institute / Location)</label>
                      <input type="text" className="glass-input" name="transfer_to" value={formData.transfer_to} onChange={handleChange} placeholder="e.g. ABC College, Chennai" />
                    </div>
                  )}
                </div>
              )}
              <div className="form-group">
                <label>Date of Birth <span style={{color: 'red'}}>*</span></label>
                <input type="date" className="glass-input" name="dob" required value={formData.dob} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Mobile Number <span style={{color: 'red'}}>*</span></label>
                <input type="text" className="glass-input" name="mobile" required value={formData.mobile} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" className="glass-input" name="email" value={formData.email} onChange={handleChange} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Student Photo</label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    flexWrap: 'wrap',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'var(--bg-main)',
                    border: '1px dashed var(--border-glass)',
                  }}
                >
                  <div
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '2px solid var(--border-glass)',
                      background: 'var(--bg-card)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {photoPreviewUrl ? (
                      <img src={photoPreviewUrl} alt="Student preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <User size={26} color="var(--text-muted)" />
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minWidth: '180px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <label className="glass-btn" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                        <Upload size={15} /> {photoFile ? 'Change Photo' : 'Upload Photo'}
                        <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
                      </label>
                      <button
                        type="button"
                        className="glass-btn"
                        onClick={() => setIsPhotoModalOpen(true)}
                      >
                        <Camera size={15} /> Capture via Webcam
                      </button>
                      {photoFile && (
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => setPhotoFile(null)}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      )}
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {photoFile ? photoFile.name : 'Optional portrait photo (JPG / PNG / WebP)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Education & Category */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', color: 'var(--primary)' }}>
              <BookOpen size={20} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Category & Education</h3>
            </div>
            
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label>Student Category</label>
              <select className="glass-input" name="category" value={formData.category} onChange={handleChange}>
                <option value="School">School Student</option>
                <option value="College">College Student</option>
                <option value="Employee">Employee / Working</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="responsive-grid-2">
              {(formData.category === 'School' || formData.category === 'College') && (
                <>
                  <div className="form-group">
                    <label>{formData.category} Name</label>
                    <input type="text" className="glass-input" name="school_college_name" value={formData.school_college_name} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label>{formData.category === 'School' ? 'Standard / Grade' : 'Department / Year'}</label>
                    <input type="text" className="glass-input" name="standard" value={formData.standard} onChange={handleChange} />
                  </div>
                </>
              )}

              {formData.category === 'Employee' && (
                <>
                  <div className="form-group">
                    <label>Company Name</label>
                    <input type="text" className="glass-input" name="company_name" value={formData.company_name} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label>Manager Name</label>
                    <input type="text" className="glass-input" name="manager_name" value={formData.manager_name} onChange={handleChange} />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Academic / Enrollment Selection */}
          <div className="glass-panel" style={{ padding: '24px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', color: 'var(--primary)' }}>
              <FileText size={20} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Enrollment Configuration</h3>
            </div>
            
            <div className="responsive-grid-2" style={{ marginBottom: '16px' }}>
              <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ margin: 0 }}>Select Package / Course</label>
                    {onAddPackageTrigger && (
                      <button 
                        type="button"
                        onClick={onAddPackageTrigger}
                        style={{ 
                          background: 'none', 
                          border: 'none', 
                          color: 'var(--primary)', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '4px',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        <Plus size={14} /> Add Package
                      </button>
                    )}
                  </div>
                <SearchableSelect
                  name="package_id"
                  value={formData.package_id}
                  onChange={(val) => setFormData(prev => ({...prev, package_id: val}))}
                  placeholder="-- None (Lead only) --"
                  options={[
                    { value: '', label: '-- None (Lead only) --' },
                    ...packages.map(p => ({ value: p.id.toString(), label: p.package_name }))
                  ]}
                  isAsync={true}
                  onSearchChange={setPackageSearchTerm}
                />
              </div>

              <div className="form-group">
                <label>Assign to Batch(es) (Optional)</label>
                <span style={{fontSize:'10px', color:'var(--text-muted)', marginLeft:'8px'}}>Hold Ctrl/Cmd to select multiple</span>
                <select className="glass-input" name="batch_ids" multiple value={formData.batch_ids} onChange={handleChange} style={{height: '100px'}}>
                  {batches
                    .filter(b => {
                      if (!formData.package_id) return true;
                      const selectedPackage = packages.find(p => p.id.toString() === formData.package_id);
                      if (!selectedPackage) return true;
                      const packageCourseIds = selectedPackage.courses?.map((c:any) => c.id.toString()) || [];
                      return packageCourseIds.includes(b.course_id?.toString());
                    })
                    .map(b => (
                    <option key={b.id} value={b.id.toString()}>{b.batch_name} ({b.start_time} - {b.end_time})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="responsive-grid-3">
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ margin: 0 }}>Select Offer</label>
                  <button type="button" onClick={() => setIsOfferModalOpen(true)} style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                    <Plus size={12} /> Add New Offer
                  </button>
                </div>
                <select className="glass-input" name="offer_id" value={formData.offer_id} onChange={handleChange}>
                  <option value="">-- No Offer --</option>
                  {offers.map(o => (
                    <option key={o.id} value={o.id}>{o.offer_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Enrollment No (Staff 4-digits)</label>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ padding: '0 12px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRight: 'none', borderRadius: '8px 0 0 8px', height: '42px', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}>
                    {getEnrollmentPrefix()}
                  </span>
                  <input type="text" className="glass-input" style={{ borderRadius: '0 8px 8px 0' }} name="enrollment_no_staff" value={formData.enrollment_no_staff} onChange={handleChange} placeholder="e.g. 7526" maxLength={4} />
                </div>
              </div>
              <div className="form-group">
                <label>Common Ent No</label>
                <input type="text" className="glass-input" name="common_ent_no" value={formData.common_ent_no} onChange={handleChange} placeholder="e.g. O127F260003" />
              </div>
            </div>
          </div>

          {/* Initial Payment Details (Dynamic) */}
          {formData.package_id && (
            <div className="glass-panel" style={{ padding: '24px', border: '1px solid rgba(16, 185, 129, 0.3)', background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.05) 0%, rgba(0,0,0,0) 100%)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', color: 'var(--success)' }}>
                <DollarSign size={20} />
                <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Initial Payment Details</h3>
              </div>

              {/* Discount Configuration */}
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Manual Discount (₹)</label>
                  <input type="number" className="glass-input" name="manual_discount" value={formData.manual_discount} onChange={handleChange} placeholder="0" min="0" />
                </div>
                {selectedOffer && !selectedOffer.is_merit_based && (
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Discount Offer</label>
                    <div style={{ padding: '10px 16px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)', fontWeight: '600' }}>
                      Auto-applied: {selectedOffer.discount_percentage}% OFF
                    </div>
                  </div>
                )}
                {selectedOffer && selectedOffer.is_merit_based && (
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Student Merit Mark / Score</label>
                    <input type="number" className="glass-input" style={{ borderColor: 'var(--accent-purple)' }} name="merit_mark" value={formData.merit_mark} onChange={handleChange} placeholder="e.g. 85" min="0" max="100" />
                    <span style={{ fontSize: '11px', color: 'var(--accent-purple)', marginTop: '4px', display: 'block' }}>Discount will calculate automatically based on brackets.</span>
                  </div>
                )}
              </div>

              {/* Mini Receipt Ledger */}
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px', paddingBottom: '20px', borderBottom: '1px dashed var(--border-glass)' }}>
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
                    <option value="UPI">UPI / QR</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Debit/Credit Card</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Reference No. (Optional)</label>
                  <input type="text" className="glass-input" name="reference_no" value={formData.reference_no} onChange={handleChange} placeholder="Transaction ID" />
                </div>
              </div>

              {/* Reverse GST Breakdown */}
              {Number(formData.initial_payment_amount) > 0 && (() => {
                const { baseFee, cgst, sgst } = calculateCustomGST(formData.initial_payment_amount);
                return (
                  <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px dashed rgba(16, 185, 129, 0.3)', borderRadius: '8px' }}>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', fontWeight: '600' }}>TAX BREAKDOWN (Reverse calculated from ₹{formData.initial_payment_amount})</div>
                    <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Base Fee</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{baseFee.toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>CGST (9%)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-secondary)' }}>₹{cgst.toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>SGST (9%)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-secondary)' }}>₹{sgst.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Parents & Address */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', color: 'var(--primary)' }}>
              <Users size={20} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Parents & Guardian Details</h3>
            </div>
            
            <div className="responsive-grid-2">
              <div className="form-group">
                <label>Father's Name</label>
                <input type="text" className="glass-input" name="father_name" value={formData.father_name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Father's Mobile</label>
                <input type="text" className="glass-input" name="father_mobile" value={formData.father_mobile} onChange={handleChange} />
              </div>
              
              <div className="form-group">
                <label>Guardian Name</label>
                <input type="text" className="glass-input" name="guardian_name" value={formData.guardian_name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Guardian / Father Occupation</label>
                <input type="text" className="glass-input" name="guardian_occupation" value={formData.guardian_occupation} onChange={handleChange} />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '24px 0 20px 0', color: 'var(--primary)' }}>
              <MapPin size={20} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Addresses</h3>
            </div>
            <div className="responsive-grid-2">
              <div className="form-group">
                <label>Temporary Address</label>
                <textarea className="glass-input" name="temp_address" rows={3} value={formData.temp_address} onChange={handleChange}></textarea>
              </div>
              <div className="form-group">
                <label>Permanent Address</label>
                <textarea className="glass-input" name="perm_address" rows={3} value={formData.perm_address} onChange={handleChange}></textarea>
              </div>
            </div>
          </div>

          {/* Document Uploads */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
                <Upload size={20} />
                <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Documents & Certificates</h3>
              </div>
              
              <label className="btn-secondary" style={{ cursor: 'pointer', padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={16} /> Add Documents
                <input type="file" multiple style={{ display: 'none' }} onChange={addDocument} />
              </label>
            </div>
            
            {documentFiles.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', fontStyle: 'italic' }}>No documents uploaded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {documentFiles.map((doc, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'center', background: 'var(--bg-main)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <div className="form-group" style={{ margin: 0, flex: 1 }}>
                      <input type="text" className="glass-input" value={doc.name} onChange={(e) => updateDocumentName(idx, e.target.value)} placeholder="Document Name (e.g. Aadhaar Card)" />
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '13px', width: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {doc.file.name}
                    </div>
                    <button type="button" onClick={() => removeDocument(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '8px' }}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Siblings */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
                <Users size={20} />
                <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Siblings Details</h3>
              </div>
              <button type="button" className="btn-secondary" onClick={addSibling} style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={16} /> Add Sibling
              </button>
            </div>
            
            {siblings.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', fontStyle: 'italic' }}>No sibling records added.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {siblings.map((sib, idx) => (
                  <div key={idx} style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>Sibling #{idx + 1}</h4>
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

          {/* Automated WhatsApp Admission Confirmation Card */}
          {(() => {
            const normalizeTen = (v: string) => v.replace(/\D/g, '').slice(-10);
            const rawParentPhone = formData.father_mobile.trim() || formData.guardian_mobile.trim();
            const hasDistinctParent =
              rawParentPhone !== '' &&
              normalizeTen(rawParentPhone) !== '' &&
              normalizeTen(rawParentPhone) !== normalizeTen(formData.mobile);

            const fullName = `${formData.first_name.trim()} ${formData.last_name.trim()}`.trim() || 'Student Name';
            const pkgName = (selectedPackage?.package_name || '').trim();
            const selectedBatchNames = batches
              .filter(b => formData.batch_ids.includes(b.id?.toString()))
              .map(b => b.batch_name)
              .filter(Boolean)
              .slice(0, 2)
              .join(', ');
            const enrollPreview = formData.enrollment_no_staff.trim()
              ? `${getEnrollmentPrefix()}${formData.enrollment_no_staff.trim()}`
              : 'Auto Enroll / Code';
            const todayFormatted = new Date().toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            const previewBody =
              pkgName && selectedBatchNames
                ? `Welcome to CSC Computer Software College. Your admission for ${pkgName} in ${selectedBatchNames} is confirmed. Wishing you a successful learning journey.`
                : pkgName
                ? `Welcome to CSC Computer Software College. Your admission for ${pkgName} is confirmed. Wishing you a successful learning journey.`
                : 'Welcome to CSC Computer Software College. Your admission is confirmed. Wishing you a successful learning journey with us.';

            const previewRef = selectedBatchNames
              ? `Enroll No ${enrollPreview}, ${selectedBatchNames}, ${todayFormatted}`
              : `Enroll No ${enrollPreview}, ${todayFormatted}`;

            return (
              <div
                className="glass-panel"
                style={{
                  padding: '20px 24px',
                  background: sendWhatsApp && waGlobalEnabled ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-card)',
                  border: sendWhatsApp && waGlobalEnabled ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-glass)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 260px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        background: sendWhatsApp && waGlobalEnabled ? 'rgba(16, 185, 129, 0.16)' : 'var(--bg-main)',
                        color: sendWhatsApp && waGlobalEnabled ? '#10b981' : 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <App3DIcon name="whatsapp" size={22} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Send Admission Confirmation WhatsApp
                        </span>
                        {!waGlobalEnabled && (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              background: 'var(--warning-badge-bg)',
                              border: '1px solid var(--warning-badge-border)',
                              color: 'var(--warning)',
                            }}
                          >
                            Global WhatsApp is OFF in Settings
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '3px', overflowWrap: 'anywhere' }}>
                        {!waGlobalEnabled
                          ? 'Enable WhatsApp Integration in Settings to send automated admission alerts.'
                          : sendWhatsApp
                          ? `Auto-sends via ${waSenderNumber} to ${formData.mobile.trim() || rawParentPhone || 'entered mobile'} using csc_utility_update.`
                          : 'Admission confirmation WhatsApp will NOT be sent for this student.'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!waGlobalEnabled}
                    onClick={() => waGlobalEnabled && setSendWhatsApp(v => !v)}
                    aria-label="Toggle Send Admission Confirmation WhatsApp"
                    style={{
                      width: '54px',
                      height: '28px',
                      borderRadius: '14px',
                      border: 'none',
                      background: !waGlobalEnabled
                        ? 'var(--border-glass)'
                        : sendWhatsApp
                        ? '#10b981'
                        : 'var(--border-glass-hover)',
                      position: 'relative',
                      cursor: waGlobalEnabled ? 'pointer' : 'not-allowed',
                      opacity: waGlobalEnabled ? 1 : 0.5,
                      transition: 'background 0.2s ease',
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: '#ffffff',
                        position: 'absolute',
                        top: '4px',
                        left: sendWhatsApp && waGlobalEnabled ? '30px' : '4px',
                        transition: 'left 0.2s ease',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                      }}
                    />
                  </button>
                </div>

                {waGlobalEnabled && sendWhatsApp && hasDistinctParent && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      paddingTop: '6px',
                      borderTop: '1px dashed rgba(16, 185, 129, 0.25)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={sendWhatsAppParent}
                      onChange={e => setSendWhatsAppParent(e.target.checked)}
                      style={{ accentColor: '#10b981', width: '15px', height: '15px', cursor: 'pointer' }}
                    />
                    <span>
                      Also send copy to Father / Guardian WhatsApp ({rawParentPhone})
                    </span>
                  </label>
                )}

                {waGlobalEnabled && sendWhatsApp && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-glass)',
                      fontSize: '12px',
                      lineHeight: 1.5,
                      color: 'var(--text-secondary)',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        color: '#10b981',
                        marginBottom: '4px',
                      }}
                    >
                      Live WhatsApp Message Preview (csc_utility_update)
                    </div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                      Dear {fullName}, &bull; Admission Confirmation
                    </div>
                    <div style={{ marginTop: '3px' }}>{previewBody}</div>
                    <div style={{ marginTop: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
                      {previewRef}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="sticky-page-action-bar">
            <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Fields marked with <span className="required-star">*</span> are required
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button type="button" onClick={onBack} className="btn-secondary" disabled={isSubmitting}>
                <span>Cancel</span>
              </button>
              <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ padding: '11px 26px', fontSize: '15px' }}>
                <Save size={18} />
                <span>{isSubmitting ? 'Saving Student...' : 'Save Student Record'}</span>
                <kbd className="kbd-hint">Ctrl ↵</kbd>
              </button>
            </div>
          </div>

        </div>
      </form>

      <StudentPhotoModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        onSelectFile={(file) => setPhotoFile(file)}
        triggerToast={(msg, type) => triggerToast?.(msg, type === 'warning' ? 'info' : type)}
      />

      <OfferModal 
        show={isOfferModalOpen}
        editingOffer={null}
        onClose={() => setIsOfferModalOpen(false)}
        onSuccess={handleOfferSuccess}
        triggerToast={showToast}
      />
    </div>
  );
};

export default StudentAddEditPage;
