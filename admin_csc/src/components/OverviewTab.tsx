import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import App3DIcon from './App3DIcon';
import type { InstituteProfile } from '../types';
import type { PosSubTab } from './pos/PosTab';
import type { PosItem } from '../services/posService';
import { apiFetch } from '../utils/api';
import cscLogo from '../assets/csc-logo.png';

interface OverviewTabProps {
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  instituteProfile?: InstituteProfile;
  setActiveTab?: (tab: string) => void;
  currentUser?: any;
  onNavigatePos?: (subTab: PosSubTab, lowStockOnly?: boolean, prefillItem?: PosItem) => void;
}

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6'];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
};

const formatCompactCurrency = (amount: number) => {
  if (!Number.isFinite(amount)) return '₹0';
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount}`;
};

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const OverviewTab: React.FC<OverviewTabProps> = ({
  triggerToast,
  instituteProfile,
  setActiveTab,
  currentUser,
  onNavigatePos,
}) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<any>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [chartTab, setChartTab] = useState<'cashflow' | 'admissions'>('cashflow');
  const [rightTab, setRightTab] = useState<'funnel' | 'packages'>('funnel');

  const fetchDashboardData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const res = await apiFetch(`${API_URL}/overview-dashboard`);
      if (res.status === 403) {
        setAccessDenied(true);
        return;
      }
      if (!res.ok) throw new Error('API Error');
      const json = await res.json();
      setData(json);
      if (isManualRefresh) {
        triggerToast('Executive overview refreshed', 'success');
      }
    } catch (err) {
      console.error('Failed to load executive overview', err);
      triggerToast('Failed to connect to analytics', 'info');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [triggerToast]);

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const checkPermission = (moduleName: string) => {
    if (!currentUser) return true;
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.can_view === 1 || perm?.can_view === true;
  };

  const navigateTo = (tab: string) => {
    if (setActiveTab) {
      setActiveTab(tab);
    }
  };

  if (accessDenied) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100%',
          minHeight: '460px',
          gap: '16px',
        }}
      >
        <App3DIcon name="error" size={48} />
        <h2 style={{ color: 'var(--text-primary)' }}>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          You do not have permission to view the executive dashboard.
        </p>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="page-transition" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="glass-panel shimmer-wrapper" style={{ padding: '24px', borderRadius: '18px', minHeight: '96px' }}>
          <div className="skeleton-bar" style={{ width: '260px', height: '24px', marginBottom: '10px' }} />
          <div className="skeleton-bar" style={{ width: '380px', maxWidth: '80%', height: '14px' }} />
        </div>
        <div className="overview-kpi-grid-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="glass-panel shimmer-wrapper overview-kpi-card" style={{ minHeight: '78px', display: 'block' }}>
              <div className="skeleton-bar" style={{ width: '55%', height: '10px', marginBottom: '10px' }} />
              <div className="skeleton-bar" style={{ width: '75%', height: '20px', marginBottom: '8px' }} />
              <div className="skeleton-bar" style={{ width: '85%', height: '10px' }} />
            </div>
          ))}
        </div>
        <div className="responsive-grid-2-1">
          <div className="glass-panel shimmer-wrapper" style={{ padding: '24px', borderRadius: '18px', minHeight: '340px' }} />
          <div className="glass-panel shimmer-wrapper" style={{ padding: '24px', borderRadius: '18px', minHeight: '340px' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '20px' }}>
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="glass-panel shimmer-wrapper" style={{ padding: '22px', borderRadius: '18px', minHeight: '260px' }} />
          ))}
        </div>
      </div>
    );
  }

  const quickStats = data?.quick_stats ?? {};
  const today = data?.today ?? {};
  const currentMonth = data?.current_month ?? {};
  const overall = data?.overall ?? {};
  const recentAdmissions: any[] = Array.isArray(data?.recent_admissions) ? data.recent_admissions : [];
  const topDefaulters: any[] = Array.isArray(data?.top_defaulters) ? data.top_defaulters : [];

  const exec = data?.executive_summary ?? {};
  const pipeline = exec?.pipeline ?? {};
  const attendanceToday = exec?.attendance_today ?? {};
  const whatsappToday = exec?.whatsapp_today ?? {};
  const monthlyCashflow: any[] = Array.isArray(exec?.monthly_cashflow) ? exec.monthly_cashflow : [];
  const packageDistribution: any[] = Array.isArray(exec?.package_distribution) ? exec.package_distribution : [];
  const upcomingFollowups: any[] = Array.isArray(exec?.upcoming_followups) ? exec.upcoming_followups : [];
  const defaultersCount = Number(exec?.defaulters_count ?? topDefaulters.length ?? 0);

  const posPulse = data?.pos_pulse ?? {};
  const posTotalItems = Number(posPulse?.total_items ?? 0);
  const posTotalUnits = Number(posPulse?.total_stock_units ?? 0);
  const posLowStockCount = Number(posPulse?.low_stock_count ?? 0);
  const posOutOfStockCount = Number(posPulse?.out_of_stock_count ?? 0);
  const posUrgentItems: PosItem[] = Array.isArray(posPulse?.urgent_low_stock_items)
    ? posPulse.urgent_low_stock_items
    : [];
  const posPendingBooksCount = Number(posPulse?.pending_book_issues_count ?? 0);
  const posActiveServicesCount = Number(posPulse?.active_services_count ?? 0);
  const posOverdueServicesCount = Number(posPulse?.overdue_services_count ?? 0);
  const posMonthlySpend = Number(posPulse?.monthly_pos_spend ?? 0);
  const canViewPos = checkPermission('pos');

  const monthIncome = Number(currentMonth?.income ?? currentMonth?.revenue?.collected ?? 0);
  const monthExpense = Number(currentMonth?.expenses ?? 0);
  const monthNet = monthIncome - monthExpense;
  const openLeadsAndEnquiries =
    Number(pipeline?.direct_enquiries_open ?? 0) + Number(pipeline?.school_leads_new ?? 0);

  const funnelMax = Math.max(
    Number(pipeline?.school_leads_total ?? 0),
    Number(pipeline?.direct_enquiries_total ?? 0),
    Number(pipeline?.total_admitted ?? quickStats?.total_admissions ?? 0),
    1
  );

  const funnelStages = [
    {
      label: 'School Leads',
      value: Number(pipeline?.school_leads_total ?? 0),
      sub: `${Number(pipeline?.school_leads_new ?? 0)} New`,
      color: '#6366f1',
      tab: 'student_leads',
    },
    {
      label: 'Direct Enquiries',
      value: Number(pipeline?.direct_enquiries_total ?? 0),
      sub: `${Number(pipeline?.direct_enquiries_open ?? 0)} Open`,
      color: '#06b6d4',
      tab: 'direct_enquiries',
    },
    {
      label: 'Due Follow-ups',
      value: Number(pipeline?.follow_ups_due_today ?? 0),
      sub: 'Today & Overdue',
      color: '#f59e0b',
      tab: 'direct_enquiries',
    },
    {
      label: 'Total Admitted',
      value: Number(pipeline?.total_admitted ?? quickStats?.total_admissions ?? 0),
      sub: `+${Number(pipeline?.admitted_this_month ?? currentMonth?.total_admissions ?? 0)} this month`,
      color: '#10b981',
      tab: 'students',
    },
  ];

  const todayStr = new Date().toISOString().slice(0, 10);
  const displayName = currentUser?.name || currentUser?.username || 'Director';
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const kpiCards = [
    {
      title: 'Active Students',
      value: Number(quickStats?.active_students ?? 0).toLocaleString('en-IN'),
      sub: `+${Number(pipeline?.admitted_this_month ?? currentMonth?.total_admissions ?? 0)} admitted this month`,
      icon: 'conference-call' as const,
      bg: 'var(--primary-muted)',
      accent: 'var(--primary)',
      tab: 'students',
    },
    {
      title: 'Open Leads & Enquiries',
      value: openLeadsAndEnquiries.toLocaleString('en-IN'),
      sub: `${Number(pipeline?.follow_ups_due_today ?? 0)} follow-ups due today`,
      icon: 'phone' as const,
      bg: 'var(--info-badge-bg)',
      accent: 'var(--accent-cyan)',
      tab: 'direct_enquiries',
    },
    {
      title: 'This Month Collection',
      value: formatCurrency(monthIncome),
      sub: `Net cash: ${formatCurrency(monthNet)}`,
      icon: 'money-bag' as const,
      bg: 'var(--success-badge-bg)',
      accent: 'var(--success)',
      tab: 'fees',
    },
    {
      title: 'Pending Fee Dues',
      value: formatCurrency(Number(overall?.revenue?.pending ?? 0)),
      sub: `${defaultersCount} accounts with balance`,
      icon: 'wallet' as const,
      bg: 'var(--danger-badge-bg)',
      accent: 'var(--danger)',
      tab: 'fees',
    },
    {
      title: "Today's Attendance",
      value: `${Number(attendanceToday?.students_present ?? 0)} Present`,
      sub: `Late: ${Number(attendanceToday?.students_late ?? 0)} • Staff: ${Number(attendanceToday?.staff_present ?? 0)}/${Number(attendanceToday?.staff_total ?? quickStats?.active_staff ?? 0)}`,
      icon: 'fingerprint' as const,
      bg: 'var(--primary-muted)',
      accent: 'var(--primary)',
      tab: 'attendance',
    },
    {
      title: 'This Month Expenses',
      value: formatCurrency(monthExpense),
      sub: `Today collected: ${formatCurrency(Number(today?.income ?? today?.revenue?.collected ?? 0))}`,
      icon: 'receipt' as const,
      bg: 'var(--warning-badge-bg)',
      accent: 'var(--warning)',
      tab: 'expenses',
    },
  ];

  return (
    <div className="page-transition" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* 1. EXECUTIVE GREETING + QUICK ACTION COMMAND BAR */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 24px',
          borderRadius: '18px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: '1 1 280px' }}>
          <div
            className="royal-icon-badge royal-icon-badge-md"
            style={{
              background: '#ffffff',
              padding: '4px',
              overflow: 'hidden',
              border: '1px solid var(--border-glass)',
            }}
          >
            <img
              src={instituteProfile?.logoUrl || cscLogo}
              alt={instituteProfile?.name ? `${instituteProfile.name} Logo` : 'Institute Logo'}
              style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '8px' }}
              onError={(e) => {
                if (e.currentTarget.src !== cscLogo) {
                  e.currentTarget.src = cscLogo;
                }
              }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h1
                className="page-title text-gradient-3d"
                style={{ fontSize: '24px', margin: 0, lineHeight: 1.2 }}
              >
                {getTimeGreeting()}, {displayName}
              </h1>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: 'var(--primary-muted)',
                  color: 'var(--primary)',
                  border: '1px solid var(--border-glass)',
                }}
              >
                {todayLabel}
              </span>
            </div>
            <p className="page-subtitle" style={{ margin: '4px 0 0 0' }}>
              {instituteProfile?.name || 'Computer Software College'} • Live command center for admissions, fees, attendance &amp; follow-ups.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          {checkPermission('student_leads') && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigateTo('student_leads')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '8px 14px', fontSize: '13px' }}
            >
              <App3DIcon name="graduation-cap" size={16} />
              <span>+ Add Lead</span>
            </button>
          )}
          {checkPermission('direct_enquiries') && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigateTo('direct_enquiries')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '8px 14px', fontSize: '13px' }}
            >
              <App3DIcon name="phone" size={16} />
              <span>+ Enquiry</span>
            </button>
          )}
          {checkPermission('fees') && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigateTo('fees')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '8px 14px', fontSize: '13px' }}
            >
              <App3DIcon name="money-bag" size={16} />
              <span>Collect Fee</span>
            </button>
          )}
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigateTo('monitor')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '8px 14px', fontSize: '13px' }}
          >
            <App3DIcon name="combo-chart" size={16} />
            <span>Performance Monitor</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            title="Refresh executive overview"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 12px', fontSize: '13px' }}
          >
            <App3DIcon name="refresh" size={16} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 2. 6-CARD EXECUTIVE KPI BENTO STRIP */}
      <div className="overview-kpi-grid-6">
        {kpiCards.map((card) => (
          <div
            key={card.title}
            className="glass-panel overview-kpi-card"
            onClick={() => navigateTo(card.tab)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigateTo(card.tab);
              }
            }}
          >
            <div className="royal-icon-badge overview-kpi-icon" style={{ background: card.bg }}>
              <App3DIcon name={card.icon} size={24} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="overview-kpi-label">{card.title}</div>
              <div className="overview-kpi-value">{card.value}</div>
              <div className="overview-kpi-sub">{card.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. INTERACTIVE VISUAL ANALYTICS ROW (2FR / 1FR) */}
      <div className="responsive-grid-2-1" style={{ gap: '20px', alignItems: 'stretch' }}>
        {/* Left Card: Cashflow vs Admissions Chart */}
        <div
          className="glass-panel"
          style={{ padding: '22px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
                <App3DIcon name="combo-chart" size={20} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {chartTab === 'cashflow' ? 'Monthly Cashflow Trend (This Year)' : 'Monthly Admissions Growth (This Year)'}
                </h2>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
                  {chartTab === 'cashflow'
                    ? 'Fee collections vs operational expenses across Jan - Dec'
                    : 'New student enrollments recorded each month'}
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                padding: '4px',
                borderRadius: '10px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
                gap: '4px',
              }}
            >
              <button
                type="button"
                onClick={() => setChartTab('cashflow')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: chartTab === 'cashflow' ? 'var(--primary)' : 'transparent',
                  color: chartTab === 'cashflow' ? 'var(--btn-primary-text, #ffffff)' : 'var(--text-secondary)',
                }}
              >
                Cashflow
              </button>
              <button
                type="button"
                onClick={() => setChartTab('admissions')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: chartTab === 'admissions' ? 'var(--primary)' : 'transparent',
                  color: chartTab === 'admissions' ? 'var(--btn-primary-text, #ffffff)' : 'var(--text-secondary)',
                }}
              >
                Admissions Growth
              </button>
            </div>
          </div>

          <div style={{ width: '100%', height: '280px', minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'cashflow' ? (
                <AreaChart data={monthlyCashflow} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="execCollectedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="execExpensesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <YAxis
                    stroke="var(--text-muted)"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => formatCompactCurrency(Number(val))}
                    width={58}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-modal)',
                      border: '1px solid var(--border-glass)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                    }}
                    formatter={(val: any, name: any) => [
                      formatCurrency(Number(val ?? 0)),
                      name === 'collected' ? 'Collected' : 'Expenses',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    name="collected"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#execCollectedGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="expenses"
                    stroke="#ef4444"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#execExpensesGrad)"
                  />
                </AreaChart>
              ) : (
                <BarChart data={monthlyCashflow} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} allowDecimals={false} width={40} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-modal)',
                      border: '1px solid var(--border-glass)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                    }}
                    formatter={(val: any) => [`${Number(val ?? 0)} Students`, 'Admissions']}
                  />
                  <Bar dataKey="admissions" name="Admissions" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Card: Pipeline Funnel vs Package Share Donut */}
        <div
          className="glass-panel"
          style={{ padding: '22px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--info-badge-bg)' }}>
                <App3DIcon name="layers" size={20} />
              </div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {rightTab === 'funnel' ? 'Lead & Enquiry Funnel' : 'Top Package Share'}
              </h2>
            </div>

            <div
              style={{
                display: 'inline-flex',
                padding: '4px',
                borderRadius: '10px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
                gap: '4px',
              }}
            >
              <button
                type="button"
                onClick={() => setRightTab('funnel')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: rightTab === 'funnel' ? 'var(--primary)' : 'transparent',
                  color: rightTab === 'funnel' ? 'var(--btn-primary-text, #ffffff)' : 'var(--text-secondary)',
                }}
              >
                Funnel
              </button>
              <button
                type="button"
                onClick={() => setRightTab('packages')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: rightTab === 'packages' ? 'var(--primary)' : 'transparent',
                  color: rightTab === 'packages' ? 'var(--btn-primary-text, #ffffff)' : 'var(--text-secondary)',
                }}
              >
                Packages
              </button>
            </div>
          </div>

          {rightTab === 'funnel' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', justifyContent: 'center', flex: 1 }}>
              {funnelStages.map((stage) => {
                const widthPct = Math.max(8, Math.min(100, Math.round((stage.value / funnelMax) * 100)));
                return (
                  <div
                    key={stage.label}
                    onClick={() => navigateTo(stage.tab)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{stage.label}</span>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                        {stage.value.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div style={{ height: '7px', width: '100%', background: 'var(--border-glass)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${stage.value > 0 ? widthPct : 0}%`,
                          height: '100%',
                          background: stage.color,
                          borderRadius: '999px',
                          transition: 'width 0.35s ease',
                        }}
                      />
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{stage.sub}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
              {packageDistribution.length > 0 ? (
                <>
                  <div style={{ width: '100%', height: '180px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={packageDistribution}
                          dataKey="students"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={76}
                          paddingAngle={3}
                        >
                          {packageDistribution.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--bg-modal)',
                            border: '1px solid var(--border-glass)',
                            borderRadius: '10px',
                            color: 'var(--text-primary)',
                          }}
                          formatter={(val: any, name: any) => [`${Number(val ?? 0)} Students`, String(name ?? '')]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {packageDistribution.map((pkg, idx) => (
                      <div key={pkg.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <span
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '3px',
                              background: PIE_COLORS[idx % PIE_COLORS.length],
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ color: 'var(--text-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {pkg.name}
                          </span>
                        </div>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 700, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                          {pkg.students} • {formatCompactCurrency(Number(pkg.revenue ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 12px', fontSize: '13px' }}>
                  No package distribution data yet.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. LIVE ACTIONABLE OPERATIONS ROW (3 CARDS) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
          gap: '20px',
        }}
      >
        {/* Card 1: Upcoming Follow-Ups */}
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--warning-badge-bg)' }}>
                <App3DIcon name="phone" size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Upcoming Follow-Ups
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('direct_enquiries')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              View All →
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {upcomingFollowups.length > 0 ? (
              upcomingFollowups.map((item: any) => {
                const followDate = item?.next_follow_up_date ? String(item.next_follow_up_date).slice(0, 10) : '';
                const isDue = followDate !== '' && followDate <= todayStr;
                return (
                  <div
                    key={item.id}
                    onClick={() => navigateTo('direct_enquiries')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-main)',
                      border: `1px solid ${isDue ? 'rgba(245, 158, 11, 0.35)' : 'var(--border-glass)'}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {item.enquiry_code || 'ENQ'} • {item.mobile || 'No Mobile'} • {item.enquiry_source || 'Walk-in'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: isDue ? 'var(--warning-badge-bg)' : 'var(--primary-muted)',
                          color: isDue ? 'var(--warning)' : 'var(--primary)',
                        }}
                      >
                        {followDate || item.lead_status || 'Open'}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 8px', fontSize: '13px' }}>
                No pending enquiry follow-ups.
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Top Pending Fee Defaulters */}
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--danger-badge-bg)' }}>
                <App3DIcon name="error" size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Top Pending Fee Defaulters
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('fees')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Fees Ledger →
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topDefaulters.length > 0 ? (
              topDefaulters.map((def: any, idx: number) => {
                const finalAmt = Number(def?.final_amount ?? 0);
                const pendingAmt = Number(def?.pending_amount ?? 0);
                const paidPct = finalAmt > 0 ? Math.max(0, Math.min(100, Math.round(((finalAmt - pendingAmt) / finalAmt) * 100))) : 0;
                return (
                  <div
                    key={idx}
                    onClick={() => navigateTo('fees')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {`${def.first_name || ''} ${def.last_name || ''}`.trim() || 'Student'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{def.mobile || 'No Mobile'}</div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--danger)', fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(pendingAmt)}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          of {formatCurrency(finalAmt)}
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: '6px', height: '4px', width: '100%', background: 'var(--border-glass)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${paidPct}%`, height: '100%', background: 'var(--success)' }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 8px', fontSize: '13px' }}>
                Zero pending fee dues!
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Recent Admissions & Today's System Pulse */}
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--success-badge-bg)' }}>
                <App3DIcon name="clock" size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Recent Admissions &amp; Pulse
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('students')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Directory →
            </button>
          </div>

          {/* Today's System Pulse */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
            <div style={{ padding: '10px 8px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>
                <App3DIcon name="school" size={22} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                {Number(quickStats?.active_batches ?? 0)}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Batches</div>
            </div>

            <div style={{ padding: '10px 8px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>
                <App3DIcon name="whatsapp" size={22} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
                {Number(whatsappToday?.sent_today ?? 0)}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>WA Sent Today</div>
            </div>

            <div style={{ padding: '10px 8px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>
                <App3DIcon name="manager" size={22} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                {Number(attendanceToday?.staff_present ?? 0)}/{Number(attendanceToday?.staff_total ?? quickStats?.active_staff ?? 0)}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Staff Today</div>
            </div>
          </div>

          {/* Compact Recent Admissions List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentAdmissions.length > 0 ? (
              recentAdmissions.slice(0, 4).map((adm: any, idx: number) => (
                <div
                  key={idx}
                  onClick={() => navigateTo('students')}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '10px',
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-glass)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {`${adm.first_name || ''} ${adm.last_name || ''}`.trim() || 'Student'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {adm.enrollment_no || 'Pending ID'} • {adm.package_name || 'No Package'}
                    </div>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', flexShrink: 0 }}>
                    {adm.created_at ? new Date(adm.created_at).toLocaleDateString('en-IN') : '-'}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '16px 8px', fontSize: '13px' }}>
                No recent admissions
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 5: LIVE POS, COURSE BOOKS & LAB SERVICE PULSE (Permission-Guarded) */}
      {canViewPos && (
        <div style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <App3DIcon name="layers" size={20} />
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Inventory, Books &amp; Lab Service Pulse
              </h2>
            </div>
            <button
              type="button"
              className="glass-btn glass-btn-sm"
              onClick={() => (onNavigatePos ? onNavigatePos('catalog', false) : navigateTo('pos'))}
            >
              Open POS &amp; Inventory Hub &rarr;
            </button>
          </div>

          <div className="bento-grid-2">
            {/* Left Card: Urgent Low Stock Watchlist */}
            <div className="glass-panel" style={{ padding: '20px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div
                    className="royal-icon-badge royal-icon-badge-sm"
                    style={{ background: posLowStockCount > 0 ? 'var(--danger-badge-bg)' : 'var(--success-badge-bg)' }}
                  >
                    <App3DIcon name={posLowStockCount > 0 ? 'error' : 'ok'} size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Urgent Low Stock Watchlist
                    </h3>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      {posTotalItems} active SKUs • {posTotalUnits.toLocaleString('en-IN')} units in stock
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: '9999px',
                      fontSize: '11px',
                      fontWeight: 800,
                      background: posLowStockCount > 0 ? 'var(--danger-badge-bg)' : 'var(--success-badge-bg)',
                      color: posLowStockCount > 0 ? 'var(--danger)' : 'var(--success)',
                      border: `1px solid ${posLowStockCount > 0 ? 'var(--danger-badge-border)' : 'var(--success-badge-border)'}`,
                    }}
                  >
                    {posLowStockCount > 0
                      ? `${posLowStockCount} Low Stock${posOutOfStockCount > 0 ? ` (${posOutOfStockCount} Out)` : ''}`
                      : 'All Healthy'}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '4px 8px', height: 'auto', fontSize: '12px', color: 'var(--primary)' }}
                    onClick={() => (onNavigatePos ? onNavigatePos('catalog', posLowStockCount > 0) : navigateTo('pos'))}
                  >
                    View All &rarr;
                  </button>
                </div>
              </div>

              {posUrgentItems.length === 0 ? (
                <div
                  style={{
                    padding: '22px 16px',
                    borderRadius: '12px',
                    background: 'var(--success-badge-bg)',
                    border: '1px solid var(--success-badge-border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    color: 'var(--success)',
                  }}
                >
                  <App3DIcon name="ok" size={24} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13.5px' }}>All inventory stock levels are healthy</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Every active book, stationery, and hardware item is above its minimum threshold.
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  {posUrgentItems.map((item) => {
                    const curr = Number(item.current_stock ?? 0);
                    const min = Number(item.low_stock_threshold ?? 10);
                    const belowMin = Math.max(0, min - curr);
                    return (
                      <div
                        key={item.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '11px',
                          background: 'var(--bg-main)',
                          border: `1px solid ${curr <= 0 ? 'var(--danger-badge-border)' : 'var(--border-glass)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                            <span className="pos-code-pill" style={{ fontSize: '11px', padding: '2px 6px' }}>
                              {item.item_code}
                            </span>
                            <span style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.name}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.category}</span>
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: '9999px',
                                background: curr <= 0 ? 'var(--danger)' : 'var(--danger-badge-bg)',
                                color: curr <= 0 ? '#ffffff' : 'var(--danger)',
                              }}
                            >
                              {curr <= 0 ? '0 left (Out)' : `${curr} left • ${belowMin} below min`}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="glass-btn glass-btn-sm"
                          onClick={() => (onNavigatePos ? onNavigatePos('purchase', false, item) : navigateTo('pos'))}
                        >
                          Restock
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Card: Daily Operations Action Queue */}
            <div className="glass-panel" style={{ padding: '20px', borderRadius: '18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
                  <App3DIcon name="books" size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Daily Operations Action Queue
                  </h3>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    1-click jump to pending student books, service tickets &amp; POS spend
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'center' }}>
                {/* Tile 1: Pending Student Books */}
                <div
                  className={posPendingBooksCount > 0 ? 'book-alert-blink' : undefined}
                  onClick={() => (onNavigatePos ? onNavigatePos('book_issues', false) : navigateTo('pos'))}
                  style={{
                    padding: '13px 14px',
                    borderRadius: '12px',
                    background: posPendingBooksCount > 0 ? 'var(--danger-badge-bg)' : 'var(--bg-main)',
                    border: `1px solid ${posPendingBooksCount > 0 ? 'var(--danger-badge-border)' : 'var(--border-glass)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                    <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: posPendingBooksCount > 0 ? 'rgba(239,68,68,0.14)' : 'var(--primary-muted)' }}>
                      <App3DIcon name="books" size={20} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '13.5px', color: posPendingBooksCount > 0 ? 'var(--danger)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {posPendingBooksCount > 0 && <span className="book-alert-dot" />}
                        <span>Pending Student Books</span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        Full-fees-paid students awaiting course books
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: posPendingBooksCount > 0 ? 'var(--danger)' : 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
                      {posPendingBooksCount}
                    </div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--primary)' }}>Issue &rarr;</div>
                  </div>
                </div>

                {/* Tile 2: Lab Hardware Out for Service */}
                <div
                  onClick={() => (onNavigatePos ? onNavigatePos('services', false) : navigateTo('pos'))}
                  style={{
                    padding: '13px 14px',
                    borderRadius: '12px',
                    background: 'var(--bg-main)',
                    border: `1px solid ${posOverdueServicesCount > 0 ? 'var(--danger-badge-border)' : 'var(--border-glass)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                    <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--warning-badge-bg)' }}>
                      <App3DIcon name="gear" size={20} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span>Lab Hardware Out for Service</span>
                        {posOverdueServicesCount > 0 && (
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: '9999px',
                              fontSize: '10.5px',
                              fontWeight: 800,
                              background: 'var(--danger)',
                              color: '#ffffff',
                            }}
                          >
                            Overdue: {posOverdueServicesCount}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        Active CPUs, monitors, UPS &amp; peripherals with vendors
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: posOverdueServicesCount > 0 ? 'var(--danger)' : 'var(--warning)', fontVariantNumeric: 'tabular-nums' }}>
                      {posActiveServicesCount}
                    </div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--primary)' }}>Track &rarr;</div>
                  </div>
                </div>

                {/* Tile 3: This Month's POS & Service Spend */}
                <div
                  onClick={() => (onNavigatePos ? onNavigatePos('purchase', false) : navigateTo('pos'))}
                  style={{
                    padding: '13px 14px',
                    borderRadius: '12px',
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-glass)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                    <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
                      <App3DIcon name="upload" size={20} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                        This Month&apos;s POS &amp; Service Spend
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        Combined stock purchases &amp; lab hardware repairs
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(posMonthlySpend)}
                    </div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--primary)' }}>Purchase &rarr;</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OverviewTab;
