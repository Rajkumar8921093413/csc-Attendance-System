import React, { useState, useEffect, useRef } from 'react';
import { Tag, X, Plus, Trash2, Save } from 'lucide-react';
import { offerService } from '../services/offerService';
import type { Offer } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

interface OfferModalProps {
  show: boolean;
  editingOffer: Offer | null;
  onClose: () => void;
  onSuccess: (offer: Offer) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const OfferModal: React.FC<OfferModalProps> = ({ show, editingOffer, onClose, onSuccess, triggerToast }) => {
  const [submitting, setSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  useEscapeKey(show, onClose);
  useFormHotkeys({
    isOpen: show,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !submitting,
  });

  useEffect(() => {
    if (show) {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [show, editingOffer]);
  const [formData, setFormData] = useState({
    offer_name: '',
    from_date: '',
    to_date: '',
    discount_percentage: '',
    is_merit_based: false,
    status: 'Active',
    merit_brackets: [] as { from_mark: string, to_mark: string, percentage: string }[]
  });

  useEffect(() => {
    if (show) {
      if (editingOffer) {
        setFormData({
          offer_name: editingOffer.offer_name,
          from_date: editingOffer.from_date,
          to_date: editingOffer.to_date,
          discount_percentage: editingOffer.discount_percentage ? editingOffer.discount_percentage.toString() : '',
          is_merit_based: editingOffer.is_merit_based,
          status: editingOffer.status || 'Active',
          merit_brackets: Array.isArray(editingOffer.merit_brackets) ? editingOffer.merit_brackets.map(b => ({
            from_mark: b.from_mark ? b.from_mark.toString() : '',
            to_mark: b.to_mark ? b.to_mark.toString() : '',
            percentage: b.percentage ? b.percentage.toString() : ''
          })) : []
        });
      } else {
        setFormData({
          offer_name: '',
          from_date: '',
          to_date: '',
          discount_percentage: '',
          is_merit_based: false,
          status: 'Active',
          merit_brackets: []
        });
      }
    }
  }, [show, editingOffer]);

  if (!show) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'radio') {
      setFormData(prev => ({ ...prev, [name]: value === 'true' }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const addBracket = () => {
    setFormData(prev => ({
      ...prev,
      merit_brackets: [...prev.merit_brackets, { from_mark: '', to_mark: '', percentage: '' }]
    }));
  };

  const updateBracket = (index: number, field: string, value: string) => {
    const updated = [...formData.merit_brackets];
    updated[index] = { ...updated[index], [field]: value };
    setFormData(prev => ({ ...prev, merit_brackets: updated }));
  };

  const removeBracket = (index: number) => {
    const updated = [...formData.merit_brackets];
    updated.splice(index, 1);
    setFormData(prev => ({ ...prev, merit_brackets: updated }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.offer_name.trim() || !formData.from_date || !formData.to_date) {
      triggerToast('Please fill all required fields.', 'info');
      return;
    }

    if (!formData.is_merit_based && !formData.discount_percentage) {
      triggerToast('Please provide a discount percentage.', 'info');
      return;
    }

    setSubmitting(true);
    
    const payload: any = { ...formData };
    if (payload.is_merit_based) {
      payload.discount_percentage = null;
    } else {
      payload.merit_brackets = [];
    }

    try {
      let savedOffer;
      if (editingOffer) {
        savedOffer = await offerService.updateOffer(editingOffer.id, payload);
        triggerToast('Offer updated successfully', 'success');
      } else {
        savedOffer = await offerService.createOffer(payload);
        triggerToast('Offer created successfully', 'success');
      }
      onSuccess(savedOffer);
      onClose();
    } catch (err: any) {
      triggerToast(err.message, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--bg-modal-overlay, rgba(0,0,0,0.6))', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
      <div className="modern-modal-shell fade-in" style={{ maxWidth: '650px' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <Tag size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingOffer ? 'Edit Offer' : 'Create New Offer'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Configure percentage discounts or merit-based scholarship brackets.
              </p>
            </div>
          </div>
          <button onClick={onClose} type="button" className="icon-button" aria-label="Close offer modal">
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }} noValidate>
          <div className="modern-modal-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Offer Name <span className="required-star">*</span></label>
                <input ref={nameInputRef} type="text" className="glass-input" name="offer_name" required value={formData.offer_name} onChange={handleChange} placeholder="e.g. Diwali Special" />
              </div>

              <div className="responsive-grid-3">
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">From Date <span className="required-star">*</span></label>
                  <input type="date" className="glass-input" name="from_date" required value={formData.from_date} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">To Date <span className="required-star">*</span></label>
                  <input type="date" className="glass-input" name="to_date" required value={formData.to_date} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Status <span className="required-star">*</span></label>
                  <select className="glass-input" name="status" value={formData.status} onChange={handleChange as any} required>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ margin: '4px 0' }}>
                <label className="form-label">Merit Based Offer?</label>
                <div style={{ display: 'flex', gap: '16px', marginTop: '6px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input type="radio" name="is_merit_based" value="true" checked={formData.is_merit_based === true} onChange={handleChange} />
                    <span>Yes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input type="radio" name="is_merit_based" value="false" checked={formData.is_merit_based === false} onChange={handleChange} />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {formData.is_merit_based ? (
                <div style={{ padding: '16px', background: 'var(--bg-main)', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <label style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>Merit Mark Brackets <span className="required-star">*</span></label>
                    <button type="button" onClick={addBracket} style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                      <Plus size={14} /> Add Bracket
                    </button>
                  </div>

                  {formData.merit_brackets.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No brackets added. Click "Add Bracket" to configure marks and discounts.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {formData.merit_brackets.map((bracket, index) => (
                        <div key={index} className="responsive-merit-row" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '8px' }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>From Mark</div>
                            <input type="number" required className="glass-input" placeholder="e.g. 400" value={bracket.from_mark} onChange={(e) => updateBracket(index, 'from_mark', e.target.value)} style={{ padding: '8px', width: '100%', minWidth: 0 }} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>To Mark</div>
                            <input type="number" required className="glass-input" placeholder="e.g. 500" value={bracket.to_mark} onChange={(e) => updateBracket(index, 'to_mark', e.target.value)} style={{ padding: '8px', width: '100%', minWidth: 0 }} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>% Offer</div>
                            <input type="number" required className="glass-input" placeholder="e.g. 30" value={bracket.percentage} onChange={(e) => updateBracket(index, 'percentage', e.target.value)} style={{ padding: '8px', width: '100%', minWidth: 0 }} />
                          </div>
                          <button type="button" onClick={() => removeBracket(index)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '4px', alignSelf: 'flex-end', marginBottom: '4px' }}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Discount Percentage (%) <span className="required-star">*</span></label>
                  <input type="number" className="glass-input" name="discount_percentage" required min="0" max="100" step="0.01" value={formData.discount_percentage} onChange={handleChange} placeholder="e.g. 15" />
                </div>
              )}
            </div>
          </div>

          <div className="modern-modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              <span>Cancel</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <button type="submit" className="btn-primary" disabled={submitting || (formData.is_merit_based && formData.merit_brackets.length === 0)}>
              {submitting ? (
                <span className="spinner spinner-sm" />
              ) : <Save size={16} />}
              <span>{editingOffer ? 'Save Offer Changes' : 'Create Offer'}</span>
              <kbd className="kbd-hint">Ctrl ↵</kbd>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OfferModal;
