import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2 } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import AppLoader from '../AppLoader';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFormHotkeys } from '../../hooks/useFormHotkeys';
import { getPosItems, issueStudentBook, type PosItem } from '../../services/posService';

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
  const [books, setBooks] = useState<PosItem[]>([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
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
    let active = true;
    setLoadingBooks(true);
    getPosItems({ status: 'Active', all: true })
      .then((res) => {
        if (!active) return;
        const allItems = Array.isArray(res.items) ? res.items : res.items?.data || [];
        const sorted = [...allItems].sort((a, b) => {
          const aBook = a.category === 'Course Book' ? 0 : 1;
          const bBook = b.category === 'Course Book' ? 0 : 1;
          if (aBook !== bBook) return aBook - bBook;
          return a.name.localeCompare(b.name);
        });
        setBooks(sorted);

        const matchedBySuggestion = suggestedItemId ? sorted.find((i) => i.id === suggestedItemId) : undefined;
        const matchedByPkg = student.package_id
          ? sorted.find((i) => Number(i.package_id) === Number(student.package_id))
          : undefined;
        const firstBook = sorted.find((i) => i.category === 'Course Book' && i.current_stock > 0) || sorted[0];

        const chosen = matchedBySuggestion || matchedByPkg || firstBook;
        setSelectedItemId(chosen ? String(chosen.id) : '');
      })
      .catch((err) => {
        if (active) triggerToast(err?.message || 'Failed to load books catalog.', 'warning');
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, student, suggestedItemId, triggerToast]);

  if (!isOpen || !student) return null;

  const selectedBook = books.find((b) => String(b.id) === selectedItemId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId) {
      triggerToast('Please select a book/item to issue.', 'warning');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await issueStudentBook({
        student_id: Number(student.id),
        pos_item_id: Number(selectedItemId),
        fee_id: feeId ?? null,
        quantity: 1,
        issued_date: issuedDate,
        remarks: remarks.trim() || undefined,
      });
      triggerToast(res.message || 'Book issued successfully!', 'success');
      onIssued();
      onClose();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to issue student book.', 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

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
      <div className="modern-modal-shell" style={{ maxWidth: '500px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="books" size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Issue Course Book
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
            {student.package_name && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: 'var(--bg-main)',
                  border: '1px solid var(--border-glass)',
                  fontSize: '12.5px',
                  color: 'var(--text-secondary)',
                }}
              >
                Enrolled Package: <strong style={{ color: 'var(--primary)' }}>{student.package_name}</strong>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Select Book / Kit <span className="required-star">*</span></label>
              {loadingBooks ? (
                <AppLoader variant="inline" label="Loading inventory catalog..." />
              ) : (
                <select
                  className="glass-input"
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  required
                >
                  <option value="">-- Select Book / Item --</option>
                  {books.map((item) => (
                    <option key={item.id} value={String(item.id)} disabled={item.current_stock <= 0}>
                      {item.name} ({item.category}) — Stock: {item.current_stock} {item.unit}
                    </option>
                  ))}
                </select>
              )}

              {selectedBook && (
                <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Code: {selectedBook.item_code}</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: selectedBook.current_stock <= selectedBook.low_stock_threshold ? 'var(--danger)' : 'var(--success)',
                    }}
                  >
                    {selectedBook.current_stock <= 0
                      ? 'Out of Stock (0)'
                      : selectedBook.current_stock <= selectedBook.low_stock_threshold
                      ? `Low Stock Warning: ${selectedBook.current_stock} left`
                      : `In Stock: ${selectedBook.current_stock} ${selectedBook.unit}`}
                  </span>
                </div>
              )}
            </div>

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

          <div className="modern-modal-footer" style={{ justifyContent: 'space-between' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || loadingBooks || !selectedBook || selectedBook.current_stock <= 0}
            >
              {isSubmitting ? <AppLoader variant="button" /> : <CheckCircle2 size={15} />}
              <span>Issue Book &amp; Deduct Stock</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default IssueBookModal;
