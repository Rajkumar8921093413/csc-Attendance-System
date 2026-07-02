import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { IndianRupee, Users, Layers, TrendingUp, FileText, Download, PieChart as PieChartIcon, Sparkles, Command } from 'lucide-react';
import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, ClientSideRowModelModule, ValidationModule, CsvExportModule } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';

// Register AG Grid Modules
ModuleRegistry.registerModules([ClientSideRowModelModule, ValidationModule, CsvExportModule]);

interface AnalyticsData {
  core_metrics: {
    total_students: number;
    active_students: number;
    total_packages: number;
    total_revenue: number;
  };
  status_distribution: { status: string; count: number }[];
  gender_distribution: { gender: string; count: number }[];
  category_distribution: { category: string; count: number }[];
  monthly_trends: { name: string; enrollments: number; revenue: number }[];
}

const COLORS = ['#06b6d4', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#3b82f6'];

const ReportsTab: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'reports'>('dashboard');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<AgGridReact>(null);

  // AG Grid States
  const [rowData, setRowData] = useState<any[]>([]);
  const [gridLoading, setGridLoading] = useState(false);
  
  // AI Command States
  const [aiCommand, setAiCommand] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  useEffect(() => {
    if (activeTab === 'reports') {
      fetchGridData();
    }
  }, [activeTab]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/analytics`);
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

  const fetchGridData = async () => {
    try {
      setGridLoading(true);
      // Fetching all students by default for the master spreadsheet
      const res = await fetch(`/api/students?per_page=1000`);
      if (res.ok) {
        const json = await res.json();
        setRowData(json.data || json);
      }
    } catch (err) {
      console.error("Failed to fetch grid data", err);
    } finally {
      setGridLoading(false);
    }
  };

  const handleAiCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiCommand.trim()) return;
    
    setIsAiProcessing(true);
    // Mocking an AI delay
    setTimeout(() => {
      setIsAiProcessing(false);
      setAiCommand('');
      // You could trigger different fetchGridData URLs based on parsed intent here in the future
    }, 1500);
  };

  const handleDownloadExcel = () => {
    if (gridRef.current) {
      gridRef.current.api.exportDataAsCsv({ fileName: 'csc_students_report.csv' });
    }
  };

  // AG Grid Column Definitions
  const colDefs = useMemo(() => [
    { field: 'student_code', headerName: 'Student ID', filter: true, width: 130 },
    { field: 'student_name', headerName: 'Full Name', filter: true, flex: 1 },
    { field: 'phone_number', headerName: 'Phone', filter: true, width: 150 },
    { 
      field: 'status', 
      headerName: 'Status', 
      filter: true, 
      width: 120,
      cellRenderer: (params: any) => {
        const status = params.value;
        const color = status === 'Active' ? '#10b981' : status === 'Dropout' ? '#ef4444' : '#f59e0b';
        const bg = status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)';
        return (
          <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', backgroundColor: bg, color: color }}>
            {status}
          </span>
        );
      }
    },
    { field: 'category', headerName: 'Category', filter: true, width: 130 },
    { field: 'gender', headerName: 'Gender', filter: true, width: 100 },
    { 
      field: 'created_at', 
      headerName: 'Join Date', 
      filter: true, 
      width: 150,
      valueFormatter: (params: any) => new Date(params.value).toLocaleDateString()
    },
  ], []);

  const defaultColDef = useMemo(() => {
    return {
      sortable: true,
      resizable: true,
    };
  }, []);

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
        {/* Hero Metrics */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '32px', flexWrap: 'wrap' }}>
          
          <div className="glass-panel" style={{ flex: '1 1 calc(25% - 18px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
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

          <div className="glass-panel" style={{ flex: '1 1 calc(25% - 18px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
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

          <div className="glass-panel" style={{ flex: '1 1 calc(25% - 18px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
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

          <div className="glass-panel" style={{ flex: '1 1 calc(25% - 18px)', minWidth: '240px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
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

        {/* Charts Row 1 */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', flexWrap: 'wrap' }}>
          
          <div className="glass-panel" style={{ flex: '2 1 60%', padding: '24px', minWidth: '300px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>6-Month Revenue Growth</h3>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.monthly_trends}>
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
                    contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                    formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 35%', padding: '24px', minWidth: '300px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Enrollment Trends</h3>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly_trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" tick={{fill: 'var(--text-muted)', fontSize: 12}} axisLine={false} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tick={{fill: 'var(--text-muted)', fontSize: 12}} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="enrollments" fill="#a855f7" radius={[4, 4, 0, 0]} name="New Enrollments" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Charts Row 2 */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', flexWrap: 'wrap' }}>
          
          <div className="glass-panel" style={{ flex: '1 1 calc(50% - 12px)', padding: '24px', minWidth: '280px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Student Status Distribution</h3>
            <div style={{ height: '280px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.status_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="status"
                  >
                    {data.status_distribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ flex: '1 1 calc(50% - 12px)', padding: '24px', minWidth: '280px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '24px' }}>Gender Demographics</h3>
            <div style={{ height: '280px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.gender_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="gender"
                  >
                    {data.gender_distribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </>
    );
  };

  const renderDetailedReports = () => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        
        {/* AI Command Center Box */}
        <div className="no-print" style={{ 
          background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(168,85,247,0.1))',
          border: '1px solid var(--border-glass)',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {isAiProcessing && (
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '2px', background: 'linear-gradient(90deg, #06b6d4, #a855f7, #06b6d4)', backgroundSize: '200% 100%', animation: 'gradient-slide 2s linear infinite' }} />
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 'bold' }}>
            <Sparkles size={18} /> Ask AI to Generate Report
          </div>
          <form onSubmit={handleAiCommandSubmit} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 200px' }}>
              <Command size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                placeholder="e.g., Show me all active students who joined last month..." 
                className="form-input"
                style={{ width: '100%', paddingLeft: '44px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', height: '48px', fontSize: '15px' }}
                value={aiCommand}
                onChange={(e) => setAiCommand(e.target.value)}
                disabled={isAiProcessing}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ padding: '0 24px', height: '48px' }} disabled={isAiProcessing}>
              {isAiProcessing ? 'Processing...' : 'Generate'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleDownloadExcel} style={{ height: '48px', marginLeft: '0px' }}>
              <Download size={18} /> Download Excel
            </button>
          </form>
        </div>

        {/* AG Grid Container (The Excel Spreadsheet View) */}
        <div className="ag-theme-quartz print-area" style={{ 
            flex: 1, 
            minHeight: '500px', 
            width: '100%',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid var(--border-glass)'
          }}>
          {gridLoading ? (
             <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>Loading Spreadsheet Data...</div>
          ) : (
            <AgGridReact
              ref={gridRef}
              rowData={rowData}
              columnDefs={colDefs}
              defaultColDef={defaultColDef}
              pagination={true}
              paginationPageSize={20}
              paginationPageSizeSelector={[20, 50, 100]}
              rowSelection="multiple"
              suppressRowClickSelection={true}
            />
          )}
        </div>

      </div>
    );
  };

  return (
    <div className="page-transition" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', paddingRight: '8px' }}>
      
      {/* Page Header with Tabs */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 className="page-title" style={{ fontSize: '24px', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <TrendingUp size={24} color="var(--primary)" />
          Reports & Analytics
        </h2>

        {/* Sub-Tabs Navigation */}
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
      </div>

      {activeTab === 'dashboard' ? renderDashboard() : renderDetailedReports()}
      
      {/* Print Styles & Keyframes */}
      <style>{`
        @keyframes gradient-slide {
          0% { background-position: 100% 0%; }
          100% { background-position: -100% 0%; }
        }
        
        /* AG Grid Dark Theme Overrides for our system */
        .ag-theme-quartz {
          --ag-background-color: var(--bg-card);
          --ag-header-background-color: var(--bg-panel);
          --ag-odd-row-background-color: rgba(255,255,255,0.02);
          --ag-border-color: var(--border-glass);
          --ag-row-border-color: var(--border-glass);
          --ag-foreground-color: var(--text-primary);
          --ag-header-foreground-color: var(--text-secondary);
          --ag-alpine-active-color: var(--primary);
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
      `}</style>
    </div>
  );
};

export default ReportsTab;
