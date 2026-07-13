import React, { useState, useEffect } from 'react';
import { UserCheck, UserX, Calendar, Search } from 'lucide-react';
import { attendanceService } from '../services/attendanceService';
import type { AttendanceSheetRecord, AttendanceAnalytics } from '../services/attendanceService';

const AttendanceTab: React.FC<{ triggerToast: (msg: string, type?: any) => void }> = ({ triggerToast }) => {
  const [sheetData, setSheetData] = useState<AttendanceSheetRecord[]>([]);
  const [analytics, setAnalytics] = useState<AttendanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [batches, setBatches] = useState<any[]>([]);
  
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Filters
  const [filters, setFilters] = useState({
    month: new Date().toISOString().slice(0, 7), // YYYY-MM
    batch_id: '',
    search: ''
  });

  const getDaysInMonth = (yearMonth: string) => {
    const [year, month] = yearMonth.split('-');
    const days = new Date(Number(year), Number(month), 0).getDate();
    return Array.from({ length: days }, (_, i) => i + 1);
  };
  const days = getDaysInMonth(filters.month);

  const loadData = async (pageNum: number = 1) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const today = new Date().toISOString().split('T')[0];
      const sheetResponse = await attendanceService.getAttendanceSheet(
        filters.month, filters.batch_id, filters.search, pageNum
      );
      
      if (pageNum === 1) {
        setSheetData(sheetResponse.data);
        const anData = await attendanceService.getAnalytics(today);
        setAnalytics(anData);
      } else {
        setSheetData(prev => [...prev, ...sheetResponse.data]);
      }
      
      setHasMore(sheetResponse.current_page < sheetResponse.last_page);
      setPage(sheetResponse.current_page);
    } catch (error) {
      console.error('Failed to load attendance sheet', error);
      triggerToast('Failed to load attendance data', 'error');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadBatches = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
      const batchesRes = await fetch(`${apiUrl}/batches`);
      if (batchesRes.ok) {
        const json = await batchesRes.json();
        setBatches(json.data || json);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBatches();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(1);
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.month, filters.batch_id, filters.search]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const bottom = e.currentTarget.scrollHeight - e.currentTarget.scrollTop <= e.currentTarget.clientHeight + 50;
    if (bottom && !loading && !loadingMore && hasMore) {
      loadData(page + 1);
    }
  };

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '--:--';
    try {
      const parts = timeStr.split(':');
      if (parts.length < 2) return timeStr;
      const h = parseInt(parts[0], 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${String(h12).padStart(2, '0')}:${parts[1]} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  const getMatrixBadge = (att: any) => {
    if (!att) return <div className="matrix-cell empty">-</div>;

    const status = typeof att === 'string' ? att : att.status;
    const checkIn = typeof att === 'object' ? formatTime(att.check_in) : '--:--';
    const checkOut = typeof att === 'object' ? formatTime(att.check_out) : '--:--';

    let content = '-';
    let className = 'empty';

    if (status === 'Present') { className = 'present'; content = 'P'; }
    else if (status === 'Absent') { className = 'absent'; content = 'A'; }
    else if (status === 'Late') { className = 'late'; content = 'Lt'; }
    else if (status === 'Half-day') { className = 'half'; content = 'H'; }
    else return <div className="matrix-cell empty">-</div>;

    const tooltip = `${status}\nLogin: ${checkIn}\nLogout: ${checkOut}`;

    return <div className={`matrix-cell ${className}`} title={tooltip} style={{ cursor: 'help' }}>{content}</div>;
  };

  return (
    <div style={{ padding: '32px', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header removed from here */}

      <div className="glass-panel" style={{ padding: '24px' }}>
        {/* Header & Filters & Compact Stats */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: '700', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>Attendance Logs</h1>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>Monthly attendance sheet view.</p>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ minWidth: '150px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Month</label>
              <input 
                type="month"
                className="glass-input filter-input" 
                value={filters.month} 
                onChange={e => setFilters({...filters, month: e.target.value})}
              />
            </div>
            <div style={{ minWidth: '150px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Batch Filter</label>
              <select className="glass-input filter-input" value={filters.batch_id} onChange={e => setFilters({...filters, batch_id: e.target.value})}>
                <option value="">All Batches</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.batch_name}</option>)}
              </select>
            </div>
            <div style={{ minWidth: '200px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Search Student</label>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  placeholder="Name, Ent No, Enr No"
                  className="glass-input filter-input" 
                  style={{ paddingLeft: '36px' }}
                  value={filters.search}
                  onChange={e => setFilters({...filters, search: e.target.value})}
                />
              </div>
            </div>
          </div>

          {/* Compact Stats */}
          <div style={{ display: 'flex', gap: '16px', background: 'rgba(255,255,255,0.02)', padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--border-glass)', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Today:</span>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="var(--primary)" />
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{analytics?.attendance_percentage || 0}%</span>
            </div>
            
            <div style={{ width: '1px', height: '16px', background: 'var(--border-glass)' }}></div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserCheck size={14} color="var(--success)" />
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--success)' }}>{analytics?.present || 0}</span>
            </div>
            
            <div style={{ width: '1px', height: '16px', background: 'var(--border-glass)' }}></div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserX size={14} color="var(--danger)" />
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--danger)' }}>{analytics?.absent || 0}</span>
            </div>
          </div>
        </div>

        {/* Matrix Table */}
        <div className="matrix-table-container" onScroll={handleScroll} style={{ maxHeight: 'calc(100vh - 250px)', overflowY: 'auto' }}>
          <table className="matrix-table">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                <th className="sticky-col" style={{ color: 'var(--text-primary)', padding: '16px', fontSize: '14px' }}>
                  Student
                </th>
                {days.map(day => (
                  <th key={day} style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600 }}>
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={days.length + 1} style={{ padding: '60px', textAlign: 'center' }}>
                    <div className="loading-spinner"></div>
                  </td>
                </tr>
              ) : sheetData.length === 0 ? (
                <tr>
                  <td colSpan={days.length + 1} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No students found.
                  </td>
                </tr>
              ) : (
                sheetData.map(student => (
                  <tr key={student.id} style={{ transition: 'background 0.2s' }} className="matrix-row">
                    <td className="sticky-col" style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600 }}>
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{student.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {student.enrollment_no ? `Enr: ${student.enrollment_no}` : `Code: ${student.student_code}`}
                            {student.common_ent_no ? ` | Ent: ${student.common_ent_no}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    {days.map(day => {
                      const dateStr = `${filters.month}-${String(day).padStart(2, '0')}`;
                      const status = student.attendance[dateStr];
                      return (
                        <td key={day}>
                          {getMatrixBadge(status)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
              {loadingMore && (
                <tr>
                  <td colSpan={days.length + 1} style={{ padding: '20px', textAlign: 'center' }}>
                    <div className="loading-spinner" style={{ width: '24px', height: '24px', margin: '0 auto', borderTopColor: 'var(--primary)', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.1)', animation: 'spin 1s linear infinite' }}></div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .filter-input {
          width: 100%; padding: 10px; border-radius: 8px;
          border: 1px solid var(--border-glass);
          background: rgba(255, 255, 255, 0.05);
          color: var(--text-primary); transition: all 0.2s;
        }
        :root[data-theme='light'] .filter-input { background: rgba(0, 0, 0, 0.02); }
        .filter-input:focus { outline: none; border-color: var(--primary); background: rgba(255, 255, 255, 0.08); }
        select.filter-input option { background: var(--bg-main); color: var(--text-primary); }
        input[type="month"]::-webkit-calendar-picker-indicator { filter: invert(1); opacity: 0.5; cursor: pointer; }
        :root[data-theme='light'] input[type="month"]::-webkit-calendar-picker-indicator { filter: none; }
        
        .matrix-table-container {
          overflow-x: auto;
          max-width: 100%;
          border-radius: 12px;
          border: 1px solid var(--border-glass);
          background: rgba(0,0,0,0.2);
        }
        :root[data-theme='light'] .matrix-table-container { background: rgba(255,255,255,0.5); }

        .matrix-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          text-align: center;
        }
        .matrix-table th, .matrix-table td {
          padding: 8px 4px;
          border-bottom: 1px solid var(--border-glass);
          border-right: 1px solid rgba(255, 255, 255, 0.02);
          min-width: 36px;
        }
        .matrix-row:hover {
          background: rgba(255,255,255,0.03);
        }
        .sticky-col {
          position: sticky;
          left: 0;
          background: var(--bg-card);
          z-index: 10;
          border-right: 2px solid var(--border-glass) !important;
          text-align: left;
          min-width: 220px;
        }
        .matrix-cell {
          width: 24px;
          height: 24px;
          margin: 0 auto;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
        }
        .matrix-cell.present { background: rgba(16, 185, 129, 0.15); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.3); }
        .matrix-cell.absent { background: rgba(239, 68, 68, 0.15); color: var(--accent-pink); border: 1px solid rgba(239, 68, 68, 0.3); }
        .matrix-cell.late { background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); }
        .matrix-cell.half { background: rgba(59, 130, 246, 0.15); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.3); }
        .matrix-cell.empty { color: var(--text-muted); opacity: 0.1; }
      `}</style>
    </div>
  );
};

export default AttendanceTab;
