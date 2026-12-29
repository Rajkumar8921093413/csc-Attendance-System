import React, { useState, useRef, useEffect } from 'react';
import { X, DollarSign, Calendar, CreditCard, Receipt, BookOpen } from 'lucide-react';
import { feeService } from '../services/feeService';
import { getStudentBookStatus, type PosItem, type PosRequiredBookItem } from '../services/posService';
import { calculateCustomGST } from '../utils/gst';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';
import AppLoader from './AppLoader';

interface PaymentModalProps {
  feeId: number | string;
  studentId?: number | string | null;
  studentName: string;
  pendingAmount: number;
  onClose: () => void;
  onSuccess: () => void;
  editPayment?: any;
  studentBookStatus?: string;
  packageId?: number | null;
}

const PaymentModal: React.FC<PaymentModalProps> = ({
  feeId,
  studentId,
  studentName,
  pendingAmount,
  onClose,
  onSuccess,
  editPayment,
  studentBookStatus,
  packageId: _packageId,
}) => {
  const [formData, setFormData] = useState({
    amount: editPayment ? editPayment.amount.toString() : pendingAmount.toString(),
    payment_date: editPayment ? editPayment.payment_date.split('T')[0] : new Date().toISOString().split('T')[0],
    payment_mode: editPayment ? editPayment.payment_mode : 'Cash',
    reference_no: editPayment ? (editPayment.reference_no || '') : '',
    receipt_no: editPayment ? (editPayment.receipt_no || '') : '',
    manual_bill_no: editPayment ? (editPayment.manual_bill_no || '') : '',
    bill_notes: editPayment ? (editPayment.bill_notes || '') : '',
  });
  const [autoReceiptNo, setAutoReceiptNo] = useState<boolean>(!editPayment?.receipt_no);
  const [requiredBooks, setRequiredBooks] = useState<PosRequiredBookItem[]>([]);
  const [fallbackBooks, setFallbackBooks] = useState<PosItem[]>([]);
  const [checkedBookIds, setCheckedBookIds] = useState<number[]>([]);
  const [selectedFallbackBookId, setSelectedFallbackBookId] = useState<string>('');
  const [booksLoaded, setBooksLoaded] = useState(false);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(true, onClose);
  useFormHotkeys({
    isOpen: true,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      amountInputRef.current?.focus();
      amountInputRef.current?.select();
    }, 40);
    return () => window.clearTimeout(timer);
  }, []);

  const projectedPending = Math.max(0, pendingAmount - Number(formData.amount || 0));
  const showBookIssuanceOption = !editPayment && projectedPending === 0 && studentBookStatus !== 'Issued' && Boolean(studentId);

  useEffect(() => {
    if (!showBookIssuanceOption || booksLoaded || loadingBooks || !studentId) return;
    let active = true;
    setLoadingBooks(true);
    getStudentBookStatus(studentId)
      .then((res) => {
        if (!active) return;
        const req = res.required_books || [];
        setRequiredBooks(req);
        setFallbackBooks(res.all_active_books || []);
        setCheckedBookIds(req.filter((b) => !b.is_issued && b.current_stock > 0).map((b) => b.id));
        setBooksLoaded(true);
      })
      .catch(() => {
        // silent fallback if POS books fetch fails or restricted
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });
    return () => {
      active = false;
    };
  }, [showBookIssuanceOption, booksLoaded, loadingBooks, studentId]);

  const maxAllowed = editPayment ? pendingAmount + Number(editPayment.amount) : pendingAmount;
  const quickAmountChips = [
    { label: 'Full Pending', value: maxAllowed },
    { label: '50%', value: Math.round(maxAllowed / 2) },
    { label: '₹1,000', value: 1000 },
    { label: '₹2,000', value: 2000 },
  ].filter(
    (chip, idx, arr) =>
      chip.value > 0 &&
      chip.value <= maxAllowed &&
      arr.findIndex((c) => c.value === chip.value) === idx
  );
  const paymentModes = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const maxAllowed = editPayment ? pendingAmount + Number(editPayment.amount) : pendingAmount;
      if (Number(formData.amount) <= 0 || Number(formData.amount) > maxAllowed) {
        throw new Error(`Amount must be between 1 and ${maxAllowed}`);
      }

      const receiptPayload = autoReceiptNo
        ? undefined
        : formData.receipt_no.trim() || undefined;

      if (editPayment) {
        await feeService.updatePayment(editPayment.id, {
          amount: Number(formData.amount),
          payment_date: formData.payment_date,
          payment_mode: formData.payment_mode,
          reference_no: formData.reference_no,
          receipt_no: receiptPayload,
          manual_bill_no: formData.manual_bill_no.trim() || undefined,
          bill_notes: formData.bill_notes.trim() || undefined,
        });
      } else {
        const selectedBookIds = showBookIssuanceOption
          ? Array.from(
              new Set([
                ...checkedBookIds,
                ...(selectedFallbackBookId ? [Number(selectedFallbackBookId)] : []),
              ])
            ).filter((id) => id > 0)
          : [];

        await feeService.collectPayment({
          fee_id: feeId,
          amount: Number(formData.amount),
          payment_date: formData.payment_date,
          payment_mode: formData.payment_mode,
          reference_no: formData.reference_no,
          receipt_no: receiptPayload,
          manual_bill_no: formData.manual_bill_no.trim() || undefined,
          bill_notes: formData.bill_notes.trim() || undefined,
          issue_book_item_ids: selectedBookIds.length > 0 ? selectedBookIds : undefined,
        });
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to process payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="forgot-overlay" style={{ zIndex: 3000, padding: '16px' }}>
      <div className="modern-modal-shell" style={{ maxWidth: '540px' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <DollarSign size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {editPayment ? 'Edit Payment' : 'Collect Payment'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--primary)' }}>{studentName}</strong> &bull; Pending:{' '}
                <strong style={{ color: 'var(--danger)' }}>₹{pendingAmount.toLocaleString('en-IN')}</strong>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close payment modal">
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {error && (
              <div style={{ background: 'var(--danger-badge-bg)', border: '1px solid var(--danger-badge-border)', color: 'var(--danger)', padding: '10px 14px', borderRadius: '8px', fontSize: '13px' }}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <DollarSign size={14} /> Amount to Pay (₹) <span className="required-star">*</span>
              </label>
              <input
                ref={amountInputRef}
                type="number"
                name="amount"
                className="glass-input"
                max={maxAllowed}
                min={1}
                required
                value={formData.amount}
                onChange={handleChange}
              />

              {quickAmountChips.length > 0 && (
                <div className="quick-pill-group" style={{ marginTop: '6px' }}>
                  {quickAmountChips.map((chip) => {
                    const isActive = Number(formData.amount) === chip.value;
                    return (
                      <button
                        key={chip.label}
                        type="button"
                        className={`quick-pill${isActive ? ' active' : ''}`}
                        onClick={() => setFormData((prev) => ({ ...prev, amount: chip.value.toString() }))}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Reverse GST Breakdown */}
              {Number(formData.amount) > 0 && (() => {
                const { baseFee, cgst, sgst } = calculateCustomGST(formData.amount);
                return (
                  <div style={{ marginTop: '10px', padding: '12px', background: 'rgba(16, 185, 129, 0.05)', border: '1px dashed rgba(16, 185, 129, 0.3)', borderRadius: '8px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: '600' }}>TAX BREAKDOWN (18% GST Included)</div>
                    <div style={{ display: 'flex', gap: '16px', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Base Fee</div>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{baseFee.toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>CGST 9%</div>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)' }}>₹{cgst.toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>SGST 9%</div>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)' }}>₹{sgst.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={14} /> Payment Date <span className="required-star">*</span>
              </label>
              <input type="date" name="payment_date" className="glass-input" required value={formData.payment_date} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CreditCard size={14} /> Payment Mode
              </label>
              <div className="quick-pill-group">
                {paymentModes.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`quick-pill${formData.payment_mode === mode ? ' active' : ''}`}
                    onClick={() => setFormData((prev) => ({ ...prev, payment_mode: mode }))}
                  >
                    {mode === 'Card' ? 'Credit/Debit Card' : mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Receipt size={14} /> Reference No (Optional)
              </label>
              <input type="text" name="reference_no" className="glass-input" placeholder="Transaction ID, Cheque No, etc." value={formData.reference_no} onChange={handleChange} />
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <label className="form-label" style={{ margin: 0 }}>Payment Receipt Code</label>
                  <button
                    type="button"
                    className={`quick-pill${autoReceiptNo ? ' active' : ''}`}
                    style={{ padding: '2px 8px', fontSize: '10.5px' }}
                    onClick={() => setAutoReceiptNo((v) => !v)}
                  >
                    {autoReceiptNo ? 'Auto: CSC-YYYY-XXXX' : 'Manual Code'}
                  </button>
                </div>
                {autoReceiptNo ? (
                  <div
                    style={{
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-main)',
                      border: '1px dashed var(--border-glass)',
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                      fontFamily: 'monospace',
                    }}
                  >
                    Auto-generated ({`CSC-${new Date().getFullYear()}-XXXX`})
                  </div>
                ) : (
                  <input
                    type="text"
                    name="receipt_no"
                    className="glass-input"
                    placeholder={`e.g. CSC-${new Date().getFullYear()}-0042`}
                    value={formData.receipt_no}
                    onChange={handleChange}
                    maxLength={60}
                  />
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Manual / HO Bill No (Optional)</label>
                <input
                  type="text"
                  name="manual_bill_no"
                  className="glass-input"
                  placeholder="e.g. HO-BK-1042"
                  value={formData.manual_bill_no}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Bill Notes (Printed on Receipt)</label>
              <textarea
                name="bill_notes"
                className="glass-input"
                placeholder="Optional note printed on invoice (e.g. Term 1 installment, scholarship remark)"
                value={formData.bill_notes}
                onChange={handleChange}
                rows={2}
                style={{ minHeight: '56px', resize: 'vertical' }}
                maxLength={1000}
              />
            </div>

            {showBookIssuanceOption && (
              <div
                className="book-alert-blink"
                style={{
                  padding: '12px 14px',
                  borderRadius: '11px',
                  background: 'var(--danger-badge-bg)',
                  border: '1px solid var(--danger)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 800, color: 'var(--danger)' }}>
                  <span className="book-alert-dot" />
                  <BookOpen size={15} />
                  <span>Full Fees Completed! Select books to issue now:</span>
                </div>

                {loadingBooks ? (
                  <AppLoader variant="inline" label="Loading package course books..." />
                ) : requiredBooks.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {requiredBooks.map((book) => {
                      const out = book.current_stock <= 0;
                      const isChecked = book.is_issued || checkedBookIds.includes(book.id);
                      const disabled = book.is_issued || out;
                      return (
                        <label
                          key={book.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            padding: '7px 10px',
                            borderRadius: '8px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border-glass)',
                            cursor: disabled ? 'default' : 'pointer',
                            opacity: out && !book.is_issued ? 0.65 : 1,
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={disabled}
                              onChange={() =>
                                setCheckedBookIds((prev) =>
                                  prev.includes(book.id) ? prev.filter((x) => x !== book.id) : [...prev, book.id]
                                )
                              }
                              style={{ width: '15px', height: '15px', accentColor: 'var(--primary)' }}
                            />
                            <span>{book.name}</span>
                          </span>
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: '999px',
                              background: book.is_issued
                                ? 'var(--success-badge-bg)'
                                : out || book.is_low_stock
                                ? 'var(--danger)'
                                : 'var(--success-badge-bg)',
                              color: book.is_issued
                                ? 'var(--success)'
                                : out || book.is_low_stock
                                ? '#ffffff'
                                : 'var(--success)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {book.is_issued
                              ? 'Already Issued'
                              : out
                              ? 'Out of Stock (0)'
                              : book.is_low_stock
                              ? `Low Stock: ${book.current_stock} ${book.unit} (${Math.max(0, book.low_stock_threshold - book.current_stock)} below min)`
                              : `In Stock: ${book.current_stock} ${book.unit}`}
                            {!book.is_issued && (book.effective_packages_count ?? 0) > 1
                              ? ` • Shared: ${book.effective_packages_count} pkgs`
                              : ''}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : fallbackBooks.length > 0 ? (
                  <select
                    className="glass-input"
                    value={selectedFallbackBookId}
                    onChange={(e) => setSelectedFallbackBookId(e.target.value)}
                  >
                    <option value="">-- Skip / Select Book to Issue (Optional) --</option>
                    {fallbackBooks.map((b) => (
                      <option key={b.id} value={String(b.id)} disabled={b.current_stock <= 0}>
                        {b.name} — Stock: {b.current_stock} {b.unit}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    No books mapped to this package yet. You can still issue books from POS or Fees after payment.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="modern-modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              <span>Cancel</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting && <AppLoader variant="button" />}
              <span>{isSubmitting ? 'Processing...' : (editPayment ? 'Update Payment' : 'Confirm Payment')}</span>
              <kbd className="kbd-hint">Ctrl ↵</kbd>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentModal;
