import React, { useState, useEffect, useRef } from 'react';
import App3DIcon from './App3DIcon';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { expenseService } from '../services/expenseService';
import type { ExpenseRecord, ExpenseAnalytics } from '../services/expenseService';
import AddExpenseModal from './AddExpenseModal';
import ConfirmDialog from './ConfirmDialog';
import RowActionMenu from './RowActionMenu';
import TableSkeleton from './TableSkeleton';
import EmptyState from './EmptyState';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

const COLORS = ['#06b6d4', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#f43f5e', '#8b5cf6'];

const ExpensesTab: React.FC<{ triggerToast: (msg: string, type?: 'success'|'error'|'info') => void }> = ({ triggerToast }) => {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [analytics, setAnalytics] = useState<ExpenseAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(tableCardRef, tableScrollRef, !loading);
  
  // Modals and Forms
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [deleteExpenseId, setDeleteExpenseId] = useState<number | null>(null);
  const [isDeletingExpense, setIsDeletingExpense] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    month: (new Date().getMonth() + 1).toString().padStart(2, '0'),
    year: new Date().getFullYear().toString(),
    category: ''
  });

  const months = [
    { value: '01', label: 'January' }, { value: '02', label: 'February' },
    { value: '03', label: 'March' }, { value: '04', label: 'April' },
    { value: '05', label: 'May' }, { value: '06', label: 'June' },
    { value: '07', label: 'July' }, { value: '08', label: 'August' },
    { value: '09', label: 'September' }, { value: '10', label: 'October' },
    { value: '11', label: 'November' }, { value: '12', label: 'December' }
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 5}, (_, i) => (currentYear - 2 + i).toString());

  const loadData = async (pageToLoad: number = 1, isNew: boolean = true) => {
    if (isNew) setLoading(true);
    else setLoadingMore(true);
    try {
      // Create date boundaries for backend filters
      const lastDay = new Date(parseInt(filters.year), parseInt(filters.month), 0).getDate();
      const fromDate = `${filters.year}-${filters.month}-01`;
      const toDate = `${filters.year}-${filters.month}-${lastDay}`;

      const [expRes, anData] = await Promise.all([
        expenseService.getExpenses(pageToLoad, { 
          from_date: fromDate, 
          to_date: toDate, 
          category: filters.category,
          sort_by: 'expense_date',
          sort_order: 'desc'
        }),
        expenseService.getAnalytics(filters.month, filters.year)
      ]);
      
      setExpenses(prev => {
        if (isNew) return expRes.data;
        const existingIds = new Set(prev.map(x => x.id));
        return [...prev, ...expRes.data.filter(x => !existingIds.has(x.id))];
      });
      setHasMore(expRes.current_page < expRes.last_page);
      setPage(expRes.current_page);
      setAnalytics(anData);
    } catch (error) {
      console.error('Failed to load expenses', error);
      triggerToast('Failed to load expenses', 'error');
    } finally {
      if (isNew) setLoading(false);
      else setLoadingMore(false);
    }
  };

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore,
    isLoading: loading || loadingMore,
    onLoadMore: () => loadData(page + 1, false),
    rootRef: tableScrollRef,
    rootMargin: '160px',
  });

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.month, filters.year, filters.category]);

  const handleSaveExpense = async (data: any, options?: { keepOpen?: boolean }) => {
    try {
      if (editingExpense) {
        await expenseService.updateExpense(editingExpense.id, data);
        triggerToast('Expense updated successfully', 'success');
      } else {
        await expenseService.createExpense(data);
        triggerToast('Expense recorded successfully', 'success');
      }
      if (!options?.keepOpen) {
        setIsModalOpen(false);
        setEditingExpense(null);
      }
      loadData();
    } catch (error) {
      triggerToast('Failed to save expense', 'error');
      throw error;
    }
  };

  const handleDelete = (id: number) => {
    setDeleteExpenseId(id);
  };

  const confirmDelete = async () => {
    if (deleteExpenseId === null) return;
    setIsDeletingExpense(true);
    try {
      await expenseService.deleteExpense(deleteExpenseId);
      triggerToast('Expense deleted', 'success');
      setDeleteExpenseId(null);
      loadData();
    } catch (error) {
      triggerToast('Failed to delete expense', 'error');
    } finally {
      setIsDeletingExpense(false);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Paid') return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Paid</span>;
    if (status === 'Cancelled') return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(107, 114, 128, 0.1)', color: 'var(--text-muted)' }}>Cancelled</span>;
    return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)' }}>Pending</span>;
  };

  return (
    <div style={{ padding: '4px 0 32px 0', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '0 0 6px 0' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="receipt" size={28} />
            </span>
            <span>Expenses Management</span>
          </h1>
          <p className="page-subtitle" style={{ margin: 0 }}>Track outbound funds, bills, and operational costs.</p>
        </div>
        <button 
          onClick={() => { setEditingExpense(null); setIsModalOpen(true); }}
          className="btn-primary" 
          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <App3DIcon name="plus" size={17} /> Record Expense
        </button>
      </div>

      {/* KPI Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--accent-purple)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Expenses</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'rgba(168, 85, 247, 0.14)' }}>
              <App3DIcon name="receipt" size={26} />
            </span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--text-primary)' }}>₹{analytics?.total_expenses.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</span>
        </div>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--danger)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pending Bills</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--danger-badge-bg)' }}>
              <App3DIcon name="error" size={26} />
            </span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--danger)' }}>₹{analytics?.pending_bills.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</span>
        </div>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--primary)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Top Category</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="combo-chart" size={26} />
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--primary)' }}>{analytics?.highest_category || 'N/A'}</span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>₹{analytics?.highest_category_amount.toLocaleString('en-IN') || 0}</span>
        </div>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--accent-orange)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Daily Average</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--warning-badge-bg)' }}>
              <App3DIcon name="calendar" size={26} />
            </span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--accent-orange)' }}>₹{analytics?.average_daily.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</span>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="expenses-main-grid">
        
        {/* Left: Ledger & Filters */}
        <div ref={tableCardRef} className="glass-panel sticky-table-card" style={{ padding: 0 }}>
          {/* Filters */}
          <div
            className="sticky-table-toolbar"
            style={{ padding: '18px 20px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}
          >
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Month</label>
              <select className="glass-input filter-input" value={filters.month} onChange={e => setFilters({...filters, month: e.target.value})}>
                {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Year</label>
              <select className="glass-input filter-input" value={filters.year} onChange={e => setFilters({...filters, year: e.target.value})}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Category</label>
              <select className="glass-input filter-input" value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}>
                <option value="">All Categories</option>
                {analytics?.category_breakdown?.map(c => <option key={c.category} value={c.category}>{c.category}</option>)}
              </select>
            </div>
          </div>

          {/* Table */}
          <div
            ref={tableScrollRef}
            className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
          >
            <table className="glass-table sticky-header-table" style={{ minWidth: '800px' }}>
              <thead>
                <tr className="sticky-col-header-row">
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th className="sticky-action-col sticky-action-col-compact">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton rows={6} columns={7} />
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: 0 }}>
                      <EmptyState
                        icon="receipt"
                        title="No Expenses Recorded"
                        description="No expenses match the selected month, year, or category filters."
                        actionLabel="Record Expense"
                        onAction={() => {
                          setEditingExpense(null);
                          setIsModalOpen(true);
                        }}
                      />
                    </td>
                  </tr>
                ) : (
                  expenses.map(exp => (
                    <tr key={exp.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s' }}>
                      <td style={{ padding: '16px 12px', fontSize: '14px', color: 'var(--text-primary)' }}>{new Date(exp.expense_date).toLocaleDateString()}</td>
                      <td style={{ padding: '16px 12px', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{exp.category}</td>
                      <td style={{ padding: '16px 12px', fontSize: '13px', color: 'var(--text-muted)' }}>{exp.description || '-'}</td>
                      <td style={{ padding: '16px 12px', fontSize: '13px', color: 'var(--text-muted)' }}>{exp.payment_method || '-'}</td>
                      <td style={{ padding: '16px 12px', fontSize: '15px', fontWeight: 700, textAlign: 'right', color: 'var(--danger)' }}>₹{Number(exp.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td style={{ padding: '16px 12px', textAlign: 'center' }}>{getStatusBadge(exp.status)}</td>
                      <td className="sticky-action-col sticky-action-col-compact">
                        <RowActionMenu
                          ariaLabel={`Actions for ${exp.category} expense`}
                          items={[
                            {
                              key: 'edit',
                              label: 'Edit Expense',
                              icon: <App3DIcon name="edit" size={17} />,
                              variant: 'primary',
                              onClick: () => {
                                setEditingExpense(exp);
                                setIsModalOpen(true);
                              },
                            },
                            {
                              key: 'delete',
                              label: 'Delete Expense',
                              icon: <App3DIcon name="trash" size={17} />,
                              variant: 'danger',
                              dividerBefore: true,
                              onClick: () => handleDelete(exp.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Infinite Scroll Sentinel inside scroll container */}
            {hasMore && (
              <div ref={observerTarget} style={{ textAlign: 'center', padding: '14px 16px', color: 'var(--text-muted)' }}>
                {loadingMore ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
                    <span className="spinner spinner-sm" /> Loading more expenses...
                  </div>
                ) : (
                  <span style={{ fontSize: '12px' }}>Scroll for more expenses...</span>
                )}
              </div>
            )}
          </div>

          <div
            className="sticky-table-footer"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 18px',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Showing {expenses.length} expenses
            </span>
            {!hasMore && expenses.length > 0 && (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                All expenses loaded
              </span>
            )}
          </div>
        </div>

        {/* Right: Analytics Chart */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 24px 0' }}>Expense Breakdown</h3>
          <div style={{ flex: 1, minHeight: '300px' }}>
            {analytics?.category_breakdown && analytics.category_breakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.category_breakdown}
                    cx="50%" cy="45%"
                    innerRadius={60} outerRadius={80}
                    paddingAngle={5} dataKey="total" nameKey="category"
                  >
                    {analytics.category_breakdown.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: any) => `₹${Number(value).toLocaleString('en-IN')}`}
                    contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px', color: 'var(--text-primary)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px', color: 'var(--text-primary)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No data available for chart.
              </div>
            )}
          </div>
        </div>

      </div>

      <AddExpenseModal 
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingExpense(null); }}
        onSave={handleSaveExpense}
        editingExpense={editingExpense}
      />

      <ConfirmDialog
        isOpen={deleteExpenseId !== null}
        title="Delete Expense Record"
        message="Are you sure you want to delete this expense record? This action cannot be undone."
        confirmLabel="Delete Expense"
        variant="danger"
        isLoading={isDeletingExpense}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!isDeletingExpense) setDeleteExpenseId(null);
        }}
      />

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
        
        /* Responsive Grid for Expenses Main Content */
        .expenses-main-grid {
          display: grid;
          grid-template-columns: 1fr 350px;
          gap: 24px;
        }
        
        /* For standard laptops (max-width: 1200px) and below, we stack the pie chart below or on top */
        @media (max-width: 1200px) {
          .expenses-main-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default ExpensesTab;
