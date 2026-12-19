import React, { useState, useEffect } from 'react';
import { X, Receipt, CheckCircle, AlertCircle, Save } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expenseData: any) => Promise<void>;
  editingExpense?: any;
}

const EXPENSE_CATEGORIES = [
  'Rent',
  'Utilities',
  'Salary',
  'Marketing',
  'Office Supplies',
  'Maintenance',
  'Internet',
  'Travel',
  'Events',
  'Others'
];

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Credit Card', 'Cheque'];

const AddExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingExpense
}) => {
  const [formData, setFormData] = useState({
    category: EXPENSE_CATEGORIES[0],
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
    payment_method: PAYMENT_METHODS[0],
    reference_no: '',
    description: '',
    status: 'Paid'
  });

  const [loading, setLoading] = useState(false);
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (editingExpense) {
      setFormData({
        category: editingExpense.category,
        amount: editingExpense.amount,
        expense_date: editingExpense.expense_date,
        payment_method: editingExpense.payment_method || PAYMENT_METHODS[0],
        reference_no: editingExpense.reference_no || '',
        description: editingExpense.description || '',
        status: editingExpense.status || 'Paid'
      });
    } else {
      setFormData({
        category: EXPENSE_CATEGORIES[0],
        amount: '',
        expense_date: new Date().toISOString().split('T')[0],
        payment_method: PAYMENT_METHODS[0],
        reference_no: '',
        description: '',
        status: 'Paid'
      });
    }
  }, [editingExpense, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave(formData);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)',
      display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
    }}>
      <div className="glass-panel" style={{
        width: '100%', maxWidth: '600px', padding: '0', 
        overflow: 'hidden', animation: 'scaleIn 0.3s ease-out',
        position: 'relative'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 32px', borderBottom: '1px solid var(--border-glass)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', color: 'var(--accent-pink)' }}>
              <Receipt size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                {editingExpense ? 'Edit Expense' : 'Record New Expense'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                Track outgoing funds and operational costs.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{ 
              background: 'none', border: 'none', color: 'var(--text-muted)', 
              cursor: 'pointer', padding: '8px', borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'none'}
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          <div className="responsive-grid-2" style={{ gap: '20px', marginBottom: '20px' }}>
            
            {/* Category */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>Category *</label>
              <select 
                className="glass-input" 
                style={{ width: '100%', padding: '10px', borderRadius: '8px' }}
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value})}
                required
              >
                {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>Amount (₹) *</label>
              <input 
                type="number" step="0.01"
                className="glass-input" 
                style={{ width: '100%', padding: '10px', borderRadius: '8px' }}
                placeholder="0.00"
                value={formData.amount}
                onChange={e => setFormData({...formData, amount: e.target.value})}
                required
              />
            </div>

            {/* Expense Date */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>Expense Date *</label>
              <input 
                type="date" 
                className="glass-input" 
                style={{ width: '100%', padding: '10px', borderRadius: '8px' }}
                value={formData.expense_date}
                onChange={e => setFormData({...formData, expense_date: e.target.value})}
                required
              />
            </div>

            {/* Payment Method */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>Payment Method *</label>
              <select 
                className="glass-input" 
                style={{ width: '100%', padding: '10px', borderRadius: '8px' }}
                value={formData.payment_method}
                onChange={e => setFormData({...formData, payment_method: e.target.value})}
                required
              >
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            {/* Reference No */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>Receipt / Ref No.</label>
              <input 
                type="text" 
                className="glass-input" 
                style={{ width: '100%', padding: '10px', borderRadius: '8px' }}
                placeholder="e.g. TXN12345 or Bill No. 492"
                value={formData.reference_no}
                onChange={e => setFormData({...formData, reference_no: e.target.value})}
              />
            </div>

            {/* Description */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>Description</label>
              <textarea 
                className="glass-input" 
                style={{ width: '100%', padding: '10px', borderRadius: '8px', minHeight: '80px', resize: 'vertical' }}
                placeholder="Details about this expense..."
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
              />
            </div>

            {/* Status */}
            <div style={{ gridColumn: '1 / -1', background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '12px' }}>Payment Status</label>
              <div style={{ display: 'flex', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="status" 
                    value="Paid"
                    checked={formData.status === 'Paid'}
                    onChange={() => setFormData({...formData, status: 'Paid'})}
                    style={{ accentColor: 'var(--success)' }}
                  />
                  <span style={{ fontSize: '14px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={16} color="var(--success)" /> Paid
                  </span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="status" 
                    value="Pending"
                    checked={formData.status === 'Pending'}
                    onChange={() => setFormData({...formData, status: 'Pending'})}
                    style={{ accentColor: 'var(--accent-orange)' }}
                  />
                  <span style={{ fontSize: '14px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertCircle size={16} color="var(--accent-orange)" /> Pending
                  </span>
                </label>
              </div>
            </div>

          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '32px' }}>
            <button 
              type="button" 
              onClick={onClose} 
              className="btn-secondary" 
              style={{ padding: '10px 24px' }}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary" 
              style={{ padding: '10px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
              disabled={loading}
            >
              {loading ? (
                <span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
              ) : <Save size={18} />}
              {editingExpense ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddExpenseModal;
