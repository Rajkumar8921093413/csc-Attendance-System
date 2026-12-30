import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import App3DIcon from './App3DIcon';
import { feeService } from '../services/feeService';
import PaymentModal from './PaymentModal';
import FeeStatementPrint from './FeeStatementPrint';
import TableSkeleton from './TableSkeleton';
import EmptyState from './EmptyState';
import AppLoader from './AppLoader';
import IssueBookModal from './pos/IssueBookModal';
import type { StudentBookSummary } from '../services/posService';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

interface FeePaymentItem {
  id: number;
  receipt_no?: string | null;
  manual_bill_no?: string | null;
  payment_date?: string | null;
  amount?: string | number;
  payment_mode?: string;
}

interface FeeRecord {
  id: number;
  package_id?: number | null;
  student: {
    id?: number;
    first_name: string;
    last_name: string;
    student_code: string;
    enrollment_no?: string;
    common_ent_no?: string;
    package_id?: number | null;
    book_status?: string;
    book_summary?: StudentBookSummary | null;
  };
  package: {
    id?: number;
    package_name: string;
    gst_percentage?: number;
  };
  payments?: FeePaymentItem[];
  total_amount: string;
  discount: string;
  final_amount: string;
  paid_amount: string;
  pending_amount: string;
  payment_status: 'Paid' | 'Partial' | 'Pending';
  created_at: string;
}

interface FeesTabProps {
  triggerToast?: (message: string, type?: 'success' | 'info' | 'warning') => void;
  onLowStockChanged?: () => void;
}

const FeesTab: React.FC<FeesTabProps> = ({ triggerToast, onLowStockChanged }) => {
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedFee, setSelectedFee] = useState<FeeRecord | null>(null);
  const [issueBookFee, setIssueBookFee] = useState<FeeRecord | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isPrinting, setIsPrinting] = useState(false);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(tableCardRef, tableScrollRef, !loading);

  const fetchFees = async (pageToLoad: number = 1, isNew: boolean = true) => {
    try {
      if (isNew) setLoading(true);
      else setLoadingMore(true);
      const res = await feeService.getFees(pageToLoad);
      setFees(prev => {
        if (isNew) return res.data;
        const existingIds = new Set(prev.map(x => x.id));
        return [...prev, ...res.data.filter((x: FeeRecord) => !existingIds.has(x.id))];
      });
      setHasMore(res.current_page < res.last_page);
      setPage(res.current_page);
    } catch (err) {
      console.error('Failed to fetch fees', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore,
    isLoading: loading || loadingMore,
    onLoadMore: () => fetchFees(page + 1, false),
    rootRef: tableScrollRef,
    rootMargin: '160px',
  });

  useEffect(() => {
    fetchFees(1, true);
  }, []);

  const filteredFees = fees.filter(fee => {
    const feeDate = new Date(fee.created_at);
    
    if (filters.fromDate && feeDate < new Date(filters.fromDate)) return false;
    if (filters.toDate) {
       const toDate = new Date(filters.toDate);
       toDate.setHours(23, 59, 59, 999);
       if (feeDate > toDate) return false;
    }
    if (filters.year && feeDate.getFullYear().toString() !== filters.year) return false;
    if (filters.month !== undefined && filters.month !== '' && feeDate.getMonth().toString() !== filters.month) return false;
    
    if (filters.receipt && !String((fee.payments || []).map((p) => `${p.manual_bill_no || ''} ${p.receipt_no || ''}`).join(' ')).toLowerCase().includes(filters.receipt.toLowerCase())) return false;
    if (filters.enrollment_no && !String(fee.student?.enrollment_no || '').toLowerCase().includes(filters.enrollment_no.toLowerCase())) return false;
    if (filters.common_ent_no && !String(fee.student?.common_ent_no || '').toLowerCase().includes(filters.common_ent_no.toLowerCase())) return false;
    if (filters.total_amount && !String(fee.total_amount || '').includes(filters.total_amount)) return false;
    if (filters.final_amount && !String(fee.final_amount || '').includes(filters.final_amount)) return false;
    if (filters.paid_amount && !String(fee.paid_amount || '').includes(filters.paid_amount)) return false;
    if (filters.pending_amount && !String(fee.pending_amount || '').includes(filters.pending_amount)) return false;
    if (filters.payment_status && fee.payment_status !== filters.payment_status) return false;
    const resolvedBookStatus = fee.student?.book_summary?.book_status || fee.student?.book_status || 'Not Issued';
    if (filters.book_status && resolvedBookStatus !== filters.book_status) return false;
    return true;
  });

  const getStatusBadge = (status: string) => {
    if (status === 'Paid') return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Paid</span>;
    if (status === 'Partial') return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-orange)' }}>Partial</span>;
    return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)' }}>Pending</span>;
  };

  // Calculate dynamic KPIs based on filtered results
  const totalExpected = filteredFees.reduce((acc, fee) => acc + parseFloat(fee.final_amount || '0'), 0);
  const totalCollected = filteredFees.reduce((acc, fee) => acc + parseFloat(fee.paid_amount || '0'), 0);
  const totalPending = filteredFees.reduce((acc, fee) => acc + parseFloat(fee.pending_amount || '0'), 0);
  const averageCollectionRate = totalExpected > 0 ? ((totalCollected / totalExpected) * 100).toFixed(1) : '0.0';

  return (
    <div style={{ padding: '4px 0 32px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '0 0 6px 0' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="money-bag" size={28} />
            </span>
            <span>Fees Management</span>
          </h1>
          <p className="page-subtitle" style={{ margin: 0 }}>Track student fee ledgers and collect payments.</p>
        </div>
        <button 
          onClick={() => {
            setIsPrinting(true);
            document.body.classList.add('printing-portal-mode');
            const cleanup = () => {
              document.body.classList.remove('printing-portal-mode');
              setIsPrinting(false);
            };
            window.addEventListener('afterprint', cleanup, { once: true });
            setTimeout(() => {
              window.print();
              setTimeout(cleanup, 1200);
            }, 120);
          }}
          className="btn-primary" 
          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <App3DIcon name="print" size={18} /> Print Statement
        </button>
      </div>

      {/* KPI Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--primary)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Expected Fees</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="wallet" size={26} />
            </span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--text-primary)' }}>₹{totalExpected.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--success)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Collected</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="ok" size={26} />
            </span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--success)' }}>₹{totalCollected.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--danger)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Pending</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--danger-badge-bg)' }}>
              <App3DIcon name="error" size={26} />
            </span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--danger)' }}>₹{totalPending.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '4px solid var(--accent-orange)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Collection Rate (Avg)</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--warning-badge-bg)' }}>
              <App3DIcon name="combo-chart" size={26} />
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
            <span className="tabular-nums" style={{ fontSize: '30px', fontWeight: '800', color: 'var(--accent-orange)' }}>{averageCollectionRate}%</span>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>collected</span>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'var(--border-glass)', borderRadius: '3px', overflow: 'hidden', marginTop: 'auto' }}>
            <div style={{ width: `${Math.min(100, parseFloat(averageCollectionRate))}%`, height: '100%', background: 'var(--accent-orange)', borderRadius: '3px', transition: 'width 1s ease-in-out' }} />
          </div>
        </div>
      </div>


      {/* Date Filters Control Panel */}
      <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>From Date</label>
          <input type="date" className="glass-input" style={{ width: '100%' }} value={filters.fromDate || ''} onChange={e => handleFilterChange('fromDate', e.target.value)} />
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>To Date</label>
          <input type="date" className="glass-input" style={{ width: '100%' }} value={filters.toDate || ''} onChange={e => handleFilterChange('toDate', e.target.value)} />
        </div>
        <div style={{ flex: 1, minWidth: '120px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Year</label>
          <select className="glass-input" style={{ width: '100%' }} value={filters.year || ''} onChange={e => handleFilterChange('year', e.target.value)}>
            <option value="">All Years</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
            <option value="2023">2023</option>
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '120px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Month</label>
          <select className="glass-input" style={{ width: '100%' }} value={filters.month || ''} onChange={e => handleFilterChange('month', e.target.value)}>
            <option value="">All Months</option>
            <option value="0">January</option>
            <option value="1">February</option>
            <option value="2">March</option>
            <option value="3">April</option>
            <option value="4">May</option>
            <option value="5">June</option>
            <option value="6">July</option>
            <option value="7">August</option>
            <option value="8">September</option>
            <option value="9">October</option>
            <option value="10">November</option>
            <option value="11">December</option>
          </select>
        </div>
        <div>
          <button className="btn-secondary" style={{ padding: '0 20px', height: '42px' }} onClick={() => {
             handleFilterChange('fromDate', '');
             handleFilterChange('toDate', '');
             handleFilterChange('year', '');
             handleFilterChange('month', '');
          }}>Clear Dates</button>
        </div>
      </div>

      {/* Table */}
      <div ref={tableCardRef} className="glass-panel sticky-table-card" style={{ padding: '0' }}>
        <div
          ref={tableScrollRef}
          className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
        >
          <table className="glass-table sticky-header-table" style={{ minWidth: '940px' }}>
          <thead>
            <tr className="sticky-col-header-row">
              <th>HO Bill No / Receipt</th>
              <th>Enrollment No</th>
              <th>Common Ent No</th>
              <th>Base Amount</th>
              <th>Total (Inc. GST)</th>
              <th>Paid</th>
              <th>Pending</th>
              <th>Status</th>
              <th>Book Status</th>
              <th className="sticky-action-col" style={{ textAlign: 'right' }}>Actions</th>
            </tr>
            {/* Filter Row */}
            <tr className="sticky-col-filter-row">
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="HO Bill / Ref..." className="filter-input" value={filters.receipt || ''} onChange={(e) => handleFilterChange('receipt', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="Filter..." className="filter-input" value={filters.enrollment_no || ''} onChange={(e) => handleFilterChange('enrollment_no', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="Filter..." className="filter-input" value={filters.common_ent_no || ''} onChange={(e) => handleFilterChange('common_ent_no', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="Filter..." className="filter-input" value={filters.total_amount || ''} onChange={(e) => handleFilterChange('total_amount', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="Filter..." className="filter-input" value={filters.final_amount || ''} onChange={(e) => handleFilterChange('final_amount', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="Filter..." className="filter-input" value={filters.paid_amount || ''} onChange={(e) => handleFilterChange('paid_amount', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <input type="text" placeholder="Filter..." className="filter-input" value={filters.pending_amount || ''} onChange={(e) => handleFilterChange('pending_amount', e.target.value)} />
              </th>
              <th style={{ padding: '8px 20px' }}>
                <select className="filter-input" value={filters.payment_status || ''} onChange={(e) => handleFilterChange('payment_status', e.target.value)}>
                  <option value="">All Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                  <option value="Pending">Pending</option>
                </select>
              </th>
              <th style={{ padding: '8px 16px' }}>
                <select className="filter-input" value={filters.book_status || ''} onChange={(e) => handleFilterChange('book_status', e.target.value)}>
                  <option value="">All Books</option>
                  <option value="Issued">Book Issued</option>
                  <option value="Partial">Partial</option>
                  <option value="Not Issued">Not Issued</option>
                </select>
              </th>
              <th className="sticky-action-col" style={{ padding: '8px 20px' }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton rows={6} columns={10} />
            ) : filteredFees.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ padding: 0 }}>
                  <EmptyState
                    icon="money-bag"
                    title="No Fee Records Found"
                    description="No student fee accounts match your current search or status filters."
                  />
                </td>
              </tr>
            ) : (
              filteredFees.map(fee => (
                <tr key={fee.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s ease' }} className="hover-row">
                  <td style={{ padding: '14px 20px', color: 'var(--text-secondary)' }}>
                    {(() => {
                      const payments = Array.isArray(fee.payments) ? [...fee.payments] : [];
                      payments.sort((a, b) => (b.id || 0) - (a.id || 0));
                      const latest = payments[0];
                      const extraCount = payments.length > 1 ? payments.length - 1 : 0;
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          {latest ? (
                            <>
                              <span
                                style={{
                                  display: 'inline-block',
                                  width: 'fit-content',
                                  padding: '2px 8px',
                                  borderRadius: '9999px',
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  fontFamily: 'monospace',
                                  background: latest.manual_bill_no ? 'var(--primary-muted)' : 'var(--bg-main)',
                                  border: `1px solid ${latest.manual_bill_no ? 'var(--primary-glow)' : 'var(--border-glass)'}`,
                                  color: latest.manual_bill_no ? 'var(--primary)' : 'var(--text-muted)',
                                }}
                              >
                                HO Bill: {latest.manual_bill_no || '—'}
                                {extraCount > 0 ? ` (+${extraCount})` : ''}
                              </span>
                              <span style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                                {latest.receipt_no || `REC-${String(latest.id).padStart(6, '0')}`}
                              </span>
                            </>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No Receipt</span>
                          )}
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {new Date(fee.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{fee.student?.enrollment_no || 'N/A'}</span>
                  </td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{fee.student?.common_ent_no || 'N/A'}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>₹{fee.total_amount}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-primary)', fontWeight: '600' }}>₹{fee.final_amount}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--success)' }}>₹{fee.paid_amount}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--accent-pink)', fontWeight: '600' }}>₹{fee.pending_amount}</td>
                  <td style={{ padding: '16px 20px' }}>
                    {getStatusBadge(fee.payment_status)}
                  </td>
                  <td style={{ padding: '16px 16px' }}>
                    {(() => {
                      const summary = fee.student?.book_summary;
                      const bookStatus = summary?.book_status || fee.student?.book_status || 'Not Issued';
                      const isFullPaid = fee.payment_status === 'Paid' || Number(fee.pending_amount) <= 0;
                      const reqCount = summary?.required_count ?? 0;
                      const issuedCount = summary?.issued_count ?? 0;
                      const tooltip = summary?.required_books?.length
                        ? summary.required_books.map((b) => `${b.is_issued ? '✓' : '✗'} ${b.name}`).join('\n')
                        : undefined;

                      if (bookStatus === 'Issued') {
                        return (
                          <span
                            title={tooltip}
                            style={{ padding: '4px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, background: 'var(--success-badge-bg)', color: 'var(--success)', border: '1px solid var(--success-badge-border)', whiteSpace: 'nowrap', display: 'inline-block' }}
                          >
                            {reqCount > 0 ? `Book Issued (${issuedCount}/${reqCount})` : 'Book Given'}
                          </span>
                        );
                      }

                      if (isFullPaid) {
                        return (
                          <span
                            title={tooltip || 'Full fees paid — books pending issuance'}
                            className="book-alert-blink"
                            style={{
                              padding: '4px 9px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 800,
                              background: 'var(--danger-badge-bg)',
                              color: 'var(--danger)',
                              border: '1px solid var(--danger)',
                              whiteSpace: 'nowrap',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span className="book-alert-dot" />
                            <span>
                              {bookStatus === 'Partial' && reqCount > 0
                                ? `Partial ${issuedCount}/${reqCount} — Pending`
                                : 'Book Pending'}
                            </span>
                          </span>
                        );
                      }

                      return (
                        <span
                          title={tooltip}
                          style={{ padding: '4px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, background: 'var(--bg-main)', color: 'var(--text-muted)', border: '1px solid var(--border-glass)', whiteSpace: 'nowrap', display: 'inline-block' }}
                        >
                          Awaiting Full Fees
                        </span>
                      );
                    })()}
                  </td>
                  <td className="sticky-action-col" style={{ padding: '16px 20px', textAlign: 'right' }}>
                    {fee.payment_status !== 'Paid' ? (
                      <button 
                        onClick={() => setSelectedFee(fee)}
                        className="btn-primary" 
                        style={{ padding: '6px 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <App3DIcon name="money-bag" size={15} /> Collect
                      </button>
                    ) : (fee.student?.book_summary?.book_status || fee.student?.book_status || 'Not Issued') !== 'Issued' && fee.student?.id ? (
                      <button
                        type="button"
                        onClick={() => setIssueBookFee(fee)}
                        className="btn-secondary book-alert-blink"
                        style={{
                          padding: '6px 11px',
                          fontSize: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          borderColor: 'var(--danger)',
                          background: 'var(--danger-badge-bg)',
                          color: 'var(--danger)',
                          fontWeight: 700,
                        }}
                      >
                        <span className="book-alert-dot" />
                        <App3DIcon name="books" size={15} /> Issue Books
                      </button>
                    ) : (
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--success)' }}>Completed</span>
                    )}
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
                <AppLoader variant="inline" label="Loading more fees..." />
              ) : (
                <span style={{ fontSize: '12px' }}>Scroll for more fee records...</span>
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
            Showing {filteredFees.length} fee records
          </span>
          {!hasMore && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              All fee records loaded
            </span>
          )}
        </div>
      </div>

      {selectedFee && (
        <PaymentModal 
          feeId={selectedFee.id}
          studentId={selectedFee.student?.id}
          studentName={`${selectedFee.student?.first_name || ''} ${selectedFee.student?.last_name || ''}`.trim() || 'Student'}
          pendingAmount={Number(selectedFee.pending_amount)}
          studentBookStatus={selectedFee.student?.book_summary?.book_status || selectedFee.student?.book_status}
          packageId={selectedFee.package_id ?? selectedFee.package?.id ?? selectedFee.student?.package_id}
          onClose={() => setSelectedFee(null)}
          onSuccess={() => {
            setSelectedFee(null);
            fetchFees(1, true);
            onLowStockChanged?.();
          }}
        />
      )}

      <IssueBookModal
        isOpen={Boolean(issueBookFee)}
        onClose={() => setIssueBookFee(null)}
        student={
          issueBookFee?.student?.id
            ? {
                id: issueBookFee.student.id,
                name: `${issueBookFee.student.first_name || ''} ${issueBookFee.student.last_name || ''}`.trim(),
                enrollment_no: issueBookFee.student.enrollment_no || issueBookFee.student.student_code,
                package_id: issueBookFee.package_id ?? issueBookFee.package?.id ?? issueBookFee.student.package_id,
                package_name: issueBookFee.package?.package_name,
              }
            : null
        }
        feeId={issueBookFee?.id ?? null}
        onIssued={() => {
          fetchFees(1, true);
          onLowStockChanged?.();
        }}
        triggerToast={(msg, type) => triggerToast?.(msg, type)}
      />

      <style>{`
        .filter-input {
          width: 100%;
          padding: 6px 10px;
          border-radius: 4px;
          border: 1px solid var(--border-glass);
          background: rgba(255, 255, 255, 0.05);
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
      
      {/* Hidden Print Container injected into body */}
      {isPrinting && createPortal(
        <FeeStatementPrint 
          filteredFees={filteredFees} 
          totalExpected={totalExpected}
          totalCollected={totalCollected}
          totalPending={totalPending}
          dateRangeText={filters.fromDate && filters.toDate ? `${new Date(filters.fromDate).toLocaleDateString()} to ${new Date(filters.toDate).toLocaleDateString()}` : filters.year ? filters.year : 'All Time'}
        />,
        document.body
      )}
    </div>
  );
};

export default FeesTab;
