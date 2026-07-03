import React from 'react';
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
import type { AttendanceLog, InstituteProfile } from '../types';

interface OverviewTabProps {
  stats: {
    totalStudents: number;
    activeStudents: number;
    presentStudents: number;
    absentStudents: number;
    totalStaff: number;
    presentStaff: number;
    runningBatches: number;
    totalCourses: number;
    totalPackages: number;
    pendingFees: number;
    todayCollection: number;
    monthlyCollection: number;
  };
  attendanceLogs: AttendanceLog[];
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  instituteProfile?: InstituteProfile;
}

const OverviewTab: React.FC<OverviewTabProps> = ({
  stats,
  attendanceLogs,
  triggerToast,
  instituteProfile
}) => {
  return (
    <div className="page-transition">
      <div className="page-title-section">
        <div>
          <h1 className="page-title">Operational Overview</h1>
          <p className="page-subtitle">Welcome back, Admin. Here is today's real-time academy status.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="tab-button active" onClick={() => triggerToast('Exporting analytics to Excel...', 'success')}>
            <FileSpreadsheet size={14} style={{ marginRight: '6px' }} /> Export Excel
          </button>
          <button className="tab-button active" onClick={() => triggerToast('Generating PDF report summary...', 'success')}>
            <FileDown size={14} style={{ marginRight: '6px' }} /> Get PDF Report
          </button>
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
        <div className="glass-panel metric-card">
          <div className="metric-info">
            <span className="metric-label">Total Admissions</span>
            <div className="metric-value-container">
              <span className="metric-value">{stats.totalStudents}</span>
              <span className="metric-change up"><ArrowUpRight size={12} /> +12%</span>
            </div>
          </div>
          <div className="metric-icon-box">
            <Users size={22} />
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-info">
            <span className="metric-label">Today's Attendance</span>
            <div className="metric-value-container">
              <span className="metric-value">
                {stats.activeStudents > 0 ? Math.round((stats.presentStudents / stats.activeStudents) * 100) : 0}%
              </span>
              <span className="metric-change up"><ArrowUpRight size={12} /> {stats.presentStudents}/{stats.activeStudents}</span>
            </div>
          </div>
          <div className="metric-icon-box">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-info">
            <span className="metric-label">Active Batches</span>
            <div className="metric-value-container">
              <span className="metric-value">{stats.runningBatches}</span>
              <span className="metric-change down"><Clock size={12} /> 6 Active Rooms</span>
            </div>
          </div>
          <div className="metric-icon-box">
            <Layers size={22} />
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-info">
            <span className="metric-label">Today's Collection</span>
            <div className="metric-value-container">
              <span className="metric-value">₹{stats.todayCollection.toLocaleString()}</span>
              <span className="metric-change up"><ArrowUpRight size={12} /> +24%</span>
            </div>
          </div>
          <div className="metric-icon-box">
            <IndianRupee size={22} />
          </div>
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="charts-grid">
        
        {/* Chart 1: Revenue & Growth (Interactive SVG) */}
        <div className="glass-panel chart-card">
          <div className="chart-header">
            <div className="chart-title">
              <TrendingUp className="chart-title-icon" />
              <span>Monthly Revenue & Admissions Growth (2026)</span>
            </div>
            <div className="chart-actions">
              <button className="tab-button active">Monthly</button>
              <button className="tab-button">Weekly</button>
            </div>
          </div>
          
          <div className="chart-body">
            <svg className="svg-chart-container" viewBox="0 0 500 220">
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4"/>
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0"/>
                </linearGradient>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--primary)"/>
                  <stop offset="100%" stopColor="var(--secondary)"/>
                </linearGradient>
                <linearGradient id="secondaryGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--accent-cyan)"/>
                  <stop offset="100%" stopColor="var(--success)"/>
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" className="chart-grid-line" />
              <line x1="40" y1="70" x2="480" y2="70" className="chart-grid-line" />
              <line x1="40" y1="120" x2="480" y2="120" className="chart-grid-line" />
              <line x1="40" y1="170" x2="480" y2="170" className="chart-grid-line" />

              {/* Area Fill */}
              <path d="M 40 170 Q 110 130 180 150 T 320 80 T 460 40 L 460 170 Z" className="chart-area" />

              {/* Lines */}
              <path d="M 40 170 Q 110 130 180 150 T 320 80 T 460 40" className="chart-line" />
              <path d="M 40 150 Q 110 120 180 110 T 320 60 T 460 30" className="chart-line-secondary" />

              {/* Custom Labels / Grid ticks */}
              <text x="40" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Jan</text>
              <text x="110" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Feb</text>
              <text x="180" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Mar</text>
              <text x="250" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Apr</text>
              <text x="320" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">May</text>
              <text x="390" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Jun</text>
              <text x="460" y="195" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Jul</text>

              {/* Y-axis Ticks */}
              <text x="32" y="173" fill="var(--text-secondary)" fontSize="9" textAnchor="end">₹0</text>
              <text x="32" y="123" fill="var(--text-secondary)" fontSize="9" textAnchor="end">₹50K</text>
              <text x="32" y="73" fill="var(--text-secondary)" fontSize="9" textAnchor="end">₹100K</text>
              <text x="32" y="23" fill="var(--text-secondary)" fontSize="9" textAnchor="end">₹200K</text>

              {/* Dots on peak */}
              <circle cx="180" cy="150" className="chart-dot" onClick={() => triggerToast('Revenue Peak March: ₹85,000', 'success')} />
              <circle cx="320" cy="80" className="chart-dot" onClick={() => triggerToast('Revenue Peak May: ₹145,000', 'success')} />
              <circle cx="460" cy="40" className="chart-dot" onClick={() => triggerToast('Revenue Current: ₹185,000', 'success')} />
            </svg>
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
          
          <div className="chart-body" style={{ flexDirection: 'column' }}>
            <svg width="150" height="150" viewBox="0 0 200 200">
              {/* Segment 1: Full Stack Java (50%) */}
              <circle cx="100" cy="100" r="70" className="donut-segment" 
                stroke="var(--primary)" strokeDasharray="220 220" strokeDashoffset="0"
                onClick={() => triggerToast('Java Pack: 78 Students (50%)', 'info')}
              />
              {/* Segment 2: Web Dev Core (30%) */}
              <circle cx="100" cy="100" r="70" className="donut-segment" 
                stroke="var(--secondary)" strokeDasharray="132 308" strokeDashoffset="-220"
                onClick={() => triggerToast('Web Dev Core: 47 Students (30%)', 'info')}
              />
              {/* Segment 3: Python (20%) */}
              <circle cx="100" cy="100" r="70" className="donut-segment" 
                stroke="var(--accent-cyan)" strokeDasharray="88 352" strokeDashoffset="-352"
                onClick={() => triggerToast('Python Pack: 31 Students (20%)', 'info')}
              />
              <g className="donut-center-text">
                <text y="95" className="donut-total">156</text>
                <text y="120" className="donut-label">Students</text>
              </g>
            </svg>

            <div className="donut-legend" style={{ width: '100%' }}>
              <div className="legend-item">
                <div className="legend-label-container">
                  <span className="legend-color-dot" style={{ backgroundColor: 'var(--primary)' }}></span>
                  <span>Full Stack Java</span>
                </div>
                <span className="legend-value">78 <span className="legend-pct">50%</span></span>
              </div>
              <div className="legend-item">
                <div className="legend-label-container">
                  <span className="legend-color-dot" style={{ backgroundColor: 'var(--secondary)' }}></span>
                  <span>Web Dev Core</span>
                </div>
                <span className="legend-value">47 <span className="legend-pct">30%</span></span>
              </div>
              <div className="legend-item">
                <div className="legend-label-container">
                  <span className="legend-color-dot" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
                  <span>Python & React</span>
                </div>
                <span className="legend-value">31 <span className="legend-pct">20%</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RECENT DATA SECTION GRID */}
      <div className="recent-activity-grid">
        
        {/* Activity List: Live Attendance Log */}
        <div className="glass-panel activity-card">
          <div className="activity-header">
            <div className="chart-title">
              <Clock className="chart-title-icon pulse-indicator" />
              <span>Live Biometric & Attendance Logs</span>
            </div>
            <span className="menu-badge-green" style={{ textTransform: 'uppercase', fontSize: '9px', padding: '3px 8px' }}>Realtime Feed</span>
          </div>

          <div className="activity-tabs">
            <span className="activity-tab active">Today's Check-ins ({attendanceLogs.length})</span>
            <span className="activity-tab" onClick={() => triggerToast('System Logs integration loading...', 'info')}>Warning Logs (0)</span>
          </div>

          <div className="activity-list">
            {attendanceLogs.map((log) => (
              <div className="activity-row" key={log.id}>
                <div className="activity-user-info">
                  <div className="avatar-initial">
                    {log.name.split(' ').map(w => w[0]).join('')}
                  </div>
                  <div className="activity-details">
                    <span className="activity-name">{log.name}</span>
                    <span className="activity-subtext">
                      ID: {log.code} &bull; <span style={{ textTransform: 'capitalize' }}>{log.type}</span>
                    </span>
                  </div>
                </div>

                <div className="activity-time-info">
                  <span className={`activity-badge ${log.status.toLowerCase()}`}>
                    {log.status}
                  </span>
                  <span className="method-tag">
                    {log.method} &bull; {log.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Timetable Schedule Cards */}
        <div className="glass-panel activity-card">
          <div className="activity-header">
            <div className="chart-title">
              <Calendar className="chart-title-icon" />
              <span>Today's Batch Schedules</span>
            </div>
          </div>

          <div className="timetable-list">
            <div className="timetable-card">
              <div className="timetable-info">
                <span className="timetable-subject">Java Programming Essentials</span>
                <span className="timetable-time">09:00 AM - 12:00 PM &bull; Room Alpha</span>
                <span className="timetable-trainer">Trainer: Dr. A. Ramesh</span>
              </div>
              <span className="timetable-room">A1</span>
            </div>

            <div className="timetable-card">
              <div className="timetable-info">
                <span className="timetable-subject">HTML, CSS & JavaScript Core</span>
                <span className="timetable-time">01:00 PM - 03:00 PM &bull; Lab Beta</span>
                <span className="timetable-trainer">Trainer: Ms. M. Kavitha</span>
              </div>
              <span className="timetable-room">L2</span>
            </div>

            <div className="timetable-card">
              <div className="timetable-info">
                <span className="timetable-subject">React Native & App Architecture</span>
                <span className="timetable-time">03:30 PM - 05:30 PM &bull; Room Gamma</span>
                <span className="timetable-trainer">Trainer: Dr. A. Ramesh</span>
              </div>
              <span className="timetable-room">G4</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
