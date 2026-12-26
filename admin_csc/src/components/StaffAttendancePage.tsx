import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Lock, Unlock, X } from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import { staffAttendanceService, type StaffAttendance } from '../services/staffAttendanceService';

const STATUS_COLORS: Record<string, { bg: string, text: string, code: string }> = {
  'Present': { bg: 'rgba(16, 185, 129, 0.1)', text: 'var(--success)', code: 'P' },
  'Absent': { bg: 'rgba(239, 68, 68, 0.1)', text: 'var(--accent-pink)', code: 'A' },
  'Late': { bg: 'rgba(245, 158, 11, 0.1)', text: 'var(--accent-orange)', code: 'L' },
  'Half-day': { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6', code: 'HD' }
};

interface StaffAttendancePageProps {
  triggerToast: (msg: string, type?: 'success'|'info'|'warning') => void;
}

const StaffAttendancePage: React.FC<StaffAttendancePageProps> = ({ triggerToast }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<Record<number, Record<string, StaffAttendance>>>({});
  const [unlockedDates, setUnlockedDates] = useState<string[]>([]);
  const [userRole, setUserRole] = useState<string>('');
  const [showLockModal, setShowLockModal] = useState(false);
  
  // Cell interaction state
  const [activeCell, setActiveCell] = useState<{staffId: number, dateStr: string} | null>(null);

  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

  const fetchSheet = async () => {
    setLoading(true);
    try {
      const res = await staffAttendanceService.getStaffAttendanceSheet(monthStr, search);
      setStaffList(res.staff);
      setAttendanceData(res.attendance);
      setUnlockedDates(res.unlocked_dates || []);
      setUserRole(res.user_role || '');
    } catch (err) {
      triggerToast('Failed to load staff attendance sheet', 'warning');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSheet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthStr]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSheet();
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Generate days in month
  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const numDays = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: numDays }, (_, i) => {
      const d = new Date(year, month, i + 1);
      return {
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
        dayNum: i + 1,
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        isWeekend: d.getDay() === 0 || d.getDay() === 6
      };
    });
  }, [currentDate]);

  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleMarkAttendance = async (staffId: number, dateStr: string, status: string) => {
    try {
      // Optimistic update
      setAttendanceData(prev => {
        const newData = { ...prev };
        newData[staffId] = { ...newData[staffId] }; // Deep copy the inner object
        newData[staffId][dateStr] = { ...newData[staffId][dateStr], staff_id: staffId, attendance_date: dateStr, status };
        return newData;
      });

      await staffAttendanceService.markStaffAttendance({
        staff_id: staffId,
        attendance_date: dateStr,
        status,
        method: 'Manual'
      });
      triggerToast('Attendance saved', 'success');
    } catch (err: any) {
      console.error("API Error during handleMarkAttendance:", err);
      triggerToast(err.message || 'Failed to save attendance', 'warning');
      fetchSheet(); // Revert on failure
    }
    setActiveCell(null);
  };

  const handleToggleLock = async (dateStr: string) => {
    try {
      const res = await staffAttendanceService.toggleDateLock(dateStr);
      setUnlockedDates(res.unlocked_dates);
      triggerToast(res.message, 'success');
    } catch (err: any) {
      triggerToast(err.message || 'Failed to toggle lock', 'warning');
    }
  };

  return (
    <div className="page-transition" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="checkmark" size={28} />
            </span>
            <span>Staff Attendance Sheet</span>
          </h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Manual attendance tracking &amp; monitoring</p>
        </div>
        <button 
          className="btn-primary" 
          onClick={() => window.print()}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <App3DIcon name="print" size={18} /> Print Sheet
        </button>
      </div>

      {/* Controls */}
      <div className="glass-panel no-print" style={{ padding: '16px', display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', padding: '6px', borderRadius: '12px' }}>
            <button className="icon-btn" onClick={handlePrevMonth}>
              <ChevronLeft size={20} />
            </button>
            <div style={{ padding: '0 12px', fontWeight: '600', fontSize: '15px', color: 'var(--text-primary)', minWidth: '130px', textAlign: 'center' }}>
              {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <button className="icon-btn" onClick={handleNextMonth}>
              <ChevronRight size={20} />
            </button>
          </div>
          
          {['owner', 'admin', 'super admin'].includes((userRole || '').toLowerCase()) && (
            <button 
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                background: 'var(--bg-card-hover)', color: 'var(--text-primary)',
                border: '1px solid var(--border-glass)', padding: '8px 16px',
                borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '14px'
              }}
              onClick={() => setShowLockModal(true)}
            >
              <Unlock size={16} color="var(--primary)" /> Manage Date Locks
            </button>
          )}
        </div>

        <div style={{ position: 'relative', width: '300px' }}>
          <App3DIcon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input 
            type="text" 
            className="glass-input"
            placeholder="Search staff..." 
            style={{ width: '100%', paddingLeft: '40px' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Sheet Container */}
      <div className="glass-panel custom-scrollbar" style={{ flex: 1, overflow: 'auto', padding: '0', position: 'relative' }}>
        {loading && (
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            background: 'var(--bg-modal-overlay)',
            backdropFilter: 'blur(2px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 100,
            borderRadius: '16px'
          }}>
            <AppLoader variant="section" label="Refreshing attendance sheet..." minHeight="200px" />
          </div>
        )}
        
        {staffList.length === 0 && !loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <App3DIcon name="error" size={48} style={{ margin: '0 auto 16px auto' }} />
            <p>No active staff found for this criteria.</p>
          </div>
        ) : staffList.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, minWidth: 'max-content' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-card)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <tr>
                <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-glass)', position: 'sticky', left: 0, background: 'var(--bg-main)', zIndex: 11, minWidth: '200px' }}>
                  Staff Member
                </th>
                {daysInMonth.map(day => {
                  const d = new Date();
                  const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  const isPast = day.dateStr < todayStr;
                  const isLocked = isPast && !unlockedDates.includes(day.dateStr);
                  const isAdmin = ['owner', 'admin', 'super admin'].includes((userRole || '').toLowerCase());

                  return (
                    <th key={day.dateStr} style={{ 
                      padding: '12px 4px', 
                      textAlign: 'center', 
                      borderBottom: '1px solid var(--border-glass)',
                      background: day.isWeekend ? 'var(--bg-main)' : 'transparent',
                      minWidth: '40px',
                      borderRight: '1px solid var(--border-glass)',
                      position: 'relative'
                    }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                        {day.dayName.charAt(0)}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: day.isWeekend ? 'var(--accent-pink)' : 'var(--text-primary)' }}>
                        {day.dayNum}
                      </div>
                      {isPast && isAdmin && (
                        <div 
                          className="no-print"
                          onClick={() => handleToggleLock(day.dateStr)}
                          style={{
                            cursor: 'pointer',
                            marginTop: '6px',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            background: 'var(--bg-main)',
                            border: '1px solid var(--border-glass)',
                            borderRadius: '4px',
                            padding: '4px 0',
                            opacity: isLocked ? 1 : 0.6
                          }}
                          title={isLocked ? "Unlock Date" : "Lock Date"}
                        >
                          {isLocked ? <Lock size={16} color="var(--accent-pink)" /> : <Unlock size={16} color="var(--success)" />}
                        </div>
                      )}
                    </th>
                  );
                })}
                {/* Summary Columns Headers */}
                <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', color: 'var(--success)', borderBottom: '1px solid var(--border-glass)', minWidth: '60px' }}>P</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', color: 'var(--danger)', borderBottom: '1px solid var(--border-glass)', minWidth: '60px' }}>A</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', color: 'var(--warning)', borderBottom: '1px solid var(--border-glass)', minWidth: '60px' }}>L</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', color: 'var(--primary)', borderBottom: '1px solid var(--border-glass)', minWidth: '60px' }}>HD</th>
              </tr>
            </thead>
            <tbody>
              {staffList.map((staff, index) => {
                let totalP = 0, totalA = 0, totalL = 0, totalHD = 0;
                
                return (
                <tr key={staff.id} style={{ 
                  background: index % 2 === 0 ? 'transparent' : 'var(--bg-card-hover)',
                  borderBottom: '1px solid var(--border-glass)'
                }}>
                  <td style={{ 
                    padding: '12px 16px', 
                    position: 'sticky', 
                    left: 0, 
                    background: 'var(--bg-main)', 
                    zIndex: 2,
                    borderBottom: '1px solid var(--border-glass)'
                  }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '14px' }}>
                      {staff.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {staff.staff_code || '-'}
                    </div>
                  </td>
                  
                  {daysInMonth.map(day => {
                    const att = attendanceData[staff.id]?.[day.dateStr];
                    const statusConfig = att ? STATUS_COLORS[att.status] : null;
                    const isActive = activeCell?.staffId === staff.id && activeCell?.dateStr === day.dateStr;

                    // Calculate totals
                    if (att) {
                      if (att.status === 'Present') totalP++;
                      else if (att.status === 'Absent') totalA++;
                      else if (att.status === 'Late') totalL++;
                      else if (att.status === 'Half-day') totalHD++;
                    }

                    return (
                      <td key={day.dateStr} style={{ 
                        padding: '8px 4px', 
                        borderBottom: '1px solid var(--border-glass)', 
                        borderRight: '1px solid var(--border-glass)', 
                        minWidth: '40px',
                        position: 'relative',
                        zIndex: isActive ? 50 : 1
                      }}>
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveCell({ staffId: staff.id, dateStr: day.dateStr });
                          }}
                          style={{
                            width: '32px',
                            height: '32px',
                            margin: '0 auto',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: '700',
                            background: statusConfig ? statusConfig.bg : 'var(--bg-main)',
                            color: statusConfig ? statusConfig.text : 'var(--text-muted)',
                            border: isActive ? '1px solid var(--primary)' : '1px solid transparent',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {statusConfig ? statusConfig.code : '-'}
                        </div>

                        {/* Quick Action Dropdown */}
                        {isActive && (
                          <>
                            <div 
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveCell(null);
                              }}
                              style={{
                                position: 'fixed',
                                top: 0, left: 0, right: 0, bottom: 0,
                                zIndex: 90,
                                cursor: 'default'
                              }}
                            />
                            <div style={{
                              position: 'absolute',
                              top: '100%',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              marginTop: '8px',
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border-glass)',
                              borderRadius: '12px',
                              padding: '6px',
                              boxShadow: 'var(--shadow-glass)',
                              zIndex: 100,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px',
                              minWidth: '130px',
                              backdropFilter: 'blur(16px)'
                            }}>
                            {Object.entries(STATUS_COLORS).map(([status, config]) => (
                              <button
                                key={status}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAttendance(staff.id, day.dateStr, status);
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = 'var(--bg-card-hover)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = 'transparent';
                                }}
                                style={{
                                  background: 'transparent',
                                  color: 'var(--text-primary)',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '8px 12px',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '12px',
                                  width: '100%',
                                  textAlign: 'left',
                                  transition: 'background 0.2s ease',
                                }}
                                title={status}
                              >
                                <div style={{
                                  background: config.bg,
                                  color: config.text,
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '6px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '13px',
                                  fontWeight: '700'
                                }}>
                                  {config.code}
                                </div>
                                {status}
                              </button>
                            ))}
                          </div>
                          </>
                        )}
                      </td>
                    );
                  })}
                  
                  {/* Summary Columns Data */}
                  <td style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', borderBottom: '1px solid var(--border-glass)', color: 'var(--success)', background: 'var(--bg-main)' }}>{totalP}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', borderBottom: '1px solid var(--border-glass)', color: 'var(--danger)', background: 'var(--bg-main)' }}>{totalA}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', borderBottom: '1px solid var(--border-glass)', color: 'var(--warning)', background: 'var(--bg-main)' }}>{totalL}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700', borderBottom: '1px solid var(--border-glass)', color: 'var(--primary)', background: 'var(--bg-main)' }}>{totalHD}</td>
                </tr>
              )})}
            </tbody>
          </table>
        ) : null}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '24px', padding: '16px 0', borderTop: '1px solid var(--border-glass)', marginTop: 'auto' }}>
        {Object.entries(STATUS_COLORS).map(([status, config]) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: config.bg, color: config.text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700' }}>
              {config.code}
            </div>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{status}</span>
          </div>
        ))}
      </div>
      {showLockModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="glass-panel" style={{ width: '400px', maxWidth: '90vw', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '80vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Lock size={20} color="var(--primary)" /> Manage Past Dates
              </h3>
              <button className="icon-btn" onClick={() => setShowLockModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)' }}>
              Click to unlock a past date for 1 hour, or manually lock it again.
            </p>

            <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', paddingRight: '8px' }}>
              {daysInMonth.map(day => {
                const d = new Date();
                const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                const isPast = day.dateStr < todayStr;
                if (!isPast) return null;

                const isLocked = !unlockedDates.includes(day.dateStr);

                return (
                  <div key={day.dateStr} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    background: 'var(--bg-card)', padding: '12px', borderRadius: '8px',
                    border: '1px solid var(--border-glass)'
                  }}>
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '14px', color: 'var(--text-primary)' }}>{day.dateStr}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{day.dayName}</div>
                    </div>
                    <button 
                      onClick={() => handleToggleLock(day.dateStr)}
                      style={{
                        background: isLocked ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid transparent',
                        padding: '8px', borderRadius: '8px',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}
                      title={isLocked ? "Unlock Date" : "Lock Date"}
                    >
                      {isLocked ? <Lock size={16} color="var(--accent-pink)" /> : <Unlock size={16} color="var(--success)" />}
                    </button>
                  </div>
                );
              }).reverse()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffAttendancePage;
