import React, { useState } from 'react';
import { X, DollarSign, Calendar, CreditCard, Receipt } from 'lucide-react';
import { feeService } from '../services/feeService';
import { calculateCustomGST } from '../utils/gst';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface PaymentModalProps {
  feeId: number | string;
  studentName: string;
  pendingAmount: number;
  onClose: () => void;
  onSuccess: () => void;
  editPayment?: any;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ feeId, studentName, pendingAmount, onClose, onSuccess, editPayment }) => {
  const [formData, setFormData] = useState({
    amount: editPayment ? editPayment.amount.toString() : pendingAmount.toString(),
    payment_date: editPayment ? editPayment.payment_date.split('T')[0] : new Date().toISOString().split('T')[0],
    payment_mode: editPayment ? editPayment.payment_mode : 'Cash',
    reference_no: editPayment ? (editPayment.reference_no || '') : ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeKey(true, onClose);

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
          reference_no: formData.reference_no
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
    <div className="forgot-overlay" style={{ zIndex: 3000 }}>
      <div className="glass-panel" style={{ width: '400px', padding: '24px', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', color: 'var(--primary)' }}>
          <DollarSign size={24} />
          <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>
            {editPayment ? 'Edit Payment' : 'Collect Payment'}
          </h2>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
          {editPayment ? 'Update payment details for' : 'Record a new payment for'} <strong style={{ color: 'var(--primary)' }}>{studentName}</strong>. Pending balance: <strong style={{ color: 'var(--accent-pink)' }}>₹{pendingAmount}</strong>
        </p>

        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <DollarSign size={14} /> Amount to Pay (₹)
            </label>
            <input type="number" name="amount" className="glass-input" max={pendingAmount} min={1} required value={formData.amount} onChange={handleChange} />
            
            {/* Reverse GST Breakdown */}
            {Number(formData.amount) > 0 && (() => {
              const { baseFee, cgst, sgst } = calculateCustomGST(formData.amount);
              return (
                <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(16, 185, 129, 0.05)', border: '1px dashed rgba(16, 185, 129, 0.3)', borderRadius: '8px' }}>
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
              <Calendar size={14} /> Payment Date
            </label>
            <input type="date" name="payment_date" className="glass-input" required value={formData.payment_date} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CreditCard size={14} /> Payment Mode
            </label>
            <select name="payment_mode" className="glass-input" value={formData.payment_mode} onChange={handleChange}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Credit/Debit Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Receipt size={14} /> Reference No (Optional)
            </label>
            <input type="text" name="reference_no" className="glass-input" placeholder="Transaction ID, Cheque No, etc." value={formData.reference_no} onChange={handleChange} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="glass-btn primary" disabled={isSubmitting} style={{ width: '100%', padding: '12px' }}>
              {isSubmitting ? 'Processing...' : (editPayment ? 'Update Payment' : 'Confirm Payment')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentModal;
