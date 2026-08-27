import React, { useState, useEffect, useRef } from 'react';
import { Search, Upload } from 'lucide-react';
import { attendanceService } from '../services/attendanceService';

const AttendanceTab: React.FC<{ triggerToast: (msg: string, type?: any) => void }> = ({ triggerToast }) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [batches, setBatches] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Filters
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    batch_id: '',
    search: ''
  });

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    triggerToast('Uploading and parsing ZK Attendance Log...', 'info');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
      const response = await fetch(`${apiUrl.replace('/api', '')}/api/biometric/upload-attlog`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (response.ok) {
        triggerToast(`Success! Processed ${result.total_lines} logs. Synced ${result.success_count} records.`, 'success');
        if (result.failed_count > 0) {
           console.warn("Failed samples:", result.failed_samples);
           triggerToast(`Warning: ${result.failed_count} lines failed (Check console)`, 'warning');
        }
        loadData(1); // Refresh table
      } else {
        triggerToast(result.message || 'Failed to upload attendance log', 'error');
      }
    } catch (error) {
      console.error(error);
      triggerToast('Network error during upload', 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const loadData = async (pageNum: number = 1) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const response = await attendanceService.getAttendanceLogsList(
        filters.date, filters.batch_id, filters.search, pageNum
      );
      
      if (pageNum === 1) {
        setLogs(response.data);
      } else {
        setLogs(prev => [...prev, ...response.data]);
      }
      
      setHasMore(response.current_page < response.last_page);
      setPage(response.current_page);
    } catch (error) {
      console.error('Failed to load attendance logs', error);
      triggerToast('Failed to load attendance data', 'error');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadBatches = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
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
  }, [filters.date, filters.batch_id, filters.search]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const bottom = e.currentTarget.scrollHeight - e.currentTarget.scrollTop <= e.currentTarget.clientHeight + 50;
    if (bottom && !loading && !loadingMore && hasMore) {
      loadData(page + 1);
    }
  };

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '--:--';
    try {
      // If it's a full date string, parse it using Date object for local timezone conversion
      if (timeStr.includes('T') || timeStr.includes('-')) {
        const d = new Date(timeStr.replace(' ', 'T') + (!timeStr.includes('Z') && timeStr.includes('T') ? 'Z' : ''));
        if (!isNaN(d.getTime())) {
          return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        }
      }
      
      // Fallback for simple 'HH:mm' strings
      let t = timeStr;
      if (t.includes('T')) {
        t = t.split('T')[1].split('.')[0];
      } else if (t.includes(' ')) {
        t = t.split(' ')[1];
      }
      
      const parts = t.split(':');
      if (parts.length < 2) return timeStr;
      const h = parseInt(parts[0], 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${String(h12).padStart(2, '0')}:${parts[1]} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  const getStatusBadge = (status: string) => {
    let className = '';
    if (status === 'Present') className = 'badge-success';
    else if (status === 'Absent') className = 'badge-danger';
    else if (status === 'Late') className = 'badge-warning';
    
    return <span className={`status-badge ${className}`}>{status}</span>;
  };

  return (
    <div style={{ padding: '32px', animation: 'fadeIn 0.5s ease-out' }}>
      
      <div className="glass-panel" style={{ padding: '24px' }}>
        {/* Header & Filters */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: '700', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>Attendance Logs</h1>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>Detailed check-in and check-out logs.</p>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <input 
              type="file" 
              accept=".dat,.txt" 
              style={{ display: 'none' }} 
              ref={fileInputRef}
              onChange={handleFileUpload}
            />
            <button 
              className="btn-primary" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              style={{ padding: '10px 16px', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center', background: 'var(--accent-cyan)' }}
            >
              <Upload size={16} /> 
              {isUploading ? 'Uploading...' : 'Import ZK Attendance'}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
          <div style={{ minWidth: '150px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Date</label>
              <input 
                type="date"
                className="glass-input filter-input" 
                value={filters.date} 
                onChange={e => setFilters({...filters, date: e.target.value})}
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

        {/* List Table */}
        <div className="table-container" onScroll={handleScroll} style={{ maxHeight: 'calc(100vh - 250px)', overflowY: 'auto', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid var(--border-glass)' }}>Date</th>
                <th style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid var(--border-glass)' }}>Student</th>
                <th style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid var(--border-glass)' }}>Package / Batch</th>
                <th style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid var(--border-glass)' }}>Login Time</th>
                <th style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid var(--border-glass)' }}>Logout Time</th>
                <th style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid var(--border-glass)' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '60px', textAlign: 'center' }}>
                    <div className="pulse-indicator" style={{ width: '48px', height: '48px', margin: '0 auto', borderRadius: '50%', border: '3px solid var(--border-glass-hover)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No attendance records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s' }} className="hover-row">
                    <td style={{ padding: '16px', color: 'var(--text-primary)', fontSize: '14px' }}>
                      {log.attendance_date}
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '14px' }}>{log.student_name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {log.enrollment_no ? `Enr: ${log.enrollment_no}` : ''}
                        {log.common_ent_no ? ` | Ent: ${log.common_ent_no}` : ''}
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ color: 'var(--text-primary)', fontSize: '14px' }}>{log.package_name || '-'}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{log.batch_name || '-'}</div>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-primary)', fontSize: '14px', fontWeight: 500 }}>
                      {formatTime(log.check_in)}
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-primary)', fontSize: '14px', fontWeight: 500 }}>
                      {formatTime(log.check_out)}
                    </td>
                    <td style={{ padding: '16px' }}>
                      {getStatusBadge(log.status)}
                    </td>
                  </tr>
                ))
              )}
              {loadingMore && (
                <tr>
                  <td colSpan={6} style={{ padding: '20px', textAlign: 'center' }}>
                    <div className="pulse-indicator" style={{ width: '24px', height: '24px', margin: '0 auto', borderTopColor: 'var(--primary)', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.1)', animation: 'spin 1s linear infinite' }}></div>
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
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); opacity: 0.5; cursor: pointer; }
        :root[data-theme='light'] input[type="date"]::-webkit-calendar-picker-indicator { filter: none; }
        
        .hover-row:hover { background: rgba(255,255,255,0.03); }
        
        .status-badge {
          display: inline-block; padding: 4px 10px; border-radius: 20px;
          font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
        }
        .badge-success { background: rgba(16, 185, 129, 0.15); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.3); }
        .badge-danger { background: rgba(239, 68, 68, 0.15); color: var(--accent-pink); border: 1px solid rgba(239, 68, 68, 0.3); }
        .badge-warning { background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); }
      `}</style>
    </div>
  );
};

export default AttendanceTab;
