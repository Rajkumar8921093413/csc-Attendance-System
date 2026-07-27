import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  FileDown, 
  Users, 
  CheckCircle2, 
  Layers, 
  IndianRupee, 
  ArrowUpRight, 
  TrendingUp, 
  Clock, 
  Calendar,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText
} from 'lucide-react';
import type { InstituteProfile } from '../types';
import { batchService } from '../services/batchService';

interface OverviewTabProps {
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  instituteProfile?: InstituteProfile;
}

const API_URL = import.meta.env.VITE_API_URL || '/api';

const OverviewTab: React.FC<OverviewTabProps> = ({ triggerToast, instituteProfile }) => {
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('all');
  const [analytics, setAnalytics] = useState<any>(null);
  const [reports, setReports] = useState<any>(null);
  const [batches, setBatches] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [analyticsRes, reportsRes, batchesRes] = await Promise.all([
          fetch(`${API_URL}/analytics?filter=${timeFilter}`).then(r => r.json()),
          fetch(`${API_URL}/reports/dashboard?filter=${timeFilter}`).then(r => r.json()),
          batchService.getBatchesList()
        ]);
        
        setAnalytics(analyticsRes);
        setReports(reportsRes);
        setBatches(batchesRes);
      } catch (err) {
        console.error("Failed to load dashboard data", err);
        triggerToast('Failed to connect to real-time analytics', 'info');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [timeFilter]);

  const todayBatches = useMemo(() => {
    return batches.filter(batch => {
      if (batch.status !== 'Active') return false;
      if (!batch.start_date) return true;
      const start = new Date(batch.start_date);
      start.setHours(0,0,0,0);
      const end = batch.end_date ? new Date(batch.end_date) : new Date('2099-12-31');
      end.setHours(23,59,59,999);
      const today = new Date();
      return today >= start && today <= end;
    });
  }, [batches]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', minHeight: '500px' }}>
        <div className="pulse-indicator" style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid var(--border-glass)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  // Safe defaults
  const totalStudents = analytics?.core_metrics?.total_students || 0;
  const activeStudents = analytics?.core_metrics?.active_students || 0;
  const presentToday = reports?.overview?.present_today || 0;
  const avgAttendance = reports?.overview?.avg_attendance || 0;
  const totalRevenue = analytics?.core_metrics?.total_revenue || 0;
  const activeBatchesCount = todayBatches.length;

  const packageDist = analytics?.package_financials || [];
  const recentActivity = reports?.recent_activity || [];

  return (
    <div className="page-transition">
      <div className="page-title-section">
        <div>
          <h1 className="page-title">Operational Overview</h1>
          <p className="page-subtitle">Welcome back, Admin. Real-time metrics powered by CSC Analytics.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {/* Time Filter Toggle */}
          <div style={{ display: 'flex', background: 'var(--bg-card)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
            {['today', 'week', 'month', 'year', 'all'].map(tf => (
              <button 
                key={tf}
                onClick={() => setTimeFilter(tf)}
                style={{ 
                  padding: '6px 12px', 
                  fontSize: '11px', 
                  fontWeight: 600, 
                  textTransform: 'capitalize', 
                  background: timeFilter === tf ? 'var(--primary)' : 'transparent',
                  color: timeFilter === tf ? 'white' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {tf === 'all' ? 'All Time' : tf}
              </button>
            ))}
          </div>
          
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="tab-button active" onClick={() => triggerToast('Exporting analytics to Excel...', 'success')}>
              <FileSpreadsheet size={14} style={{ marginRight: '6px' }} /> Export Excel
            </button>
            <button className="tab-button active" onClick={() => triggerToast('Generating PDF report summary...', 'success')}>
              <FileDown size={14} style={{ marginRight: '6px' }} /> Get PDF Report
            </button>
          </div>
        </div>
      </div>

      {/* Institute Profile Banner */}
      {instituteProfile && (
        <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '24px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'var(--primary)', filter: 'blur(80px)', opacity: 0.1, borderRadius: '50%', pointerEvents: 'none' }}></div>
          
          {instituteProfile.logoUrl ? (
            <div style={{ width: '80px', height: '80px', borderRadius: '16px', background: 'white', padding: '4px', border: '1px solid var(--border-glass)', flexShrink: 0 }}>
              <img src={instituteProfile.logoUrl} alt="Institute Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
          ) : (
            <div style={{ width: '80px', height: '80px', borderRadius: '16px', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-glass)', flexShrink: 0 }}>
              <Building2 size={32} color="var(--primary)" />
            </div>
          )}
          
          <div style={{ flex: 1 }}>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '24px', color: 'var(--text-primary)', fontWeight: '700' }}>{instituteProfile.name}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Phone size={14} color="var(--accent-cyan)" /> {instituteProfile.phone}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Mail size={14} color="var(--accent-purple)" /> {instituteProfile.email}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><FileText size={14} color="var(--success)" /> GSTIN: {instituteProfile.gstin}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><MapPin size={14} color="var(--primary)" /> {instituteProfile.address}</span>
            </div>
          </div>
        </div>
      )}

      {/* METRIC CARDS GRID */}
      <div className="metrics-grid">
        <div className="glass-panel metric-card hover-lift">
          <div className="metric-info">
            <span className="metric-label">Total Active Students</span>
            <div className="metric-value-container">
              <span className="metric-value">{activeStudents}</span>
              <span className="metric-change up"><ArrowUpRight size={12} /> {totalStudents} Total</span>
            </div>
          </div>
          <div className="metric-icon-box" style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)' }}>
            <Users size={22} />
          </div>
        </div>

        <div className="glass-panel metric-card hover-lift">
          <div className="metric-info">
            <span className="metric-label">Today's Attendance</span>
            <div className="metric-value-container">
              <span className="metric-value">{avgAttendance}%</span>
              <span className="metric-change up" style={{ color: 'var(--success)' }}><ArrowUpRight size={12} /> {presentToday} Present</span>
            </div>
          </div>
          <div className="metric-icon-box" style={{ background: 'rgba(52, 211, 153, 0.1)', color: 'var(--success)' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="glass-panel metric-card hover-lift">
          <div className="metric-info">
            <span className="metric-label">Active Batches Today</span>
            <div className="metric-value-container">
              <span className="metric-value">{activeBatchesCount}</span>
              <span className="metric-change up" style={{ color: 'var(--accent-cyan)' }}><Clock size={12} /> Running</span>
            </div>
          </div>
          <div className="metric-icon-box" style={{ background: 'rgba(167, 139, 250, 0.1)', color: 'var(--accent-cyan)' }}>
            <Layers size={22} />
          </div>
        </div>

        <div className="glass-panel metric-card hover-lift">
          <div className="metric-info">
            <span className="metric-label">Total Revenue</span>
            <div className="metric-value-container">
              <span className="metric-value">₹{totalRevenue.toLocaleString()}</span>
              <span className="metric-change up" style={{ color: 'var(--accent-purple)' }}><TrendingUp size={12} /> Analytics</span>
            </div>
          </div>
          <div className="metric-icon-box" style={{ background: 'rgba(244, 114, 182, 0.1)', color: 'var(--accent-purple)' }}>
            <IndianRupee size={22} />
          </div>
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="charts-grid">
        
        {/* Chart 1: Package Wise Students */}
        <div className="glass-panel chart-card">
          <div className="chart-header">
            <div className="chart-title">
              <Users className="chart-title-icon" />
              <span>Package Wise Students</span>
            </div>
          </div>
          
          <div className="chart-body" style={{ alignItems: 'flex-end', paddingTop: '40px', gap: '12px', overflowX: 'auto', paddingBottom: '10px' }}>
            {packageDist.length > 0 ? packageDist.map((pkg: any, idx: number) => {
              const maxVal = Math.max(...packageDist.map((p:any) => p.student_count), 1);
              const barHeight = (pkg.student_count / maxVal) * 120;
              const colors = ['var(--primary)', 'var(--secondary)', 'var(--accent-cyan)', 'var(--success)', 'var(--warning)'];
              const color = colors[idx % colors.length];
              return (
                <div key={idx} style={{ flex: 1, minWidth: '45px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)' }}>{pkg.student_count}</span>
                  <div style={{ height: '120px', width: '100%', maxWidth: '35px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ 
                      position: 'absolute', bottom: 0, left: 0, width: '100%', 
                      height: `${barHeight}px`, background: color, 
                      borderRadius: '6px', transition: 'height 1s cubic-bezier(0.4, 0, 0.2, 1)' 
                    }} title={`${pkg.package}: ${pkg.student_count}`} />
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '60px' }} title={pkg.package}>
                    {pkg.package.substring(0, 8)}{pkg.package.length > 8 ? '..' : ''}
                  </span>
                </div>
              );
            }) : (
              <div style={{ color: 'var(--text-muted)', width: '100%', textAlign: 'center', paddingBottom: '20px' }}>No package data available</div>
            )}
          </div>
        </div>

        {/* Chart 2: Package Distribution (Donut SVG) */}
        <div className="glass-panel chart-card">
          <div className="chart-header">
            <div className="chart-title">
              <Layers className="chart-title-icon" />
              <span>Package Enrollments</span>
            </div>
          </div>
          
          <div className="chart-body" style={{ flexDirection: 'column', justifyContent: 'center' }}>
            {packageDist.length > 0 ? (
              <div style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
                <svg width="120" height="120" viewBox="0 0 200 200" style={{ flexShrink: 0 }}>
                  {packageDist.map((pkg: any, idx: number) => {
                    const total = packageDist.reduce((acc: number, curr: any) => acc + curr.student_count, 0);
                    const percentage = total === 0 ? 0 : (pkg.student_count / total) * 100;
                    const strokeDasharray = `${(percentage / 100) * 440} 440`;
                    
                    let prevTotal = 0;
                    for (let i = 0; i < idx; i++) prevTotal += packageDist[i].student_count;
                    const offset = total === 0 ? 0 : -((prevTotal / total) * 440);

                    const colors = ['var(--primary)', 'var(--secondary)', 'var(--accent-cyan)', 'var(--success)', 'var(--warning)'];
                    const color = colors[idx % colors.length];

                    return (
                      <circle key={pkg.package} cx="100" cy="100" r="70" className="donut-segment" 
                        stroke={color} strokeDasharray={strokeDasharray} strokeDashoffset={offset}
                        onClick={() => triggerToast(`${pkg.package}: ${pkg.student_count} Students`, 'info')}
                      />
                    );
                  })}
                  <g className="donut-center-text">
                    <text y="95" className="donut-total">{packageDist.reduce((a:any,c:any) => a + c.student_count, 0)}</text>
                    <text y="120" className="donut-label">Students</text>
                  </g>
                </svg>

                <div className="donut-legend" style={{ flex: 1, maxHeight: '120px', overflowY: 'auto', paddingRight: '8px' }}>
                  {packageDist.map((pkg: any, idx: number) => {
                    const colors = ['var(--primary)', 'var(--secondary)', 'var(--accent-cyan)', 'var(--success)', 'var(--warning)'];
                    return (
                      <div className="legend-item" key={pkg.package} style={{ marginBottom: '8px' }}>
                        <div className="legend-label-container">
                          <span className="legend-color-dot" style={{ backgroundColor: colors[idx % colors.length], minWidth: '8px' }}></span>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100px', fontSize: '11px' }} title={pkg.package}>{pkg.package}</span>
                        </div>
                        <span className="legend-value" style={{ fontSize: '11px', fontWeight: 600 }}>{pkg.student_count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No package data available</div>
            )}
          </div>
        </div>
      </div>

      {/* RECENT DATA SECTION GRID */}
      <div className="recent-activity-grid">
        
        {/* Activity List: Live Attendance Log */}
        <div className="glass-panel activity-card" style={{ flex: 1.5 }}>
          <div className="activity-header">
            <div className="chart-title">
              <Clock className="chart-title-icon pulse-indicator" />
              <span>Live Biometric Feed</span>
            </div>
            <span className="menu-badge-green" style={{ textTransform: 'uppercase', fontSize: '9px', padding: '3px 8px' }}>Realtime ({recentActivity.length})</span>
          </div>

          <div className="activity-list" style={{ paddingRight: '10px' }}>
            {recentActivity.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No live activity today</div>
            ) : (
              recentActivity.map((log: any) => (
                <div className="activity-row" key={log.id}>
                  <div className="activity-user-info">
                    <div className="avatar-initial">
                      {log.student_name.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div className="activity-details">
                      <span className="activity-name">{log.student_name}</span>
                      <span className="activity-subtext">
                        Date: {log.date}
                      </span>
                    </div>
                  </div>

                  <div className="activity-time-info" style={{ alignItems: 'flex-end' }}>
                    <span className={`menu-badge${log.status === 'Present' || log.status === 'Late' ? '-green' : '-red'}`}>
                      {log.status}
                    </span>
                    <span className="method-tag" style={{ marginTop: '4px' }}>
                      IN: {log.time_in || '--:--'} &bull; OUT: {log.time_out || '--:--'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Timetable Schedule Cards */}
        <div className="glass-panel activity-card" style={{ flex: 1 }}>
          <div className="activity-header">
            <div className="chart-title">
              <Calendar className="chart-title-icon" />
              <span>Today's Active Batches</span>
            </div>
          </div>

          <div className="timetable-list" style={{ paddingRight: '10px' }}>
            {todayBatches.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No active batches today</div>
            ) : (
              todayBatches.map(batch => (
                <div className="timetable-card" key={batch.id}>
                  <div className="timetable-info">
                    <span className="timetable-subject">{batch.batch_name}</span>
                    <span className="timetable-time">
                      {batch.start_time} - {batch.end_time} &bull; Room {batch.room_name || 'N/A'}
                    </span>
                    <span className="timetable-trainer">Trainer: {batch.trainer ? batch.trainer.name : 'Unassigned'}</span>
                  </div>
                  {batch.room_name && <span className="timetable-room">{batch.room_name.substring(0, 2).toUpperCase()}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
