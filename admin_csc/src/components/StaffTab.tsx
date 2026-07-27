import React, { useState } from 'react';
import { 
  Plus, 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  Award, 
  Briefcase, 
  DollarSign, 
  ShieldAlert, 
  Clock, 
  User, 
  CheckCircle,
  Shield,
  Save,
  Check,
  Edit,
  Search
} from 'lucide-react';
import type { StaffMember } from '../types';
import { staffService } from '../services/staffService';

interface StaffTabProps {
  staff: StaffMember[];
  staffLoading: boolean;
  hasMoreStaff?: boolean;
  loadMore?: () => void;
  onAddStaffTrigger: () => void;
  onEditStaffTrigger: (staff: StaffMember) => void;
}

const StaffTab: React.FC<StaffTabProps> = ({ staff, staffLoading, hasMoreStaff, loadMore, onAddStaffTrigger, onEditStaffTrigger }) => {
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Sync selectedStaff with updates from the parent staff list (e.g., after an edit)
  React.useEffect(() => {
    if (selectedStaff) {
      const updatedMatch = staff.find(s => s.id === selectedStaff.id);
      if (updatedMatch) {
        // Merge updated base details while preserving fetched relational data (batches, attendance)
        setSelectedStaff(prev => prev ? { ...prev, ...updatedMatch } : null);
      }
    }
  }, [staff]);
  
  // Permissions State
  const [savingPermissions, setSavingPermissions] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({
    dashboard: true,
    students: true,
    attendance: true,
    batches: false,
    fees: false,
    reports: true,
    settings: false
  });

  const handleSavePermissions = async () => {
    if (!selectedStaff) return;
    setSavingPermissions(true);
    setSaveSuccess(false);
    try {
      await staffService.updateStaffPermissions(selectedStaff.id, permissions);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingPermissions(false);
    }
  };

  const togglePermission = (key: string) => {
    setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleViewProfile = async (stf: StaffMember) => {
    setSelectedStaff({
      ...stf,
      batches: [],
      attendance: []
    });
    setDetailsLoading(true);
    try {
      const fullDetails = await staffService.getStaffDetails(stf.id);
      setSelectedStaff(fullDetails);
      setPermissions(fullDetails.permissions || {
        dashboard: true,
        students: true,
        attendance: true,
        batches: stf.id !== '2',
        fees: stf.id === '2',
        reports: true,
        settings: false
      });
    } catch (err) {
      console.error("Failed to load staff details from database:", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  // RENDER DETAILED VIEW SCREEN
  if (selectedStaff) {
    return (
      <div className="page-transition">
        {/* Top Header with Back button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <button 
            className="tab-button" 
            onClick={() => setSelectedStaff(null)} 
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: 'rgba(255,255,255,0.04)', 
              border: '1px solid var(--border-glass)',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={14} /> Back to Staff Directory
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>
              ID: <span style={{ color: 'var(--primary)' }}>{selectedStaff.code}</span>
            </div>
            <button 
              className="tab-button" 
              onClick={() => onEditStaffTrigger(selectedStaff)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-cyan)', borderColor: 'rgba(56, 189, 248, 0.3)', cursor: 'pointer' }}
            >
              <Edit size={14} /> Edit Profile
            </button>
          </div>
        </div>

        {/* Profile Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start', marginBottom: '24px' }}>
          
          {/* LEFT PANEL - Profile summary */}
          <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ 
              width: '96px', 
              height: '96px', 
              borderRadius: '24px', 
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              color: '#fff', 
              fontSize: '32px', 
              fontWeight: '800',
              marginBottom: '20px',
              boxShadow: 'var(--shadow-glow)'
            }}>
              {getInitials(selectedStaff.name)}
            </div>

            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '4px' }}>
              {selectedStaff.name}
            </h2>
            
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600', marginBottom: '16px' }}>
              {selectedStaff.designation}
            </p>

            <span style={{ 
              padding: '6px 14px', 
              borderRadius: '99px', 
              fontSize: '11px', 
              fontWeight: '700', 
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              background: selectedStaff.status === 'Active' ? 'var(--success-muted)' : 'rgba(239, 68, 68, 0.1)',
              color: selectedStaff.status === 'Active' ? 'var(--success)' : 'var(--danger)',
              border: `1px solid ${selectedStaff.status === 'Active' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
              marginBottom: '24px'
            }}>
              {selectedStaff.status}
            </span>

            {/* Quick Contact info */}
            <div style={{ width: '100%', borderTop: '1px solid var(--border-glass)', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <Mail size={14} style={{ color: 'var(--primary)' }} />
                <span style={{ color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{selectedStaff.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <Phone size={14} style={{ color: 'var(--accent-cyan)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>{selectedStaff.mobile}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <Briefcase size={14} style={{ color: 'var(--secondary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>{selectedStaff.department}</span>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL - Profile details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* General Profile card */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={16} style={{ color: 'var(--primary)' }} /> Professional Credentials & Info
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '18px 24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Qualification</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Award size={14} style={{ color: 'var(--primary)' }} /> {selectedStaff.qualification}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Experience</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Briefcase size={14} style={{ color: 'var(--secondary)' }} /> {selectedStaff.experience || 'Not Specified'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Monthly Salary</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <DollarSign size={14} style={{ color: 'var(--success)' }} /> {formatCurrency(selectedStaff.salary)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date of Joining</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Calendar size={14} style={{ color: 'var(--accent-cyan)' }} /> {formatDate(selectedStaff.joining_date)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date of Birth</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500' }}>
                    {formatDate(selectedStaff.dob)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Gender</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500' }}>
                    {selectedStaff.gender}
                  </span>
                </div>

                {selectedStaff.shift_time_from && selectedStaff.shift_time_to && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', gridColumn: '1 / -1' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Shift Timing</span>
                    <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={14} style={{ color: 'var(--accent-purple)' }} /> 
                      {new Date(`2000-01-01T${selectedStaff.shift_time_from}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} - {new Date(`2000-01-01T${selectedStaff.shift_time_to}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Emergency Contact</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ShieldAlert size={14} style={{ color: 'var(--danger)' }} /> {selectedStaff.emergency_contact}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Permanent Address</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'start', gap: '6px' }}>
                    <MapPin size={14} style={{ color: 'var(--primary)', marginTop: '3px' }} /> {selectedStaff.address}
                  </span>
                </div>
              </div>
            </div>

            {/* BATCHES & ATTENDANCE LOADING BLOCK */}
            {detailsLoading ? (
              <div className="glass-panel" style={{ padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                <div className="pulse-indicator" style={{ 
                  width: '32px', 
                  height: '32px', 
                  borderRadius: '50%', 
                  border: '2px solid var(--border-glass-hover)', 
                  borderTopColor: 'var(--primary)', 
                  animation: 'spin 1s linear infinite' 
                }}></div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>
                  Syncing dynamic assignments and biometric attendance...
                </span>
              </div>
            ) : (
              <>
                {/* System Access & Role Permissions */}
                <div className="glass-panel" style={{ padding: '28px', position: 'relative', overflow: 'hidden' }}>
                  {/* Decorative glow */}
                  <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '150px', height: '150px', background: 'var(--primary)', opacity: '0.1', filter: 'blur(50px)', borderRadius: '50%', pointerEvents: 'none' }}></div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Shield size={16} style={{ color: 'var(--primary)' }} /> System Access & Role Permissions
                    </h3>
                    
                    <button 
                      className="tab-button" 
                      onClick={handleSavePermissions}
                      disabled={savingPermissions}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        background: saveSuccess ? 'var(--success-muted)' : 'var(--primary)', 
                        borderColor: saveSuccess ? 'rgba(16, 185, 129, 0.2)' : 'var(--primary-hover)',
                        color: saveSuccess ? 'var(--success)' : '#fff',
                        padding: '8px 16px',
                        cursor: savingPermissions ? 'wait' : 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {savingPermissions ? (
                        <>
                          <div className="pulse-indicator" style={{ width: '14px', height: '14px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'spin 1s linear infinite' }}></div>
                          Saving...
                        </>
                      ) : saveSuccess ? (
                        <>
                          <Check size={14} /> Saved Successfully
                        </>
                      ) : (
                        <>
                          <Save size={14} /> Save Access Levels
                        </>
                      )}
                    </button>
                  </div>

                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Configure the specific system modules this staff member is authorized to access. Changes apply immediately upon saving.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                    {[
                      { key: 'dashboard', label: 'Dashboard & Analytics' },
                      { key: 'students', label: 'Student Management' },
                      { key: 'attendance', label: 'Biometric Attendance' },
                      { key: 'batches', label: 'Batch & Training' },
                      { key: 'fees', label: 'Fees & Payments' },
                      { key: 'reports', label: 'System Reports' },
                      { key: 'settings', label: 'System Settings' }
                    ].map(module => (
                      <div key={module.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'rgba(255,255,255,0.015)', borderRadius: '12px', border: '1px solid var(--border-glass)', transition: 'background 0.2s' }}>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: permissions[module.key] ? 'var(--text-primary)' : 'var(--text-muted)' }}>{module.label}</span>
                        <div 
                          onClick={() => togglePermission(module.key)}
                          style={{
                            width: '36px',
                            height: '20px',
                            borderRadius: '20px',
                            background: permissions[module.key] ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                            position: 'relative',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            boxShadow: permissions[module.key] ? '0 0 12px rgba(139, 92, 246, 0.4)' : 'none'
                          }}
                        >
                          <div style={{
                            position: 'absolute',
                            top: '2px',
                            left: permissions[module.key] ? '18px' : '2px',
                            width: '16px',
                            height: '16px',
                            background: '#fff',
                            borderRadius: '50%',
                            transition: 'all 0.3s cubic-bezier(0.4, 0.0, 0.2, 1)',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                          }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Batches training list */}
                <div className="glass-panel" style={{ padding: '28px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Briefcase size={16} style={{ color: 'var(--accent-cyan)' }} /> Assigned Batches
                  </h3>

                  {(!selectedStaff.batches || selectedStaff.batches.length === 0) ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No active training batches assigned to this instructor.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                      {selectedStaff.batches.map((batch: any) => (
                        <div key={batch.id} className="glass-panel" style={{ padding: '16px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-glass)' }}>
                          <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                            {batch.batch_name}
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ color: 'var(--text-muted)' }}>Package:</span>
                              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>{batch.package?.package_name || 'N/A'}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ color: 'var(--text-muted)' }}>Room/Classroom:</span>
                              <span style={{ color: 'var(--text-secondary)' }}>{batch.room_name || 'N/A'}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ color: 'var(--text-muted)' }}>Schedule Timings:</span>
                              <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={12} /> {batch.start_time} - {batch.end_time}
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ color: 'var(--text-muted)' }}>Total Students Capacity:</span>
                              <span style={{ color: 'var(--text-secondary)' }}>{batch.max_students} Students Max</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Staff Attendance History */}
                <div className="glass-panel" style={{ padding: '28px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle size={16} style={{ color: 'var(--success)' }} /> Recent Attendance History
                  </h3>

                  {(!selectedStaff.attendance || selectedStaff.attendance.length === 0) ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No recent biometric check-in or manual attendance logs.
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-muted)', fontWeight: '600' }}>
                            <th style={{ padding: '10px' }}>Date</th>
                            <th style={{ padding: '10px' }}>Check In</th>
                            <th style={{ padding: '10px' }}>Check Out</th>
                            <th style={{ padding: '10px' }}>Verification Method</th>
                            <th style={{ padding: '10px', textAlign: 'right' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedStaff.attendance.map((log: any) => (
                            <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                              <td style={{ padding: '10px', color: 'var(--text-secondary)', fontWeight: '500' }}>
                                {new Date(log.attendance_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                              </td>
                              <td style={{ padding: '10px', color: 'var(--text-primary)' }}>{log.check_in || '--'}</td>
                              <td style={{ padding: '10px', color: 'var(--text-primary)' }}>{log.check_out || '--'}</td>
                              <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>{log.method || 'Manual'}</td>
                              <td style={{ padding: '10px', textAlign: 'right' }}>
                                <span style={{ 
                                  padding: '4px 8px', 
                                  borderRadius: '6px', 
                                  fontSize: '10px', 
                                  fontWeight: '700',
                                  textTransform: 'uppercase',
                                  background: log.status === 'Present' ? 'var(--success-muted)' : 'rgba(239, 68, 68, 0.1)',
                                  color: log.status === 'Present' ? 'var(--success)' : 'var(--danger)'
                                }}>
                                  {log.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // SORT AND FILTER STAFF
  const processedStaff = [...staff]
    .sort((a, b) => parseInt(b.id) - parseInt(a.id))
    .filter(stf => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        stf.name?.toLowerCase().includes(q) ||
        stf.designation?.toLowerCase().includes(q) ||
        stf.code?.toLowerCase().includes(q) ||
        stf.mobile?.includes(q)
      );
    });

  // RENDER GRID LIST
  return (
    <div className="page-transition">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="page-subtitle">Manage system users, instructors, and permission grants.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div className="search-bar" style={{ margin: 0, minWidth: '300px', backgroundColor: 'rgba(15, 23, 42, 0.4)', borderRadius: '12px', border: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', padding: '0 16px', height: '44px' }}>
            <Search size={18} style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search staff..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', width: '100%', padding: '0 12px', outline: 'none' }}
            />
          </div>
          <button 
            className="tab-button active" 
            onClick={onAddStaffTrigger} 
            style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '44px', margin: 0, cursor: 'pointer' }}
          >
            <Plus size={16} /> Add Instructor
          </button>
        </div>
      </div>

      {/* STAFF LIST */}
      {staffLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '16px' }}>
          <div className="pulse-indicator" style={{ 
            width: '48px', 
            height: '48px', 
            borderRadius: '50%', 
            border: '3px solid var(--border-glass-hover)', 
            borderTopColor: 'var(--primary)', 
            animation: 'spin 1s linear infinite' 
          }}></div>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500', letterSpacing: '0.5px' }}>
            Fetching Staff Directory from Database...
          </span>
        </div>
      ) : processedStaff.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Search size={48} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Results Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            No staff members match your search query "{searchQuery}".
          </p>
          <button className="btn-secondary" onClick={() => setSearchQuery('')}>
            Clear Search
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
          {processedStaff.map((stf) => (
            <div className="glass-panel" key={stf.id} style={{ padding: '24px', position: 'relative', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                <div style={{ 
                  width: '56px', 
                  height: '56px', 
                  borderRadius: '12px', 
                  background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  color: '#fff', 
                  fontSize: '20px', 
                  fontWeight: '800' 
                }}>
                  {getInitials(stf.name)}
                </div>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>{stf.name}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{stf.designation}</span>
                </div>
              </div>

              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '8px', 
                fontSize: '12px', 
                borderTop: '1px solid var(--border-glass)', 
                paddingTop: '16px', 
                marginBottom: '16px',
                flexGrow: 1
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Staff Code:</span>
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{stf.code}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Department:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{stf.department}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Mobile No:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{stf.mobile}</span>
                </div>
                {stf.shift_time_from && stf.shift_time_to && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Shift Time:</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {new Date(`2000-01-01T${stf.shift_time_from}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} - 
                      {new Date(`2000-01-01T${stf.shift_time_to}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Status:</span>
                  <span style={{ 
                    color: stf.status === 'Active' ? 'var(--success)' : 'var(--danger)', 
                    fontWeight: '600' 
                  }}>{stf.status}</span>
                </div>
              </div>

              {/* Dynamic Action Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  onClick={() => handleViewProfile(stf)}
                  className="tab-button"
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '12px',
                    fontWeight: '600',
                    background: 'rgba(139, 92, 246, 0.08)',
                    borderColor: 'rgba(139, 92, 246, 0.2)',
                    color: 'var(--primary)',
                    cursor: 'pointer'
                  }}
                >
                  <User size={13} /> View Full Profile
                </button>

                {/* Permission Matrix Preview */}
                <div className="glass-panel" style={{ 
                  padding: '12px', 
                  borderRadius: '8px', 
                  background: 'rgba(255,255,255,0.01)', 
                  border: '1px solid var(--border-glass)',
                  pointerEvents: 'none'
                }}>
                  <div style={{ 
                    fontSize: '10px', 
                    fontWeight: '700', 
                    textTransform: 'uppercase', 
                    color: 'var(--text-muted)', 
                    marginBottom: '8px', 
                    letterSpacing: '0.5px' 
                  }}>Dynamic Permission Matrix</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', fontSize: '11px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input type="checkbox" readOnly checked /> Dashboard
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input type="checkbox" readOnly checked /> Students
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input type="checkbox" readOnly checked /> Attendance
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input type="checkbox" readOnly checked={stf.id !== '2'} /> Batches
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input type="checkbox" readOnly checked={stf.id === '2'} /> Fees
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input type="checkbox" readOnly checked /> Reports
                    </label>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Load More Button / Intersection Observer target */}
      {!staffLoading && hasMoreStaff && !searchQuery && (
        <div style={{ textAlign: 'center', marginTop: '24px', marginBottom: '24px' }}>
          <button 
            className="btn-secondary" 
            onClick={loadMore}
            style={{ minWidth: '200px' }}
          >
            Load More Staff
          </button>
        </div>
      )}
      
      {staffLoading && staff.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: '24px', padding: '20px', color: 'var(--text-muted)' }}>
          <div className="loader" style={{ margin: '0 auto 12px' }}></div>
          Loading more staff...
        </div>
      )}
    </div>
  );
};

export default StaffTab;
