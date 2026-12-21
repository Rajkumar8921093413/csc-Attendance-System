import React, { useState, useEffect, useRef } from 'react';
import { X, Save, Clock, Plus, Search, Package } from 'lucide-react';
import type { PackageItem } from '../types';
import { courseService } from '../services/courseService';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

interface PackageModalProps {
  show: boolean;
  editingPackage?: PackageItem | null;
  onClose: () => void;
  onSubmit: (payload: {
    package_name: string;
    description: string;
    original_amount: number;
    discount_amount: number;
    gst_percentage: number;
    final_amount: number;
    duration_hours: number;
    daily_hours: number;
    status: string;
    course_ids: number[];
  }) => Promise<void>;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const PackageModal: React.FC<PackageModalProps> = ({
  show,
  editingPackage,
  onClose,
  onSubmit,
  triggerToast
}) => {
  const [packageName, setPackageName] = useState('');
  const [description, setDescription] = useState('');
  const [durationHours, setDurationHours] = useState<number>(1);
  const [dailyHours, setDailyHours] = useState<number>(2);
  const [originalAmount, setOriginalAmount] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [gstPercentage, setGstPercentage] = useState<number>(0);
  const [status, setStatus] = useState('Active');
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [selectedCourseObjs, setSelectedCourseObjs] = useState<{id: string, name: string}[]>([]);
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<{id: string, name: string}[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  useEscapeKey(show, onClose);
  useFormHotkeys({
    isOpen: show,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  useEffect(() => {
    if (show) {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [show, editingPackage]);

  // Derived final amount
  const subtotal = Math.max(0, originalAmount - discountAmount);
  const gstAmount = subtotal * (gstPercentage / 100);
  const finalAmount = subtotal + gstAmount;

  useEffect(() => {
    if (show && editingPackage) {
      setPackageName(editingPackage.package_name);
      setDescription(editingPackage.description || '');
      setDurationHours(editingPackage.duration_hours);
      setDailyHours(editingPackage.daily_hours);
      setOriginalAmount(editingPackage.original_amount);
      setDiscountAmount(editingPackage.discount_amount);
      setGstPercentage(editingPackage.gst_percentage || 0);
      setStatus(editingPackage.status);
      
      const initialCourses = editingPackage.courses?.map((c: any) => ({ id: c.id.toString(), name: c.course_name || c.name })) || [];
      setSelectedCourseObjs(initialCourses);
      setSelectedCourseIds(initialCourses.map(c => Number(c.id)));
      setCourseSearchTerm('');
    } else if (show && !editingPackage) {
      setPackageName('');
      setDescription('');
      setDurationHours(1);
      setDailyHours(2);
      setOriginalAmount(0);
      setDiscountAmount(0);
      setGstPercentage(0);
      setStatus('Active');
      setSelectedCourseIds([]);
      setSelectedCourseObjs([]);
      setCourseSearchTerm('');
    }
  }, [show, editingPackage]);

  useEffect(() => {
    if (!show) return;
    const fetchCourses = async () => {
      try {
        const res = await courseService.getCoursesList(courseSearchTerm);
        setSearchResults(res);
      } catch (err) {
        console.error(err);
      }
    };
    const timer = setTimeout(() => {
      fetchCourses();
    }, 300);
    return () => clearTimeout(timer);
  }, [courseSearchTerm, show]);

  if (!show) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim() || durationHours <= 0 || dailyHours <= 0 || originalAmount < 0) {
      triggerToast('Please fill in all required valid fields.', 'info');
      return;
    }
    
    if (selectedCourseIds.length === 0) {
      triggerToast('Please select at least one course for the package.', 'info');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        package_name: packageName.trim(),
        description: description.trim(),
        original_amount: originalAmount,
        discount_amount: discountAmount,
        gst_percentage: gstPercentage,
        final_amount: finalAmount,
        duration_hours: durationHours,
        daily_hours: dailyHours,
        status: status.toLowerCase(),
        course_ids: selectedCourseIds
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCourseSelection = (courseObj: {id: string, name: string}) => {
    const courseId = Number(courseObj.id);
    setSelectedCourseIds(prev => 
      prev.includes(courseId) ? prev.filter(id => id !== courseId) : [...prev, courseId]
    );
    setSelectedCourseObjs(prev => 
      prev.some(c => Number(c.id) === courseId) ? prev.filter(c => Number(c.id) !== courseId) : [...prev, courseObj]
    );
  };

  const displayedCourses = [
    ...selectedCourseObjs,
    ...searchResults.filter(sr => !selectedCourseObjs.some(sc => sc.id === sr.id))
  ];

  return (
    <div className="forgot-overlay" style={{ padding: '16px' }}>
      <div className="modern-modal-shell page-transition" style={{ maxWidth: '580px' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <Package size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingPackage ? 'Edit Package' : 'Create New Package'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Bundle multiple courses and configure pricing structure.
              </p>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close package modal">
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Package Name <span className="required-star">*</span></label>
              <input 
                ref={nameInputRef}
                type="text" 
                className="glass-input" 
                placeholder="e.g. Full Stack Masterclass"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea 
                className="glass-input" 
                placeholder="Briefly describe what this package offers..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                style={{ resize: 'none' }}
              />
            </div>

            {/* Pricing Row */}
            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Original Fee (₹) <span className="required-star">*</span></label>
                <input 
                  type="number" 
                  className="glass-input" 
                  value={originalAmount || ''}
                  onChange={(e) => setOriginalAmount(Number(e.target.value))}
                  min="0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Discount (₹)</label>
                <input 
                  type="number" 
                  className="glass-input" 
                  value={discountAmount || ''}
                  onChange={(e) => setDiscountAmount(Number(e.target.value))}
                  min="0"
                />
              </div>
              <div className="form-group">
                <label className="form-label">GST (%)</label>
                <input 
                  type="number" 
                  className="glass-input" 
                  value={gstPercentage || ''}
                  onChange={(e) => setGstPercentage(Number(e.target.value))}
                  min="0"
                  max="100"
                />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ color: 'var(--primary)' }}>Final Fee (₹)</label>
                <div className="glass-input" style={{ background: 'var(--primary-muted)', borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: '700', display: 'flex', alignItems: 'center' }}>
                  ₹{finalAmount.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Duration & Daily Hours Row */}
            <div className="responsive-grid-2">
              <div className="form-group">
                  <label className="form-label">Duration (Hours) <span className="required-star">*</span></label>
                  <div className="input-wrapper" style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                    <Clock className="input-icon" size={18} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                    <input
                      type="number"
                      min="1"
                      className="glass-input"
                      style={{ paddingLeft: '35px' }}
                      value={durationHours}
                      onChange={(e) => setDurationHours(parseInt(e.target.value) || 1)}
                      required
                    />
                  </div>
              </div>
              <div className="form-group">
                <label className="form-label">Daily Hours <span className="required-star">*</span></label>
                <input 
                  type="number" 
                  className="glass-input" 
                  value={dailyHours || ''}
                  onChange={(e) => setDailyHours(Number(e.target.value))}
                  min="0.5"
                  step="0.5"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="glass-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="form-group" style={{ marginTop: '4px' }}>
              <label className="form-label">Included Courses <span className="required-star">*</span></label>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>Select the courses you want to bundle into this package.</p>
              
              <div style={{ position: 'relative', marginBottom: '8px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={courseSearchTerm}
                  onChange={(e) => setCourseSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px 6px 30px',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: '6px',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    outline: 'none'
                  }}
                />
              </div>

              <div className="custom-scrollbar" style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '8px', 
                maxHeight: '160px', 
                overflowY: 'auto', 
                background: 'var(--bg-input)', 
                padding: '12px', 
                borderRadius: '8px',
                border: '1px solid var(--border-glass)'
              }}>
                {displayedCourses.length > 0 ? (
                  displayedCourses.map(course => (
                    <label key={course.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '13px' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedCourseIds.includes(Number(course.id))}
                        onChange={() => toggleCourseSelection(course)}
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                      />
                      {course.name}
                    </label>
                  ))
                ) : (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '10px 0' }}>
                    No courses match your search.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="modern-modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              <span>Cancel</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="spinner spinner-sm" />
              ) : editingPackage ? (
                <Save size={16} />
              ) : (
                <Plus size={16} />
              )}
              <span>
                {isSubmitting 
                  ? (editingPackage ? 'Saving...' : 'Creating...') 
                  : (editingPackage ? 'Save Changes' : 'Create Package')
                }
              </span>
              <kbd className="kbd-hint">Ctrl ↵</kbd>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PackageModal;
