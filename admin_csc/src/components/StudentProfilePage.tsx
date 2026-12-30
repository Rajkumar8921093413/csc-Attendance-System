import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  DollarSign,
  CalendarCheck,
  Phone,
  Mail,
  Pencil,
  Trash2,
  Printer,
  RotateCcw,
  Download,
  Eye,
  X,
  Copy,
  Check,
  Users,
  FileText,
  Sparkles,
  Camera,
  Upload,
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import EmptyState from './EmptyState';
import ConfirmDialog from './ConfirmDialog';
import StudentEditModal from './StudentEditModal';
import StudentPhotoModal from './StudentPhotoModal';
import PaymentModal from './PaymentModal';
import IssueBookModal from './pos/IssueBookModal';
import FeeReceiptPrint from './FeeReceiptPrint';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { studentService } from '../services/studentService';
import { feeService } from '../services/feeService';
import {
  getStudentBookStatus,
  returnBookIssue,
  type StudentBooksResponse,
} from '../services/posService';
import {
  batchPlannerService,
  type StudentCourseProgressItem,
} from '../services/batchPlannerService';
import { buildBirthdayWhatsAppUrl, isBirthdayToday } from '../utils/whatsappDirect';
import { sendBirthdayWhatsApp } from '../services/whatsappService';
import type { InstituteProfile } from '../types';

interface StudentProfilePageProps {
  studentId: string;
  onBack: () => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
  currentUser: any;
  instituteProfile?: InstituteProfile;
  isBirthdayWishedToday?: boolean;
  onRefreshBirthdays?: () => void;
  onLowStockChanged?: () => void;
  onStudentDeleted?: () => void;
}

type ProfileTab = 'personal' | 'academics' | 'fees' | 'attendance';

const StudentProfilePage: React.FC<StudentProfilePageProps> = ({
  studentId,
  onBack,
  triggerToast,
  currentUser,
  instituteProfile,
  isBirthdayWishedToday = false,
  onRefreshBirthdays,
  onLowStockChanged,
  onStudentDeleted,
}) => {
  const [studentData, setStudentData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');
  const [photoErrored, setPhotoErrored] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit, Photo & Delete
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeletingStudent, setIsDeletingStudent] = useState(false);

  // Course-completion proof & documents
  const [docTitle, setDocTitle] = useState('Signed Course Completion Sheet');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const docFileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);
  const [deleteDocTarget, setDeleteDocTarget] = useState<any | null>(null);
  const [isDeletingDoc, setIsDeletingDoc] = useState(false);

  useEscapeKey(Boolean(previewDoc), () => setPreviewDoc(null));

  // Book issuance & checklist
  const [bookChecklist, setBookChecklist] = useState<StudentBooksResponse | null>(null);
  const [booksLoading, setBooksLoading] = useState(false);
  const [courseProgressItems, setCourseProgressItems] = useState<StudentCourseProgressItem[]>([]);
  const [courseProgressLoading, setCourseProgressLoading] = useState(false);
  const [isIssueBookModalOpen, setIsIssueBookModalOpen] = useState(false);
  const [returnBookTarget, setReturnBookTarget] = useState<{
    issueId: number;
    name: string;
  } | null>(null);
  const [isReturningBook, setIsReturningBook] = useState(false);

  // Fees & Receipts
  const [collectingFee, setCollectingFee] = useState<any>(null);
  const [editingPayment, setEditingPayment] = useState<{ fee: any; payment: any } | null>(null);
  const [deletePaymentTarget, setDeletePaymentTarget] = useState<any>(null);
  const [isDeletingPayment, setIsDeletingPayment] = useState(false);
  const [printData, setPrintData] = useState<{ fee: any; payment: any | null } | null>(null);

  // WhatsApp & Birthday
  const [sendingWa, setSendingWa] = useState(false);
  const [sendingBdayApi, setSendingBdayApi] = useState(false);
  const [localBdayWished, setLocalBdayWished] = useState(isBirthdayWishedToday);

  useEffect(() => {
    setLocalBdayWished(isBirthdayWishedToday);
  }, [isBirthdayWishedToday]);

  const storageBase = import.meta.env.VITE_API_BASE || '';

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const canEdit = checkPermission('students', 'edit');
  const canDelete = checkPermission('students', 'delete');
  const canCollectFees = checkPermission('fees', 'add') || checkPermission('fees', 'edit');
  const canManagePos = checkPermission('pos', 'add') || canEdit;

  const fetchBookChecklist = useCallback(async () => {
    try {
      setBooksLoading(true);
      const res = await getStudentBookStatus(studentId);
      setBookChecklist(res);
    } catch {
      // Fall back gracefully to studentData.book_summary if POS checklist fails
    } finally {
      setBooksLoading(false);
    }
  }, [studentId]);

  const fetchStudentDetails = useCallback(async () => {
    try {
      setLoading(true);
      setPhotoErrored(false);
      const data = await studentService.getStudentById(studentId);
      setStudentData(data);
    } catch (error) {
      console.error('Failed to fetch student details', error);
      triggerToast('Failed to load student profile details.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [studentId, triggerToast]);

  const fetchCourseProgress = useCallback(async () => {
    try {
      setCourseProgressLoading(true);
      const res = await batchPlannerService.getStudentCourseProgress(studentId);
      setCourseProgressItems(res.courses || []);
    } catch {
      setCourseProgressItems([]);
    } finally {
      setCourseProgressLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchStudentDetails();
    fetchBookChecklist();
    fetchCourseProgress();
  }, [fetchStudentDetails, fetchBookChecklist, fetchCourseProgress]);

  useEffect(() => {
    return () => {
      document.body.classList.remove('printing-portal-mode');
    };
  }, []);

  const handlePrint = (fee: any, payment: any = null) => {
    setPrintData({ fee, payment });
    document.body.classList.add('printing-portal-mode');

    const cleanup = () => {
      document.body.classList.remove('printing-portal-mode');
      setPrintData(null);
    };

    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(() => {
      window.print();
    }, 180);
  };

  const handleCopy = (label: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 1500);
    });
  };

  const handleSaveProfile = async (id: string, updatedData: any) => {
    await studentService.updateStudent(id, updatedData);
    triggerToast('Student profile updated successfully.', 'success');
    await fetchStudentDetails();
    await fetchBookChecklist();
  };

  const handleDeleteStudent = async () => {
    try {
      setIsDeletingStudent(true);
      await studentService.deleteStudent(studentId);
      triggerToast('Student deleted permanently.', 'success');
      setIsDeleteConfirmOpen(false);
      if (onStudentDeleted) {
        onStudentDeleted();
      } else {
        onBack();
      }
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to delete student.', 'warning');
    } finally {
      setIsDeletingStudent(false);
    }
  };

  const handleConfirmDeletePayment = async () => {
    if (!deletePaymentTarget) return;
    try {
      setIsDeletingPayment(true);
      await feeService.deletePayment(deletePaymentTarget.id);
      triggerToast('Payment installment deleted.', 'success');
      setDeletePaymentTarget(null);
      await fetchStudentDetails();
    } catch {
      triggerToast('Failed to delete payment installment.', 'warning');
    } finally {
      setIsDeletingPayment(false);
    }
  };

  const handleConfirmReturnBook = async () => {
    if (!returnBookTarget) return;
    try {
      setIsReturningBook(true);
      await returnBookIssue(returnBookTarget.issueId, 'Returned from student profile');
      triggerToast(`Returned "${returnBookTarget.name}" back to stock.`, 'success');
      setReturnBookTarget(null);
      await fetchStudentDetails();
      await fetchBookChecklist();
      onLowStockChanged?.();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to return book.', 'warning');
    } finally {
      setIsReturningBook(false);
    }
  };

  const handleUploadDocument = async () => {
    if (!docFile) {
      triggerToast('Please select a PDF or image file to upload.', 'info');
      return;
    }
    const cleanTitle = docTitle.trim() || docFile.name;
    try {
      setUploadingDoc(true);
      await studentService.uploadStudentDocument(studentId, docFile, cleanTitle);
      triggerToast(`Uploaded "${cleanTitle}" successfully.`, 'success');
      setDocFile(null);
      if (docFileInputRef.current) {
        docFileInputRef.current.value = '';
      }
      await fetchStudentDetails();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to upload document.', 'warning');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleConfirmDeleteDocument = async () => {
    if (!deleteDocTarget) return;
    try {
      setIsDeletingDoc(true);
      await studentService.deleteStudentDocument(studentId, deleteDocTarget.id);
      triggerToast(`Deleted "${deleteDocTarget.document_name}".`, 'success');
      setDeleteDocTarget(null);
      await fetchStudentDetails();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to delete document.', 'warning');
    } finally {
      setIsDeletingDoc(false);
    }
  };

  const handleResendAdmissionWhatsApp = async () => {
    if (!studentData || sendingWa) return;
    setSendingWa(true);
    try {
      const res = await studentService.sendAdmissionWhatsApp(studentData.id, true);
      const wa = res.whatsapp;
      if (wa?.status === 'sent') {
        triggerToast(`Admission WhatsApp delivered (${wa.phone})`, 'success');
      } else if (wa?.status === 'skipped') {
        triggerToast(`WhatsApp skipped: ${wa.error || 'Auto setting disabled'}`, 'info');
      } else {
        triggerToast(res.message || 'WhatsApp request processed.', 'info');
      }
      await fetchStudentDetails();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to send Admission WhatsApp message.', 'warning');
    } finally {
      setSendingWa(false);
    }
  };

  const handleSendBirthdayApi = async () => {
    if (!studentData || sendingBdayApi) return;
    setSendingBdayApi(true);
    try {
      const res = await sendBirthdayWhatsApp('student', Number(studentData.id), localBdayWished);
      if (res.whatsapp?.status === 'sent') {
        triggerToast(res.message || 'Birthday WhatsApp sent via API.', 'success');
        setLocalBdayWished(true);
        onRefreshBirthdays?.();
      } else if (res.whatsapp?.status === 'already_sent') {
        triggerToast('Already wished today!', 'info');
        setLocalBdayWished(true);
      } else {
        triggerToast(res.message || 'Birthday wish status updated.', 'info');
      }
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to send Birthday WhatsApp wish.', 'warning');
    } finally {
      setSendingBdayApi(false);
    }
  };

  // Derived financial, book, and attendance KPIs
  const feeAggregates = useMemo(() => {
    const fees: any[] = studentData?.fees || [];
    let totalNet = 0;
    let totalPaid = 0;
    let totalPending = 0;
    for (const f of fees) {
      totalNet += Number(f.net_payable ?? f.total_amount ?? 0);
      totalPaid += Number(f.paid_amount ?? 0);
      totalPending += Number(f.pending_amount ?? 0);
    }
    const pct = totalNet > 0 ? Math.min(100, Math.round((totalPaid / totalNet) * 100)) : 0;
    const isFullPaid = fees.length > 0 && totalPending <= 0;
    return { fees, totalNet, totalPaid, totalPending, pct, isFullPaid };
  }, [studentData]);

  const bookAggregates = useMemo(() => {
    const summary = studentData?.book_summary;
    const requiredBooks = bookChecklist?.required_books ?? summary?.required_books ?? [];
    const extraBooks = bookChecklist?.extra_issued_books ?? [];
    const requiredCount = bookChecklist?.required_count ?? summary?.required_count ?? 0;
    const issuedCount = bookChecklist?.issued_count ?? summary?.issued_count ?? 0;
    const pendingCount = bookChecklist?.pending_count ?? summary?.pending_count ?? 0;
    const bookStatus = bookChecklist?.book_status ?? summary?.book_status ?? studentData?.book_status ?? 'Not Issued';
    const isFullPaid = Boolean(
      bookChecklist?.is_full_fees_paid ?? summary?.is_full_fees_paid ?? feeAggregates.isFullPaid
    );
    const needsAttention = Boolean(
      bookChecklist?.needs_book_attention ??
        summary?.needs_book_attention ??
        (isFullPaid && (bookStatus !== 'Issued' || pendingCount > 0))
    );
    return {
      requiredBooks,
      extraBooks,
      requiredCount,
      issuedCount,
      pendingCount,
      bookStatus,
      isFullPaid,
      needsAttention,
    };
  }, [bookChecklist, studentData, feeAggregates.isFullPaid]);

  const attendanceSummary = useMemo(() => {
    const rows: any[] = studentData?.attendance || [];
    let present = 0;
    let late = 0;
    let absent = 0;
    for (const r of rows) {
      const st = String(r.status || '').toLowerCase();
      if (st === 'present' || st === 'p') present += 1;
      else if (st === 'late' || st === 'l') late += 1;
      else if (st === 'absent' || st === 'a') absent += 1;
    }
    const total = rows.length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { rows, present, late, absent, total, rate };
  }, [studentData]);

  if (loading) {
    return <AppLoader variant="section" label="Loading student executive profile..." minHeight="380px" />;
  }

  if (!studentData) {
    return (
      <div className="page-transition">
        <EmptyState
          icon="conference-call"
          title="Student Record Not Found"
          description="The requested student profile could not be loaded or may have been deleted."
          actionLabel="Back to Directory"
          onAction={onBack}
        />
      </div>
    );
  }

  const fullName = `${studentData.first_name || ''} ${studentData.last_name || ''}`.trim() || 'Student';

  const renderDocumentsCard = () => {
    const documentsList: any[] = studentData.documents || [];
    const quickDocTitles = [
      'Signed Course Completion Sheet',
      'Topic Sign-off Form',
      'Aadhar / ID Proof',
      'Other',
    ];

    return (
      <div className="glass-panel" style={{ padding: '20px', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={16} style={{ color: 'var(--primary)' }} />
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Course Completion Proof &amp; Documents ({documentsList.length})
            </h3>
          </div>
        </div>

        {canEdit && (
          <div
            style={{
              padding: '12px',
              borderRadius: '11px',
              background: 'var(--bg-main)',
              border: '1px solid var(--border-glass)',
              marginBottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {quickDocTitles.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`quick-pill${docTitle === preset ? ' active' : ''}`}
                  onClick={() => setDocTitle(preset === 'Other' ? '' : preset)}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                className="glass-input"
                placeholder="Document title (e.g. Signed Course Completion Sheet)"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                style={{ flex: '1 1 200px', height: '36px', fontSize: '12.5px' }}
              />
              <input
                ref={docFileInputRef}
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="glass-btn"
                onClick={() => docFileInputRef.current?.click()}
              >
                <Upload size={14} />
                <span>{docFile ? docFile.name.slice(0, 18) : 'Choose PDF / Image'}</span>
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleUploadDocument}
                disabled={uploadingDoc || !docFile}
                style={{ height: '36px', padding: '0 14px', fontSize: '12.5px' }}
              >
                {uploadingDoc && <AppLoader variant="button" />}
                <span>{uploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
              </button>
            </div>
          </div>
        )}

        {documentsList.length === 0 ? (
          <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '8px 0' }}>
            No signed completion sheets or student documents uploaded yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {documentsList.map((doc: any) => {
              const fileUrl = `${storageBase}/storage/${doc.file_path}`;
              const isPdf = String(doc.file_path || '').toLowerCase().endsWith('.pdf');
              const dateStr = doc.created_at
                ? new Date(doc.created_at).toLocaleDateString('en-IN')
                : '';

              return (
                <div
                  key={doc.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-glass)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '5px',
                          fontSize: '10px',
                          fontWeight: 800,
                          background: isPdf ? 'var(--danger-badge-bg)' : 'var(--primary-muted)',
                          color: isPdf ? 'var(--danger)' : 'var(--primary)',
                        }}
                      >
                        {isPdf ? 'PDF' : 'IMAGE'}
                      </span>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '13px',
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {doc.document_name}
                      </span>
                    </div>
                    {dateStr && (
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Uploaded {dateStr}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="glass-btn glass-btn-sm"
                      onClick={() => setPreviewDoc({ ...doc, fileUrl, isPdf })}
                      title="Preview document"
                    >
                      <Eye size={13} /> Preview
                    </button>
                    <a
                      href={fileUrl}
                      download={doc.document_name}
                      target="_blank"
                      rel="noreferrer"
                      className="glass-btn glass-btn-sm"
                      title="Download document"
                    >
                      <Download size={13} />
                    </a>
                    {canEdit && (
                      <button
                        type="button"
                        className="btn-danger glass-btn-sm"
                        onClick={() => setDeleteDocTarget(doc)}
                        title="Delete document"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };
  const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
  const initials =
    nameParts.length >= 2
      ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
      : (nameParts[0]?.slice(0, 2) || 'S').toUpperCase();
  const birthdayNow = isBirthdayToday(studentData.dob);
  const bdayPhone = studentData.mobile || studentData.father_mobile || '';
  const bdayWaUrl = birthdayNow ? buildBirthdayWhatsAppUrl(fullName, bdayPhone, instituteProfile?.name) : null;
  const primaryFeeId = feeAggregates.fees[0]?.id ?? null;

  const statusColorMap: Record<string, { color: string; bg: string; border: string }> = {
    Active: { color: 'var(--success)', bg: 'var(--success-badge-bg)', border: 'var(--success-badge-border)' },
    Completed: { color: 'var(--primary)', bg: 'var(--primary-muted)', border: 'var(--primary-glow)' },
    Transfer: { color: 'var(--warning)', bg: 'var(--warning-badge-bg)', border: 'var(--warning-badge-border)' },
    Dropout: { color: 'var(--danger)', bg: 'var(--danger-badge-bg)', border: 'var(--danger-badge-border)' },
  };
  const statusPalette = statusColorMap[studentData.status] || {
    color: 'var(--text-secondary)',
    bg: 'var(--bg-main)',
    border: 'var(--border-glass)',
  };

  return (
    <div className="page-transition">
      {/* 1. TOP HERO HEADER CARD */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 22px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '18px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0, flex: '1 1 320px' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div
              style={{
                width: '76px',
                height: '76px',
                borderRadius: '20px',
                overflow: 'hidden',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
                border: '2px solid var(--border-glass)',
                boxShadow: 'var(--shadow-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--btn-primary-text)',
                fontSize: '24px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
              }}
            >
              {studentData.photo && !photoErrored ? (
                <a
                  href={`${storageBase}/storage/${studentData.photo}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ width: '100%', height: '100%', display: 'block' }}
                  title="View full photo"
                >
                  <img
                    src={`${storageBase}/storage/${studentData.photo}`}
                    alt={fullName}
                    onError={() => setPhotoErrored(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </a>
              ) : (
                <span>{initials}</span>
              )}
            </div>
            {canEdit && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsPhotoModalOpen(true)}
                title="Capture or upload student photo"
                aria-label="Update student photo"
                style={{
                  position: 'absolute',
                  right: '-6px',
                  bottom: '-6px',
                  width: '28px',
                  height: '28px',
                  minHeight: '28px',
                  padding: 0,
                  borderRadius: '9999px',
                  border: '2px solid var(--bg-card)',
                }}
              >
                <Camera size={13} />
              </button>
            )}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: '22px',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                }}
              >
                {fullName}
              </h1>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: statusPalette.color,
                  background: statusPalette.bg,
                  border: `1px solid ${statusPalette.border}`,
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusPalette.color }} />
                {studentData.status || 'Active'}
              </span>

              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--primary)',
                  background: 'var(--primary-muted)',
                  border: '1px solid var(--primary-glow)',
                }}
              >
                {studentData.category || 'Student'}
              </span>

              {birthdayNow && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--warning)',
                    background: 'var(--warning-badge-bg)',
                    border: '1px solid var(--warning-badge-border)',
                  }}
                >
                  <Sparkles size={12} /> Birthday Today
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { key: 'code', label: 'Code', value: studentData.student_code },
                { key: 'enroll', label: 'Enroll', value: studentData.enrollment_no },
                { key: 'common', label: 'Common Ent', value: studentData.common_ent_no },
              ]
                .filter((x) => Boolean(x.value))
                .map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => handleCopy(pill.key, String(pill.value))}
                    title="Click to copy"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '3px 9px',
                      borderRadius: '7px',
                      border: '1px solid var(--border-glass)',
                      background: 'var(--bg-main)',
                      color: 'var(--text-secondary)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{pill.label}:</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>{pill.value}</span>
                    {copiedKey === pill.key ? (
                      <Check size={12} style={{ color: 'var(--success)' }} />
                    ) : (
                      <Copy size={11} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* Hero Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {canManagePos && (
            <button
              type="button"
              className={bookAggregates.needsAttention ? 'btn-danger book-alert-blink' : 'glass-btn'}
              onClick={() => setIsIssueBookModalOpen(true)}
            >
              {bookAggregates.needsAttention && <span className="book-alert-dot" />}
              <App3DIcon name="books" size={15} />
              <span>{bookAggregates.needsAttention ? 'Issue Pending Books' : 'Issue Books'}</span>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              className="btn-success"
              onClick={handleResendAdmissionWhatsApp}
              disabled={sendingWa}
            >
              <App3DIcon name="whatsapp" size={15} />
              <span>
                {sendingWa
                  ? 'Sending...'
                  : studentData.latest_admission_whatsapp_log?.status === 'sent'
                  ? 'Resend WhatsApp'
                  : 'Send WhatsApp'}
              </span>
            </button>
          )}

          {birthdayNow && bdayWaUrl && (
            <a
              href={bdayWaUrl}
              target="_blank"
              rel="noreferrer"
              className="glass-btn"
              style={{ color: 'var(--warning)' }}
            >
              <App3DIcon name="whatsapp" size={14} />
              <span>Direct wa.me Wish</span>
            </a>
          )}

          {birthdayNow && (
            <button
              type="button"
              className="glass-btn"
              onClick={handleSendBirthdayApi}
              disabled={sendingBdayApi}
            >
              <Sparkles size={14} />
              <span>{sendingBdayApi ? 'Sending...' : localBdayWished ? 'Re-Wish API' : 'Auto Wish API'}</span>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setIsEditModalOpen(true)}
            >
              <App3DIcon name="edit" size={15} />
              <span>Edit Profile</span>
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setIsDeleteConfirmOpen(true)}
            >
              <App3DIcon name="trash" size={15} />
              <span>Delete</span>
            </button>
          )}

          <button
            type="button"
            className="glass-btn"
            onClick={onBack}
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
        </div>
      </div>

      {/* 2. 4-CARD KPI SUMMARY STRIP */}
      <div className="student-profile-kpi-4">
        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setActiveTab('academics')}
          title="View package & batch assignments"
        >
          <span className="royal-icon-badge" style={{ width: 40, height: 40, background: 'var(--primary-muted)' }}>
            <App3DIcon name="layers" size={22} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Enrolled Package
            </div>
            <div
              style={{
                fontSize: '15px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {studentData.package?.package_name || 'Unassigned'}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              {(studentData.batches || []).length} batch{(studentData.batches || []).length === 1 ? '' : 'es'} assigned
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setActiveTab('fees')}
          title="View fees & payment receipts"
          style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span className="royal-icon-badge" style={{ width: 36, height: 36, background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="money-bag" size={20} />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Fees Overview
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                ₹{feeAggregates.totalPaid.toLocaleString('en-IN')}{' '}
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  / ₹{feeAggregates.totalNet.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
          <div>
            <div
              style={{
                height: '6px',
                borderRadius: '9999px',
                background: 'var(--bg-main)',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  width: `${feeAggregates.pct}%`,
                  height: '100%',
                  background: feeAggregates.isFullPaid ? 'var(--success)' : 'var(--primary)',
                  borderRadius: '9999px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginTop: '4px' }}>
              <span style={{ color: feeAggregates.isFullPaid ? 'var(--success)' : 'var(--warning)', fontWeight: 700 }}>
                {feeAggregates.pct}% Paid
              </span>
              <span style={{ color: feeAggregates.totalPending > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>
                {feeAggregates.totalPending > 0
                  ? `₹${feeAggregates.totalPending.toLocaleString('en-IN')} Due`
                  : 'Settled'}
              </span>
            </div>
          </div>
        </div>

        <div
          className={`glass-panel pos-kpi-card${bookAggregates.needsAttention ? ' book-alert-blink' : ''}`}
          onClick={() => setActiveTab('academics')}
          title="Click to inspect & issue course books"
          style={{
            background: bookAggregates.needsAttention ? 'var(--danger-badge-bg)' : undefined,
            borderColor: bookAggregates.needsAttention ? 'var(--danger)' : undefined,
          }}
        >
          <span
            className="royal-icon-badge"
            style={{
              width: 40,
              height: 40,
              background: bookAggregates.needsAttention
                ? 'rgba(239,68,68,0.14)'
                : bookAggregates.bookStatus === 'Issued'
                ? 'var(--success-badge-bg)'
                : 'var(--primary-muted)',
            }}
          >
            <App3DIcon name="books" size={22} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: bookAggregates.needsAttention ? 'var(--danger)' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              {bookAggregates.needsAttention && <span className="book-alert-dot" />}
              <span>Course Books</span>
            </div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 800,
                color: bookAggregates.needsAttention
                  ? 'var(--danger)'
                  : bookAggregates.bookStatus === 'Issued'
                  ? 'var(--success)'
                  : 'var(--text-primary)',
              }}
            >
              {bookAggregates.requiredCount > 0
                ? `${bookAggregates.issuedCount} / ${bookAggregates.requiredCount} Issued`
                : bookAggregates.bookStatus}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              {bookAggregates.needsAttention
                ? 'Full paid — issue pending books'
                : bookAggregates.bookStatus === 'Issued'
                ? 'All course books delivered'
                : 'Click to manage books'}
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setActiveTab('attendance')}
          title="View attendance & certificate details"
        >
          <span className="royal-icon-badge" style={{ width: 40, height: 40, background: 'var(--primary-muted)' }}>
            <App3DIcon name="diploma" size={22} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Certificate &amp; Att.
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {studentData.certificate_status === 'Issued' ? 'Cert. Issued' : 'Cert. Pending'}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              {attendanceSummary.total > 0
                ? `${attendanceSummary.rate}% attendance (${attendanceSummary.total} logs)`
                : 'No attendance logs yet'}
            </div>
          </div>
        </div>
      </div>

      {/* 3. HORIZONTAL SEGMENTED TAB BAR */}
      <div style={{ marginBottom: '18px' }}>
        <div className="pos-segmented-bar" role="tablist" aria-label="Student profile sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'personal'}
            className={`pos-segmented-btn${activeTab === 'personal' ? ' active' : ''}`}
            onClick={() => setActiveTab('personal')}
          >
            <App3DIcon name="user-male-circle" size={16} />
            <span>Personal &amp; Overview</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'academics'}
            className={`pos-segmented-btn${activeTab === 'academics' ? ' active' : ''}`}
            onClick={() => setActiveTab('academics')}
          >
            <App3DIcon name="books" size={16} />
            <span>Academics, Batches &amp; Course Books</span>
            {bookAggregates.pendingCount > 0 && (
              <span
                style={{
                  background: bookAggregates.needsAttention ? 'var(--danger)' : 'var(--warning)',
                  color: '#ffffff',
                  borderRadius: '9999px',
                  padding: '1px 7px',
                  fontSize: '10.5px',
                  fontWeight: 800,
                }}
              >
                {bookAggregates.pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fees'}
            className={`pos-segmented-btn${activeTab === 'fees' ? ' active' : ''}`}
            onClick={() => setActiveTab('fees')}
          >
            <DollarSign size={15} />
            <span>Fees, Payments &amp; Receipts</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'attendance'}
            className={`pos-segmented-btn${activeTab === 'attendance' ? ' active' : ''}`}
            onClick={() => setActiveTab('attendance')}
          >
            <CalendarCheck size={15} />
            <span>Attendance</span>
          </button>
        </div>
      </div>

      {/* 4. TAB CONTENT */}
      {activeTab === 'personal' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="bento-grid-2">
            {/* Personal & Identity */}
            <div className="glass-panel" style={{ padding: '20px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <App3DIcon name="user-male-circle" size={20} />
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Personal &amp; Identity Details
                </h3>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Full Name</span>
                <span className="student-kv-val">{fullName}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Date of Birth</span>
                <span className="student-kv-val">
                  {studentData.dob ? new Date(studentData.dob).toLocaleDateString('en-IN') : '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Gender</span>
                <span className="student-kv-val">{studentData.gender || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Religion / Community</span>
                <span className="student-kv-val">
                  {[studentData.religion, studentData.community].filter(Boolean).join(' • ') || '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Aadhar Card No</span>
                <span className="student-kv-val" style={{ fontFamily: 'monospace' }}>
                  {studentData.aadhar_card_no || '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Category</span>
                <span className="student-kv-val">{studentData.category || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Certificate Status</span>
                <span className="student-kv-val">{studentData.certificate_status || 'Not Issued'}</span>
              </div>
              {studentData.status_reason && (
                <div className="student-kv-row">
                  <span className="student-kv-label">Status Reason</span>
                  <span className="student-kv-val">{studentData.status_reason}</span>
                </div>
              )}
            </div>

            {/* Contact, Education/Work & Guardian */}
            <div className="glass-panel" style={{ padding: '20px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <App3DIcon name="phone" size={20} />
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Contact, Academic &amp; Guardian
                </h3>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Student Mobile</span>
                <span className="student-kv-val">
                  {studentData.mobile ? (
                    <a
                      href={`tel:${studentData.mobile}`}
                      style={{
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Phone size={12} /> {studentData.mobile}
                    </a>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Email Address</span>
                <span className="student-kv-val">
                  {studentData.email ? (
                    <a
                      href={`mailto:${studentData.email}`}
                      style={{
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Mail size={12} /> {studentData.email}
                    </a>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">
                  {studentData.category === 'Employee' ? 'Company / Organization' : 'School / College'}
                </span>
                <span className="student-kv-val">
                  {studentData.category === 'Employee'
                    ? studentData.company_name || '—'
                    : studentData.school_college_name || '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">
                  {studentData.category === 'Employee' ? 'Manager / Dept' : 'Standard / Degree'}
                </span>
                <span className="student-kv-val">
                  {studentData.category === 'Employee'
                    ? studentData.manager_name || '—'
                    : studentData.standard || '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Father Name</span>
                <span className="student-kv-val">{studentData.father_name || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Father Mobile</span>
                <span className="student-kv-val">
                  {studentData.father_mobile ? (
                    <a href={`tel:${studentData.father_mobile}`} style={{ color: 'var(--primary)', textDecoration: 'none' }}>
                      {studentData.father_mobile}
                    </a>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Guardian</span>
                <span className="student-kv-val">
                  {[studentData.guardian_name, studentData.guardian_occupation].filter(Boolean).join(' • ') || '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Address</span>
                <span className="student-kv-val">{studentData.temp_address || '—'}</span>
              </div>
            </div>
          </div>

          {/* Siblings & Uploaded Documents */}
          <div className="bento-grid-2">
            <div className="glass-panel" style={{ padding: '20px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Users size={16} style={{ color: 'var(--primary)' }} />
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Siblings ({(studentData.siblings || []).length})
                </h3>
              </div>
              {(studentData.siblings || []).length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '12px 0' }}>
                  No sibling details recorded for this student.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(studentData.siblings || []).map((sib: any, idx: number) => (
                    <div
                      key={sib.id || idx}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: 'var(--bg-main)',
                        border: '1px solid var(--border-glass)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                          {sib.name || 'Sibling'}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {[sib.relationship, sib.school_college_company, sib.standard_class_occupation]
                            .filter(Boolean)
                            .join(' • ') || '—'}
                        </div>
                      </div>
                      {sib.dob && (
                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          DOB: {new Date(sib.dob).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {renderDocumentsCard()}
          </div>
        </div>
      )}

      {activeTab === 'academics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Package Course Progress Checklist Card */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '14px',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <App3DIcon name="graduation-cap" size={20} />
                  <span>Package Course Progress</span>
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Completion checklist for courses inside {studentData.package?.package_name || 'enrolled package'}.
                </p>
              </div>
              {courseProgressItems.length > 0 && (
                <span className="pos-code-pill">
                  {courseProgressItems.filter((c) => c.status === 'completed').length} / {courseProgressItems.length} Completed
                </span>
              )}
            </div>

            {courseProgressLoading ? (
              <AppLoader variant="inline" label="Loading course progress..." />
            ) : courseProgressItems.length === 0 ? (
              <EmptyState
                icon="books"
                title="No Package Courses Found"
                description="Assign a package with courses to track per-course completion progress."
              />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '10px' }}>
                {courseProgressItems.map((item) => {
                  const isDone = item.status === 'completed';
                  const isBatch = item.status === 'in_progress';
                  return (
                    <div
                      key={item.course_id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '11px',
                        background: 'var(--bg-main)',
                        border: `1px solid ${
                          isDone
                            ? 'var(--success-badge-border)'
                            : isBatch
                            ? 'var(--primary-glow)'
                            : 'var(--border-glass)'
                        }`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                          {item.course_name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {isDone
                            ? `Completed${item.completed_at ? ` on ${new Date(item.completed_at).toLocaleDateString('en-IN')}` : ''}${item.completed_by_staff_name ? ` • ${item.completed_by_staff_name}` : ''}`
                            : item.batch_name
                            ? `${item.batch_name}${item.trainer_name ? ` • ${item.trainer_name}` : ''}`
                            : 'Awaiting batch scheduling'}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: '4px 9px',
                          borderRadius: '9999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          flexShrink: 0,
                          background: isDone
                            ? 'var(--success-badge-bg)'
                            : isBatch
                            ? 'var(--primary-muted)'
                            : 'var(--bg-card)',
                          color: isDone
                            ? 'var(--success)'
                            : isBatch
                            ? 'var(--primary)'
                            : 'var(--text-muted)',
                          border: `1px solid ${
                            isDone
                              ? 'var(--success-badge-border)'
                              : isBatch
                              ? 'var(--primary-glow)'
                              : 'var(--border-glass)'
                          }`,
                        }}
                      >
                        {isDone ? 'Completed ✓' : isBatch ? 'In Batch' : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Course Books Checklist Card */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '14px',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <App3DIcon name="books" size={20} />
                  <span>Course Books Issuance Checklist</span>
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Required course books resolved automatically from {studentData.package?.package_name || 'enrolled package'} and its mapped courses.
                </p>
              </div>
              {canManagePos && (
                <button
                  type="button"
                  className={bookAggregates.needsAttention ? 'btn-danger book-alert-blink' : 'btn-primary'}
                  onClick={() => setIsIssueBookModalOpen(true)}
                >
                  <BookOpen size={14} />
                  <span>Issue Course Books</span>
                </button>
              )}
            </div>

            {booksLoading && !bookChecklist ? (
              <AppLoader variant="inline" label="Loading course book checklist..." />
            ) : bookAggregates.requiredBooks.length === 0 && bookAggregates.extraBooks.length === 0 ? (
              <EmptyState
                icon="books"
                title="No Mapped Course Books"
                description="No POS Course Books are linked to this student's package or courses yet. You can still issue an extra book manually."
                actionLabel={canManagePos ? 'Issue Manual Book' : undefined}
                onAction={canManagePos ? () => setIsIssueBookModalOpen(true) : undefined}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {bookAggregates.requiredBooks.map((book: any) => (
                  <div
                    key={book.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '11px',
                      background: 'var(--bg-main)',
                      border: `1px solid ${
                        book.is_issued
                          ? 'var(--success-badge-border)'
                          : bookAggregates.needsAttention
                          ? 'var(--danger-badge-border)'
                          : 'var(--border-glass)'
                      }`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                          {book.name}
                        </span>
                        <span className="pos-code-pill">{book.item_code}</span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                        {book.is_issued
                          ? `Issued on ${book.issued_date || '—'}`
                          : `Available Stock: ${book.current_stock} ${book.unit || 'pcs'}`}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {book.is_issued ? (
                        <>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: 'var(--success)',
                              background: 'var(--success-badge-bg)',
                              border: '1px solid var(--success-badge-border)',
                            }}
                          >
                            ✓ Issued
                          </span>
                          {canManagePos && book.issue_id && (
                            <button
                              type="button"
                              className="glass-btn glass-btn-sm"
                              onClick={() => setReturnBookTarget({ issueId: book.issue_id, name: book.name })}
                            >
                              <RotateCcw size={12} /> Return
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: bookAggregates.needsAttention ? 'var(--danger)' : 'var(--warning)',
                              background: bookAggregates.needsAttention
                                ? 'var(--danger-badge-bg)'
                                : 'var(--warning-badge-bg)',
                              border: `1px solid ${
                                bookAggregates.needsAttention
                                  ? 'var(--danger-badge-border)'
                                  : 'var(--warning-badge-border)'
                              }`,
                            }}
                          >
                            Pending
                          </span>
                          {canManagePos && (
                            <button
                              type="button"
                              className="btn-primary glass-btn-sm"
                              onClick={() => setIsIssueBookModalOpen(true)}
                            >
                              Issue Now
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}

                {bookAggregates.extraBooks.length > 0 && (
                  <div style={{ marginTop: '6px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      Extra Books Issued
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {bookAggregates.extraBooks.map((eb: any) => (
                        <div
                          key={eb.issue_id}
                          style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            background: 'var(--bg-main)',
                            border: '1px solid var(--border-glass)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                              {eb.name}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                              Issued on {eb.issued_date || '—'} {eb.remarks ? `• ${eb.remarks}` : ''}
                            </div>
                          </div>
                          {canManagePos && (
                            <button
                              type="button"
                              className="glass-btn glass-btn-sm"
                              onClick={() => setReturnBookTarget({ issueId: eb.issue_id, name: eb.name })}
                            >
                              <RotateCcw size={12} /> Return
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Assigned Batches */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <App3DIcon name="school" size={20} />
              <span>Assigned Batches ({(studentData.batches || []).length})</span>
            </h3>
            {(studentData.batches || []).length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '10px 0' }}>
                No batches assigned to this student yet.
              </div>
            ) : (
              <div className="bento-grid-2">
                {(studentData.batches || []).map((batch: any) => (
                  <div
                    key={batch.id}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                        {batch.batch_name}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--success)',
                          background: 'var(--success-badge-bg)',
                          border: '1px solid var(--success-badge-border)',
                        }}
                      >
                        {batch.status || 'Active'}
                      </span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      Course: {batch.course?.course_name || '—'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Timing: {batch.start_time || '—'} – {batch.end_time || '—'} • Trainer: {batch.trainer?.name || '—'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {renderDocumentsCard()}
        </div>
      )}

      {activeTab === 'fees' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {bookAggregates.needsAttention && (
            <div
              className="glass-panel book-alert-blink"
              style={{
                padding: '14px 18px',
                background: 'var(--danger-badge-bg)',
                borderColor: 'var(--danger)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="book-alert-dot" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--danger)' }}>
                    Full Fees Paid — Course Books Pending Issuance
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    This student has cleared full fees. Issue pending course books directly to update inventory.
                  </div>
                </div>
              </div>
              {canManagePos && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setIsIssueBookModalOpen(true)}
                >
                  <BookOpen size={14} /> Issue Pending Books
                </button>
              )}
            </div>
          )}

          {feeAggregates.fees.length === 0 ? (
            <div className="glass-panel">
              <EmptyState
                icon="money-bag"
                title="No Fee Ledgers Created"
                description="No fee record has been linked to this student yet."
              />
            </div>
          ) : (
            feeAggregates.fees.map((fee: any) => {
              const netPay = Number(fee.net_payable ?? fee.total_amount ?? 0);
              const paid = Number(fee.paid_amount ?? 0);
              const pending = Number(fee.pending_amount ?? 0);
              const payments: any[] = fee.payments || [];

              return (
                <div key={fee.id} className="glass-panel" style={{ padding: '20px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginBottom: '16px',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {fee.package?.package_name || 'Course Fee Ledger'} (#FEE-{fee.id})
                      </h3>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Status: <strong>{fee.status}</strong> • Base Fee: ₹{Number(fee.total_amount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="glass-btn"
                        onClick={() => handlePrint(fee, null)}
                      >
                        <Printer size={14} /> Print Summary
                      </button>
                      {canCollectFees && pending > 0 && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => setCollectingFee(fee)}
                        >
                          <DollarSign size={14} /> Collect Payment
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Fee Breakdown Strip */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
                      gap: '10px',
                      marginBottom: '16px',
                    }}
                  >
                    {[
                      { label: 'Net Payable', value: `₹${netPay.toLocaleString('en-IN')}`, color: 'var(--text-primary)' },
                      { label: 'Paid Amount', value: `₹${paid.toLocaleString('en-IN')}`, color: 'var(--success)' },
                      { label: 'Pending Due', value: `₹${pending.toLocaleString('en-IN')}`, color: pending > 0 ? 'var(--danger)' : 'var(--success)' },
                      { label: 'Discount', value: `₹${(Number(fee.discount_amount || 0) + Number(fee.manual_discount || 0)).toLocaleString('en-IN')}`, color: 'var(--warning)' },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          background: 'var(--bg-main)',
                          border: '1px solid var(--border-glass)',
                        }}
                      >
                        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          {stat.label}
                        </div>
                        <div style={{ fontSize: '16px', fontWeight: 800, color: stat.color, marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Payments Table */}
                  <div className="table-responsive-wrapper">
                    <table className="glass-table" style={{ fontSize: '13px', minWidth: '640px' }}>
                      <thead>
                        <tr>
                          <th>HO Bill No / Receipt</th>
                          <th>Payment Date</th>
                          <th>Mode</th>
                          <th>Reference</th>
                          <th>Amount</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '18px' }}>
                              No payment installments recorded yet.
                            </td>
                          </tr>
                        ) : (
                          payments.map((p: any) => (
                            <tr key={p.id}>
                              <td>
                                {p.manual_bill_no ? (
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      padding: '2px 8px',
                                      borderRadius: '9999px',
                                      fontSize: '11.5px',
                                      fontWeight: 700,
                                      fontFamily: 'monospace',
                                      background: 'var(--primary-muted)',
                                      border: '1px solid var(--primary-glow)',
                                      color: 'var(--primary)',
                                    }}
                                  >
                                    HO Bill: {p.manual_bill_no}
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      padding: '2px 8px',
                                      borderRadius: '9999px',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      background: 'var(--bg-main)',
                                      border: '1px solid var(--border-glass)',
                                      color: 'var(--text-muted)',
                                    }}
                                  >
                                    HO Bill: —
                                  </span>
                                )}
                                <div style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                                  {p.receipt_no || `REC-${String(p.id).padStart(6, '0')}`}
                                </div>
                              </td>
                              <td>{p.payment_date ? new Date(p.payment_date).toLocaleDateString('en-IN') : '—'}</td>
                              <td>{p.payment_mode || 'Cash'}</td>
                              <td>{p.reference_no || '—'}</td>
                              <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                                ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    className="glass-btn glass-btn-sm"
                                    onClick={() => handlePrint(fee, p)}
                                    title="Print Tax Invoice / Receipt"
                                  >
                                    <Printer size={13} />
                                  </button>
                                  {canCollectFees && (
                                    <button
                                      type="button"
                                      className="glass-btn glass-btn-sm"
                                      onClick={() => setEditingPayment({ fee, payment: p })}
                                      title="Edit Payment"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      type="button"
                                      className="btn-danger glass-btn-sm"
                                      onClick={() => setDeletePaymentTarget(p)}
                                      title="Delete Payment"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Attendance Summary &amp; Logs
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Biometric and manual attendance records synced for this student.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { label: 'Present', val: attendanceSummary.present, color: 'var(--success)', bg: 'var(--success-badge-bg)' },
                { label: 'Late', val: attendanceSummary.late, color: 'var(--warning)', bg: 'var(--warning-badge-bg)' },
                { label: 'Absent', val: attendanceSummary.absent, color: 'var(--danger)', bg: 'var(--danger-badge-bg)' },
                { label: 'Rate', val: `${attendanceSummary.rate}%`, color: 'var(--primary)', bg: 'var(--primary-muted)' },
              ].map((st) => (
                <span
                  key={st.label}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '9999px',
                    fontSize: '12px',
                    fontWeight: 700,
                    background: st.bg,
                    color: st.color,
                    border: '1px solid var(--border-glass)',
                  }}
                >
                  {st.label}: {st.val}
                </span>
              ))}
            </div>
          </div>

          {attendanceSummary.rows.length === 0 ? (
            <EmptyState
              icon="fingerprint"
              title="No Attendance Records Yet"
              description="Attendance logs will appear here automatically after check-ins are recorded."
            />
          ) : (
            <div className="table-responsive-wrapper">
              <table className="glass-table" style={{ fontSize: '13px', minWidth: '580px' }}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Method</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceSummary.rows.map((log: any, idx: number) => (
                    <tr key={log.id || idx}>
                      <td style={{ fontWeight: 600 }}>
                        {log.attendance_date ? new Date(log.attendance_date).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td>{log.status || '—'}</td>
                      <td>{log.check_in || '—'}</td>
                      <td>{log.check_out || '—'}</td>
                      <td>{log.method || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modals & Confirmation Dialogs */}
      <StudentEditModal
        show={isEditModalOpen}
        studentData={studentData}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveProfile}
        triggerToast={(msg, type) => triggerToast(msg, type)}
      />

      {(collectingFee || editingPayment) && (
        <PaymentModal
          feeId={editingPayment ? editingPayment.fee.id : collectingFee.id}
          studentId={studentData.id}
          studentName={fullName}
          pendingAmount={
            editingPayment
              ? Number(editingPayment.payment.amount || 0) + Number(editingPayment.fee.pending_amount || 0)
              : Number(collectingFee.pending_amount || 0)
          }
          editPayment={editingPayment?.payment}
          studentBookStatus={bookAggregates.bookStatus}
          packageId={studentData.package_id}
          onClose={() => {
            setCollectingFee(null);
            setEditingPayment(null);
          }}
          onSuccess={() => {
            setCollectingFee(null);
            setEditingPayment(null);
            fetchStudentDetails();
            fetchBookChecklist();
            onLowStockChanged?.();
          }}
        />
      )}

      <IssueBookModal
        isOpen={isIssueBookModalOpen}
        onClose={() => setIsIssueBookModalOpen(false)}
        student={{
          id: studentData.id,
          name: fullName,
          enrollment_no: studentData.enrollment_no || studentData.student_code,
          package_id: studentData.package_id ?? null,
          package_name: studentData.package?.package_name,
        }}
        feeId={primaryFeeId}
        onIssued={() => {
          fetchStudentDetails();
          fetchBookChecklist();
          onLowStockChanged?.();
        }}
        triggerToast={triggerToast}
      />

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Enrolled Student?"
        message={`Permanently delete ${fullName} (${studentData.enrollment_no || studentData.student_code})? All fees, payments, attendance logs, uploaded documents, and book issues will be removed.`}
        confirmLabel="Yes, Delete Student"
        variant="danger"
        isLoading={isDeletingStudent}
        onConfirm={handleDeleteStudent}
        onCancel={() => {
          if (!isDeletingStudent) setIsDeleteConfirmOpen(false);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deletePaymentTarget)}
        title="Delete Payment Installment?"
        message={
          deletePaymentTarget
            ? `Remove receipt REC-${String(deletePaymentTarget.id).padStart(6, '0')} of ₹${Number(
                deletePaymentTarget.amount || 0
              ).toLocaleString('en-IN')}?`
            : ''
        }
        confirmLabel="Delete Payment"
        variant="danger"
        isLoading={isDeletingPayment}
        onConfirm={handleConfirmDeletePayment}
        onCancel={() => {
          if (!isDeletingPayment) setDeletePaymentTarget(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(returnBookTarget)}
        title="Return Book to Stock?"
        message={
          returnBookTarget
            ? `Return "${returnBookTarget.name}" back to POS inventory? Stock count will be incremented automatically.`
            : ''
        }
        confirmLabel="Return Book"
        variant="primary"
        isLoading={isReturningBook}
        onConfirm={handleConfirmReturnBook}
        onCancel={() => {
          if (!isReturningBook) setReturnBookTarget(null);
        }}
      />

      <StudentPhotoModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        studentId={studentData.id}
        studentName={fullName}
        onPhotoUpdated={() => {
          fetchStudentDetails();
        }}
        triggerToast={triggerToast}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteDocTarget)}
        title="Delete Student Document?"
        message={
          deleteDocTarget
            ? `Remove "${deleteDocTarget.document_name}" permanently from this student's profile?`
            : ''
        }
        confirmLabel="Yes, Delete"
        variant="danger"
        isLoading={isDeletingDoc}
        onConfirm={handleConfirmDeleteDocument}
        onCancel={() => {
          if (!isDeletingDoc) setDeleteDocTarget(null);
        }}
      />

      {previewDoc &&
        createPortal(
          <div
            className="modal-overlay"
            role="dialog"
            aria-modal="true"
            onClick={() => setPreviewDoc(null)}
            style={{ zIndex: 3600, backgroundColor: 'var(--bg-modal-overlay)' }}
          >
            <div
              className="glass-panel modern-modal-shell"
              onClick={(e) => e.stopPropagation()}
              style={{ width: '820px', maxWidth: '95vw' }}
            >
              <div className="modern-modal-header">
                <div className="modern-modal-title-group">
                  <div className="modern-modal-icon">
                    <FileText size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {previewDoc.document_name}
                    </h2>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <a
                    href={previewDoc.fileUrl}
                    download={previewDoc.document_name}
                    target="_blank"
                    rel="noreferrer"
                    className="glass-btn glass-btn-sm"
                  >
                    <Download size={13} /> Download
                  </a>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setPreviewDoc(null)}
                    aria-label="Close document preview"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="modern-modal-body" style={{ padding: '14px', textAlign: 'center', background: 'var(--bg-main)' }}>
                {previewDoc.isPdf ? (
                  <iframe
                    src={previewDoc.fileUrl}
                    title={previewDoc.document_name}
                    style={{ width: '100%', height: '65vh', border: 'none', borderRadius: '10px' }}
                  />
                ) : (
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.document_name}
                    style={{ maxWidth: '100%', maxHeight: '65vh', borderRadius: '10px', objectFit: 'contain' }}
                  />
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Print Portal */}
      {printData &&
        createPortal(
          <div className="print-only">
            <FeeReceiptPrint
              feeData={printData.fee}
              paymentData={printData.payment}
              studentData={studentData}
              instituteSettings={instituteProfile}
            />
          </div>,
          document.body
        )}
    </div>
  );
};

export default StudentProfilePage;
