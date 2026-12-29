import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, PlusCircle } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import AppLoader from '../AppLoader';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFormHotkeys } from '../../hooks/useFormHotkeys';
import {
  getStudentBookStatus,
  issueStudentBook,
  type PosItem,
  type PosRequiredBookItem,
  type StudentBooksResponse,
} from '../../services/posService';

interface IssueBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    id: number | string;
    name: string;
    enrollment_no?: string;
    package_id?: number | null;
    package_name?: string;
  } | null;
  feeId?: number | null;
  suggestedItemId?: number | null;
  onIssued: () => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const IssueBookModal: React.FC<IssueBookModalProps> = ({
  isOpen,
  onClose,
  student,
  feeId,
  suggestedItemId,
  onIssued,
  triggerToast,
}) => {
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [bookStatusData, setBookStatusData] = useState<StudentBooksResponse | null>(null);
  const [checkedBookIds, setCheckedBookIds] = useState<number[]>([]);
  const [showExtraPicker, setShowExtraPicker] = useState(false);
  const [extraBookId, setExtraBookId] = useState<string>('');
  const [issuedDate, setIssuedDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(isOpen && !isSubmitting, onClose);
  useFormHotkeys({
    isOpen,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  useEffect(() => {
    if (!isOpen || !student) return;
    setIssuedDate(new Date().toISOString().split('T')[0]);
    setRemarks('');
    setExtraBookId('');
    setShowExtraPicker(false);
    setCheckedBookIds([]);
    let active = true;
    setLoadingBooks(true);

    getStudentBookStatus(student.id)
      .then((res) => {
        if (!active) return;
        setBookStatusData(res);

        const defaultChecked = (res.required_books || [])
          .filter((b: PosRequiredBookItem) => !b.is_issued && b.current_stock > 0)
          .map((b: PosRequiredBookItem) => b.id);

        if (suggestedItemId && !defaultChecked.includes(suggestedItemId)) {
          const suggestedInReq = (res.required_books || []).find((b) => b.id === suggestedItemId);
          if (suggestedInReq && !suggestedInReq.is_issued && suggestedInReq.current_stock > 0) {
            defaultChecked.push(suggestedItemId);
          }
        }
        setCheckedBookIds(defaultChecked);

        if ((res.required_books || []).length === 0) {
          setShowExtraPicker(true);
          const fallback = (res.all_active_books || []).find((b) => b.current_stock > 0);
          if (fallback) setExtraBookId(String(fallback.id));
        }
      })
      .catch((err) => {
        if (active) triggerToast(err?.message || 'Failed to load student book checklist.', 'warning');
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, student, suggestedItemId, triggerToast]);

  if (!isOpen || !student) return null;

  const requiredBooks = bookStatusData?.required_books || [];
  const extraIssued = bookStatusData?.extra_issued_books || [];
  const allActiveBooks: PosItem[] = bookStatusData?.all_active_books || [];
  const requiredAndIssuedIds = new Set<number>([
    ...requiredBooks.map((b) => b.id),
    ...extraIssued.map((b) => b.id),
  ]);
  const additionalChoices = allActiveBooks.filter((b) => !requiredAndIssuedIds.has(b.id));

  const toggleBook = (id: number) => {
    setCheckedBookIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedIdsToIssue = Array.from(
    new Set([
      ...checkedBookIds,
      ...(extraBookId ? [Number(extraBookId)] : []),
    ])
  ).filter((id) => id > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIdsToIssue.length === 0) {
      triggerToast('Select at least one available book to issue.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await issueStudentBook({
        student_id: Number(student.id),
        pos_item_ids: selectedIdsToIssue,
        fee_id: feeId ?? null,
        quantity: 1,
        issued_date: issuedDate,
        remarks: remarks.trim() || undefined,
      });
      triggerToast(res.message || 'Books issued successfully!', 'success');
      onIssued();
      onClose();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to issue student books.', 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  const packageDisplayName = bookStatusData?.student?.package_name || student.package_name;

  return createPortal(
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3250,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div className="modern-modal-shell" style={{ maxWidth: '580px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="books" size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Issue Course Books Checklist
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                {student.name} {student.enrollment_no ? `• ${student.enrollment_no}` : ''}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" disabled={isSubmitting}>
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {packageDisplayName && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: 'var(--bg-main)',
                  border: '1px solid var(--border-glass)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  fontSize: '12.5px',
                  color: 'var(--text-secondary)',
                }}
              >
                <span>
                  Enrolled Package: <strong style={{ color: 'var(--primary)' }}>{packageDisplayName}</strong>
                </span>
                {bookStatusData && bookStatusData.required_count > 0 && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: '999px',
                      background:
                        bookStatusData.book_status === 'Issued'
                          ? 'var(--success-badge-bg)'
                          : bookStatusData.book_status === 'Partial'
                          ? 'var(--warning-badge-bg)'
                          : 'var(--danger-badge-bg)',
                      color:
                        bookStatusData.book_status === 'Issued'
                          ? 'var(--success)'
                          : bookStatusData.book_status === 'Partial'
                          ? 'var(--warning)'
                          : 'var(--danger)',
                    }}
                  >
                    {bookStatusData.issued_count}/{bookStatusData.required_count} Issued
                  </span>
                )}
              </div>
            )}

            {loadingBooks ? (
              <AppLoader variant="inline" label="Resolving package course books..." />
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      Package Required Books ({requiredBooks.length})
                    </label>
                    {requiredBooks.some((b) => !b.is_issued && b.current_stock > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          const allAvail = requiredBooks.filter((b) => !b.is_issued && b.current_stock > 0).map((b) => b.id);
                          setCheckedBookIds(checkedBookIds.length === allAvail.length ? [] : allAvail);
                        }}
                        style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        Toggle All Available
                      </button>
                    )}
                  </div>

                  {requiredBooks.length === 0 ? (
                    <div
                      style={{
                        padding: '12px',
                        borderRadius: '9px',
                        background: 'var(--bg-main)',
                        border: '1px dashed var(--border-glass)',
                        fontSize: '12.5px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      No Course Books mapped to this package/courses yet. Use the Additional Book selector below.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      {requiredBooks.map((book) => {
                        const outOfStock = book.current_stock <= 0;
                        const isChecked = book.is_issued || checkedBookIds.includes(book.id);
                        const disabled = book.is_issued || outOfStock;
                        return (
                          <label
                            key={book.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '10px',
                              padding: '10px 12px',
                              borderRadius: '10px',
                              border: `1px solid ${
                                book.is_issued
                                  ? 'var(--success-badge-border)'
                                  : isChecked
                                  ? 'var(--primary)'
                                  : 'var(--border-glass)'
                              }`,
                              background: book.is_issued
                                ? 'var(--success-badge-bg)'
                                : isChecked
                                ? 'var(--primary-muted)'
                                : 'var(--bg-main)',
                              cursor: disabled ? 'default' : 'pointer',
                              opacity: outOfStock && !book.is_issued ? 0.65 : 1,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={disabled}
                                onChange={() => !disabled && toggleBook(book.id)}
                                style={{ width: '16px', height: '16px', accentColor: book.is_issued ? 'var(--success)' : 'var(--primary)', flexShrink: 0 }}
                              />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                  {book.name}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                  {book.item_code}
                                </div>
                              </div>
                            </div>

                            {book.is_issued ? (
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '3px 9px',
                                  borderRadius: '999px',
                                  background: 'var(--bg-card)',
                                  border: '1px solid var(--success-badge-border)',
                                  color: 'var(--success)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                Issued {book.issued_date ? `(${book.issued_date})` : ''}
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '3px 9px',
                                  borderRadius: '999px',
                                  background: outOfStock || book.is_low_stock ? 'var(--danger)' : 'var(--success-badge-bg)',
                                  color: outOfStock || book.is_low_stock ? '#ffffff' : 'var(--success)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {outOfStock
                                  ? 'Out of Stock (0)'
                                  : book.is_low_stock
                                  ? `Low Stock: ${book.current_stock} ${book.unit} (${Math.max(0, book.low_stock_threshold - book.current_stock)} below min)`
                                  : `In Stock: ${book.current_stock} ${book.unit}`}
                                {(book.effective_packages_count ?? 0) > 1 ? ` • Shared: ${book.effective_packages_count} pkgs` : ''}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {extraIssued.length > 0 && (
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Additional issued: {extraIssued.map((e) => `${e.name} (${e.issued_date || 'Issued'})`).join(', ')}
                  </div>
                )}

                {/* Optional Additional / Unmapped Book */}
                <div>
                  {!showExtraPicker ? (
                    <button
                      type="button"
                      onClick={() => setShowExtraPicker(true)}
                      className="btn-secondary"
                      style={{ padding: '6px 11px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <PlusCircle size={14} /> Issue Additional / Unmapped Book
                    </button>
                  ) : (
                    <div className="form-group">
                      <label className="form-label">Additional / Unmapped Book (Optional)</label>
                      <select
                        className="glass-input"
                        value={extraBookId}
                        onChange={(e) => setExtraBookId(e.target.value)}
                      >
                        <option value="">-- None / Skip Additional Book --</option>
                        {additionalChoices.map((item) => (
                          <option key={item.id} value={String(item.id)} disabled={item.current_stock <= 0}>
                            {item.name} ({item.category}) — Stock: {item.current_stock} {item.unit}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Issue Date</label>
                <input type="date" className="glass-input" value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label">Remarks (Optional)</label>
                <input
                  type="text"
                  className="glass-input"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Received by student in person"
                />
              </div>
            </div>
          </div>

          <div className="modern-modal-footer" style={{ justifyContent: 'space-between' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || loadingBooks || selectedIdsToIssue.length === 0}
            >
              {isSubmitting ? <AppLoader variant="button" /> : <CheckCircle2 size={15} />}
              <span>
                {selectedIdsToIssue.length > 1
                  ? `Issue Selected Books (${selectedIdsToIssue.length})`
                  : selectedIdsToIssue.length === 1
                  ? 'Issue Selected Book (1)'
                  : 'Issue Selected Books (0)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default IssueBookModal;
