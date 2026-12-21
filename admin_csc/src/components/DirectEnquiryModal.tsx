import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, Plus, User, BookOpen, MapPin, MessageSquare, MessageCircle } from 'lucide-react';
import { createDirectEnquiry, updateDirectEnquiry } from '../services/directEnquiryService';
import { getWhatsAppDefaults } from '../services/whatsappService';
import type { DirectEnquiry, DirectEnquiryStatus, PackageItem } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

interface DirectEnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string, type?: 'success' | 'info' | 'error') => void;
  editingEnquiry?: DirectEnquiry | null;
  packages?: PackageItem[];
  triggerToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const CATEGORIES = ['School', 'College', 'Employee', 'Job Seeker', 'Other'];
const ENQUIRY_SOURCES = ['Walk-in', 'Phone Call', 'WhatsApp', 'Referral', 'Social Media', 'Website', 'Other'];
const TIMINGS = ['Morning', 'Afternoon', 'Evening', 'Weekend', 'Flexible'];
const STATUSES: DirectEnquiryStatus[] = ['New', 'Follow_up', 'Interested', 'Admitted', 'Dropped'];

const DirectEnquiryModal: React.FC<DirectEnquiryModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  editingEnquiry,
  packages = [],
  triggerToast,
}) => {
  const [name, setName] = useState('');
  const [enquiryDate, setEnquiryDate] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [mobile, setMobile] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [email, setEmail] = useState('');
  const [fatherGuardianName, setFatherGuardianName] = useState('');
  const [fatherGuardianMobile, setFatherGuardianMobile] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [areaCity, setAreaCity] = useState('');
  const [category, setCategory] = useState('School');
  const [qualificationInstitution, setQualificationInstitution] = useState('');
  const [standardCourse, setStandardCourse] = useState('');
  const [interestedCourse, setInterestedCourse] = useState('');
  const [interestedPackageId, setInterestedPackageId] = useState<string>('');
  const [preferredTiming, setPreferredTiming] = useState('');
  const [enquirySource, setEnquirySource] = useState('Walk-in');
  const [referredBy, setReferredBy] = useState('');
  const [handledBy, setHandledBy] = useState('');
  const [leadStatus, setLeadStatus] = useState<DirectEnquiryStatus>('New');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  useEscapeKey(isOpen, onClose);
  useFormHotkeys({
    isOpen,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSaving,
  });

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, editingEnquiry]);

  // Per-entry WhatsApp Auto-Send state (create mode only)
  const [waGlobalEnabled, setWaGlobalEnabled] = useState(true);
  const [waSenderNumber, setWaSenderNumber] = useState('+91 75984 61840');
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  const [sendWhatsAppParent, setSendWhatsAppParent] = useState(false);

  useEffect(() => {
    if (!isOpen || editingEnquiry) return;
    getWhatsAppDefaults()
      .then(res => {
        if (res.success) {
          setWaGlobalEnabled(res.whatsapp_enabled);
          setWaSenderNumber(res.whatsapp_sender_number || '+91 75984 61840');
          setSendWhatsApp(Boolean(res.whatsapp_enabled && res.whatsapp_auto_direct_enquiry));
        }
      })
      .catch(() => {
        setWaGlobalEnabled(true);
        setSendWhatsApp(true);
      });
  }, [isOpen, editingEnquiry]);

  const resetCreateForm = () => {
    setName('');
    setEnquiryDate(new Date().toISOString().split('T')[0]);
    setDob('');
    setGender('Male');
    setMobile('');
    setAlternateMobile('');
    setEmail('');
    setFatherGuardianName('');
    setFatherGuardianMobile('');
    setAddress('');
    setPincode('');
    setAreaCity('');
    setCategory('School');
    setQualificationInstitution('');
    setStandardCourse('');
    setInterestedCourse('');
    setInterestedPackageId('');
    setPreferredTiming('');
    setEnquirySource('Walk-in');
    setReferredBy('');
    setSendWhatsAppParent(false);
    setHandledBy('');
    setLeadStatus('New');
    setNextFollowUpDate('');
    setNotes('');
  };

  useEffect(() => {
    if (!isOpen) return;
    if (editingEnquiry) {
      setName(editingEnquiry.name || '');
      setEnquiryDate(editingEnquiry.enquiry_date ? String(editingEnquiry.enquiry_date).slice(0, 10) : '');
      setDob(editingEnquiry.dob ? String(editingEnquiry.dob).slice(0, 10) : '');
      setGender(editingEnquiry.gender || 'Male');
      setMobile(editingEnquiry.mobile || '');
      setAlternateMobile(editingEnquiry.alternate_mobile || '');
      setEmail(editingEnquiry.email || '');
      setFatherGuardianName(editingEnquiry.father_guardian_name || '');
      setFatherGuardianMobile(editingEnquiry.father_guardian_mobile || '');
      setAddress(editingEnquiry.address || '');
      setPincode(editingEnquiry.pincode || '');
      setAreaCity(editingEnquiry.area_city || '');
      setCategory(editingEnquiry.category || 'School');
      setQualificationInstitution(editingEnquiry.qualification_institution || '');
      setStandardCourse(editingEnquiry.standard_course || '');
      setInterestedCourse(editingEnquiry.interested_course || '');
      setInterestedPackageId(editingEnquiry.interested_package_id ? String(editingEnquiry.interested_package_id) : '');
      setPreferredTiming(editingEnquiry.preferred_timing || '');
      setEnquirySource(editingEnquiry.enquiry_source || 'Walk-in');
      setReferredBy(editingEnquiry.referred_by || '');
      setHandledBy(editingEnquiry.handled_by || '');
      setLeadStatus(editingEnquiry.lead_status || 'New');
      setNextFollowUpDate(
        editingEnquiry.next_follow_up_date ? String(editingEnquiry.next_follow_up_date).slice(0, 10) : ''
      );
      setNotes(editingEnquiry.notes || '');
    } else {
      resetCreateForm();
    }
  }, [editingEnquiry, isOpen]);

  if (!isOpen) return null;

  const submitEnquiry = async (addAnother = false) => {
    if (!name.trim()) {
      triggerToast('Visitor / Student Name is required.', 'error');
      nameInputRef.current?.focus();
      return;
    }
    if (!mobile.trim()) {
      triggerToast('Primary Mobile Number is required.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const payload: Partial<DirectEnquiry> = {
        enquiry_date: enquiryDate || null,
        name: name.trim(),
        dob: dob || null,
        gender: gender || 'Male',
        mobile: mobile.trim(),
        alternate_mobile: alternateMobile.trim() || null,
        email: email.trim() || null,
        father_guardian_name: fatherGuardianName.trim() || null,
        father_guardian_mobile: fatherGuardianMobile.trim() || null,
        address: address.trim() || null,
        pincode: pincode.trim() || null,
        area_city: areaCity.trim() || null,
        category,
        qualification_institution: qualificationInstitution.trim() || null,
        standard_course: standardCourse.trim() || null,
        interested_course: interestedCourse.trim() || null,
        interested_package_id: interestedPackageId ? Number(interestedPackageId) : null,
        preferred_timing: preferredTiming || null,
        enquiry_source: enquirySource,
        referred_by: referredBy.trim() || null,
        handled_by: handledBy.trim() || null,
        lead_status: leadStatus,
        next_follow_up_date: nextFollowUpDate || null,
        notes: notes.trim() || null,
      };

      if (editingEnquiry) {
        await updateDirectEnquiry(editingEnquiry.id, payload);
        onSuccess('Direct enquiry updated successfully!', 'success');
        onClose();
      } else {
        const normalizeTen = (v: string) => v.replace(/\D/g, '').slice(-10);
        const hasDistinctParent =
          fatherGuardianMobile.trim() !== '' &&
          normalizeTen(fatherGuardianMobile) !== '' &&
          normalizeTen(fatherGuardianMobile) !== normalizeTen(mobile);

        const res = await createDirectEnquiry({
          ...payload,
          send_whatsapp: sendWhatsApp,
          send_whatsapp_parent: sendWhatsApp && hasDistinctParent ? sendWhatsAppParent : false,
        });
        const code = res.enquiry?.enquiry_code || 'Direct Enquiry';
        const waStatus = res.whatsapp?.status;
        const parentSent = res.whatsapp?.parent_result?.status === 'sent';
        if (waStatus === 'sent') {
          onSuccess(
            parentSent
              ? `Enquiry ${code} created & WhatsApp sent to Student + Parent!`
              : `Enquiry ${code} created & WhatsApp message sent!`,
            'success'
          );
        } else if (waStatus === 'failed') {
          onSuccess(
            `Enquiry ${code} created, but WhatsApp failed: ${res.whatsapp?.error || 'Gateway error'}`,
            'info'
          );
        } else if (waStatus === 'skipped' && sendWhatsApp) {
          onSuccess(
            `Enquiry ${code} created, but WhatsApp was skipped: ${res.whatsapp?.error || 'Check WhatsApp Settings'}`,
            'info'
          );
        } else {
          onSuccess(`Enquiry ${code} created successfully.`, 'success');
        }

        if (addAnother) {
          resetCreateForm();
          window.setTimeout(() => {
            nameInputRef.current?.focus();
          }, 40);
        } else {
          onClose();
        }
      }
    } catch (err: any) {
      triggerToast(err.message || 'Failed to save direct enquiry.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitEnquiry(false);
  };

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
      <div className="modern-modal-shell" style={{ maxWidth: '880px' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <User size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {editingEnquiry ? `Edit Enquiry (${editingEnquiry.enquiry_code})` : 'New Direct Enquiry'}
              </h2>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                Log walk-in, phone, WhatsApp, or referral enquiries for counselor follow-up.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button"
            aria-label="Close direct enquiry modal"
          >
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modern-modal-body">
            {/* SECTION 1: Visitor & Contact */}
            <div className="form-section-card">
              <h4 className="form-section-title">
                <span className="form-section-num">1</span>
                <User size={15} style={{ color: 'var(--primary)' }} />
                <span>Visitor &amp; Contact</span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Full Name <span className="required-star">*</span></label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter visitor full name"
                    className="glass-input"
                    required
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Primary Mobile <span className="required-star">*</span></label>
                  <input
                    type="text"
                    value={mobile}
                    onChange={e => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="glass-input"
                    required
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Alternate / WhatsApp No.</label>
                  <input
                    type="text"
                    value={alternateMobile}
                    onChange={e => setAlternateMobile(e.target.value)}
                    placeholder="Alternate contact"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Gender</label>
                  <select value={gender} onChange={e => setGender(e.target.value)} className="glass-input">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Date of Birth</label>
                  <input type="date" value={dob} onChange={e => setDob(e.target.value)} className="glass-input" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Father / Guardian Name</label>
                  <input
                    type="text"
                    value={fatherGuardianName}
                    onChange={e => setFatherGuardianName(e.target.value)}
                    placeholder="Parent or guardian name"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Father / Guardian Mobile</label>
                  <input
                    type="text"
                    value={fatherGuardianMobile}
                    onChange={e => setFatherGuardianMobile(e.target.value)}
                    placeholder="Guardian phone number"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Area / City</label>
                  <input
                    type="text"
                    value={areaCity}
                    onChange={e => setAreaCity(e.target.value)}
                    placeholder="e.g. Anna Nagar, Velachery"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Pincode</label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={e => setPincode(e.target.value)}
                    placeholder="6-digit pincode"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                  <label className="form-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <MapPin size={12} /> Residential Address
                  </label>
                  <textarea
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Full street address"
                    rows={2}
                    className="glass-input"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 2: Course Interest & Source */}
            <div className="form-section-card">
              <h4 className="form-section-title">
                <span className="form-section-num">2</span>
                <BookOpen size={15} style={{ color: 'var(--primary)' }} />
                <span>Course Interest &amp; Source</span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Visitor Category</label>
                  <select value={category} onChange={e => setCategory(e.target.value)} className="glass-input">
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">School / College / Company</label>
                  <input
                    type="text"
                    value={qualificationInstitution}
                    onChange={e => setQualificationInstitution(e.target.value)}
                    placeholder="Institution or workplace"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Class / Degree / Designation</label>
                  <input
                    type="text"
                    value={standardCourse}
                    onChange={e => setStandardCourse(e.target.value)}
                    placeholder="e.g. 12th, B.Sc CS, Accountant"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Interested Course</label>
                  <input
                    type="text"
                    value={interestedCourse}
                    onChange={e => setInterestedCourse(e.target.value)}
                    placeholder="e.g. PGDCA, Tally, Python, Full Stack"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Matched Package (Optional)</label>
                  <select
                    value={interestedPackageId}
                    onChange={e => {
                      const pid = e.target.value;
                      setInterestedPackageId(pid);
                      if (pid && !interestedCourse) {
                        const matched = packages.find(p => String(p.id) === pid);
                        if (matched) setInterestedCourse(matched.package_name);
                      }
                    }}
                    className="glass-input"
                  >
                    <option value="">-- Select Package (Optional) --</option>
                    {packages.map(pkg => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.package_name} (₹{Number(pkg.final_amount || 0).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Preferred Batch Timing</label>
                  <select value={preferredTiming} onChange={e => setPreferredTiming(e.target.value)} className="glass-input">
                    <option value="">Any Timing</option>
                    {TIMINGS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Enquiry Date</label>
                  <input type="date" value={enquiryDate} onChange={e => setEnquiryDate(e.target.value)} className="glass-input" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Enquiry Source</label>
                  <select value={enquirySource} onChange={e => setEnquirySource(e.target.value)} className="glass-input">
                    {ENQUIRY_SOURCES.map(src => (
                      <option key={src} value={src}>{src}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Referred By</label>
                  <input
                    type="text"
                    value={referredBy}
                    onChange={e => setReferredBy(e.target.value)}
                    placeholder="Student/staff/ad name"
                    className="glass-input"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 3: Follow-up & WhatsApp */}
            <div className="form-section-card" style={{ marginBottom: 0 }}>
              <h4 className="form-section-title">
                <span className="form-section-num">3</span>
                <MessageSquare size={15} style={{ color: 'var(--primary)' }} />
                <span>Follow-up &amp; WhatsApp</span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px', marginBottom: !editingEnquiry ? '14px' : 0 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Handled By (Counselor)</label>
                  <input
                    type="text"
                    value={handledBy}
                    onChange={e => setHandledBy(e.target.value)}
                    placeholder="Staff member name"
                    className="glass-input"
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Pipeline Status</label>
                  <select value={leadStatus} onChange={e => setLeadStatus(e.target.value as DirectEnquiryStatus)} className="glass-input">
                    {STATUSES.map(st => (
                      <option key={st} value={st}>{st.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Next Follow-up Date</label>
                  <input type="date" value={nextFollowUpDate} onChange={e => setNextFollowUpDate(e.target.value)} className="glass-input" />
                </div>
                <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                  <label className="form-label">Counselor Notes / Remarks</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Discussion notes, fee quotes shared, follow-up call outcomes..."
                    rows={2}
                    className="glass-input"
                  />
                </div>
              </div>

              {!editingEnquiry && (() => {
                const normalizeTen = (v: string) => v.replace(/\D/g, '').slice(-10);
                const hasDistinctParent =
                  fatherGuardianMobile.trim() !== '' &&
                  normalizeTen(fatherGuardianMobile) !== '' &&
                  normalizeTen(fatherGuardianMobile) !== normalizeTen(mobile);
                const selectedPkg = packages.find(p => String(p.id) === interestedPackageId);
                const previewCourse = interestedCourse.trim() || selectedPkg?.package_name || '';
                const previewName = name.trim() || 'Student';
                const srcLower = enquirySource.trim().toLowerCase();
                const visitVerb = srcLower === '' || srcLower === 'walk-in' ? 'visiting' : 'contacting';
                const previewBody = previewCourse
                  ? `Thank you for ${visitVerb} CSC Computer Software College. Join our ${previewCourse} course for practical training, flexible batches, and affordable fees.`
                  : `Thank you for ${visitVerb} CSC Computer Software College. Join our career-focused IT courses for practical training, flexible batches, and affordable fees.`;

                return (
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      background: sendWhatsApp && waGlobalEnabled
                        ? 'rgba(16, 185, 129, 0.08)'
                        : 'var(--bg-card)',
                      border: sendWhatsApp && waGlobalEnabled
                        ? '1px solid rgba(16, 185, 129, 0.35)'
                        : '1px solid var(--border-glass)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 260px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: sendWhatsApp && waGlobalEnabled ? 'rgba(16, 185, 129, 0.16)' : 'var(--bg-main)',
                            color: sendWhatsApp && waGlobalEnabled ? '#10b981' : 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <MessageCircle size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              Send Welcome WhatsApp Message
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
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', overflowWrap: 'anywhere' }}>
                            {!waGlobalEnabled
                              ? 'Enable WhatsApp Integration in Settings to send automated template alerts.'
                              : sendWhatsApp
                              ? `Auto-sends via ${waSenderNumber} to ${mobile.trim() || fatherGuardianMobile.trim() || 'entered mobile'} using csc_utility_update.`
                              : 'WhatsApp message will NOT be sent for this entry.'}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!waGlobalEnabled}
                        onClick={() => waGlobalEnabled && setSendWhatsApp(v => !v)}
                        aria-label="Toggle Send Welcome WhatsApp Message"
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
                          paddingTop: '4px',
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
                          Also send copy to Father / Guardian WhatsApp ({fatherGuardianMobile.trim()})
                        </span>
                      </label>
                    )}

                    {waGlobalEnabled && sendWhatsApp && (
                      <div
                        style={{
                          padding: '10px 12px',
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
                          Dear {previewName}, &bull; Course Enquiry
                        </div>
                        <div style={{ marginTop: '3px' }}>{previewBody}</div>
                        <div style={{ marginTop: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
                          Enquiry DEQ-XXXX,{' '}
                          {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="modern-modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSaving}>
              <span>Cancel</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {!editingEnquiry && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => submitEnquiry(true)}
                  className="btn-secondary"
                >
                  <Plus size={16} />
                  <span>Save &amp; Add Another</span>
                </button>
              )}
              <button type="submit" disabled={isSaving} className="btn-primary">
                {isSaving ? <span className="spinner spinner-sm" /> : <Save size={16} />}
                <span>{isSaving ? 'Saving...' : editingEnquiry ? 'Save Changes' : 'Save Enquiry'}</span>
                <kbd className="kbd-hint">Ctrl ↵</kbd>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default DirectEnquiryModal;
