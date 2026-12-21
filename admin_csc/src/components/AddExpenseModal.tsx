import React, { useState, useEffect, useRef } from 'react';
import { X, Receipt, CheckCircle, AlertCircle, Save, Plus } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expenseData: any, options?: { keepOpen?: boolean }) => Promise<void>;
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
  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(isOpen, onClose);
  useFormHotkeys({
    isOpen,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !loading,
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toISOString().split('T')[0];

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        amountInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, editingExpense]);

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

  const handleSave = async (keepOpen = false) => {
    if (formRef.current && !formRef.current.reportValidity()) {
      return;
    }
    setLoading(true);
    try {
      await onSave(formData, { keepOpen });
      if (keepOpen && !editingExpense) {
        setFormData((prev) => ({
          ...prev,
          amount: '',
          reference_no: '',
          description: '',
        }));
        window.setTimeout(() => {
          amountInputRef.current?.focus();
        }, 40);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSave(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'var(--bg-modal-overlay, rgba(0, 0, 0, 0.55))', backdropFilter: 'blur(6px)',
      display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px'
    }}>
      <div className="modern-modal-shell" style={{ maxWidth: '620px' }}>
        {/* Header */}
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon" style={{ background: 'var(--danger-badge-bg)', borderColor: 'var(--danger-badge-border)', color: 'var(--danger)' }}>
              <Receipt size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                {editingExpense ? 'Edit Expense' : 'Record New Expense'}
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Track outgoing funds and operational costs.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close expense modal">
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modern-modal-body">
            <div className="responsive-grid-2" style={{ gap: '16px' }}>
              {/* Category */}
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Category <span className="required-star">*</span>
                </label>
                <select 
                  className="glass-input" 
                  style={{ width: '100%' }}
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value})}
                  required
                >
                  {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* Amount */}
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Amount (₹) <span className="required-star">*</span>
                </label>
                <input 
                  ref={amountInputRef}
                  type="number" step="0.01"
                  className="glass-input" 
                  style={{ width: '100%' }}
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={e => setFormData({...formData, amount: e.target.value})}
                  required
                />
              </div>

              {/* Expense Date */}
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Expense Date <span className="required-star">*</span>
                </label>
                <input 
                  type="date" 
                  className="glass-input" 
                  style={{ width: '100%' }}
                  value={formData.expense_date}
                  onChange={e => setFormData({...formData, expense_date: e.target.value})}
                  required
                />
                <div className="quick-pill-group" style={{ marginTop: '6px' }}>
                  <button
                    type="button"
                    className={`quick-pill${formData.expense_date === todayStr ? ' active' : ''}`}
                    onClick={() => setFormData({...formData, expense_date: todayStr})}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    className={`quick-pill${formData.expense_date === yesterdayStr ? ' active' : ''}`}
                    onClick={() => setFormData({...formData, expense_date: yesterdayStr})}
                  >
                    Yesterday
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Payment Method <span className="required-star">*</span>
                </label>
                <div className="quick-pill-group">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`quick-pill${formData.payment_method === m ? ' active' : ''}`}
                      onClick={() => setFormData({...formData, payment_method: m})}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reference No */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>Receipt / Ref No.</label>
                <input 
                  type="text" 
                  className="glass-input" 
                  style={{ width: '100%' }}
                  placeholder="e.g. TXN12345 or Bill No. 492"
                  value={formData.reference_no}
                  onChange={e => setFormData({...formData, reference_no: e.target.value})}
                />
              </div>

              {/* Description */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>Description</label>
                <textarea 
                  className="glass-input" 
                  style={{ width: '100%', minHeight: '72px', resize: 'vertical' }}
                  placeholder="Details about this expense..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                />
              </div>

              {/* Status */}
              <div style={{ gridColumn: '1 / -1', background: 'var(--bg-main)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: '10px' }}>Payment Status</label>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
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
                      style={{ accentColor: 'var(--warning)' }}
                    />
                    <span style={{ fontSize: '14px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <AlertCircle size={16} color="var(--warning)" /> Pending
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="modern-modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>
              <span>Cancel</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {!editingExpense && (
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="btn-secondary"
                  disabled={loading}
                >
                  <Plus size={16} />
                  <span>Save &amp; Add Another</span>
                </button>
              )}
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? (
                  <span className="spinner spinner-sm" />
                ) : <Save size={16} />}
                <span>{editingExpense ? 'Update Expense' : 'Save Expense'}</span>
                <kbd className="kbd-hint">Ctrl ↵</kbd>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddExpenseModal;
