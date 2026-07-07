 import React, { useState, useEffect } from 'react';
import { UserCheck, UserX, Clock, Calendar, CheckCircle, X } from 'lucide-react';
import { attendanceService } from '../services/attendanceService';
import type { AttendanceRecord, AttendanceAnalytics } from '../services/attendanceService';

const AttendanceTab: React.FC<{ triggerToast: (msg: string, type?: any) => void }> = ({ triggerToast }) => {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<AttendanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [batches, setBatches] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);

  // Filters
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    batch_id: '',
    status: ''
  });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    student_id: '',
    batch_id: '',
    attendance_date: filters.date,
    status: 'Present',
    check_in: '',
    check_out: '',
    method: 'Biometric'
  });

  // Simulator State
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simData, setSimData] = useState({
    student_id: '',
    time: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [attData, anData] = await Promise.all([
        attendanceService.getAttendance(filters),
        attendanceService.getAnalytics(filters.date)
      ]);
      setAttendance(attData);
      setAnalytics(anData);
    } catch (error) {
      console.error('Failed to load attendance', error);
      triggerToast('Failed to load attendance data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadBatchesAndStudents = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
      const [batchesRes, studentsRes] = await Promise.all([
        fetch(`${apiUrl}/batches`),
        fetch(`${apiUrl}/students`)
      ]);
      
      if (batchesRes.ok) {
        const json = await batchesRes.json();
        setBatches(json.data || json);
      }
      
      if (studentsRes.ok) {
        const json = await studentsRes.json();
        setStudents(json.data || json);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBatchesAndStudents();
  }, []);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.date, filters.batch_id, filters.status]);

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await attendanceService.markAttendance({
        ...formData,
        student_id: Number(formData.student_id),
        batch_id: Number(formData.batch_id),
        status: formData.status as any
      });
      triggerToast('Attendance successfully logged!', 'success');
      setIsModalOpen(false);
      loadData();
    } catch (error: any) {
      triggerToast('Failed to mark attendance', 'error');
    }
  };

  const handleSimulateBiometric = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const timestamp = `${filters.date} ${simData.time}:00`;
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${apiUrl}/biometric/ping`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ student_id: simData.student_id, timestamp })
      });
      
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Simulation failed');
      
      triggerToast(result.message, 'success');
      setIsSimulatorOpen(false);
      loadData();
    } catch (error: any) {
      triggerToast(error.message, 'error');
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Present') return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>Present</span>;
    if (status === 'Late') return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.2)' }}>Late</span>;
    if (status === 'Half-day') return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.2)' }}>Half-day</span>;
    return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>Absent</span>;
  };

  return (
    <div style={{ padding: '32px', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '700', margin: '0 0 8px 0', color: 'var(--text-primary)' }}>Attendance Logs</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Monitor daily student attendance, late arrivals, and check-out times.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={() => {
              const now = new Date();
              setSimData({ student_id: '', time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
              setIsSimulatorOpen(true);
            }}
            className="btn-secondary" 
            style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid var(--accent-purple)', color: 'var(--accent-purple)' }}
          >
            <Clock size={18} /> Simulate Scan
          </button>
          <button 
            onClick={() => {
              setFormData({ ...formData, attendance_date: filters.date });
              setIsModalOpen(true);
            }}
            className="btn-primary" 
            style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <CheckCircle size={18} /> Mark Attendance
          </button>
        </div>
      </div>

      {/* KPI Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--primary)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: '-10%', top: '-20%', opacity: 0.05, transform: 'rotate(15deg)' }}><Calendar size={120} /></div>
          <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Attendance Rate</span>
          <span style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-primary)' }}>{analytics?.attendance_percentage || 0}%</span>
        </div>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--success)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: '-10%', top: '-20%', opacity: 0.05, transform: 'rotate(15deg)' }}><UserCheck size={120} /></div>
          <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Present</span>
          <span style={{ fontSize: '32px', fontWeight: '800', color: 'var(--success)' }}>{analytics?.present || 0}</span>
        </div>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--danger)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: '-10%', top: '-20%', opacity: 0.05, transform: 'rotate(15deg)' }}><UserX size={120} /></div>
          <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Absent</span>
          <span style={{ fontSize: '32px', fontWeight: '800', color: 'var(--danger)' }}>{analytics?.absent || 0}</span>
        </div>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid #f59e0b', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: '-10%', top: '-20%', opacity: 0.05, transform: 'rotate(15deg)' }}><Clock size={120} /></div>
          <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Late</span>
          <span style={{ fontSize: '32px', fontWeight: '800', color: '#f59e0b' }}>{analytics?.late || 0}</span>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Date</label>
            <input 
              type="date"
              className="glass-input filter-input" 
              value={filters.date} 
              onChange={e => setFilters({...filters, date: e.target.value})}
            />
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Batch</label>
            <select className="glass-input filter-input" value={filters.batch_id} onChange={e => setFilters({...filters, batch_id: e.target.value})}>
              <option value="">All Batches</option>
              {batches.map(b => <option key={b.id} value={b.id}>{b.batch_name}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Status</label>
            <select className="glass-input filter-input" value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}>
              <option value="">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
              <option value="Half-day">Half-day</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="table-container" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-glass)' }}>
                <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>Student</th>
                <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>Batch</th>
                <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>Check In</th>
                <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>Check Out</th>
                <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px', textAlign: 'center' }}>Method</th>
                <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px', textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ padding: '40px', textAlign: 'center' }}><div className="loading-spinner"></div></td></tr>
              ) : attendance.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No attendance records found for this period.</td></tr>
              ) : (
                attendance.map(att => (
                  <tr key={att.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s' }}>
                    <td style={{ padding: '16px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 600 }}>
                          {att.student?.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{att.student?.name || 'Unknown'}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{att.student?.student_id_string}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 12px', fontSize: '14px', color: 'var(--text-primary)' }}>{att.batch?.batch_name || 'N/A'}</td>
                    <td style={{ padding: '16px 12px', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{att.check_in ? att.check_in.slice(0, 5) : '-'}</td>
                    <td style={{ padding: '16px 12px', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{att.check_out ? att.check_out.slice(0, 5) : '-'}</td>
                    <td style={{ padding: '16px 12px', fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>{att.method || '-'}</td>
                    <td style={{ padding: '16px 12px', textAlign: 'center' }}>{getStatusBadge(att.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content glass-panel" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Mark Attendance</h2>
              <button className="close-btn" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveAttendance} className="modal-body">
              <div className="form-group">
                <label className="form-label">Student ID *</label>
                <input 
                  type="number" 
                  className="glass-input" 
                  value={formData.student_id}
                  onChange={e => setFormData({...formData, student_id: e.target.value})}
                  required 
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Batch *</label>
                <select 
                  className="glass-input" 
                  value={formData.batch_id}
                  onChange={e => setFormData({...formData, batch_id: e.target.value})}
                  required
                >
                  <option value="">Select Batch</option>
                  {batches.map(b => <option key={b.id} value={b.id}>{b.batch_name}</option>)}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Check In Time</label>
                  <input 
                    type="time" 
                    className="glass-input" 
                    value={formData.check_in}
                    onChange={e => setFormData({...formData, check_in: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Check Out Time</label>
                  <input 
                    type="time" 
                    className="glass-input" 
                    value={formData.check_out}
                    onChange={e => setFormData({...formData, check_out: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status *</label>
                <select 
                  className="glass-input" 
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                  required
                >
                  <option value="Present">Present</option>
                  <option value="Late">Late</option>
                  <option value="Absent">Absent</option>
                  <option value="Half-day">Half-day</option>
                </select>
              </div>

              <div className="modal-footer" style={{ marginTop: '24px' }}>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Attendance</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isSimulatorOpen && (
        <div className="modal-overlay" onClick={() => setIsSimulatorOpen(false)}>
          <div className="modal-content glass-panel" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Simulate Biometric Scan</h2>
              <button className="close-btn" onClick={() => setIsSimulatorOpen(false)}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSimulateBiometric} className="modal-body">
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Simulate a student placing their finger on the scanner. First scan = Check-in. Second scan = Check-out & process batch attendance.
              </p>

              <div className="form-group">
                <label className="form-label">Student *</label>
                <select 
                  className="glass-input" 
                  value={simData.student_id}
                  onChange={e => setSimData({...simData, student_id: e.target.value})}
                  required
                >
                  <option value="">Select Student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.student_id_string})</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Scan Time * (Date: {filters.date})</label>
                <input 
                  type="time" 
                  className="glass-input" 
                  value={simData.time}
                  onChange={e => setSimData({...simData, time: e.target.value})}
                  required
                />
              </div>

              <div className="modal-footer" style={{ marginTop: '24px' }}>
                <button type="button" className="btn-secondary" onClick={() => setIsSimulatorOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ background: 'var(--accent-purple)' }}>Trigger Scan</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); opacity: 0.5; }
        :root[data-theme='light'] input[type="date"]::-webkit-calendar-picker-indicator { filter: none; }
      `}</style>
    </div>
  );
};

export default AttendanceTab;
