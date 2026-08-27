import React, { useState, useEffect } from 'react';
import { X, Plus, Save } from 'lucide-react';
import type { StaffMember } from '../types';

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
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    }
  }, [show, editingStaff]);

  if (!show) return null;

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
        role_id: roleId
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="forgot-overlay">
      <div className="glass-panel page-transition" style={{ width: '560px', padding: '32px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="forgot-header">
          <h3 className="forgot-title">{editingStaff ? 'Edit Instructor Profile' : 'Add New Instructor'}</h3>
          <button className="forgot-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="login-form" style={{ gap: '14px' }}>
          <div className="login-form-group">
            <label className="login-label">Full Name *</label>
            <input 
              type="text" 
              placeholder="e.g. Dr. R. Vignesh" 
              className="glass-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="login-form-group">
            <label className="login-label">Assign Role *</label>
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Academic Email *</label>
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
              <label className="login-label">Mobile Number *</label>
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Gender *</label>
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
              <label className="login-label">Date of Birth *</label>
              <input 
                type="date" 
                className="glass-input"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Department *</label>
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
              <label className="login-label">Designation *</label>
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Qualification *</label>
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Salary (Monthly INR) *</label>
              <input 
                type="number" 
                className="glass-input"
                value={salary}
                onChange={(e) => setSalary(Number(e.target.value))}
                required
              />
            </div>
            
            <div className="login-form-group">
              <label className="login-label">Joining Date *</label>
              <input 
                type="date" 
                className="glass-input"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Shift Start Time <span style={{ color: 'var(--accent-pink)' }}>*</span></label>
              <input 
                type="time" 
                className="glass-input"
                value={shiftTimeFrom}
                onChange={(e) => setShiftTimeFrom(e.target.value)}
              />
            </div>
            
            <div className="login-form-group">
              <label className="login-label">Shift End Time <span style={{ color: 'var(--accent-pink)' }}>*</span></label>
              <input 
                type="time" 
                className="glass-input"
                value={shiftTimeTo}
                onChange={(e) => setShiftTimeTo(e.target.value)}
              />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Emergency Contact *</label>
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
            <label className="login-label">Permanent Address *</label>
            <textarea 
              placeholder="Enter permanent house address..." 
              className="glass-input"
              style={{ minHeight: '60px', resize: 'vertical' }}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="login-submit-btn" style={{ marginTop: '6px' }} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="pulse-indicator" style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'spin 1s linear infinite' }}></div>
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
          </button>
        </form>
      </div>
    </div>
  );
};

export default StaffModal;
