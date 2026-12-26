import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, Zap } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import AppLoader from '../AppLoader';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFormHotkeys } from '../../hooks/useFormHotkeys';
import { POS_CATEGORIES, createPosItem, updatePosItem, type PosItem } from '../../services/posService';
import type { PackageItem, CourseItem } from '../../types';

interface PosItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: PosItem | null;
  packages: PackageItem[];
  courses: CourseItem[];
  onSaved: (item: PosItem, addAnother: boolean) => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const PosItemModal: React.FC<PosItemModalProps> = ({
  isOpen,
  onClose,
  editingItem,
  packages,
  courses,
  onSaved,
  triggerToast,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('Course Book');
  const [packageId, setPackageId] = useState<string>('');
  const [courseId, setCourseId] = useState<string>('');
  const [unit, setUnit] = useState('pcs');
  const [defaultUnitCost, setDefaultUnitCost] = useState('0');
  const [currentStock, setCurrentStock] = useState('0');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [defaultSupplier, setDefaultSupplier] = useState('CSC Head Office');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const addAnotherRef = useRef(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(isOpen && !isSaving, onClose);
  useFormHotkeys({
    isOpen,
    onSubmit: () => {
      addAnotherRef.current = false;
      formRef.current?.requestSubmit();
    },
    enabled: !isSaving,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name || '');
      setCategory(editingItem.category || 'Course Book');
      setPackageId(editingItem.package_id ? String(editingItem.package_id) : '');
      setCourseId(editingItem.course_id ? String(editingItem.course_id) : '');
      setUnit(editingItem.unit || 'pcs');
      setDefaultUnitCost(String(editingItem.default_unit_cost ?? 0));
      setCurrentStock(String(editingItem.current_stock ?? 0));
      setLowStockThreshold(String(editingItem.low_stock_threshold ?? 10));
      setDefaultSupplier(editingItem.default_supplier || 'CSC Head Office');
      setStatus(editingItem.status || 'Active');
      setNotes(editingItem.notes || '');
    } else {
      setName('');
      setCategory('Course Book');
      setPackageId('');
      setCourseId('');
      setUnit('pcs');
      setDefaultUnitCost('0');
      setCurrentStock('0');
      setLowStockThreshold('10');
      setDefaultSupplier('CSC Head Office');
      setStatus('Active');
      setNotes('');
    }
    const timer = window.setTimeout(() => nameRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      triggerToast('Item name is required.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        package_id: packageId ? Number(packageId) : null,
        course_id: courseId ? Number(courseId) : null,
        unit: unit.trim() || 'pcs',
        default_unit_cost: Number(defaultUnitCost || 0),
        ...(editingItem ? {} : { current_stock: Math.max(0, parseInt(currentStock || '0', 10) || 0) }),
        low_stock_threshold: Math.max(0, parseInt(lowStockThreshold || '10', 10) || 0),
        default_supplier: defaultSupplier.trim() || 'CSC Head Office',
        status,
        notes: notes.trim() || null,
      };

      const res = editingItem
        ? await updatePosItem(editingItem.id, payload)
        : await createPosItem(payload);

      triggerToast(res.message || 'Item saved successfully.', 'success');
      const keepOpen = !editingItem && addAnotherRef.current;
      addAnotherRef.current = false;
      onSaved(res.item, keepOpen);
      if (keepOpen) {
        setName('');
        setCurrentStock('0');
        setNotes('');
        window.setTimeout(() => nameRef.current?.focus(), 40);
      } else {
        onClose();
      }
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to save item.', 'warning');
    } finally {
      setIsSaving(false);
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
      <div className="modern-modal-shell" style={{ maxWidth: '660px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {editingItem ? `Edit Item (${editingItem.item_code})` : 'New POS Inventory Item'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                Manage books, diaries, calendars, stationery, and stock thresholds.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" disabled={isSaving}>
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Item Name <span className="required-star">*</span></label>
                <input
                  ref={nameRef}
                  type="text"
                  className="glass-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. DCA Book Set / CSC 2027 Diary"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category <span className="required-star">*</span></label>
                <select className="glass-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {POS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Link Package (Auto-suggest for Student Books)</label>
                <select className="glass-input" value={packageId} onChange={(e) => setPackageId(e.target.value)}>
                  <option value="">— No Package Link —</option>
                  {packages.map((p) => (
                    <option key={p.id} value={String(p.id)}>{p.package_name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Link Course (Optional)</label>
                <select className="glass-input" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                  <option value="">— No Course Link —</option>
                  {courses.map((c) => (
                    <option key={c.id} value={String(c.id)}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="responsive-grid-4" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input type="text" className="glass-input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs / set / box" />
              </div>

              <div className="form-group">
                <label className="form-label">Default Unit Cost (₹)</label>
                <input type="number" min="0" step="0.01" className="glass-input" value={defaultUnitCost} onChange={(e) => setDefaultUnitCost(e.target.value)} />
              </div>

              {!editingItem ? (
                <div className="form-group">
                  <label className="form-label">Opening Stock</label>
                  <input type="number" min="0" className="glass-input" value={currentStock} onChange={(e) => setCurrentStock(e.target.value)} />
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Current Stock</label>
                  <input type="text" className="glass-input" value={`${editingItem.current_stock} ${editingItem.unit}`} disabled />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Low Stock Alert (&lt;=)</label>
                <input type="number" min="0" className="glass-input" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} />
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Default Supplier</label>
                <input type="text" className="glass-input" value={defaultSupplier} onChange={(e) => setDefaultSupplier(e.target.value)} placeholder="CSC Head Office" />
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="glass-input" value={status} onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea rows={2} className="glass-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional edition, rack location, or supplier notes..." />
            </div>
          </div>

          <div className="modern-modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSaving}>
              Cancel
            </button>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {!editingItem && (
                <button
                  type="submit"
                  className="btn-secondary"
                  disabled={isSaving}
                  onClick={() => {
                    addAnotherRef.current = true;
                  }}
                >
                  {isSaving ? <AppLoader variant="button" /> : <Zap size={15} />}
                  <span>Save &amp; Add Another</span>
                </button>
              )}
              <button
                type="submit"
                className="btn-primary"
                disabled={isSaving}
                onClick={() => {
                  addAnotherRef.current = false;
                }}
              >
                {isSaving ? <AppLoader variant="button" /> : <Save size={15} />}
                <span>{editingItem ? 'Save Changes' : 'Create Item'}</span>
                <kbd className="kbd-hint">Ctrl ↵</kbd>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default PosItemModal;
