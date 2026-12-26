import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Save } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import AppLoader from '../AppLoader';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFormHotkeys } from '../../hooks/useFormHotkeys';
import {
  SERVICE_ASSET_CATEGORIES,
  createPosService,
  updatePosServiceStatus,
  type PosServiceRecord,
} from '../../services/posService';

interface ServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingService?: PosServiceRecord | null;
  onSaved: () => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const ServiceModal: React.FC<ServiceModalProps> = ({
  isOpen,
  onClose,
  editingService,
  onSaved,
  triggerToast,
}) => {
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState<string>('CPU');
  const [assetTag, setAssetTag] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [vendorPhone, setVendorPhone] = useState('');
  const [sentOutDate, setSentOutDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');

  // Status update fields
  const [status, setStatus] = useState<'Sent Out' | 'In Progress' | 'Completed' | 'Scrapped'>('Sent Out');
  const [returnedDate, setReturnedDate] = useState('');
  const [serviceCost, setServiceCost] = useState('0');
  const [paymentStatus, setPaymentStatus] = useState<'Pending' | 'Paid'>('Pending');
  const [workDoneNotes, setWorkDoneNotes] = useState('');
  const [remarks, setRemarks] = useState('');
  const [syncToExpense, setSyncToExpense] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);

  useEscapeKey(isOpen && !isSaving, onClose);
  useFormHotkeys({
    isOpen,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSaving,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingService) {
      setAssetName(editingService.asset_name);
      setAssetCategory(editingService.asset_category);
      setAssetTag(editingService.asset_tag || '');
      setIssueDescription(editingService.issue_description);
      setVendorName(editingService.vendor_name);
      setVendorPhone(editingService.vendor_phone || '');
      setSentOutDate(editingService.sent_out_date?.split('T')[0] || '');
      setExpectedReturnDate(editingService.expected_return_date?.split('T')[0] || '');
      setStatus(editingService.status === 'Sent Out' ? 'Completed' : editingService.status);
      setReturnedDate(editingService.returned_date?.split('T')[0] || new Date().toISOString().split('T')[0]);
      setServiceCost(String(editingService.service_cost ?? 0));
      setPaymentStatus(editingService.payment_status || 'Paid');
      setWorkDoneNotes(editingService.work_done_notes || '');
      setRemarks('');
      setSyncToExpense(true);
    } else {
      setAssetName('');
      setAssetCategory('CPU');
      setAssetTag('');
      setIssueDescription('');
      setVendorName('');
      setVendorPhone('');
      setSentOutDate(new Date().toISOString().split('T')[0]);
      setExpectedReturnDate('');
      setStatus('Sent Out');
      setReturnedDate('');
      setServiceCost('0');
      setPaymentStatus('Pending');
      setWorkDoneNotes('');
      setRemarks('');
      setSyncToExpense(false);
    }
    const timer = window.setTimeout(() => firstInputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingService]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (editingService) {
        const res = await updatePosServiceStatus(editingService.id, {
          status,
          returned_date: status === 'Completed' ? (returnedDate || new Date().toISOString().split('T')[0]) : (returnedDate || undefined),
          service_cost: Number(serviceCost || 0),
          payment_status: paymentStatus,
          work_done_notes: workDoneNotes.trim() || undefined,
          remarks: remarks.trim() || undefined,
          sync_to_expense: syncToExpense && Number(serviceCost || 0) > 0,
        });
        triggerToast(res.message || 'Service ticket updated.', 'success');
      } else {
        const res = await createPosService({
          asset_name: assetName.trim(),
          asset_category: assetCategory,
          asset_tag: assetTag.trim() || undefined,
          issue_description: issueDescription.trim(),
          vendor_name: vendorName.trim(),
          vendor_phone: vendorPhone.trim() || undefined,
          sent_out_date: sentOutDate,
          expected_return_date: expectedReturnDate || undefined,
          status: 'Sent Out',
          service_cost: Number(serviceCost || 0),
          payment_status: paymentStatus,
          sync_to_expense: syncToExpense && Number(serviceCost || 0) > 0,
        });
        triggerToast(res.message || 'Hardware service ticket logged.', 'success');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to save service record.', 'warning');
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
      <div className="modern-modal-shell" style={{ maxWidth: '640px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--warning-badge-bg)' }}>
              <App3DIcon name="gear" size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {editingService ? `Update Service (${editingService.service_code})` : 'Send Hardware Item Out for Service'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                {editingService ? `${editingService.asset_name} • Vendor: ${editingService.vendor_name}` : 'Track lab CPUs, monitors, UPS, printers, and repair costs.'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" disabled={isSaving}>
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {!editingService ? (
              <>
                <div className="form-group">
                  <label className="form-label">Asset Category <span className="required-star">*</span></label>
                  <div className="quick-pill-group">
                    {SERVICE_ASSET_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`quick-pill ${assetCategory === cat ? 'active' : ''}`}
                        onClick={() => setAssetCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="responsive-grid-2" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Asset Name <span className="required-star">*</span></label>
                    <input
                      ref={firstInputRef}
                      type="text"
                      className="glass-input"
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                      placeholder="e.g. Lab 1 - PC 04 CPU"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Asset Tag / Serial No</label>
                    <input
                      type="text"
                      className="glass-input"
                      value={assetTag}
                      onChange={(e) => setAssetTag(e.target.value)}
                      placeholder="e.g. CSC-LAB1-PC04"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Problem / Issue Description <span className="required-star">*</span></label>
                  <textarea
                    rows={2}
                    className="glass-input"
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                    placeholder="e.g. SMPS failure / No display output / SSD replacement needed"
                    required
                  />
                </div>

                <div className="responsive-grid-2" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Service Vendor / Technician <span className="required-star">*</span></label>
                    <input
                      type="text"
                      className="glass-input"
                      value={vendorName}
                      onChange={(e) => setVendorName(e.target.value)}
                      placeholder="e.g. Sri Murugan Systems"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vendor Phone</label>
                    <input
                      type="text"
                      className="glass-input"
                      value={vendorPhone}
                      onChange={(e) => setVendorPhone(e.target.value)}
                      placeholder="10-digit mobile"
                    />
                  </div>
                </div>

                <div className="responsive-grid-2" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Sent Out Date <span className="required-star">*</span></label>
                    <input type="date" className="glass-input" value={sentOutDate} onChange={(e) => setSentOutDate(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Return Date</label>
                    <input type="date" className="glass-input" value={expectedReturnDate} onChange={(e) => setExpectedReturnDate(e.target.value)} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Update Status</label>
                  <div className="quick-pill-group">
                    {(['Sent Out', 'In Progress', 'Completed', 'Scrapped'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`quick-pill ${status === st ? 'active' : ''}`}
                        onClick={() => setStatus(st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="responsive-grid-3" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Return Date</label>
                    <input type="date" className="glass-input" value={returnedDate} onChange={(e) => setReturnedDate(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Cost (₹)</label>
                    <input
                      ref={firstInputRef}
                      type="number"
                      min="0"
                      step="0.01"
                      className="glass-input"
                      value={serviceCost}
                      onChange={(e) => setServiceCost(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Status</label>
                    <select className="glass-input" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as 'Pending' | 'Paid')}>
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Work Done / Parts Replaced</label>
                  <textarea
                    rows={2}
                    className="glass-input"
                    value={workDoneNotes}
                    onChange={(e) => setWorkDoneNotes(e.target.value)}
                    placeholder="e.g. Replaced 450W SMPS and cleaned motherboard fan"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Timeline Log Note (Optional)</label>
                  <input
                    type="text"
                    className="glass-input"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Additional remark for maintenance timeline..."
                  />
                </div>

                {Number(serviceCost || 0) > 0 && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                      cursor: 'pointer',
                      fontSize: '13px',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={syncToExpense}
                      onChange={(e) => setSyncToExpense(e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                    />
                    <span>Sync cost (₹{Number(serviceCost || 0).toLocaleString('en-IN')}) to Expenses Tracking (&quot;Hardware &amp; Service Maintenance&quot;)</span>
                  </label>
                )}
              </>
            )}
          </div>

          <div className="modern-modal-footer" style={{ justifyContent: 'space-between' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSaving}>
              {isSaving ? <AppLoader variant="button" /> : <Save size={15} />}
              <span>{editingService ? 'Update Service Record' : 'Log Outward Service'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default ServiceModal;
