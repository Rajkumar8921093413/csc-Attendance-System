import React, { useState } from 'react';
import { X, DollarSign, Calendar, CreditCard, Receipt } from 'lucide-react';
import { feeService } from '../services/feeService';

interface PaymentModalProps {
  feeId: number | string;
  studentName: string;
  pendingAmount: number;
  onClose: () => void;
  onSuccess: () => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ feeId, studentName, pendingAmount, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    amount: pendingAmount.toString(),
    payment_date: new Date().toISOString().split('T')[0],
    payment_mode: 'Cash',
    reference_no: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (Number(formData.amount) <= 0 || Number(formData.amount) > pendingAmount) {
        throw new Error(`Amount must be between 1 and ${pendingAmount}`);
      }

      await feeService.collectPayment({
        fee_id: feeId,
        amount: Number(formData.amount),
        payment_date: formData.payment_date,
        payment_mode: formData.payment_mode,
        reference_no: formData.reference_no
      });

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
          <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>Collect Payment</h2>
        </div>

        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Recording payment for <strong>{studentName}</strong>. Pending balance: <strong style={{ color: 'var(--accent-pink)' }}>₹{pendingAmount}</strong>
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
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Processing...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentModal;
