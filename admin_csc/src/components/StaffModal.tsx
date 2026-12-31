import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, Plus, Save, UserCheck, BookOpen, Search, Check } from 'lucide-react';
import type { StaffMember } from '../types';
import { courseService } from '../services/courseService';
import { groupCoursesByCategory } from '../utils/courseCategories';
import AppLoader from './AppLoader';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

interface StaffModalProps {
  show: boolean;
  editingStaff?: StaffMember | null;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    email: string;
    mobile: string;
    gender: string;
    dob: string;
    department: string;
    designation: string;
    qualification: string;
    experience?: string;
    salary: number;
    joining_date: string;
    emergency_contact: string;
    address: string;
    shift_time_from?: string;
    shift_time_to?: string;
    role_id: number;
    course_ids?: number[];
  }) => Promise<void>;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const StaffModal: React.FC<StaffModalProps> = ({
  show,
  editingStaff,
  onClose,
  onSubmit,
  triggerToast
}) => {
  const [name, setName] = useState('');
  useEscapeKey(show, onClose);
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [gender, setGender] = useState('Male');
  const [dob, setDob] = useState('');
  const [department, setDepartment] = useState('Software Engineering');
  const [designation, setDesignation] = useState('Java Trainer');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState('');
  const [salary, setSalary] = useState<number>(30000);
  const [joiningDate, setJoiningDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [emergencyContact, setEmergencyContact] = useState('');
  const [address, setAddress] = useState('');
  const [shiftTimeFrom, setShiftTimeFrom] = useState('');
  const [shiftTimeTo, setShiftTimeTo] = useState('');
  const [roleId, setRoleId] = useState<number>(0);
  const [roles, setRoles] = useState<any[]>([]);
  const [allCourses, setAllCourses] = useState<{ id: string; name: string; level?: string | null }[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [courseSearch, setCourseSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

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
  }, [show, editingStaff]);

  useEffect(() => {
    // Fetch roles
    const fetchRoles = async () => {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE ?? '';
        const token = sessionStorage.getItem('csc_token');
        const res = await fetch(`${API_BASE}/api/roles`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setRoles(data.data.filter((r: any) => r.role_name !== 'Super Admin'));
        }
      } catch (err) {
        console.error('Failed to fetch roles');
      }
    };
    fetchRoles();
  }, []);

  useEffect(() => {
    if (!show) return;
    let active = true;
    setCoursesLoading(true);
    courseService
      .getCoursesList('', undefined, true)
      .then((list) => {
        if (active) setAllCourses(list);
      })
      .catch(() => {
        // silent fallback
      })
      .finally(() => {
        if (active) setCoursesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [show]);

  useEffect(() => {
    if (show && editingStaff) {
      setName(editingStaff.name);
      setEmail(editingStaff.email);
      setMobile(editingStaff.mobile);
      setGender(editingStaff.gender || 'Male');
      setDob(editingStaff.dob || '');
      setDepartment(editingStaff.department || '');
      setDesignation(editingStaff.designation || '');
      setQualification(editingStaff.qualification || '');
      setExperience(editingStaff.experience || '');
      setSalary(editingStaff.salary || 30000);
      setJoiningDate(editingStaff.joining_date || new Date().toISOString().split('T')[0]);
      setEmergencyContact(editingStaff.emergency_contact || '');
      setAddress(editingStaff.address || '');
      // Format backend times (e.g., "09:00:00") to HTML input time ("09:00")
      setShiftTimeFrom(editingStaff.shift_time_from ? editingStaff.shift_time_from.substring(0, 5) : '');
      setShiftTimeTo(editingStaff.shift_time_to ? editingStaff.shift_time_to.substring(0, 5) : '');
      setRoleId(editingStaff.user?.role_id || 0);
      setSelectedCourseIds(
        Array.isArray(editingStaff.courses)
          ? editingStaff.courses.map((c) => Number(c.id)).filter((id) => id > 0)
          : []
      );
      setCourseSearch('');
    } else if (show && !editingStaff) {
      setName('');
      setEmail('');
      setMobile('');
      setGender('Male');
      setDob('');
      setDepartment('Software Engineering');
      setDesignation('Java Trainer');
      setQualification('');
      setExperience('');
      setSalary(30000);
      const today = new Date();
      setJoiningDate(today.toISOString().split('T')[0]);
      setEmergencyContact('');
      setAddress('');
      setShiftTimeFrom('09:00');
      setShiftTimeTo('18:00');
      setRoleId(0);
      setSelectedCourseIds([]);
      setCourseSearch('');
    }
  }, [show, editingStaff]);

  const visibleCourses = useMemo(
    () =>
      allCourses.filter((c) =>
        !courseSearch.trim() ? true : c.name.toLowerCase().includes(courseSearch.trim().toLowerCase())
      ),
    [allCourses, courseSearch]
  );

  const groupedVisibleCourses = useMemo(
    () => groupCoursesByCategory(visibleCourses),
    [visibleCourses]
  );

  const handleSelectAllVisibleCourses = () => {
    const visibleIds = visibleCourses.map((c) => Number(c.id)).filter((id) => id > 0);
    setSelectedCourseIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const handleClearSelectedCourses = () => {
    setSelectedCourseIds([]);
  };

  if (!show) return null;

  const toggleCourseEligibility = (courseId: number) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !name.trim() || 
      !email.trim() || 
      !mobile.trim() || 
      !dob.trim() || 
      !department.trim() || 
      !designation.trim() || 
      !qualification.trim() || 
      !emergencyContact.trim() || 
      !address.trim() ||
      !shiftTimeFrom.trim() ||
      !shiftTimeTo.trim() ||
      !roleId
    ) {
      triggerToast('Please fill in all required fields.', 'info');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        gender,
        dob,
        department: department.trim(),
        designation: designation.trim(),
        qualification: qualification.trim(),
        experience: experience.trim() || undefined,
        salary: Number(salary) || 0,
        joining_date: joiningDate,
        emergency_contact: emergencyContact.trim(),
        address: address.trim(),
        shift_time_from: shiftTimeFrom,
        shift_time_to: shiftTimeTo,
        role_id: roleId,
        course_ids: selectedCourseIds,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="forgot-overlay" style={{ padding: '16px' }}>
      <div className="modern-modal-shell page-transition" style={{ maxWidth: '580px' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <UserCheck size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingStaff ? 'Edit Instructor Profile' : 'Add New Instructor'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Configure staff role, shift timing, compensation, and contact details.
              </p>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close staff modal">
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="login-form-group">
              <label className="login-label">Full Name <span className="required-star">*</span></label>
              <input 
                ref={nameInputRef}
                type="text" 
                placeholder="e.g. Dr. R. Vignesh" 
                className="glass-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="login-form-group">
              <label className="login-label">Assign Role <span className="required-star">*</span></label>
              <select 
                className="simulator-select" 
                value={roleId} 
                onChange={(e) => setRoleId(Number(e.target.value))}
                required
              >
                <option value={0} disabled>Select Role...</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.role_name}</option>
                ))}
              </select>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                This role determines sidebar access and permissions. A default password 'password' will be created.
              </p>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="login-form-group">
                <label className="login-label">Academic Email <span className="required-star">*</span></label>
                <input 
                  type="email" 
                  placeholder="vignesh@example.com" 
                  className="glass-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              
              <div className="login-form-group">
                <label className="login-label">Mobile Number <span className="required-star">*</span></label>
                <input 
                  type="text" 
                  placeholder="+91 99887 76655" 
                  className="glass-input"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="login-form-group">
                <label className="login-label">Gender <span className="required-star">*</span></label>
                <select 
                  className="simulator-select" 
                  value={gender} 
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              
              <div className="login-form-group">
                <label className="login-label">Date of Birth <span className="required-star">*</span></label>
                <input 
                  type="date" 
                  className="glass-input"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="login-form-group">
                <label className="login-label">Department <span className="required-star">*</span></label>
                <input 
                  type="text" 
                  placeholder="e.g. Software Engineering" 
                  className="glass-input"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                />
              </div>
              
              <div className="login-form-group">
                <label className="login-label">Designation <span className="required-star">*</span></label>
                <input 
                  type="text" 
                  placeholder="e.g. Senior Java Trainer" 
                  className="glass-input"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Eligible Courses Multi-Select Chips Grouped by Category */}
            <div
              className="login-form-group"
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <label className="login-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <BookOpen size={14} style={{ color: 'var(--primary)' }} />
                  <span>Eligible Courses (Can Teach)</span>
                </label>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--primary)' }}>
                    Selected: {selectedCourseIds.length} / {allCourses.length}
                  </span>
                  <button
                    type="button"
                    className="glass-btn glass-btn-sm"
                    onClick={handleSelectAllVisibleCourses}
                    disabled={visibleCourses.length === 0}
                    style={{ height: '26px', padding: '0 8px', fontSize: '11px' }}
                  >
                    Select All
                  </button>
                  {selectedCourseIds.length > 0 && (
                    <button
                      type="button"
                      className="glass-btn glass-btn-sm"
                      onClick={handleClearSelectedCourses}
                      style={{ height: '26px', padding: '0 8px', fontSize: '11px', color: 'var(--danger)' }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div style={{ position: 'relative', marginBottom: '10px' }}>
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="glass-input"
                  placeholder="Search courses (e.g. Java, Python, Tally, React)..."
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  style={{ paddingLeft: '30px', height: '36px', fontSize: '12.5px' }}
                />
              </div>

              {coursesLoading ? (
                <AppLoader variant="inline" label="Loading full course catalog..." />
              ) : groupedVisibleCourses.length === 0 ? (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No matching courses found.</span>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '210px', overflowY: 'auto', paddingRight: '2px' }}>
                  {groupedVisibleCourses.map((group) => (
                    <div key={group.category}>
                      <div style={{ fontSize: '10.5px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: '5px' }}>
                        {group.category} ({group.items.length})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {group.items.map((course) => {
                          const cId = Number(course.id);
                          const isSelected = selectedCourseIds.includes(cId);
                          return (
                            <button
                              key={course.id}
                              type="button"
                              onClick={() => toggleCourseEligibility(cId)}
                              className={`quick-pill${isSelected ? ' active' : ''}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}
                            >
                              {isSelected && <Check size={12} />}
                              <span>{course.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="login-form-group">
                <label className="login-label">Qualification <span className="required-star">*</span></label>
                <input 
                  type="text" 
                  placeholder="e.g. M.E. in Computer Science" 
                  className="glass-input"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  required
                />
              </div>
              
              <div className="login-form-group">
                <label className="login-label">Experience (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. 5 Years" 
                  className="glass-input"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                />
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="login-form-group">
                <label className="login-label">Salary (Monthly INR) <span className="required-star">*</span></label>
                <input 
                  type="number" 
                  className="glass-input"
                  value={salary}
                  onChange={(e) => setSalary(Number(e.target.value))}
                  required
                />
              </div>
              
              <div className="login-form-group">
                <label className="login-label">Joining Date <span className="required-star">*</span></label>
                <input 
                  type="date" 
                  className="glass-input"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="login-form-group">
                <label className="login-label">Shift Start Time <span className="required-star">*</span></label>
                <input 
                  type="time" 
                  className="glass-input"
                  value={shiftTimeFrom}
                  onChange={(e) => setShiftTimeFrom(e.target.value)}
                />
              </div>
              
              <div className="login-form-group">
                <label className="login-label">Shift End Time <span className="required-star">*</span></label>
                <input 
                  type="time" 
                  className="glass-input"
                  value={shiftTimeTo}
                  onChange={(e) => setShiftTimeTo(e.target.value)}
                />
              </div>
            </div>

            <div className="login-form-group">
              <label className="login-label">Emergency Contact <span className="required-star">*</span></label>
              <input 
                type="text" 
                placeholder="e.g. Spouses No: +91 99887 76600" 
                className="glass-input"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                required
              />
            </div>

            <div className="login-form-group">
              <label className="login-label">Permanent Address <span className="required-star">*</span></label>
              <textarea 
                placeholder="Enter permanent house address..." 
                className="glass-input"
                style={{ minHeight: '60px', resize: 'vertical' }}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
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
              ) : editingStaff ? (
                <Save size={16} />
              ) : (
                <Plus size={16} />
              )}
              <span>
                {isSubmitting 
                  ? (editingStaff ? 'Saving Changes...' : 'Registering Instructor...') 
                  : (editingStaff ? 'Save Changes' : 'Create & Register Instructor')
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

export default StaffModal;
