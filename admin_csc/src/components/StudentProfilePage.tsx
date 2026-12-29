import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, User, BookOpen, DollarSign, CalendarCheck, MapPin, Phone, Mail, Award, Clock } from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import { studentService } from '../services/studentService';
import StudentEditModal from './StudentEditModal';
import PaymentModal from './PaymentModal';
import IssueBookModal from './pos/IssueBookModal';
import { createPortal } from 'react-dom';
import FeeReceiptPrint from './FeeReceiptPrint';
import type { InstituteProfile } from '../types';
import { buildBirthdayWhatsAppUrl, isBirthdayToday } from '../utils/whatsappDirect';
import { sendBirthdayWhatsApp } from '../services/whatsappService';

interface StudentProfilePageProps {
  studentId: string;
  onBack: () => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
  currentUser?: any;
  instituteProfile?: InstituteProfile;
  isBirthdayWishedToday?: boolean;
  onRefreshBirthdays?: () => Promise<void> | void;
  onLowStockChanged?: () => void;
}

const StudentProfilePage: React.FC<StudentProfilePageProps> = ({
  studentId,
  onBack,
  triggerToast,
  currentUser,
  instituteProfile,
  isBirthdayWishedToday = false,
  onRefreshBirthdays,
  onLowStockChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'academics' | 'fees'>('personal');
  const [studentData, setStudentData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);
  const [sendingBdayWa, setSendingBdayWa] = useState(false);
  const [bdayWishedLocal, setBdayWishedLocal] = useState(false);
  const [selectedFee, setSelectedFee] = useState<any>(null);
  const [isIssueBookModalOpen, setIsIssueBookModalOpen] = useState(false);
  const [issueBookFeeId, setIssueBookFeeId] = useState<number | null>(null);
  
  // Print functionality states
  const [printFee, setPrintFee] = useState<any>(null);
  const [printPayment, setPrintPayment] = useState<any>(null);
  const [paymentToEdit, setPaymentToEdit] = useState<any>(null);


  const handlePrint = (fee: any, payment: any = null) => {
    setPrintFee(fee);
    setPrintPayment(payment);
    setTimeout(() => {
      window.print();
    }, 100);
  };
  const fetchStudent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentService.getStudentById(studentId);
      setStudentData(data);

    } catch (error) {
      console.error('Failed to fetch student details:', error);
      triggerToast('Failed to fetch student details from server.', 'info');
      onBack(); // Send them back to directory if it fails
    } finally {
      setTimeout(() => setLoading(false), 400);
    }
  }, [studentId, onBack, triggerToast]);

  useEffect(() => {
    fetchStudent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);



  const handleSaveEdit = async (id: string, updatedData: any) => {
    try {
      await studentService.updateStudent(id, updatedData);
      triggerToast('Student profile updated successfully!', 'success');
      setIsEditModalOpen(false);
      // Re-fetch to get the newest exact data from DB
      await fetchStudent();
    } catch (error: any) {
      triggerToast(error.message || 'Failed to update student', 'info');
      throw error;
    }
  };

  const canEditStudent =
    !currentUser ||
    currentUser?.role === 'Super Admin' ||
    Boolean(
      currentUser?.permissions?.some(
        (p: any) => p.module_name === 'students' && (p.can_edit === 1 || p.can_edit === true)
      )
    );

  const handleResendAdmissionWhatsApp = async () => {
    if (!studentData?.id || sendingWa) return;
    setSendingWa(true);
    try {
      const res = await studentService.sendAdmissionWhatsApp(studentData.id, true);
      const parentSent = res.whatsapp?.parent_result?.status === 'sent';
      triggerToast(
        parentSent
          ? `Admission WhatsApp sent to ${res.whatsapp?.phone || 'Student'} + Parent!`
          : res.message || 'Admission confirmation WhatsApp sent!',
        'success'
      );
      await fetchStudent();
    } catch (error: any) {
      triggerToast(error.message || 'Failed to send admission WhatsApp message.', 'info');
    } finally {
      setSendingWa(false);
    }
  };

  const handleAutoBirthdayWish = async () => {
    if (!studentData?.id || sendingBdayWa) return;
    setSendingBdayWa(true);
    try {
      const res = await sendBirthdayWhatsApp('student', Number(studentData.id));
      triggerToast(res.message || 'Birthday WhatsApp wish sent!', res.whatsapp?.status === 'already_sent' ? 'info' : 'success');
      setBdayWishedLocal(true);
      await onRefreshBirthdays?.();
    } catch (error: any) {
      triggerToast(error.message || 'Failed to send birthday WhatsApp wish.', 'info');
    } finally {
      setSendingBdayWa(false);
    }
  };

  if (loading || !studentData) {
    return <AppLoader variant="section" label="Fetching entire profile records..." minHeight="60vh" />;
  }

  const bookSummary = studentData.book_summary || null;
  const requiredBooks: any[] = bookSummary?.required_books || [];
  const resolvedBookStatus: string = bookSummary?.book_status || studentData.book_status || 'Not Issued';
  const hasPaidFee: boolean = Boolean(
    bookSummary?.is_full_fees_paid ??
      studentData.fees?.some((f: any) => f.payment_status === 'Paid' || Number(f.pending_amount) <= 0)
  );
  const needsBookAttention: boolean = Boolean(bookSummary?.needs_book_attention ?? (hasPaidFee && resolvedBookStatus !== 'Issued'));

  const openIssueBooksModal = (preferredFeeId?: number | null) => {
    const paidFee =
      preferredFeeId ??
      studentData.fees?.find((f: any) => f.payment_status === 'Paid' || Number(f.pending_amount) <= 0)?.id ??
      null;
    setIssueBookFeeId(paidFee);
    setIsIssueBookModalOpen(true);
  };

  const renderCourseBooksCard = () => (
    <div className="glass-panel" style={{ padding: '22px 24px', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
            <App3DIcon name="books" size={20} />
          </span>
          <div>
            <h4 style={{ fontSize: '13.5px', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.5px', margin: 0, fontWeight: 800 }}>
              Course Books &amp; Issue Status
            </h4>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Package: <strong>{studentData.package?.package_name || 'Not Enrolled'}</strong>
              {requiredBooks.length > 0 ? ` • ${bookSummary?.issued_count ?? 0}/${requiredBooks.length} Issued` : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '999px',
              background:
                resolvedBookStatus === 'Issued'
                  ? 'var(--success-badge-bg)'
                  : resolvedBookStatus === 'Partial'
                  ? 'var(--warning-badge-bg)'
                  : 'var(--bg-main)',
              border: `1px solid ${
                resolvedBookStatus === 'Issued'
                  ? 'var(--success-badge-border)'
                  : resolvedBookStatus === 'Partial'
                  ? 'var(--warning-badge-border)'
                  : 'var(--border-glass)'
              }`,
              color:
                resolvedBookStatus === 'Issued'
                  ? 'var(--success)'
                  : resolvedBookStatus === 'Partial'
                  ? 'var(--warning)'
                  : 'var(--text-secondary)',
            }}
          >
            {resolvedBookStatus === 'Issued' ? 'All Books Issued' : resolvedBookStatus}
          </span>

          {resolvedBookStatus !== 'Issued' && (
            <button
              type="button"
              disabled={!hasPaidFee}
              title={hasPaidFee ? 'Issue pending course books' : 'Complete full fees payment first'}
              onClick={() => openIssueBooksModal()}
              className={needsBookAttention ? 'btn-secondary book-alert-blink' : 'btn-secondary'}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: needsBookAttention ? 'var(--danger-badge-bg)' : undefined,
                color: needsBookAttention ? 'var(--danger)' : undefined,
                opacity: hasPaidFee ? 1 : 0.55,
                cursor: hasPaidFee ? 'pointer' : 'not-allowed',
                fontWeight: 700,
              }}
            >
              {needsBookAttention && <span className="book-alert-dot" />}
              <App3DIcon name="books" size={14} /> Issue Books
            </button>
          )}
        </div>
      </div>

      {needsBookAttention && (
        <div
          className="book-alert-blink"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'var(--danger-badge-bg)',
            border: '1px solid var(--danger)',
            color: 'var(--danger)',
            fontSize: '12.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <span className="book-alert-dot" />
            <span>
              Full fees paid — {bookSummary?.pending_count ? `${bookSummary.pending_count} required book(s) still pending handover.` : 'student book handover is pending.'}
            </span>
          </span>
        </div>
      )}

      {requiredBooks.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '10px' }}>
          {requiredBooks.map((book: any) => (
            <div
              key={book.id}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--bg-main)',
                border: `1px solid ${book.is_issued ? 'var(--success-badge-border)' : 'var(--danger-badge-border)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {book.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                  {book.item_code}
                  {!book.is_issued && typeof book.current_stock === 'number' && (
                    <span
                      style={{
                        marginLeft: '6px',
                        fontFamily: 'var(--font-sans)',
                        fontWeight: 700,
                        color: book.current_stock <= 0 || book.is_low_stock ? 'var(--danger)' : 'var(--success)',
                      }}
                    >
                      &bull;{' '}
                      {book.current_stock <= 0
                        ? 'Out of Stock (0)'
                        : book.is_low_stock
                        ? `Low Stock: ${book.current_stock} ${book.unit} (${Math.max(0, (book.low_stock_threshold ?? 10) - book.current_stock)} below min)`
                        : `In Stock: ${book.current_stock} ${book.unit}`}
                      {(book.effective_packages_count ?? 0) > 1 ? ` • Shared: ${book.effective_packages_count} pkgs` : ''}
                    </span>
                  )}
                </div>
              </div>
              {book.is_issued ? (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    background: 'var(--success-badge-bg)',
                    color: 'var(--success)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Issued {book.issued_date ? `• ${book.issued_date}` : ''}
                </span>
              ) : (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    background: 'var(--danger-badge-bg)',
                    color: 'var(--danger)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Not Issued
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
          {Array.isArray(studentData.book_issues) && studentData.book_issues.length > 0
            ? 'Direct book issues recorded below:'
            : 'No Course Books mapped to this package yet.'}
        </div>
      )}

      {Array.isArray(studentData.book_issues) && studentData.book_issues.length > 0 && (
        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed var(--border-glass)', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {studentData.book_issues.slice(0, 6).map((bi: any) => (
            <span
              key={bi.id}
              style={{
                fontSize: '11.5px',
                padding: '3px 9px',
                borderRadius: '7px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-secondary)',
              }}
            >
              {bi.item?.name || `Item #${bi.pos_item_id}`} • <strong>{bi.status}</strong> ({bi.issued_date?.split('T')[0]})
            </span>
          ))}
        </div>
      )}
    </div>
  );

  const renderPersonalTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', minWidth: 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '24px', minWidth: 0 }}>
        <div className="glass-panel" style={{ padding: '24px', minWidth: 0 }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Contact Information</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
              <div style={{ padding: '8px', background: 'var(--bg-card)', borderRadius: '8px', color: 'var(--primary)', flexShrink: 0 }}><Phone size={18} /></div>
              <span className="text-wrap-safe" style={{ flex: 1, fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.mobile || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
              <div style={{ padding: '8px', background: 'var(--bg-card)', borderRadius: '8px', color: 'var(--primary)', flexShrink: 0 }}><Mail size={18} /></div>
              <span className="text-wrap-safe" style={{ flex: 1, fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.email || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0 }}>
              <div style={{ padding: '8px', background: 'var(--bg-card)', borderRadius: '8px', color: 'var(--primary)', flexShrink: 0 }}><MapPin size={18} /></div>
              <div className="text-wrap-safe" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span className="text-wrap-safe" style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Temporary Address</span>
                  {studentData.temp_address || 'Not provided'}
                </span>
                <span className="text-wrap-safe" style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Permanent Address</span>
                  {studentData.perm_address || 'Not provided'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', minWidth: 0 }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Demographics</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Date of Birth</span>
              <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.dob ? new Date(studentData.dob).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Gender</span>
              <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.gender || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Religion</span>
              <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.religion || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Community</span>
              <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.community || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', minWidth: 0 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Aadhar Card No</span>
              <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.aadhar_card_no || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', minWidth: 0 }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Education / Role</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Category</span>
              <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.category}</span>
            </div>
            {(studentData.category === 'School' || studentData.category === 'College') && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Institute Name</span>
                  <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px', textAlign: 'right' }}>{studentData.school_college_name || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', minWidth: 0 }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Standard/Year</span>
                  <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.standard || 'N/A'}</span>
                </div>
              </>
            )}
            {(studentData.category === 'Employee' || studentData.category === 'Business') && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', minWidth: 0 }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{studentData.category === 'Business' ? 'Business Name' : 'Company'}</span>
                  <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px', textAlign: 'right' }}>{studentData.company_name || 'N/A'}</span>
                </div>
                {studentData.category === 'Employee' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px', minWidth: 0 }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Manager</span>
                    <span className="text-wrap-safe" style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.manager_name || 'N/A'}</span>
                  </div>
                )}
              </>
            )}
            {studentData.category === 'Other' && (
              <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic' }}>
                No professional details required.
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '24px', minWidth: 0 }}>
        <div className="glass-panel" style={{ padding: '24px', minWidth: 0 }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Parents & Guardian Information</h4>
          <div className="responsive-grid-2" style={{ gap: '20px', minWidth: 0 }}>
            <div className="text-wrap-safe">
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Father's Name</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.father_name || 'N/A'}</div>
            </div>
            <div className="text-wrap-safe">
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Father's Mobile</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.father_mobile || 'N/A'}</div>
            </div>
            <div className="text-wrap-safe">
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Guardian Name</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.guardian_name || 'N/A'}</div>
            </div>
            <div className="text-wrap-safe">
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Guardian Mobile</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.guardian_mobile || 'N/A'}</div>
            </div>
            <div className="text-wrap-safe" style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Guardian / Father Occupation</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.guardian_occupation || 'N/A'}</div>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', minWidth: 0 }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Account Status Details</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Current Status</div>
              <span style={{ 
                display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '600', fontSize: '14px',
                color: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)', 
                background: studentData.status === 'Completed' ? 'rgba(168, 85, 247, 0.1)' : studentData.status === 'Transfer' ? 'rgba(245, 158, 11, 0.1)' : studentData.status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : studentData.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-main)',
                padding: '6px 12px', borderRadius: '8px'
              }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)' }}></span>
                {studentData.status}
              </span>
            </div>
            
            {(studentData.status === 'Transfer' || studentData.status === 'Dropout') && studentData.status_reason && (
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Reason for {studentData.status}</div>
                <div style={{ fontSize: '15px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.status_reason}</div>
              </div>
            )}

            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Certificate Status</div>
              <div style={{ fontSize: '14px', fontWeight: '500', color: studentData.certificate_status === 'Issued' ? 'var(--success)' : 'var(--text-primary)' }}>
                {studentData.certificate_status || 'Not Issued'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Course Book Status</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span
                  className={needsBookAttention ? 'book-alert-blink' : undefined}
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background:
                      resolvedBookStatus === 'Issued'
                        ? 'var(--success-badge-bg)'
                        : needsBookAttention
                        ? 'var(--danger-badge-bg)'
                        : 'var(--bg-main)',
                    border: `1px solid ${
                      resolvedBookStatus === 'Issued'
                        ? 'var(--success-badge-border)'
                        : needsBookAttention
                        ? 'var(--danger)'
                        : 'var(--border-glass)'
                    }`,
                    color:
                      resolvedBookStatus === 'Issued'
                        ? 'var(--success)'
                        : needsBookAttention
                        ? 'var(--danger)'
                        : 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {needsBookAttention && <span className="book-alert-dot" />}
                  <span>
                    {resolvedBookStatus === 'Issued'
                      ? requiredBooks.length > 0
                        ? `All Issued (${bookSummary?.issued_count}/${requiredBooks.length})`
                        : 'Book Given'
                      : requiredBooks.length > 0
                      ? `${bookSummary?.issued_count ?? 0}/${requiredBooks.length} Issued`
                      : resolvedBookStatus}
                  </span>
                </span>
                {resolvedBookStatus !== 'Issued' && (
                  <button
                    type="button"
                    disabled={!hasPaidFee}
                    title={hasPaidFee ? 'Issue course books now' : 'Complete full fees payment first to issue book'}
                    onClick={() => openIssueBooksModal()}
                    className="btn-secondary"
                    style={{
                      padding: '4px 10px',
                      fontSize: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      opacity: hasPaidFee ? 1 : 0.55,
                      cursor: hasPaidFee ? 'pointer' : 'not-allowed',
                    }}
                  >
                    <App3DIcon name="books" size={14} /> Issue Books
                  </button>
                )}
              </div>
            </div>
            
            {studentData.status === 'Transfer' && studentData.transfer_to && (
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Transferred To</div>
                <div style={{ fontSize: '15px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.transfer_to}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Course Books & Issue Status Card */}
      {renderCourseBooksCard()}

      {/* Documents & Certificates */}
      <div className="glass-panel" style={{ padding: '24px', marginTop: '24px' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Documents & Certificates</h4>
        {studentData.documents && studentData.documents.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
            {studentData.documents.map((doc: any, idx: number) => (
              <a 
                key={idx} 
                href={`${import.meta.env.VITE_API_BASE || ''}/storage/${doc.file_path}`} 
                target="_blank" 
                rel="noreferrer"
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', 
                  background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-glass)',
                  textDecoration: 'none', transition: 'all 0.2s', width: '100%', maxWidth: '350px'
                }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-glass)'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ padding: '12px', background: 'var(--primary-muted)', borderRadius: '8px', display: 'flex' }}>
                  <App3DIcon name="document" size={24} />
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.document_name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <App3DIcon name="download" size={13} /> Click to view
                  </div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div style={{ padding: '32px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
            <App3DIcon name="document" size={34} style={{ margin: '0 auto 12px auto' }} />
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>No documents uploaded</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>Documents and certificates will appear here</div>
          </div>
        )}
      </div>

      {/* Siblings Information */}
      <div className="glass-panel" style={{ padding: '24px', marginTop: '24px' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Siblings Information</h4>
        {studentData.siblings && studentData.siblings.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {studentData.siblings.map((sib: any, idx: number) => (
              <div key={idx} style={{ padding: '16px', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>{sib.sibling_name}</span>
                  {sib.relationship && (
                    <span style={{ fontSize: '12px', padding: '4px 8px', background: 'var(--primary-muted)', color: 'var(--primary)', borderRadius: '4px', fontWeight: '600' }}>
                      {sib.relationship}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Category</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{sib.category || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>School/Company</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{sib.school_company || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Standard/Dept</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{sib.standard || 'N/A'}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: '14px', fontStyle: 'italic' }}>No siblings registered.</div>
        )}
      </div>
    </div>
  );

  const renderAcademicsTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="glass-panel" style={{ padding: '32px', background: 'var(--bg-card)', border: '1px solid var(--primary-muted)', position: 'relative', overflow: 'hidden' }}>
        {/* Glow effect */}
        <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '200px', height: '200px', background: 'var(--primary)', filter: 'blur(100px)', opacity: 0.15, borderRadius: '50%' }}></div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', marginBottom: '24px', position: 'relative', zIndex: 1 }}>
          <div style={{ padding: '16px', background: 'var(--primary)', borderRadius: '16px', color: 'var(--btn-primary-text)', boxShadow: '0 8px 16px var(--primary-glow)', flexShrink: 0 }}>
            <Award size={32} />
          </div>
          <div className="text-wrap-safe" style={{ flex: 1 }}>
            <h3 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--primary)', marginBottom: '8px' }}>
              {studentData.package?.package_name || 'No Package Enrolled'}
            </h3>
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
              {studentData.package?.description || 'Assign a package from the admissions wizard.'}
            </p>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '20px 48px', flexWrap: 'wrap', paddingTop: '24px', borderTop: '1px solid var(--border-glass)', position: 'relative', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Duration</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} color="var(--primary)" /> {studentData.package?.duration_hours || 0} Hours
            </div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Daily Commitment</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>{studentData.package?.daily_hours || 0} Hrs/Day</div>
          </div>
        </div>
      </div>

      {/* Offer / Enrollment Configuration */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award size={16} color="var(--accent-purple)" /> Enrollment Configuration
        </h4>
        
        <div className="responsive-grid-2" style={{ gap: '24px', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-glass)' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Enrollment No</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {studentData.enrollment_no || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: '400' }}>Not Assigned</span>}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Common Ent No</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {studentData.common_ent_no || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: '400' }}>Not Assigned</span>}
            </div>
          </div>
        </div>
        
        {studentData.offer ? (
          <div style={{ padding: '20px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h5 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>{studentData.offer.offer_name}</h5>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  Valid: {new Date(studentData.offer.from_date).toLocaleDateString()} - {new Date(studentData.offer.to_date).toLocaleDateString()}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                {studentData.offer.is_merit_based ? (
                  <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-purple)' }}>Merit Based</span>
                ) : (
                  <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--accent-cyan)' }}>{studentData.offer.discount_percentage}% OFF</span>
                )}
              </div>
            </div>
            {studentData.offer.is_merit_based && studentData.offer.merit_brackets && studentData.offer.merit_brackets.length > 0 && (
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed var(--border-glass)' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Merit Brackets</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {studentData.offer.merit_brackets.map((b: any, idx: number) => (
                    <div key={idx} style={{ padding: '6px 10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {b.from_mark} - {b.to_mark} : <strong style={{ color: 'var(--accent-cyan)' }}>{b.percentage}% OFF</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ padding: '32px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '12px', border: '1px dashed var(--border-glass)' }}>
            <p style={{ fontSize: '15px', color: 'var(--text-muted)', fontWeight: '600' }}>-- No Offer Configured --</p>
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Assigned Batches</h4>
        {studentData.batches && studentData.batches.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {studentData.batches.map((batch: any) => (
              <div key={batch.id} style={{ background: 'var(--bg-main)', borderRadius: '12px', padding: '20px', border: '1px solid var(--border-glass)', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                   <div className="text-wrap-safe">
                     <h5 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)' }}>{batch.batch_name}</h5>
                     <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{batch.course?.course_name || 'No Course Selected'}</div>
                   </div>
                   <span style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', background: batch.status === 'Running' ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-card)', color: batch.status === 'Running' ? 'var(--success)' : 'var(--text-secondary)', border: batch.status === 'Running' ? 'none' : '1px solid var(--border-glass)', flexShrink: 0 }}>
                     {batch.status || 'Scheduled'}
                   </span>
                </div>
                <div className="responsive-grid-2" style={{ gap: '14px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Trainer:</span> 
                    <strong className="text-wrap-safe" style={{ color: 'var(--text-primary)' }}>{batch.trainer?.name || 'Unassigned'}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Room:</span> 
                    <strong className="text-wrap-safe" style={{ color: 'var(--text-primary)' }}>{batch.room_name || 'N/A'}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Timing:</span> 
                    <strong className="text-wrap-safe" style={{ color: 'var(--text-primary)' }}>{batch.start_time} - {batch.end_time}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Dates:</span> 
                    <strong className="text-wrap-safe" style={{ color: 'var(--text-primary)' }}>
                      {batch.start_date ? new Date(batch.start_date).toLocaleDateString() : 'N/A'} - {batch.end_date ? new Date(batch.end_date).toLocaleDateString() : 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <CalendarCheck size={48} style={{ opacity: 0.3, margin: '0 auto 16px' }} />
            <p style={{ fontSize: '15px' }}>No active batches assigned yet.</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderFeesTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {renderCourseBooksCard()}
      {!studentData.fees || studentData.fees.length === 0 ? (
        <div style={{ padding: '80px 0', textAlign: 'center' }}>
          <DollarSign size={64} color="var(--text-muted)" style={{ opacity: 0.2, marginBottom: '16px', margin: '0 auto' }} />
          <h3 style={{ color: 'var(--text-secondary)', fontWeight: '600', fontSize: '20px' }}>No Fees Configured</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>This student does not have any fee ledgers generated yet.</p>
        </div>
      ) : (
        studentData.fees.map((fee: any) => (
          <div key={fee.id} className="glass-panel" style={{ padding: '24px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-glass)' }}>
              <div className="text-wrap-safe">
                <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{fee.package?.package_name || 'Standard Package'}</h3>
                {fee.package?.gst_percentage > 0 && (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ padding: '2px 6px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)', borderRadius: '4px', fontWeight: '600' }}>
                      {fee.package.gst_percentage}% GST Included
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {fee.payment_status === 'Paid' && <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Fully Paid</span>}
                  {fee.payment_status === 'Partial' && <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-orange)' }}>Partially Paid</span>}
                  {fee.payment_status === 'Pending' && <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)' }}>Pending</span>}
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button 
                  onClick={() => handlePrint(fee, null)}
                  className="btn-secondary" 
                  style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <App3DIcon name="print" size={17} /> Print Summary
                </button>
                {fee.payment_status !== 'Paid' ? (
                  <button 
                    onClick={() => setSelectedFee(fee)}
                    className="btn-primary" 
                    style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <App3DIcon name="money-bag" size={17} /> Collect Payment
                  </button>
                ) : resolvedBookStatus !== 'Issued' && (
                  <button
                    type="button"
                    onClick={() => openIssueBooksModal(fee.id)}
                    className={needsBookAttention ? 'btn-secondary book-alert-blink' : 'btn-primary'}
                    style={{
                      padding: '8px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: needsBookAttention ? 'var(--danger-badge-bg)' : undefined,
                      color: needsBookAttention ? 'var(--danger)' : undefined,
                      fontWeight: 700,
                    }}
                  >
                    {needsBookAttention && <span className="book-alert-dot" />}
                    <App3DIcon name="books" size={17} /> Issue Books
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '16px', marginBottom: '32px' }}>
              <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Base Amount</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{fee.total_amount}</div>
              </div>
              <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Discount</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--success)' }}>-₹{fee.discount}</div>
              </div>
              <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Net Payable</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{fee.final_amount}</div>
              </div>
              <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div style={{ fontSize: '12px', color: 'var(--success)', marginBottom: '4px' }}>Total Paid</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--success)' }}>₹{fee.paid_amount}</div>
              </div>
              <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <div style={{ fontSize: '12px', color: 'var(--accent-pink)', marginBottom: '4px' }}>Pending Balance</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--accent-pink)' }}>₹{fee.pending_amount}</div>
              </div>
            </div>

            <h4 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '16px', paddingBottom: '8px', borderBottom: '1px dashed var(--border-glass)' }}>Payment History</h4>
            
            {!fee.payments || fee.payments.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', fontStyle: 'italic' }}>No payments recorded yet.</p>
            ) : (
              <div className="table-responsive-wrapper">
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '540px' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-main)' }}>
                      <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Date</th>
                      <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Amount</th>
                      <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Mode</th>
                      <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Ref. No</th>
                      <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fee.payments.map((payment: any) => (
                      <tr key={payment.id} className="hover-row" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px', whiteSpace: 'nowrap' }}>{new Date(payment.payment_date).toLocaleDateString()}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--success)', fontSize: '14px', fontWeight: '600', whiteSpace: 'nowrap' }}>₹{payment.amount}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px', whiteSpace: 'nowrap' }}>{payment.payment_mode}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '14px' }}>{payment.reference_no || '-'}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button 
                            onClick={() => {
                              setPaymentToEdit(payment);
                              setSelectedFee(fee);
                            }}
                            style={{ background: 'transparent', border: 'none', color: 'var(--warning)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '600', marginRight: '12px' }}
                          >
                            <App3DIcon name="edit" size={15} /> Edit
                          </button>
                          <button 
                            onClick={() => handlePrint(fee, payment)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '600' }}
                          >
                            <App3DIcon name="print" size={15} /> Print Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
  return (
    <div className="page-transition" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      
      {/* Top Navigation Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', minWidth: 0 }}>
          <button 
            onClick={onBack}
            className="tab-button"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px' }}
          >
            <ArrowLeft size={16} /> Back to Directory
          </button>
          <div className="text-wrap-safe">
            <h1 className="page-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
              {studentData.first_name} {studentData.last_name}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary)', background: 'var(--primary-muted)', padding: '4px 10px', borderRadius: '6px' }}>
                {studentData.student_code}
              </span>
              {studentData.enrollment_no && (
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-cyan)', background: 'rgba(6, 182, 212, 0.15)', padding: '4px 10px', borderRadius: '6px' }} title="Enrollment No">
                  {studentData.enrollment_no}
                </span>
              )}
              {studentData.common_ent_no && (
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.15)', padding: '4px 10px', borderRadius: '6px' }} title="Common Ent No">
                  {studentData.common_ent_no}
                </span>
              )}
              {studentData.latest_admission_whatsapp_log && (
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: '700',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    background:
                      studentData.latest_admission_whatsapp_log.status === 'failed'
                        ? 'var(--danger-badge-bg)'
                        : studentData.latest_admission_whatsapp_log.status === 'skipped'
                        ? 'var(--warning-badge-bg)'
                        : 'rgba(16, 185, 129, 0.15)',
                    color:
                      studentData.latest_admission_whatsapp_log.status === 'failed'
                        ? 'var(--danger)'
                        : studentData.latest_admission_whatsapp_log.status === 'skipped'
                        ? 'var(--warning)'
                        : '#10b981',
                  }}
                  title={studentData.latest_admission_whatsapp_log.error_message || 'Admission WhatsApp status'}
                >
                  <App3DIcon name="whatsapp" size={14} />
                  WA: {studentData.latest_admission_whatsapp_log.status === 'sent' ? 'Sent' : studentData.latest_admission_whatsapp_log.status}
                </span>
              )}
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Enrolled Profile</span>
            </div>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {isBirthdayToday(studentData.dob) && (studentData.mobile || studentData.father_mobile || studentData.guardian_mobile) && (
            <>
              <button
                type="button"
                onClick={() => {
                  const fullName = `${studentData.first_name || ''} ${studentData.last_name || ''}`.trim();
                  const phone = studentData.mobile || studentData.father_mobile || studentData.guardian_mobile;
                  const waUrl = buildBirthdayWhatsAppUrl(fullName, phone, instituteProfile?.name);
                  if (waUrl) window.open(waUrl, '_blank', 'noopener,noreferrer');
                }}
                className="btn-secondary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <App3DIcon name="whatsapp" size={16} />
                Manual WhatsApp
              </button>
              {isBirthdayWishedToday || bdayWishedLocal ? (
                <span
                  title="Already wished via Auto WhatsApp today"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    fontSize: '13px',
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
                  {sendingBdayWa ? <AppLoader variant="button" /> : <App3DIcon name="whatsapp" size={16} />}
                  {sendingBdayWa ? 'Sending...' : 'Auto Send Wish'}
                </button>
              )}
            </>
          )}
          {canEditStudent && (
            <button
              type="button"
              onClick={handleResendAdmissionWhatsApp}
              disabled={sendingWa}
              className="btn-secondary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderColor: 'rgba(16, 185, 129, 0.45)',
                color: '#10b981',
              }}
            >
              {sendingWa ? <AppLoader variant="button" /> : <App3DIcon name="whatsapp" size={17} />}
              {sendingWa ? 'Sending...' : 'Resend Admission WhatsApp'}
            </button>
          )}
          <button 
            onClick={() => setIsEditModalOpen(true)}
            className="tab-button active"
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <App3DIcon name="edit" size={17} /> Edit Profile
          </button>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="profile-split-layout">
        
        {/* Left Navigation Sidebar */}
        <div className="glass-panel profile-sidebar-card">
          
          {/* Profile Photo Placeholder */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '24px', marginBottom: '24px' }}>
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--bg-main)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', border: '3px solid var(--primary)', boxShadow: '0 8px 16px rgba(109, 40, 217, 0.2)', overflow: 'hidden' }}>
              {studentData.photo ? (
                <a href={`${import.meta.env.VITE_API_BASE || ''}/storage/${studentData.photo}`} target="_blank" rel="noreferrer" style={{ width: '100%', height: '100%', display: 'block' }}>
                  <img src={`${import.meta.env.VITE_API_BASE || ''}/storage/${studentData.photo}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </a>
              ) : (
                <User size={48} color="var(--primary)" />
              )}
            </div>
            <span style={{ 
              display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '700', fontSize: '13px', padding: '6px 12px', borderRadius: '20px',
              color: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)',
              background: studentData.status === 'Completed' ? 'rgba(168, 85, 247, 0.1)' : studentData.status === 'Transfer' ? 'rgba(245, 158, 11, 0.1)' : studentData.status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : studentData.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)' }}></span>
              {studentData.status} Student
            </span>
          </div>

          {/* Navigation Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button 
              onClick={() => setActiveTab('personal')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'personal' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'personal' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'personal' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <User size={18} /> Personal Details
            </button>
            <button 
              onClick={() => setActiveTab('academics')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'academics' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'academics' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'academics' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <BookOpen size={18} /> Academics & Batches
            </button>
            <button 
              onClick={() => setActiveTab('fees')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'fees' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'fees' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'fees' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <DollarSign size={18} /> Fees & Payments
            </button>
          </div>
        </div>

        {/* Right Dynamic Content Pane */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {activeTab === 'personal' && renderPersonalTab()}
          {activeTab === 'academics' && renderAcademicsTab()}
          {activeTab === 'fees' && renderFeesTab()}
                            </div>
      </div>

      <StudentEditModal
        show={isEditModalOpen}
        studentData={studentData}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveEdit}
        triggerToast={triggerToast}
      />

      {selectedFee && (
        <PaymentModal 
          feeId={selectedFee.id}
          studentId={studentData.id}
          studentName={`${studentData.first_name} ${studentData.last_name}`}
          pendingAmount={Number(selectedFee.pending_amount)}
          editPayment={paymentToEdit}
          studentBookStatus={resolvedBookStatus}
          packageId={selectedFee.package_id ?? studentData.package_id}
          onClose={() => {
            setSelectedFee(null);
            setPaymentToEdit(null);
          }}
          onSuccess={() => {
            setSelectedFee(null);
            setPaymentToEdit(null);
            fetchStudent();
            onLowStockChanged?.();
            triggerToast(paymentToEdit ? 'Payment successfully updated!' : 'Payment successfully recorded!', 'success');
          }}
        />
      )}

      <IssueBookModal
        isOpen={isIssueBookModalOpen}
        onClose={() => setIsIssueBookModalOpen(false)}
        student={{
          id: studentData.id,
          name: `${studentData.first_name} ${studentData.last_name}`.trim(),
          enrollment_no: studentData.enrollment_no || studentData.student_code,
          package_id: studentData.package_id,
          package_name: studentData.package?.package_name,
        }}
        feeId={issueBookFeeId}
        onIssued={() => {
          fetchStudent();
          onLowStockChanged?.();
        }}
        triggerToast={triggerToast}
      />

      {/* Hidden Print Container injected into body */}
      {createPortal(
        <FeeReceiptPrint 
          feeData={printFee} 
          paymentData={printPayment} 
          studentData={studentData} 
        />,
        document.body
      )}
    </div>
  );
};

export default StudentProfilePage;
