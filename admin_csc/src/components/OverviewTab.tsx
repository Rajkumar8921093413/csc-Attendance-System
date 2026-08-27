import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Calendar
} from 'lucide-react';
import type { InstituteProfile } from '../types';
import { batchService } from '../services/batchService';

interface OverviewTabProps {
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  instituteProfile?: InstituteProfile;
}

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

const Card3D: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg)');

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Kept the tilt very subtle for a premium clean look
    const rotateX = ((y - centerY) / centerY) * -4;
    const rotateY = ((x - centerX) / centerX) * 4;
    
    setTransform(`rotateX(${rotateX}deg) rotateY(${rotateY}deg)`);
  };

  const handleMouseLeave = () => {
    setTransform('rotateX(0deg) rotateY(0deg) translateZ(0px)');
  };

  return (
    <div className="perspective-container" style={{ width: '100%', height: '100%' }}>
      <div 
        ref={cardRef}
        className={`card-3d-wrapper ${className}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ 
          transform: `${transform} translateZ(0px)`,
          transition: 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.2s ease',
          height: '100%'
        }}
      >
        <div style={{ transform: 'translateZ(10px)', width: '100%', height: '100%' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const OverviewTab: React.FC<OverviewTabProps> = ({ triggerToast }) => {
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
      <div className="page-title-section hologram-float" style={{ animationDuration: '8s', marginBottom: '40px' }}>
        <div>
          <h1 className="page-title text-gradient-3d" style={{ fontSize: '32px' }}>Operational Command Center</h1>
          <p className="page-subtitle">Real-time metrics & 3D Analytics.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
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
              <FileSpreadsheet size={14} style={{ marginRight: '6px' }} /> Export
            </button>
            <button className="tab-button active" onClick={() => triggerToast('Generating PDF report summary...', 'success')}>
              <FileDown size={14} style={{ marginRight: '6px' }} /> PDF
            </button>
          </div>
        </div>
      </div>

      {/* METRIC CARDS 3D GRID */}
      <div className="dashboard-3d-grid">
        <Card3D>
          <div className="glass-panel metric-card glow-effect" style={{ height: '100%', pointerEvents: 'auto' }}>
            <div className="metric-info">
              <span className="metric-label" style={{ color: 'var(--primary)', fontWeight: 700 }}>ACTIVE STUDENTS</span>
              <div className="metric-value-container">
                <span className="metric-value" style={{ color: '#ffffff', fontWeight: 800 }}>{activeStudents}</span>
                <span className="metric-change up"><ArrowUpRight size={12} /> {totalStudents} Total</span>
              </div>
            </div>
            <div className="metric-icon-box hologram-float" style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)', boxShadow: '0 4px 15px rgba(139, 92, 246, 0.3)' }}>
              <Users size={22} />
            </div>
          </div>
        </Card3D>

        <Card3D>
          <div className="glass-panel metric-card glow-effect" style={{ height: '100%', pointerEvents: 'auto' }}>
            <div className="metric-info">
              <span className="metric-label" style={{ color: 'var(--success)', fontWeight: 700 }}>TODAY'S ATTENDANCE</span>
              <div className="metric-value-container">
                <span className="metric-value" style={{ color: '#ffffff', fontWeight: 800 }}>{avgAttendance}%</span>
                <span className="metric-change up" style={{ color: 'var(--success)' }}><ArrowUpRight size={12} /> {presentToday} Present</span>
              </div>
            </div>
            <div className="metric-icon-box hologram-float" style={{ background: 'rgba(52, 211, 153, 0.1)', color: 'var(--success)', boxShadow: '0 4px 15px rgba(16, 185, 129, 0.3)' }}>
              <CheckCircle2 size={22} />
            </div>
          </div>
        </Card3D>

        <Card3D>
          <div className="glass-panel metric-card glow-effect" style={{ height: '100%', pointerEvents: 'auto' }}>
            <div className="metric-info">
              <span className="metric-label" style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>ACTIVE BATCHES TODAY</span>
              <div className="metric-value-container">
                <span className="metric-value" style={{ color: '#ffffff', fontWeight: 800 }}>{activeBatchesCount}</span>
                <span className="metric-change up" style={{ color: 'var(--accent-cyan)' }}><Clock size={12} /> Running</span>
              </div>
            </div>
            <div className="metric-icon-box hologram-float" style={{ background: 'rgba(167, 139, 250, 0.1)', color: 'var(--accent-cyan)', boxShadow: '0 4px 15px rgba(6, 182, 212, 0.3)' }}>
              <Layers size={22} />
            </div>
          </div>
        </Card3D>

        <Card3D>
          <div className="glass-panel metric-card glow-effect" style={{ height: '100%', pointerEvents: 'auto' }}>
            <div className="metric-info">
              <span className="metric-label" style={{ color: 'var(--secondary)', fontWeight: 700 }}>TOTAL REVENUE</span>
              <div className="metric-value-container">
                <span className="metric-value" style={{ color: '#ffffff', fontWeight: 800 }}>₹{totalRevenue.toLocaleString()}</span>
                <span className="metric-change up" style={{ color: 'var(--accent-purple)' }}><TrendingUp size={12} /> Analytics</span>
              </div>
            </div>
            <div className="metric-icon-box hologram-float" style={{ background: 'rgba(244, 114, 182, 0.1)', color: 'var(--secondary)', boxShadow: '0 4px 15px rgba(236, 72, 153, 0.3)' }}>
              <IndianRupee size={22} />
            </div>
          </div>
        </Card3D>
      </div>

      {/* CHARTS & ACTIVITY COMMAND CENTER */}
      <div className="recent-activity-grid">
        
        {/* Live Feed Terminal */}
        <div className="perspective-container" style={{ flex: 1.5 }}>
          <div className="glass-panel activity-card chart-3d-panel data-stream-bg" style={{ height: '100%', overflow: 'hidden', padding: '24px' }}>
            <div className="activity-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
              <div className="chart-title text-gradient-3d">
                <Clock className="chart-title-icon pulse-indicator" />
                <span>Live Biometric Feed</span>
              </div>
              <span className="menu-badge-green" style={{ textTransform: 'uppercase', fontSize: '9px', padding: '3px 8px', boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)' }}>Realtime ({recentActivity.length})</span>
            </div>

            <div className="activity-list" style={{ paddingRight: '10px', marginTop: '16px', maxHeight: '400px', overflowY: 'auto' }}>
              {recentActivity.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.5)' }}>No live activity today</div>
              ) : (
                recentActivity.map((log: any) => (
                  <div className="activity-row live-feed-row" key={log.id} style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                    <div className="activity-user-info">
                      <div className="avatar-initial" style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent-cyan))', boxShadow: '0 0 10px rgba(139,92,246,0.3)' }}>
                        {log.student_name.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase()}
                      </div>
                      <div className="activity-details">
                        <span className="activity-name" style={{ color: '#fff', fontWeight: 600 }}>{log.student_name}</span>
                        <span className="activity-subtext" style={{ color: 'rgba(255,255,255,0.6)' }}>
                          Date: {log.date}
                        </span>
                      </div>
                    </div>

                    <div className="activity-time-info" style={{ alignItems: 'flex-end' }}>
                      <span className={`menu-badge${log.status === 'Present' || log.status === 'Late' ? '-green' : '-red'}`}>
                        {log.status}
                      </span>
                      <span className="method-tag" style={{ marginTop: '4px', background: 'rgba(255,255,255,0.1)' }}>
                        IN: {log.time_in || '--:--'} &bull; OUT: {log.time_out || '--:--'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Chart 2: Package Distribution (Donut SVG) in clean format */}
          <Card3D>
            <div className="glass-panel chart-card" style={{ height: '100%', pointerEvents: 'auto', background: 'rgba(20, 22, 38, 0.7)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div className="chart-header">
                <div className="chart-title text-gradient-3d">
                  <Layers className="chart-title-icon" />
                  <span>Package Enrollments</span>
                </div>
              </div>
              
              <div className="chart-body" style={{ flexDirection: 'column', justifyContent: 'center' }}>
                {packageDist.length > 0 ? (
                  <div style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
                    <div style={{ position: 'relative' }}>
                      <svg width="120" height="120" viewBox="0 0 200 200" style={{ flexShrink: 0, transform: 'rotate(-90deg)' }}>
                        <circle cx="100" cy="100" r="80" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="20" />
                        {packageDist.map((pkg: any, idx: number) => {
                          const total = packageDist.reduce((acc: number, curr: any) => acc + curr.student_count, 0);
                          const percentage = total === 0 ? 0 : (pkg.student_count / total) * 100;
                          // Circumference for r=80 is ~502.65
                          const circumference = 2 * Math.PI * 80;
                          const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
                          
                          let prevTotal = 0;
                          for (let i = 0; i < idx; i++) prevTotal += packageDist[i].student_count;
                          const offset = total === 0 ? 0 : -((prevTotal / total) * circumference);

                          const colors = ['var(--primary)', 'var(--secondary)', 'var(--accent-cyan)', 'var(--success)', 'var(--warning)'];
                          const color = colors[idx % colors.length];

                          return (
                            <circle 
                              key={pkg.package} 
                              cx="100" 
                              cy="100" 
                              r="80" 
                              fill="none"
                              strokeWidth="20"
                              stroke={color} 
                              strokeDasharray={strokeDasharray} 
                              strokeDashoffset={offset}
                              style={{ transition: 'all 0.3s ease', cursor: 'pointer' }}
                              onMouseEnter={(e) => {
                                e.currentTarget.setAttribute('stroke-width', '24');
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.setAttribute('stroke-width', '20');
                              }}
                              onClick={() => triggerToast(`${pkg.package}: ${pkg.student_count} Students`, 'info')}
                            />
                          );
                        })}
                      </svg>
                      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                        <span style={{ fontSize: '24px', fontWeight: 800, color: '#fff' }}>{packageDist.reduce((a:any,c:any) => a + c.student_count, 0)}</span>
                        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Students</span>
                      </div>
                    </div>

                    <div className="donut-legend" style={{ flex: 1, maxHeight: '120px', overflowY: 'auto', paddingRight: '8px' }}>
                      {packageDist.map((pkg: any, idx: number) => {
                        const colors = ['var(--primary)', 'var(--secondary)', 'var(--accent-cyan)', 'var(--success)', 'var(--warning)'];
                        return (
                          <div className="legend-item" key={pkg.package} style={{ marginBottom: '8px' }}>
                            <div className="legend-label-container">
                              <span className="legend-color-dot" style={{ backgroundColor: colors[idx % colors.length], minWidth: '8px', boxShadow: `0 0 8px ${colors[idx % colors.length]}` }}></span>
                              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100px', fontSize: '12px', color: '#fff', fontWeight: 500 }} title={pkg.package}>{pkg.package}</span>
                            </div>
                            <span className="legend-value" style={{ fontSize: '12px', fontWeight: 700, color: '#fff' }}>{pkg.student_count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>No package data available</div>
                )}
              </div>
            </div>
          </Card3D>

          {/* Timetable Schedule Cards */}
          <Card3D>
            <div className="glass-panel activity-card" style={{ height: '100%', pointerEvents: 'auto', background: 'rgba(20, 22, 38, 0.7)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div className="activity-header">
                <div className="chart-title text-gradient-3d">
                  <Calendar className="chart-title-icon" />
                  <span>Today's Active Batches</span>
                </div>
              </div>

              <div className="timetable-list" style={{ paddingRight: '10px', maxHeight: '200px', overflowY: 'auto' }}>
                {todayBatches.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.5)' }}>No active batches today</div>
                ) : (
                  todayBatches.map(batch => (
                    <div className="timetable-card live-feed-row" key={batch.id} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <div className="timetable-info">
                        <span className="timetable-subject" style={{ color: '#fff', fontWeight: 600 }}>{batch.batch_name}</span>
                        <span className="timetable-time" style={{ color: 'rgba(255,255,255,0.6)' }}>
                          {batch.start_time} - {batch.end_time} &bull; Room {batch.room_name || 'N/A'}
                        </span>
                        <span className="timetable-trainer" style={{ color: 'var(--accent-cyan)' }}>Trainer: {batch.trainer ? batch.trainer.name : 'Unassigned'}</span>
                      </div>
                      {batch.room_name && <span className="timetable-room" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>{batch.room_name.substring(0, 2).toUpperCase()}</span>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card3D>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
