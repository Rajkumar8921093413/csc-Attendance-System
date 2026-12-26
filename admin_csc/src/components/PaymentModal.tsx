import React, { useState, useRef, useEffect } from 'react';
import { X, DollarSign, Calendar, CreditCard, Receipt, BookOpen } from 'lucide-react';
import { feeService } from '../services/feeService';
import { getPosItems, type PosItem } from '../services/posService';
import { calculateCustomGST } from '../utils/gst';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';
import AppLoader from './AppLoader';

interface PaymentModalProps {
  feeId: number | string;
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
  studentName,
  pendingAmount,
  onClose,
  onSuccess,
  editPayment,
  studentBookStatus,
  packageId,
}) => {
  const [formData, setFormData] = useState({
    amount: editPayment ? editPayment.amount.toString() : pendingAmount.toString(),
    payment_date: editPayment ? editPayment.payment_date.split('T')[0] : new Date().toISOString().split('T')[0],
    payment_mode: editPayment ? editPayment.payment_mode : 'Cash',
    reference_no: editPayment ? (editPayment.reference_no || '') : ''
  });
  const [bookItems, setBookItems] = useState<PosItem[]>([]);
  const [issueBookNow, setIssueBookNow] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string>('');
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
  const showBookIssuanceOption = !editPayment && projectedPending === 0 && studentBookStatus !== 'Issued';

  useEffect(() => {
    if (!showBookIssuanceOption || bookItems.length > 0 || loadingBooks) return;
    let active = true;
    setLoadingBooks(true);
    getPosItems({ status: 'Active', category: 'Course Book', all: true })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.items) ? res.items : res.items?.data || [];
        setBookItems(list);
        const pkgMatch = packageId ? list.find((i) => Number(i.package_id) === Number(packageId)) : undefined;
        const fallback = list.find((i) => i.current_stock > 0) || list[0];
        const chosen = pkgMatch || fallback;
        if (chosen) {
          setSelectedBookId(String(chosen.id));
        }
      })
      .catch(() => {
        // silent fallback if POS catalog has no books yet
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });
    return () => {
      active = false;
    };
  }, [showBookIssuanceOption, bookItems.length, loadingBooks, packageId]);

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

      if (editPayment) {
        await feeService.updatePayment(editPayment.id, {
          amount: Number(formData.amount),
          payment_date: formData.payment_date,
          payment_mode: formData.payment_mode,
          reference_no: formData.reference_no
        });
      } else {
        await feeService.collectPayment({
          fee_id: feeId,
          amount: Number(formData.amount),
          payment_date: formData.payment_date,
          payment_mode: formData.payment_mode,
          reference_no: formData.reference_no,
          issue_book_item_id: showBookIssuanceOption && issueBookNow && selectedBookId ? Number(selectedBookId) : undefined,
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
      <div className="modern-modal-shell" style={{ maxWidth: '470px' }}>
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

            {showBookIssuanceOption && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '11px',
                  background: 'var(--bg-main)',
                  border: '1px solid var(--primary-glow)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={issueBookNow}
                    onChange={(e) => setIssueBookNow(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                  />
                  <BookOpen size={15} color="var(--primary)" />
                  <span>Full fees completed — Mark Book Given &amp; deduct stock now</span>
                </label>

                {issueBookNow && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {loadingBooks ? (
                      <AppLoader variant="inline" label="Loading course books..." />
                    ) : bookItems.length === 0 ? (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        No Course Book items found in POS Catalog yet.
                      </div>
                    ) : (
                      <>
                        <select
                          className="glass-input"
                          value={selectedBookId}
                          onChange={(e) => setSelectedBookId(e.target.value)}
                          required={issueBookNow}
                        >
                          <option value="">-- Select Course Book --</option>
                          {bookItems.map((b) => (
                            <option key={b.id} value={String(b.id)} disabled={b.current_stock <= 0}>
                              {b.name} — Stock: {b.current_stock} {b.unit}
                            </option>
                          ))}
                        </select>
                        {(() => {
                          const picked = bookItems.find((b) => String(b.id) === selectedBookId);
                          if (!picked) return null;
                          const isLow = picked.current_stock <= picked.low_stock_threshold;
                          return (
                            <span style={{ fontSize: '11.5px', fontWeight: 700, color: isLow ? 'var(--danger)' : 'var(--success)' }}>
                              {picked.current_stock <= 0
                                ? 'Out of stock! Please restock before issuing.'
                                : isLow
                                ? `Low Stock Warning: ${picked.current_stock} ${picked.unit} left`
                                : `In stock: ${picked.current_stock} ${picked.unit}`}
                            </span>
                          );
                        })()}
                      </>
                    )}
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
