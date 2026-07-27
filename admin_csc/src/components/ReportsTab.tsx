import React, { useState, useEffect, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { IndianRupee, Users, Layers, TrendingUp, FileText, Download, PieChart as PieChartIcon } from 'lucide-react';

interface AnalyticsData {
  core_metrics: {
    total_students: number;
    active_students: number;
    total_packages: number;
    total_revenue: number;
    total_outstanding_dues: number;
    total_discounts_given: number;
  };
  status_distribution: { status: string; count: number }[];
  gender_distribution: { gender: string; count: number }[];
  category_distribution: { category: string; count: number }[];
  
  trends: any[];
  
  package_distribution: { package: string; count: number }[];
  course_distribution: { course: string; count: number }[];
  offer_distribution: { offer: string; count: number }[];
  
  package_financials: { package: string; student_count: number; total_generated: number; total_paid: number; total_pending: number; }[];
  offer_financials: { offer: string; student_count: number; total_generated: number; total_paid: number; total_pending: number; total_discount: number; }[];
  
  package_names: string[];
  offer_names: string[];
}

const COLORS = ['#06b6d4', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#3b82f6'];

const ReportsTab: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'reports'>('dashboard');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeFrame, setTimeFrame] = useState<'today' | 'week' | 'month' | 'year' | 'all'>('all');
  
  // Custom Data Grid State
  const [reportRows, setReportRows] = useState<any[]>([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const observerTarget = useRef(null);

  useEffect(() => {
    fetchAnalytics(timeFrame);
  }, [timeFrame]);

  useEffect(() => {
    if (activeTab === 'reports' && reportRows.length === 0) {
      fetchReportRows(1, filters);
    }
  }, [activeTab]);

  const initialRender = useRef(true);

  // Debounced Filter Effect
  useEffect(() => {
    if (activeTab !== 'reports') return;
    
    // Skip the very first render to prevent double fetch
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }

    const timeout = setTimeout(() => {
      setCurrentPage(1);
      fetchReportRows(1, filters);
    }, 500);

    return () => clearTimeout(timeout);
  }, [filters]);

  // Infinite Scroll Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !reportLoading) {
          const nextPage = currentPage + 1;
          setCurrentPage(nextPage);
          fetchReportRows(nextPage, filters);
        }
      },
      { threshold: 0.1 }
    );
    
    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }
    
    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, reportLoading, currentPage, filters]);

  const fetchAnalytics = async (filter: string = 'all') => {
    try {
      setLoading(true);
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${API_URL}/analytics?filter=${filter}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReportRows = async (page: number, currentFilters: Record<string, string> = filters) => {
    try {
      setReportLoading(true);
      
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('per_page', '20');
      
      Object.entries(currentFilters).forEach(([key, val]) => {
        if (val) params.append(key, val);
      });
      
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${API_URL}/students?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const newRows = json.data || json;
        if (page === 1) {
          setReportRows(newRows);
        } else {
          setReportRows(prev => [...prev, ...newRows]);
        }
        
        if (newRows.length < 20) {
          setHasMore(false);
        } else {
          setHasMore(true);
        }
      }
    } catch (err) {
      console.error("Failed to fetch report rows", err);
    } finally {
      setReportLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleDownloadExcel = () => {
    // Manual CSV Generation
    if (reportRows.length === 0) return;

    const headers = [
      'Student Code', 'Enrollment No', 'Common Ent No', 'Account Status',
      'First Name', 'Last Name', 'Gender', 'Date of Birth', 'Mobile Number', 'Email Address',
      'Religion', 'Community', 'Aadhar Card No',
      'Student Category', 'College/School Name', 'Department / Year',
      'Package / Course', 'Assigned Batches', 'Applied Offer',
      'Father\'s Name', 'Father\'s Mobile', 'Guardian Name', 'Guardian Occupation',
      'Temporary Address', 'Permanent Address',
      'Documents Count', 'Siblings Count'
    ];

    const csvContent = [
      headers.join(','),
      ...reportRows.map(stu => {
        return [
          `"${stu.code || stu.student_code || ''}"`,
          `"${stu.enrollment_no || ''}"`,
          `"${stu.common_ent_no || ''}"`,
          `"${stu.status || ''}"`,
          `"${stu.first_name || ''}"`,
          `"${stu.last_name || ''}"`,
          `"${stu.gender || ''}"`,
          `"${stu.dob ? new Date(stu.dob).toLocaleDateString() : ''}"`,
          `"${stu.mobile || ''}"`,
          `"${stu.email || ''}"`,
          `"${stu.religion || ''}"`,
          `"${stu.community || ''}"`,
          `"${stu.aadhar_card_no || ''}"`,
          `"${stu.category || ''}"`,
          `"${stu.school_college_name || ''}"`,
          `"${stu.standard || ''}"`,
          `"${stu.package?.package_name || ''}"`,
          `"${stu.batches && stu.batches.length > 0 ? stu.batches.map((b: any) => b.batch_name).join('; ') : ''}"`,
          `"${stu.offer?.offer_name || ''}"`,
          `"${stu.father_name || ''}"`,
          `"${stu.father_mobile || ''}"`,
          `"${stu.guardian_name || ''}"`,
          `"${stu.guardian_occupation || ''}"`,
          `"${stu.temp_address || ''}"`,
          `"${stu.perm_address || ''}"`,
          `"${stu.documents ? stu.documents.length : 0}"`,
          `"${stu.siblings ? stu.siblings.length : 0}"`
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "csc_students_full_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Base Columns removed as they were for AG Grid

  const renderDashboard = () => {
    if (loading || !data) {
      return (
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          {[1,2,3,4].map(i => (
            <div key={i} className="glass-panel" style={{ width: 'calc(25% - 18px)', height: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="pulse-indicator" style={{ width: '24px', height: '24px', borderTopColor: 'var(--primary)' }}></div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <>
        {/* Global Time Filter */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '4px' }}>
            {['today', 'week', 'month', 'year', 'all'].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeFrame(tf as any)}
                style={{
                  padding: '6px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: timeFrame === tf ? 'var(--primary)' : 'transparent',
                  color: timeFrame === tf ? '#fff' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  transition: 'all 0.3s ease'
                }}
              >
                {tf === 'all' ? 'All Time' : tf === 'today' ? 'Today' : `This ${tf}`}
              </button>
            ))}
          </div>
        </div>

        {/* Hero Metrics */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '32px', flexWrap: 'wrap' }}>
          
          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(6, 182, 212, 0.1)', filter: 'blur(10px)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IndianRupee size={24} color="#06b6d4" />
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Revenue</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{data.core_metrics.total_revenue.toLocaleString()}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', filter: 'blur(10px)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp size={24} color="#ef4444" />
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Outstanding Dues</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#ef4444' }}>₹{data.core_metrics.total_outstanding_dues.toLocaleString()}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', filter: 'blur(10px)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IndianRupee size={24} color="#10b981" />
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Discounts Given</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#10b981' }}>₹{data.core_metrics.total_discounts_given.toLocaleString()}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(168, 85, 247, 0.1)', filter: 'blur(10px)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={24} color="#a855f7" />
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Students</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>{data.core_metrics.total_students}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', filter: 'blur(10px)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={24} color="#10b981" />
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Students</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>{data.core_metrics.active_students}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.1)', filter: 'blur(10px)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Layers size={24} color="#f59e0b" />
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Packages</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>{data.core_metrics.total_packages}</div>
              </div>
            </div>
          </div>

        </div>

        {/* Charts Row 1: Time Trends */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', flexWrap: 'wrap' }}>
          
          <div className="glass-panel" style={{ flex: '2 1 60%', padding: '24px', minWidth: '300px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Revenue Growth</h3>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trends}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" tick={{fill: 'var(--text-muted)', fontSize: 12}} axisLine={false} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tick={{fill: 'var(--text-muted)', fontSize: 12}} axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val/1000}k`} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                    itemStyle={{ color: '#fff', fontWeight: 600 }}
                    formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#06b6d4" strokeWidth={4} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 35%', padding: '24px', minWidth: '300px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Package-wise Admissions</h3>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" tick={{fill: 'var(--text-muted)', fontSize: 12}} axisLine={false} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tick={{fill: 'var(--text-muted)', fontSize: 12}} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                    itemStyle={{ color: '#fff', fontWeight: 600 }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  {data.package_names?.map((pkg, idx) => (
                    <Bar key={pkg} dataKey={pkg} stackId="a" fill={COLORS[idx % COLORS.length]} name={pkg} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Charts Row 2: Distributions */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', flexWrap: 'wrap' }}>
          
          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', padding: '24px', minWidth: '280px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Package Wise</h3>
            <div style={{ height: '340px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.package_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={6}
                    dataKey="count"
                    nameKey="package"
                  >
                    {data.package_distribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
                  <Legend verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px', maxHeight: '120px', overflowY: 'auto' }} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', padding: '24px', minWidth: '280px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Course Wise</h3>
            <div style={{ height: '340px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.course_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={6}
                    dataKey="count"
                    nameKey="course"
                  >
                    {data.course_distribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 1) % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
                  <Legend verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px', maxHeight: '120px', overflowY: 'auto' }} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(33.33% - 16px)', padding: '24px', minWidth: '280px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Offers Wise</h3>
            <div style={{ height: '340px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.offer_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={6}
                    dataKey="count"
                    nameKey="offer"
                  >
                    {data.offer_distribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
                  <Legend verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px', maxHeight: '120px', overflowY: 'auto' }} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Financial Breakdowns */}
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={20} color="var(--primary)" /> Package Financials
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {data.package_financials?.map((pkg) => (
              <div key={pkg.package || 'none'} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>{pkg.package || 'Other'}</div>
                  <div style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 600 }}>
                    {pkg.student_count} Students
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Amount:</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{pkg.total_generated.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Paid:</span>
                    <span style={{ color: '#10b981', fontWeight: 600 }}>₹{pkg.total_paid.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Pending:</span>
                    <span style={{ color: '#ef4444', fontWeight: 600 }}>₹{pkg.total_pending.toLocaleString()}</span>
                  </div>
                </div>
                
                {/* Progress bar for Paid vs Total */}
                <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden', display: 'flex' }}>
                  <div style={{ width: `${(pkg.total_paid / Math.max(pkg.total_generated, 1)) * 100}%`, background: '#10b981' }}></div>
                  <div style={{ width: `${(pkg.total_pending / Math.max(pkg.total_generated, 1)) * 100}%`, background: '#ef4444' }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} color="#a855f7" /> Offer Financials
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {data.offer_financials?.map((offer) => (
              <div key={offer.offer || 'none'} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>{offer.offer || 'Other'}</div>
                  <div style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 600 }}>
                    {offer.student_count} Students
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Amount:</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{offer.total_generated.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Paid:</span>
                    <span style={{ color: '#10b981', fontWeight: 600 }}>₹{offer.total_paid.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Pending:</span>
                    <span style={{ color: '#ef4444', fontWeight: 600 }}>₹{offer.total_pending.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Discount Given:</span>
                    <span style={{ color: '#f59e0b', fontWeight: 600 }}>₹{offer.total_discount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  };

  const renderDetailedReports = () => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0, paddingBottom: '20px' }}>
        
        <div className="glass-panel" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '3500px' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-glass)' }}>
                    {/* Enrollment Details */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>S.No</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Student Code</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Enrollment No</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Common Ent No</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Account Status</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Certificate Status</th>
                    
                    {/* Personal Details */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Photo</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>First Name</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Last Name</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Gender</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Date of Birth</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Mobile Number</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Email Address</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Religion</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Community</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Aadhar Card No</th>

                    {/* Category & Education */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Student Category</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>College / School Name</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Department / Year</th>

                    {/* Enrollment Configuration */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Package / Course</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Assigned Batches</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Applied Offer</th>
                    
                    {/* Fee Details */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Base Amount</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Total Amount (Inc. GST)</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Paid</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Pending</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Fee Status</th>
                    
                    {/* Parents & Guardian Details */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Father's Name</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Father's Mobile</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Guardian Name</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Guardian Occupation</th>

                    {/* Addresses */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Temporary Address</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Permanent Address</th>

                    {/* Documents & Siblings */}
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Documents</th>
                    <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Siblings</th>
                  </tr>
                  
                  {/* Filter Row */}
                  <tr style={{ background: 'rgba(255,255,255,0.01)', borderBottom: '2px solid var(--border-glass)' }}>
                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.student_code || ''} onChange={(e) => handleFilterChange('student_code', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.enrollment_no || ''} onChange={(e) => handleFilterChange('enrollment_no', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.common_ent_no || ''} onChange={(e) => handleFilterChange('common_ent_no', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <select className="filter-input" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
                        <option value="">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Dropout">Dropout</option>
                        <option value="Completed">Completed</option>
                        <option value="Lead">Lead</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <select className="filter-input" value={filters.certificate_status || ''} onChange={(e) => handleFilterChange('certificate_status', e.target.value)}>
                        <option value="">All Status</option>
                        <option value="Issued">Issued</option>
                        <option value="Not Issued">Not Issued</option>
                      </select>
                    </th>
                    
                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="First Name..." className="filter-input" value={filters.first_name || ''} onChange={(e) => handleFilterChange('first_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Last Name..." className="filter-input" value={filters.last_name || ''} onChange={(e) => handleFilterChange('last_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <select className="filter-input" value={filters.gender || ''} onChange={(e) => handleFilterChange('gender', e.target.value)}>
                        <option value="">All Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="YYYY-MM-DD" className="filter-input" value={filters.dob || ''} onChange={(e) => handleFilterChange('dob', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.mobile || ''} onChange={(e) => handleFilterChange('mobile', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.email || ''} onChange={(e) => handleFilterChange('email', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <select className="filter-input" value={filters.religion || ''} onChange={(e) => handleFilterChange('religion', e.target.value)}>
                        <option value="">All Religions</option>
                        <option value="Hindu">Hindu</option>
                        <option value="Muslim">Muslim</option>
                        <option value="Christian">Christian</option>
                        <option value="Other">Other</option>
                      </select>
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <select className="filter-input" value={filters.community || ''} onChange={(e) => handleFilterChange('community', e.target.value)}>
                        <option value="">All Communities</option>
                        <option value="OC">OC</option>
                        <option value="BC">BC</option>
                        <option value="MBC">MBC</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                        <option value="Other">Other</option>
                      </select>
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.aadhar_card_no || ''} onChange={(e) => handleFilterChange('aadhar_card_no', e.target.value)} />
                    </th>

                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Search Category..." className="filter-input" value={filters.category || ''} onChange={(e) => handleFilterChange('category', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.school_college_name || ''} onChange={(e) => handleFilterChange('school_college_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.standard || ''} onChange={(e) => handleFilterChange('standard', e.target.value)} />
                    </th>

                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.package_name || ''} onChange={(e) => handleFilterChange('package_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.batch_name || ''} onChange={(e) => handleFilterChange('batch_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.offer_name || ''} onChange={(e) => handleFilterChange('offer_name', e.target.value)} />
                    </th>
                    
                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}>
                      <select className="filter-input" value={filters.payment_status || ''} onChange={(e) => handleFilterChange('payment_status', e.target.value)}>
                        <option value="">All Status</option>
                        <option value="Paid">Paid</option>
                        <option value="Partial">Partial</option>
                        <option value="Unpaid">Unpaid</option>
                      </select>
                    </th>
                    
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.father_name || ''} onChange={(e) => handleFilterChange('father_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.father_mobile || ''} onChange={(e) => handleFilterChange('father_mobile', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.guardian_name || ''} onChange={(e) => handleFilterChange('guardian_name', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.guardian_occupation || ''} onChange={(e) => handleFilterChange('guardian_occupation', e.target.value)} />
                    </th>

                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.temp_address || ''} onChange={(e) => handleFilterChange('temp_address', e.target.value)} />
                    </th>
                    <th style={{ padding: '8px 20px' }}>
                      <input type="text" placeholder="Filter..." className="filter-input" value={filters.perm_address || ''} onChange={(e) => handleFilterChange('perm_address', e.target.value)} />
                    </th>

                    <th style={{ padding: '8px 20px' }}></th>
                    <th style={{ padding: '8px 20px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {reportLoading && reportRows.length === 0 ? (
                    <tr>
                      <td colSpan={29} style={{ padding: '64px', textAlign: 'center' }}>
                        <div className="pulse-indicator" style={{ width: '40px', height: '40px', margin: '0 auto', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
                      </td>
                    </tr>
                  ) : reportRows.length === 0 ? (
                    <tr>
                      <td colSpan={29} style={{ padding: '80px 20px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <Users size={48} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px' }} />
                          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Data Found</h3>
                          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto', fontSize: '14px' }}>
                            There are no student records matching your current filter. Try adjusting your search criteria.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    reportRows.map((stu, idx) => (
                      <tr 
                        key={stu.id} 
                        style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s', cursor: 'pointer' }} 
                        className="activity-row-tr"
                      >
                        {/* Enrollment Details */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>{idx + 1}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', fontWeight: '700', color: 'var(--primary)' }}>{stu.code || stu.student_code || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.enrollment_no || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.common_ent_no || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          <span style={{ 
                            padding: '4px 8px', 
                            borderRadius: '4px', 
                            fontSize: '12px', 
                            fontWeight: 'bold', 
                            backgroundColor: stu.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : stu.status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
                            color: stu.status === 'Active' ? '#10b981' : stu.status === 'Dropout' ? '#ef4444' : '#f59e0b'
                          }}>
                            {stu.status || 'Unknown'}
                          </span>
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          <span style={{ 
                            padding: '4px 8px', 
                            borderRadius: '4px', 
                            fontSize: '12px', 
                            fontWeight: 'bold', 
                            backgroundColor: stu.certificate_status === 'Issued' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)', 
                            color: stu.certificate_status === 'Issued' ? '#10b981' : 'var(--text-primary)'
                          }}>
                            {stu.certificate_status || 'Not Issued'}
                          </span>
                        </td>

                        {/* Personal Details */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          {stu.photo ? <div style={{width: '32px', height: '32px', borderRadius: '50%', background: `url(${import.meta.env.VITE_API_BASE || ''}/storage/${stu.photo}) center/cover`}}></div> : <div style={{width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px'}}>No</div>}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.first_name || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.last_name || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.gender || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.dob ? new Date(stu.dob).toLocaleDateString() : 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.mobile || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.email || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.religion || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.community || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.aadhar_card_no || 'N/A'}</td>

                        {/* Category & Education */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.category || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.school_college_name || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.standard || 'N/A'}</td>

                        {/* Enrollment Configuration */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.package?.package_name || 'None'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          {stu.batches && stu.batches.length > 0 ? stu.batches.map((b: any) => b.batch_name).join(', ') : 'Not assigned'}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.offer?.offer_name || 'None'}</td>
                        
                        {/* Fee Details */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          ₹{stu.fees?.reduce((acc: number, f: any) => acc + parseFloat(f.total_amount || 0), 0).toFixed(2) || '0.00'}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                          ₹{stu.fees?.reduce((acc: number, f: any) => acc + parseFloat(f.final_amount || 0), 0).toFixed(2) || '0.00'}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', color: 'var(--success)' }}>
                          ₹{stu.fees?.reduce((acc: number, f: any) => acc + parseFloat(f.paid_amount || 0), 0).toFixed(2) || '0.00'}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', color: 'var(--danger)' }}>
                          ₹{stu.fees?.reduce((acc: number, f: any) => acc + parseFloat(f.pending_amount || 0), 0).toFixed(2) || '0.00'}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          <span style={{ 
                            padding: '4px 8px', 
                            borderRadius: '4px', 
                            fontSize: '11px',
                            fontWeight: 'bold',
                            background: stu.fees?.[0]?.payment_status === 'Paid' ? 'var(--success-muted)' : 
                                       stu.fees?.[0]?.payment_status === 'Partial' ? 'var(--warning-glow)' : 'var(--danger-glow)',
                            color: stu.fees?.[0]?.payment_status === 'Paid' ? 'var(--success)' : 
                                   stu.fees?.[0]?.payment_status === 'Partial' ? 'var(--warning)' : 'var(--danger)'
                          }}>
                            {stu.fees?.[0]?.payment_status || 'N/A'}
                          </span>
                        </td>

                        {/* Parents & Guardian Details */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.father_name || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.father_mobile || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.guardian_name || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>{stu.guardian_occupation || 'N/A'}</td>

                        {/* Addresses */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{stu.temp_address || 'N/A'}</td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{stu.perm_address || 'N/A'}</td>

                        {/* Documents & Siblings */}
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          {stu.documents && stu.documents.length > 0 ? `${stu.documents.length} Docs` : 'None'}
                        </td>
                        <td style={{ padding: '16px 20px', whiteSpace: 'nowrap' }}>
                          {stu.siblings && stu.siblings.length > 0 ? `${stu.siblings.length} Siblings` : 'None'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Load More Trigger (Infinite Scroll) */}
            <div ref={observerTarget} style={{ height: '20px', margin: '16px 0', display: 'flex', justifyContent: 'center' }}>
              {reportLoading && reportRows.length > 0 && (
                <div className="pulse-indicator" style={{ width: '24px', height: '24px', borderTopColor: 'var(--primary)', borderStyle: 'solid', borderWidth: '2px', borderRadius: '50%', borderRightColor: 'transparent', animation: 'spin 1s linear infinite' }}></div>
              )}
            </div>
          </div>

      </div>
    );
  };

  return (
    <div className="page-transition" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', paddingRight: '8px', minWidth: 0 }}>
      
      {/* Page Header with Tabs */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 className="page-title" style={{ fontSize: '24px', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <TrendingUp size={24} color="var(--primary)" />
          Reports & Analytics
        </h2>

        {/* Sub-Tabs Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', backgroundColor: 'var(--bg-panel)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
            <button 
              onClick={() => setActiveTab('dashboard')}
              style={{ 
                padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                backgroundColor: activeTab === 'dashboard' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'dashboard' ? '#000' : 'var(--text-secondary)',
                fontWeight: activeTab === 'dashboard' ? 'bold' : 'normal'
              }}
            >
              <PieChartIcon size={16} /> Analytics Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('reports')}
              style={{ 
                padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                backgroundColor: activeTab === 'reports' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'reports' ? '#000' : 'var(--text-secondary)',
                fontWeight: activeTab === 'reports' ? 'bold' : 'normal'
              }}
            >
              <FileText size={16} /> AI Data Grid
            </button>
          </div>
          
          {activeTab === 'reports' && (
            <button 
              className="btn btn-secondary" 
              onClick={handleDownloadExcel} 
              style={{ height: '36px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Download size={16} /> Export Excel
            </button>
          )}
        </div>
      </div>

      {activeTab === 'dashboard' ? renderDashboard() : renderDetailedReports()}
      
      {/* Print Styles & Keyframes */}
      <style>{`
        @keyframes gradient-slide {
          0% { background-position: 100% 0%; }
          100% { background-position: -100% 0%; }
        }
        
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible !important;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: auto !important;
            background: white !important;
            color: black !important;
          }
          .ag-theme-quartz {
             --ag-background-color: #fff;
             --ag-foreground-color: #000;
             --ag-header-background-color: #f0f0f0;
             --ag-header-foreground-color: #000;
             --ag-border-color: #ccc;
          }
          .no-print {
            display: none !important;
          }
        }
        .filter-input {
          width: 100%;
          min-width: 100px;
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid var(--border-glass);
          background: rgba(255, 255, 255, 0.03);
          color: var(--text-primary);
          font-size: 12px;
          transition: all 0.2s ease;
        }
        :root[data-theme='light'] .filter-input {
          background: rgba(0, 0, 0, 0.02);
        }
        select.filter-input option {
          background: var(--bg-main);
          color: var(--text-primary);
        }
        .filter-input:focus {
          outline: none;
          border-color: var(--primary);
          background: rgba(255, 255, 255, 0.08);
          box-shadow: 0 0 0 2px rgba(6, 182, 212, 0.1);
        }
        :root[data-theme='light'] .filter-input:focus {
          background: rgba(0, 0, 0, 0.06);
        }
      `}</style>
    </div>
  );
};

export default ReportsTab;
