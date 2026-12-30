import React, { useState } from 'react';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Award, Briefcase, DollarSign, ShieldAlert, Clock, User, CheckCircle, ShieldCheck } from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { StaffMember } from '../types';
import { staffService } from '../services/staffService';
import ChangePasswordModal from './ChangePasswordModal';
import CardGridSkeleton from './CardGridSkeleton';
import AppLoader from './AppLoader';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';

interface StaffTabProps {
  staff: StaffMember[];
  staffLoading: boolean;
  hasMoreStaff?: boolean;
  loadMore?: () => void;
  onAddStaffTrigger: () => void;
  onEditStaffTrigger: (staff: StaffMember) => void;
  currentUser: any;
  triggerToast?: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const StaffTab: React.FC<StaffTabProps> = ({ staff, staffLoading, hasMoreStaff, loadMore, onAddStaffTrigger, onEditStaffTrigger, currentUser, triggerToast }) => {
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [localToast, setLocalToast] = useState<string | null>(null);

  const notify = (msg: string, type: 'success' | 'info' | 'warning' = 'info') => {
    if (triggerToast) {
      triggerToast(msg, type);
    } else {
      setLocalToast(msg);
      setTimeout(() => setLocalToast(null), 3500);
    }
  };

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMoreStaff),
    isLoading: staffLoading,
    onLoadMore: loadMore,
    enabled: !searchQuery,
  });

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
  
  // RBAC Permission Check
  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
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
              background: 'var(--bg-main)',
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
            {checkPermission('staff', 'edit') && (
              <>
                <button 
                  className="tab-button" 
                  onClick={() => setIsChangePasswordOpen(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)', cursor: 'pointer' }}
                  title="Change Staff Password"
                >
                  <App3DIcon name="key" size={16} /> Credentials
                </button>
                <button 
                  className="tab-button" 
                  onClick={() => onEditStaffTrigger(selectedStaff)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-cyan)', borderColor: 'rgba(56, 189, 248, 0.3)', cursor: 'pointer' }}
                >
                  <App3DIcon name="edit" size={16} /> Edit Profile
                </button>
              </>
            )}
          </div>
        </div>

        {/* Profile Grid */}
        <div className="responsive-sidebar-grid" style={{ marginBottom: '24px' }}>
          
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
              {Array.isArray(selectedStaff.courses) && selectedStaff.courses.length > 0 && (
                <div style={{ paddingTop: '6px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>
                    Eligible Courses ({selectedStaff.courses.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {selectedStaff.courses.map((c) => (
                      <span
                        key={c.id}
                        style={{
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: 'var(--primary-muted)',
                          border: '1px solid var(--primary-glow)',
                          color: 'var(--primary)',
                        }}
                      >
                        {c.course_name || c.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL - Profile details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* General Profile card */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={16} style={{ color: 'var(--primary)' }} /> Professional Credentials & Info
              </h3>

              <div className="responsive-grid-2" style={{ gap: '18px 24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Qualification</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Award size={14} style={{ color: 'var(--primary)' }} /> {selectedStaff.qualification}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>System Role</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ShieldCheck size={14} style={{ color: 'var(--accent-purple)' }} /> {selectedStaff.user?.role?.role_name || 'No Role Assigned'}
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
              <CardGridSkeleton count={2} columns={2} height={140} />
            ) : (
              <>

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
                    <div className="responsive-grid-2">
                      {selectedStaff.batches.map((batch: any) => (
                        <div key={batch.id} className="glass-panel" style={{ padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)' }}>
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
                            <tr key={log.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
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
        String(stf.mobile || '').includes(q)
      );
    });

  // RENDER GRID LIST
  return (
    <div className="page-transition">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '32px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="manager" size={28} />
            </span>
            <span>Staff Management</span>
          </h1>
          <p className="page-subtitle">Manage system users, instructors, and permission grants.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', maxWidth: '100%' }}>
          <div className="search-bar" style={{ margin: 0, flex: '1 1 220px', minWidth: '200px', maxWidth: '100%', backgroundColor: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', padding: '0 16px', height: '44px' }}>
            <App3DIcon name="search" size={18} />
            <input 
              type="text" 
              placeholder="Search staff..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', width: '100%', padding: '0 12px', outline: 'none' }}
            />
          </div>
          {checkPermission('staff', 'add') && (
            <button 
              className="tab-button active" 
              onClick={onAddStaffTrigger} 
              style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '44px', margin: 0, cursor: 'pointer' }}
            >
              <App3DIcon name="plus" size={16} /> Add Instructor
            </button>
          )}
        </div>
      </div>

      {/* STAFF LIST */}
      {staffLoading && staff.length === 0 ? (
        <CardGridSkeleton count={6} columns={3} height={180} />
      ) : processedStaff.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <App3DIcon name="search" size={48} style={{ marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Results Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            No staff members match your search query "{searchQuery}".
          </p>
          <button className="btn-secondary" onClick={() => setSearchQuery('')}>
            Clear Search
          </button>
        </div>
      ) : (
        <div className="responsive-grid-3" style={{ gap: '20px', marginBottom: '24px' }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>{stf.name}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{stf.designation}</span>
                  {Array.isArray(stf.courses) && stf.courses.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                      {stf.courses.slice(0, 4).map((c) => (
                        <span
                          key={c.id}
                          style={{
                            padding: '1px 7px',
                            borderRadius: '9999px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            background: 'var(--primary-muted)',
                            border: '1px solid var(--primary-glow)',
                            color: 'var(--primary)',
                          }}
                        >
                          {c.course_name || c.name}
                        </span>
                      ))}
                      {stf.courses.length > 4 && (
                        <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)' }}>
                          +{stf.courses.length - 4}
                        </span>
                      )}
                    </div>
                  )}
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

              </div>
            </div>
          ))}
        </div>
      )}

      {/* Infinite Scroll Sentinel */}
      {hasMoreStaff && !searchQuery && (
        <div ref={observerTarget} style={{ textAlign: 'center', marginTop: '24px', padding: '16px', color: 'var(--text-muted)' }}>
          {staffLoading ? (
            <AppLoader variant="inline" label="Loading more staff..." />
          ) : (
            <span style={{ fontSize: '12px' }}>Scroll for more staff...</span>
          )}
        </div>
      )}

      <ChangePasswordModal
        show={isChangePasswordOpen}
        staff={selectedStaff}
        onClose={() => setIsChangePasswordOpen(false)}
        onSubmit={async (id, payload) => {
          try {
            await staffService.updateStaffCredentials(id, payload);
            setIsChangePasswordOpen(false);
            notify('Credentials updated successfully!', 'success');
            setSelectedStaff(prev => prev ? { ...prev, email: payload.email } : null);
          } catch (err: any) {
            notify(err.message || 'Failed to update credentials.', 'warning');
          }
        }}
        triggerToast={(msg, type) => notify(msg, type === 'success' ? 'success' : 'info')}
      />

      {localToast && (
        <div className="toast" style={{ borderColor: 'var(--primary)' }}>
          <span className="toast-msg">{localToast}</span>
        </div>
      )}
    </div>
  );
};

export default StaffTab;
