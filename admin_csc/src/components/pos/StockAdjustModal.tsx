import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Save } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import AppLoader from '../AppLoader';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFormHotkeys } from '../../hooks/useFormHotkeys';
import { adjustPosItem, type PosItem } from '../../services/posService';

interface StockAdjustModalProps {
  item: PosItem | null;
  onClose: () => void;
  onSaved: () => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const StockAdjustModal: React.FC<StockAdjustModalProps> = ({ item, onClose, onSaved, triggerToast }) => {
  const [movementType, setMovementType] = useState<'GENERAL_OUT' | 'ADJUSTMENT_OUT' | 'ADJUSTMENT_IN'>('GENERAL_OUT');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(Boolean(item) && !isSubmitting, onClose);
  useFormHotkeys({
    isOpen: Boolean(item),
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  useEffect(() => {
    if (!item) return;
    setMovementType('GENERAL_OUT');
    setQuantity('1');
    setNotes('');
  }, [item]);

  if (!item) return null;

  const qtyNum = Math.max(0, parseInt(quantity || '0', 10) || 0);
  const isOut = movementType !== 'ADJUSTMENT_IN';
  const projectedStock = isOut ? item.current_stock - qtyNum : item.current_stock + qtyNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyNum <= 0) {
      triggerToast('Quantity must be at least 1.', 'warning');
      return;
    }
    if (projectedStock < 0) {
      triggerToast(`Insufficient stock (${item.current_stock} available).`, 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await adjustPosItem(item.id, {
        movement_type: movementType,
        quantity: qtyNum,
        notes: notes.trim() || undefined,
      });
      triggerToast(res.message || 'Stock adjusted.', 'success');
      onSaved();
      onClose();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to adjust stock.', 'warning');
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
        zIndex: 3200,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div className="modern-modal-shell" style={{ maxWidth: '480px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="filter" size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Adjust / Distribute Stock
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                {item.name} ({item.item_code})
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" disabled={isSubmitting}>
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '13px',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Stock Projection</span>
              <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: projectedStock <= item.low_stock_threshold ? 'var(--danger)' : 'var(--success)' }}>
                {item.current_stock} {item.unit} → {projectedStock} {item.unit}
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Movement Type</label>
              <div className="quick-pill-group">
                <button
                  type="button"
                  className={`quick-pill ${movementType === 'GENERAL_OUT' ? 'active' : ''}`}
                  onClick={() => setMovementType('GENERAL_OUT')}
                >
                  Staff / Guest Distribute (-Out)
                </button>
                <button
                  type="button"
                  className={`quick-pill ${movementType === 'ADJUSTMENT_OUT' ? 'active' : ''}`}
                  onClick={() => setMovementType('ADJUSTMENT_OUT')}
                >
                  Damage / Audit Deduct (-Out)
                </button>
                <button
                  type="button"
                  className={`quick-pill ${movementType === 'ADJUSTMENT_IN' ? 'active' : ''}`}
                  onClick={() => setMovementType('ADJUSTMENT_IN')}
                >
                  Stock Correction (+In)
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Quantity ({item.unit})</label>
              <input
                type="number"
                min="1"
                max={isOut ? item.current_stock : undefined}
                className="glass-input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Reason / Issued To</label>
              <input
                type="text"
                className="glass-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Diaries distributed to trainers / Office calendar display"
              />
            </div>
          </div>

          <div className="modern-modal-footer" style={{ justifyContent: 'space-between' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting || projectedStock < 0}>
              {isSubmitting ? <AppLoader variant="button" /> : <Save size={15} />}
              <span>Confirm Update</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default StockAdjustModal;
