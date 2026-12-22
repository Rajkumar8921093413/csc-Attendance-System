import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import App3DIcon from './App3DIcon';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const ReportsDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE ?? ''}/api/reports/dashboard`);
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Failed to load reports', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const COLORS = ['#10b981', '#ef4444']; // Green for Present, Red for Absent

  if (loading) {
    return (
      <div className="page-transition" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
         <div className="pulse-indicator" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <RefreshCw className="spin" size={32} color="var(--primary)" />
            <span style={{ color: 'var(--text-secondary)' }}>Loading Reports...</span>
         </div>
      </div>
    );
  }

  const pieData = data ? [
    { name: 'Present', value: data.overview.present_today },
    { name: 'Absent', value: data.overview.absent_today }
  ] : [];

  return (
    <div className="page-transition" style={{ padding: '24px', height: '100%', overflowY: 'auto' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="combo-chart" size={28} />
            </span>
            <span>Analytics &amp; Reports</span>
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Monitor attendance trends and overall student statistics.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={fetchReports} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="refresh" size={17} /> Refresh
          </button>
          <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="table-1" size={17} /> Export CSV
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--primary-muted)' }}>
            <App3DIcon name="conference-call" size={32} />
          </div>
          <div>
            <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Total Students</p>
            <h3 style={{ margin: 0, fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>{data?.overview.total_students}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--success-badge-bg)' }}>
            <App3DIcon name="ok" size={32} />
          </div>
          <div>
            <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Present Today</p>
            <h3 style={{ margin: 0, fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>{data?.overview.present_today}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--danger-badge-bg)' }}>
            <App3DIcon name="error" size={32} />
          </div>
          <div>
            <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Absent Today</p>
            <h3 style={{ margin: 0, fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>{data?.overview.absent_today}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--info-badge-bg)' }}>
            <App3DIcon name="combo-chart" size={32} />
          </div>
          <div>
            <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Avg Attendance</p>
            <h3 style={{ margin: 0, fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>{data?.overview.avg_attendance}%</h3>
          </div>
        </div>

      </div>

      <div className="responsive-grid-2-1">
        
        {/* Bar Chart */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="calendar" size={20} /> Weekly Attendance Trend
          </h3>
          <div style={{ height: '300px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weekly_data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="present" name="Present" fill="var(--success)" radius={[4, 4, 0, 0]} barSize={24} />
                <Bar dataKey="absent" name="Absent" fill="var(--accent-pink)" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart & Recent */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '700' }}>Today's Ratio</h3>
            <div style={{ height: '220px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {data?.overview.total_students > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((_entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: 'none', borderRadius: '8px' }} />
                    </PieChart>
                  </ResponsiveContainer>
              ) : (
                <div style={{ color: 'var(--text-muted)' }}>No data available</div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                 <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--success)' }}></div>
                 <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Present</span>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                 <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-pink)' }}></div>
                 <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Absent</span>
               </div>
            </div>
          </div>

        </div>

      </div>

      {/* Recent Activity Table */}
      <div className="glass-panel" style={{ marginTop: '24px', padding: '24px' }}>
         <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', fontWeight: '700' }}>Recent Punches</h3>
         
         {data?.recent_activity?.length > 0 ? (
           <div className="table-responsive-wrapper">
           <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '500px' }}>
             <thead>
               <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                 <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>STUDENT NAME</th>
                 <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>DATE</th>
                 <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>TIME IN</th>
                 <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '13px' }}>STATUS</th>
               </tr>
             </thead>
             <tbody>
               {data.recent_activity.map((activity: any) => (
                 <tr key={activity.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                   <td style={{ padding: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{activity.student_name}</td>
                   <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{activity.date}</td>
                   <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{activity.time_in || 'N/A'}</td>
                   <td style={{ padding: '16px' }}>
                     <span style={{ display: 'inline-flex', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)' }}>
                        {activity.status}
                     </span>
                   </td>
                 </tr>
               ))}
             </tbody>
           </table>
           </div>
         ) : (
           <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
             No recent activity found.
           </div>
         )}
      </div>

    </div>
  );
};

export default ReportsDashboard;
