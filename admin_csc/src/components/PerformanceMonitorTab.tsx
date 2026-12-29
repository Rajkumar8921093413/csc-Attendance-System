import React, { useState, useEffect } from 'react';
import App3DIcon from './App3DIcon';
import CardGridSkeleton from './CardGridSkeleton';
import type { InstituteProfile } from '../types';
import { apiFetch } from '../utils/api';

interface PerformanceMonitorTabProps {
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  instituteProfile?: InstituteProfile;
}

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

const PerformanceMonitorTab: React.FC<PerformanceMonitorTabProps> = ({ triggerToast }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`${API_URL}/overview-dashboard`);
        if (res.status === 403) {
          setAccessDenied(true);
          return;
        }
        if (!res.ok) throw new Error('API Error');
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error("Failed to load performance monitor data", err);
        triggerToast('Failed to connect to analytics', 'info');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (accessDenied) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', minHeight: '500px', gap: '16px' }}>
        <App3DIcon name="error" size={48} />
        <h2 style={{ color: 'var(--text-primary)' }}>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)' }}>You do not have permission to view the performance monitor.</p>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="page-transition" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div className="glass-panel shimmer-wrapper" style={{ padding: '24px', minHeight: '90px' }}>
          <div className="skeleton-bar" style={{ width: '240px', height: '24px', marginBottom: '10px' }} />
          <div className="skeleton-bar" style={{ width: '420px', maxWidth: '80%', height: '14px' }} />
        </div>
        <CardGridSkeleton count={6} columns={3} height={150} />
      </div>
    );
  }

  const { quick_stats, today, current_week, current_month, current_year, overall, recent_admissions, top_defaulters } = data;

  return (
    <div className="page-transition" style={{ paddingBottom: '40px' }}>
      <div className="page-title-section" style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
            <App3DIcon name="combo-chart" size={28} />
          </div>
          <div>
            <h1 className="page-title text-gradient-3d" style={{ fontSize: '30px', marginBottom: '4px' }}>Performance Monitor</h1>
            <p className="page-subtitle">Day, week, month, year &amp; lifetime package-wise admissions and financial breakdown sheet.</p>
          </div>
        </div>
      </div>

      {/* QUICK STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--primary-muted)' }}><App3DIcon name="conference-call" size={36} /></div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>ACTIVE STUDENTS</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>{quick_stats.active_students}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--success-badge-bg)' }}><App3DIcon name="school" size={36} /></div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>ACTIVE BATCHES</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>{quick_stats.active_batches}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--success-badge-bg)' }}><App3DIcon name="money-bag" size={36} /></div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>THIS WEEK INCOME</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>{formatCurrency(current_week.income)}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--danger-badge-bg)' }}><App3DIcon name="receipt" size={36} /></div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>THIS WEEK EXPENSE</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>{formatCurrency(current_week.expenses)}</div>
          </div>
        </div>
      </div>

      {/* TODAY OVERVIEW */}
      <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--info-badge-bg)' }}>
          <App3DIcon name="clock" size={24} />
        </span>
        Today's Overview
      </h2>
      <div className="overview-grid-2" style={{ marginBottom: '40px' }}>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Today's Admissions: {today.total_admissions}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '350px', overflowY: 'auto' }} className="custom-scrollbar">
            {today.recent_admissions?.map((adm: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '12px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '8px', borderLeft: '3px solid var(--accent-cyan)' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{`${adm.first_name || ''} ${adm.last_name || ''}`.trim() || 'Student'}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{adm.package_name || 'No Package'}</span>
              </div>
            ))}
            {(!today.recent_admissions || today.recent_admissions.length === 0) && (
              <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No admissions today.</div>
            )}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Today's Financials</h3>
          <div className="overview-flex" style={{ marginBottom: '24px' }}>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="wallet" size={18} /> Generated Revenue</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(today.revenue?.total || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="ok" size={18} /> Total Collected</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(today.revenue?.collected || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="error" size={18} /> Pending Dues</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--accent-pink)' }}>{formatCurrency(today.revenue?.pending || 0)}</div>
            </div>
          </div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>Package Wise Breakdown</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table glass-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '12px', background: 'var(--bg-main)' }}>Package</th>
                  <th style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-main)' }}>Admissions</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Revenue</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Collected</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Pending</th>
                </tr>
              </thead>
              <tbody>
                {today.revenue_by_package
                  .filter((pkg: any) => {
                    const admCount = today.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                    return pkg.total > 0 || admCount > 0;
                  })
                  .map((pkg: any) => {
                  const admCount = today.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                  const collectionPercentage = pkg.total > 0 ? (pkg.collected / pkg.total) * 100 : 0;
                  return (
                    <tr key={pkg.package}>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{pkg.package || 'Other'}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        <span style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '2px 8px', borderRadius: '12px', color: 'var(--primary)' }}>{admCount}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(pkg.total)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(pkg.collected)}</span>
                          {pkg.total > 0 && (
                            <div style={{ width: '60px', height: '4px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ width: `${collectionPercentage}%`, height: '100%', background: 'var(--success)' }}></div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-pink)' }}>{pkg.pending > 0 ? formatCurrency(pkg.pending) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CURRENT WEEK */}
      <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
          <App3DIcon name="calendar" size={24} />
        </span>
        Current Week Overview
      </h2>
      <div className="overview-grid-2" style={{ marginBottom: '40px' }}>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Weekly Admissions: {current_week.total_admissions}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {current_week.admissions_by_day?.map((d: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{d.day}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{d.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Weekly Financials</h3>
          <div className="overview-flex" style={{ marginBottom: '24px' }}>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="wallet" size={18} /> Generated Revenue</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(current_week.revenue?.total || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="ok" size={18} /> Total Collected</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(current_week.revenue?.collected || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="error" size={18} /> Pending Dues</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--accent-pink)' }}>{formatCurrency(current_week.revenue?.pending || 0)}</div>
            </div>
          </div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>Package Wise Breakdown</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table glass-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '12px', background: 'var(--bg-main)' }}>Package</th>
                  <th style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-main)' }}>Admissions</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Revenue</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Collected</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Pending</th>
                </tr>
              </thead>
              <tbody>
                {current_week.revenue_by_package
                  .filter((pkg: any) => {
                    const admCount = current_week.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                    return pkg.total > 0 || admCount > 0;
                  })
                  .map((pkg: any) => {
                  const admCount = current_week.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                  const collectionPercentage = pkg.total > 0 ? (pkg.collected / pkg.total) * 100 : 0;
                  return (
                    <tr key={pkg.package}>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{pkg.package || 'Other'}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        <span style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '2px 8px', borderRadius: '12px', color: 'var(--primary)' }}>{admCount}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(pkg.total)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(pkg.collected)}</span>
                          {pkg.total > 0 && (
                            <div style={{ width: '60px', height: '4px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ width: `${collectionPercentage}%`, height: '100%', background: 'var(--success)' }}></div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-pink)' }}>{pkg.pending > 0 ? formatCurrency(pkg.pending) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CURRENT MONTH */}
      <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
          <App3DIcon name="calendar" size={24} />
        </span>
        Current Month Overview
      </h2>
      <div className="overview-grid-2" style={{ marginBottom: '40px' }}>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Monthly Admissions: {current_month.total_admissions}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {current_month.admissions_by_week.map((w: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{w.week}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{w.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Monthly Financials</h3>
          <div className="overview-flex" style={{ marginBottom: '24px' }}>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="wallet" size={18} /> Generated Revenue</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(current_month.revenue?.total || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="ok" size={18} /> Total Collected</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(current_month.revenue?.collected || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="error" size={18} /> Pending Dues</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--accent-pink)' }}>{formatCurrency(current_month.revenue?.pending || 0)}</div>
            </div>
          </div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>Package Wise Breakdown</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table glass-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '12px', background: 'var(--bg-main)' }}>Package</th>
                  <th style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-main)' }}>Admissions</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Revenue</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Collected</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Pending</th>
                </tr>
              </thead>
              <tbody>
                {current_month.revenue_by_package
                  .filter((pkg: any) => {
                    const admCount = current_month.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                    return pkg.total > 0 || admCount > 0;
                  })
                  .map((pkg: any) => {
                  const admCount = current_month.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                  const collectionPercentage = pkg.total > 0 ? (pkg.collected / pkg.total) * 100 : 0;
                  return (
                    <tr key={pkg.package}>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{pkg.package || 'Other'}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        <span style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '2px 8px', borderRadius: '12px', color: 'var(--primary)' }}>{admCount}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(pkg.total)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(pkg.collected)}</span>
                          {pkg.total > 0 && (
                            <div style={{ width: '60px', height: '4px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ width: `${collectionPercentage}%`, height: '100%', background: 'var(--success)' }}></div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-pink)' }}>{pkg.pending > 0 ? formatCurrency(pkg.pending) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CURRENT YEAR */}
      <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'rgba(168, 85, 247, 0.14)' }}>
          <App3DIcon name="combo-chart" size={24} />
        </span>
        Current Year Overview
      </h2>
      <div className="overview-grid-2" style={{ marginBottom: '40px' }}>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Yearly Admissions: {current_year.total_admissions}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '350px', overflowY: 'auto' }} className="custom-scrollbar">
            {current_year.admissions_by_month.map((m: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{m.month}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{m.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>Yearly Financials</h3>
          <div className="overview-flex" style={{ marginBottom: '24px' }}>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="wallet" size={18} /> Generated Revenue</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(current_year.revenue?.total || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="ok" size={18} /> Total Collected</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(current_year.revenue?.collected || 0)}</div>
            </div>
            <div style={{ flex: 1, padding: '16px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="error" size={18} /> Pending Dues</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--accent-pink)' }}>{formatCurrency(current_year.revenue?.pending || 0)}</div>
            </div>
          </div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>Package Wise Breakdown</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table glass-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '12px', background: 'var(--bg-main)' }}>Package</th>
                  <th style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-main)' }}>Admissions</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Revenue</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Collected</th>
                  <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Pending</th>
                </tr>
              </thead>
              <tbody>
                {current_year.revenue_by_package
                  .filter((pkg: any) => {
                    const admCount = current_year.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                    return pkg.total > 0 || admCount > 0;
                  })
                  .map((pkg: any) => {
                  const admCount = current_year.admissions_by_package.find((a: any) => a.package === pkg.package)?.count || 0;
                  const collectionPercentage = pkg.total > 0 ? (pkg.collected / pkg.total) * 100 : 0;
                  return (
                    <tr key={pkg.package}>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{pkg.package || 'Other'}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        <span style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '2px 8px', borderRadius: '12px', color: 'var(--primary)' }}>{admCount}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(pkg.total)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(pkg.collected)}</span>
                          {pkg.total > 0 && (
                            <div style={{ width: '60px', height: '4px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ width: `${collectionPercentage}%`, height: '100%', background: 'var(--success)' }}></div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-pink)' }}>{pkg.pending > 0 ? formatCurrency(pkg.pending) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* OVERALL LIFETIME */}
      <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
          <App3DIcon name="money-bag" size={24} />
        </span>
        Overall Lifetime Financials
      </h2>
      <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px', marginBottom: '40px' }}>
        <div className="overview-flex" style={{ marginBottom: '24px' }}>
          <div style={{ flex: 1, padding: '16px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="wallet" size={18} /> Total Revenue</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--primary)' }}>{formatCurrency(overall.revenue?.total || 0)}</div>
          </div>
          <div style={{ flex: 1, padding: '16px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="ok" size={18} /> Total Collected</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--success)' }}>{formatCurrency(overall.revenue?.collected || 0)}</div>
          </div>
          <div style={{ flex: 1, padding: '16px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><App3DIcon name="error" size={18} /> Total Pending</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--accent-pink)' }}>{formatCurrency(overall.revenue?.pending || 0)}</div>
          </div>
        </div>
        <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>Package Wise Lifetime Revenue</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table glass-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '12px', background: 'var(--bg-main)' }}>Package</th>
                <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Total Revenue</th>
                <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Collected</th>
                <th style={{ textAlign: 'right', padding: '12px', background: 'var(--bg-main)' }}>Pending</th>
              </tr>
            </thead>
            <tbody>
              {overall.revenue_by_package
                .filter((pkg: any) => pkg.total > 0)
                .map((pkg: any) => {
                  const collectionPercentage = pkg.total > 0 ? (pkg.collected / pkg.total) * 100 : 0;
                  return (
                  <tr key={pkg.package}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{pkg.package || 'Other'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(pkg.total)}</td>
                    <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(pkg.collected)}</span>
                          {pkg.total > 0 && (
                            <div style={{ width: '60px', height: '4px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ width: `${collectionPercentage}%`, height: '100%', background: 'var(--success)' }}></div>
                            </div>
                          )}
                        </div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-pink)' }}>{pkg.pending > 0 ? formatCurrency(pkg.pending) : '-'}</td>
                  </tr>
                )})}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECENT ADMISSIONS & DEFAULTERS */}
      <div className="overview-grid-half">
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="clock" size={20} /> Recent Admissions
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recent_admissions.length > 0 ? recent_admissions.map((adm: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{`${adm.first_name || ''} ${adm.last_name || ''}`.trim() || 'Student'}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{adm.enrollment_no} • {adm.package_name || 'No Package'}</div>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {new Date(adm.created_at).toLocaleDateString()}
                </div>
              </div>
            )) : <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>No recent admissions</div>}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="error" size={20} /> Top Pending Dues
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {top_defaulters.length > 0 ? top_defaulters.map((def: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{`${def.first_name || ''} ${def.last_name || ''}`.trim() || 'Student'}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{def.mobile || 'No Mobile'}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: 'var(--accent-pink)' }}>{formatCurrency(def.pending_amount)}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>out of {formatCurrency(def.final_amount)}</div>
                </div>
              </div>
            )) : <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>No pending dues</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerformanceMonitorTab;
