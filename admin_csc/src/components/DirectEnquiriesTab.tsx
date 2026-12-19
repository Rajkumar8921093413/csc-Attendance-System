import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  PhoneIncoming, Plus, Search, Upload, Download, Eye, Edit3, Trash2,
  GraduationCap, RefreshCw, Sparkles, Clock, CheckCircle, XCircle,
  Users, CalendarClock, SlidersHorizontal, RotateCcw, Phone, MapPin, MessageCircle
} from 'lucide-react';
import {
  getDirectEnquiries,
  getDirectEnquiryMeta,
  updateDirectEnquiry,
  deleteDirectEnquiry,
  exportDirectEnquiriesExcel,
  sendDirectEnquiryWhatsApp,
} from '../services/directEnquiryService';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';
import DirectEnquiryModal from './DirectEnquiryModal';
import DirectEnquiryViewModal from './DirectEnquiryViewModal';
import DirectEnquiryImportModal from './DirectEnquiryImportModal';
import ConfirmDialog from './ConfirmDialog';
import type {
  DirectEnquiry,
  DirectEnquiryStats,
  DirectEnquiryStatus,
  PackageItem,
} from '../types';

interface DirectEnquiriesTabProps {
  onConvertToAdmission: (enquiry: DirectEnquiry) => void;
  packages: PackageItem[];
  triggerToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  checkPermission: (module: string, action: 'view' | 'add' | 'edit' | 'delete') => boolean;
}

const getStatusStyle = (status: string) => {
  switch (status) {
    case 'New':
      return { bg: 'var(--primary-muted)', border: 'var(--primary-glow)', color: 'var(--primary)', label: 'New' };
    case 'Follow_up':
      return { bg: 'var(--warning-badge-bg)', border: 'var(--warning-badge-border)', color: 'var(--warning)', label: 'Follow-up' };
    case 'Interested':
      return { bg: 'var(--info-badge-bg)', border: 'var(--info-badge-border)', color: 'var(--accent-cyan)', label: 'Interested' };
    case 'Admitted':
      return { bg: 'var(--success-badge-bg)', border: 'var(--success-badge-border)', color: 'var(--success)', label: 'Admitted' };
    case 'Dropped':
      return { bg: 'var(--danger-badge-bg)', border: 'var(--danger-badge-border)', color: 'var(--danger)', label: 'Dropped' };
    default:
      return { bg: 'var(--primary-muted)', border: 'var(--border-glass)', color: 'var(--text-secondary)', label: status };
  }
};

const INITIAL_COLUMN_FILTERS = {
  enquiry_code: '',
  name: '',
  mobile: '',
  category: 'All',
  interested_course: '',
  enquiry_source: 'All',
  area_city: '',
  handled_by: '',
  enquiry_date_from: '',
  enquiry_date_to: '',
  follow_up_filter: 'All',
};

const DirectEnquiriesTab: React.FC<DirectEnquiriesTabProps> = ({
  onConvertToAdmission,
  packages,
  triggerToast,
  checkPermission,
}) => {
  const [enquiries, setEnquiries] = useState<DirectEnquiry[]>([]);
  const [stats, setStats] = useState<DirectEnquiryStats>({
    total: 0,
    new: 0,
    follow_up: 0,
    interested: 0,
    admitted: 0,
    dropped: 0,
    today_followups: 0,
  });

  const [metaSources, setMetaSources] = useState<string[]>([]);
  const [metaCategories, setMetaCategories] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [showColumnFilters, setShowColumnFilters] = useState(false);

  const [columnFilters, setColumnFilters] = useState(INITIAL_COLUMN_FILTERS);
  const [debouncedColumnFilters, setDebouncedColumnFilters] = useState(INITIAL_COLUMN_FILTERS);

  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState<DirectEnquiry | null>(null);
  const [viewingEnquiry, setViewingEnquiry] = useState<DirectEnquiry | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [sendingWaId, setSendingWaId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DirectEnquiry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(tableCardRef, tableScrollRef);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  // Debounce column filters
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedColumnFilters(columnFilters);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [columnFilters]);

  const loadMeta = useCallback(async () => {
    try {
      const res = await getDirectEnquiryMeta();
      setMetaSources(res.enquiry_sources || []);
      setMetaCategories(res.categories || []);
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const fetchEnquiries = useCallback(
    async (pageToFetch = 1, append = false) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await getDirectEnquiries({
          page: pageToFetch,
          per_page: 25,
          search: debouncedSearch,
          lead_status: selectedStatus,
          enquiry_code: debouncedColumnFilters.enquiry_code,
          name: debouncedColumnFilters.name,
          mobile: debouncedColumnFilters.mobile,
          category: debouncedColumnFilters.category,
          interested_course: debouncedColumnFilters.interested_course,
          enquiry_source: debouncedColumnFilters.enquiry_source,
          area_city: debouncedColumnFilters.area_city,
          handled_by: debouncedColumnFilters.handled_by,
          enquiry_date_from: debouncedColumnFilters.enquiry_date_from,
          enquiry_date_to: debouncedColumnFilters.enquiry_date_to,
          follow_up_filter: debouncedColumnFilters.follow_up_filter,
        });

        const pageRows = res.enquiries.data || [];
        setEnquiries(prev => (append ? [...prev, ...pageRows] : pageRows));
        setCurrentPage(res.enquiries.current_page || 1);
        setLastPage(res.enquiries.last_page || 1);
        setTotalItems(res.enquiries.total || 0);
        if (res.stats) setStats(res.stats);
      } catch (err: any) {
        triggerToast(err.message || 'Failed to load direct enquiries.', 'error');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [debouncedSearch, selectedStatus, debouncedColumnFilters, triggerToast]
  );

  useEffect(() => {
    fetchEnquiries(1, false);
  }, [fetchEnquiries]);

  const hasMore = currentPage < lastPage;

  const loadMoreRef = useInfiniteScroll({
    hasMore,
    isLoading: isLoading || isLoadingMore,
    onLoadMore: () => {
      if (!isLoading && !isLoadingMore && hasMore) {
        fetchEnquiries(currentPage + 1, true);
      }
    },
    rootRef: tableScrollRef,
    rootMargin: '160px',
  });

  const handleColumnFilterChange = (field: keyof typeof INITIAL_COLUMN_FILTERS, value: string) => {
    setColumnFilters(prev => ({ ...prev, [field]: value }));
  };

  const activeColumnFilterCount = useMemo(() => {
    let count = 0;
    (Object.keys(columnFilters) as (keyof typeof INITIAL_COLUMN_FILTERS)[]).forEach(key => {
      if (columnFilters[key] !== INITIAL_COLUMN_FILTERS[key]) count++;
    });
    return count;
  }, [columnFilters]);

  const hasAnyFilter = activeColumnFilterCount > 0 || search.trim() !== '' || selectedStatus !== 'All';

  const clearAllFilters = () => {
    setSearch('');
    setSelectedStatus('All');
    setColumnFilters(INITIAL_COLUMN_FILTERS);
  };

  const handleQuickStatusChange = async (enquiry: DirectEnquiry, nextStatus: DirectEnquiryStatus) => {
    try {
      await updateDirectEnquiry(enquiry.id, { lead_status: nextStatus });
      triggerToast(`Updated status for ${enquiry.name} to ${nextStatus.replace('_', ' ')}`, 'success');
      fetchEnquiries(1, false);
    } catch (err: any) {
      triggerToast(err.message || 'Failed to update status', 'error');
    }
  };

  const handleSendWhatsApp = async (enquiry: DirectEnquiry) => {
    setSendingWaId(enquiry.id);
    try {
      const res = await sendDirectEnquiryWhatsApp(enquiry.id);
      triggerToast(res.message || `WhatsApp message sent to ${enquiry.name}`, 'success');
      fetchEnquiries(1, false);
    } catch (err: any) {
      triggerToast(err.message || 'Failed to send WhatsApp message.', 'info');
      fetchEnquiries(1, false);
    } finally {
      setSendingWaId(null);
    }
  };

  const handleDelete = (enquiry: DirectEnquiry) => {
    setDeleteTarget(enquiry);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDirectEnquiry(deleteTarget.id);
      triggerToast('Direct enquiry deleted.', 'info');
      setDeleteTarget(null);
      fetchEnquiries(1, false);
      loadMeta();
    } catch (err: any) {
      triggerToast(err.message || 'Failed to delete enquiry.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const count = await exportDirectEnquiriesExcel({
        search: debouncedSearch,
        lead_status: selectedStatus,
        enquiry_code: debouncedColumnFilters.enquiry_code,
        name: debouncedColumnFilters.name,
        mobile: debouncedColumnFilters.mobile,
        category: debouncedColumnFilters.category,
        interested_course: debouncedColumnFilters.interested_course,
        enquiry_source: debouncedColumnFilters.enquiry_source,
        area_city: debouncedColumnFilters.area_city,
        handled_by: debouncedColumnFilters.handled_by,
        enquiry_date_from: debouncedColumnFilters.enquiry_date_from,
        enquiry_date_to: debouncedColumnFilters.enquiry_date_to,
        follow_up_filter: debouncedColumnFilters.follow_up_filter,
      });
      triggerToast(`Exported ${count} enquiries to Excel (.xlsx)!`, 'success');
    } catch (err: any) {
      triggerToast(err.message || 'Export failed.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const kpiCards = [
    {
      label: 'Total Enquiries',
      value: stats.total,
      icon: Users,
      accent: 'var(--primary)',
      bg: 'var(--primary-muted)',
      statusKey: 'All',
      followUpKey: null as string | null,
    },
    {
      label: 'New',
      value: stats.new,
      icon: Sparkles,
      accent: 'var(--primary)',
      bg: 'var(--primary-muted)',
      statusKey: 'New',
      followUpKey: null,
    },
    {
      label: 'Follow-up',
      value: stats.follow_up,
      icon: Clock,
      accent: 'var(--warning)',
      bg: 'var(--warning-badge-bg)',
      statusKey: 'Follow_up',
      followUpKey: null,
    },
    {
      label: 'Interested',
      value: stats.interested,
      icon: PhoneIncoming,
      accent: 'var(--accent-cyan)',
      bg: 'var(--info-badge-bg)',
      statusKey: 'Interested',
      followUpKey: null,
    },
    {
      label: 'Admitted',
      value: stats.admitted,
      icon: CheckCircle,
      accent: 'var(--success)',
      bg: 'var(--success-badge-bg)',
      statusKey: 'Admitted',
      followUpKey: null,
    },
    {
      label: 'Dropped',
      value: stats.dropped,
      icon: XCircle,
      accent: 'var(--danger)',
      bg: 'var(--danger-badge-bg)',
      statusKey: 'Dropped',
      followUpKey: null,
    },
    {
      label: 'Due Today',
      value: stats.today_followups,
      icon: CalendarClock,
      accent: 'var(--warning)',
      bg: 'var(--warning-badge-bg)',
      statusKey: null as string | null,
      followUpKey: 'today',
    },
  ];

  const sourceOptions = useMemo(() => {
    const defaults = ['Walk-in', 'Phone Call', 'WhatsApp', 'Referral', 'Social Media', 'Website', 'Other'];
    return Array.from(new Set([...defaults, ...metaSources]));
  }, [metaSources]);

  const categoryOptions = useMemo(() => {
    const defaults = ['School', 'College', 'Employee', 'Job Seeker', 'Other'];
    return Array.from(new Set([...defaults, ...metaCategories]));
  }, [metaCategories]);

  return (
    <div className="page-transition" style={{ minWidth: 0 }}>
      {/* HEADER BAR */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
            <PhoneIncoming size={24} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <span>Direct Enquiry Leads</span>
          </h1>
          <p className="page-subtitle" style={{ margin: '4px 0 0 0' }}>
            Track walk-in, phone, WhatsApp, and referral visitors with counselor follow-ups & 1-click admission.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn-secondary" onClick={handleExport} disabled={isExporting}>
            {isExporting ? <span className="spinner spinner-sm" /> : <Download size={15} />}
            {isExporting ? 'Exporting...' : 'Export Excel'}
          </button>
          {checkPermission('students', 'add') && (
            <button type="button" className="btn-secondary" onClick={() => setIsImportOpen(true)}>
              <Upload size={15} /> Import Excel / CSV
            </button>
          )}
          {checkPermission('students', 'add') && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setEditingEnquiry(null);
                setIsAddEditOpen(true);
              }}
            >
              <Plus size={16} /> Add Direct Enquiry
            </button>
          )}
        </div>
      </div>

      {/* KPI STRIP */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        {kpiCards.map(card => {
          const Icon = card.icon;
          const isSelected =
            (card.statusKey !== null && selectedStatus === card.statusKey && columnFilters.follow_up_filter === 'All') ||
            (card.followUpKey !== null && columnFilters.follow_up_filter === card.followUpKey);

          return (
            <div
              key={card.label}
              className="glass-panel"
              onClick={() => {
                if (card.followUpKey) {
                  setSelectedStatus('All');
                  handleColumnFilterChange(
                    'follow_up_filter',
                    columnFilters.follow_up_filter === card.followUpKey ? 'All' : card.followUpKey
                  );
                } else if (card.statusKey !== null) {
                  handleColumnFilterChange('follow_up_filter', 'All');
                  setSelectedStatus(card.statusKey);
                }
              }}
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                borderColor: isSelected ? card.accent : 'var(--border-glass)',
                boxShadow: isSelected ? `0 0 0 1px ${card.accent}` : undefined,
              }}
              title={`Filter by ${card.label}`}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  background: card.bg,
                  color: card.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {card.label}
                </div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* UNIFIED TABLE CARD */}
      <div ref={tableCardRef} className="glass-panel sticky-table-card">
        {/* Toolbar */}
        <div
          className="sticky-table-toolbar"
          style={{
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 260px', flexWrap: 'wrap', minWidth: 0 }}>
            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '420px', minWidth: 0 }}>
              <Search
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  width: '15px',
                  height: '15px',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                placeholder="Search code, name, mobile, course, area..."
                className="glass-input"
                style={{ paddingLeft: '34px', height: '36px', fontSize: '13px', width: '100%' }}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className="glass-input"
              style={{ width: '155px', height: '36px', fontSize: '12.5px', padding: '4px 10px' }}
              value={columnFilters.follow_up_filter}
              onChange={e => handleColumnFilterChange('follow_up_filter', e.target.value)}
              title="Follow-up Schedule Filter"
            >
              <option value="All">All Follow-ups</option>
              <option value="today">Due Today</option>
              <option value="overdue">Overdue</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginRight: '4px' }}>
              Showing {enquiries.length} of {totalItems}
            </span>

            <button
              type="button"
              onClick={() => setShowColumnFilters(v => !v)}
              className="btn-secondary"
              style={{
                height: '36px',
                padding: '0 12px',
                fontSize: '12.5px',
                borderColor: showColumnFilters || activeColumnFilterCount > 0 ? 'var(--primary)' : 'var(--border-glass)',
                color: showColumnFilters || activeColumnFilterCount > 0 ? 'var(--primary)' : 'var(--text-secondary)',
                background: showColumnFilters ? 'var(--primary-muted)' : 'var(--bg-card)',
              }}
            >
              <SlidersHorizontal size={14} />
              <span>Column Filters</span>
              {activeColumnFilterCount > 0 && (
                <span
                  style={{
                    background: 'var(--primary)',
                    color: 'var(--btn-primary-text)',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: '9999px',
                  }}
                >
                  {activeColumnFilterCount}
                </span>
              )}
            </button>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn-secondary"
                style={{
                  height: '36px',
                  padding: '0 12px',
                  fontSize: '12.5px',
                  color: 'var(--danger)',
                  borderColor: 'var(--danger-badge-border)',
                  background: 'var(--danger-badge-bg)',
                }}
              >
                <RotateCcw size={13} /> Clear
              </button>
            )}

            <button
              type="button"
              className="icon-button"
              style={{ width: '36px', height: '36px' }}
              onClick={() => fetchEnquiries(1, false)}
              title="Refresh Enquiries"
            >
              <RefreshCw size={15} className={isLoading ? 'spin' : ''} />
            </button>
          </div>
        </div>

        {/* Table Wrapper */}
        <div
          ref={tableScrollRef}
          className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
        >
          <table className="glass-table sticky-header-table" style={{ minWidth: '1040px' }}>
            <thead>
              <tr className="sticky-col-header-row">
                <th>Code & Date</th>
                <th>Visitor Details</th>
                <th>Contact</th>
                <th>Category & Background</th>
                <th>Interested Course</th>
                <th>Source & Staff</th>
                <th>Next Follow-up</th>
                <th>Status</th>
                <th className="sticky-action-col" style={{ textAlign: 'right' }}>Actions</th>
              </tr>

              {showColumnFilters && (
                <tr className="sticky-col-filter-row">
                  <th style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      placeholder="DEQ-..."
                      value={columnFilters.enquiry_code}
                      onChange={e => handleColumnFilterChange('enquiry_code', e.target.value)}
                      className="filter-input"
                    />
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      placeholder="Filter name..."
                      value={columnFilters.name}
                      onChange={e => handleColumnFilterChange('name', e.target.value)}
                      className="filter-input"
                    />
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      placeholder="Mobile / alt..."
                      value={columnFilters.mobile}
                      onChange={e => handleColumnFilterChange('mobile', e.target.value)}
                      className="filter-input"
                    />
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <select
                      value={columnFilters.category}
                      onChange={e => handleColumnFilterChange('category', e.target.value)}
                      className="filter-input"
                    >
                      <option value="All">All Categories</option>
                      {categoryOptions.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      placeholder="Filter course..."
                      value={columnFilters.interested_course}
                      onChange={e => handleColumnFilterChange('interested_course', e.target.value)}
                      className="filter-input"
                    />
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <select
                        value={columnFilters.enquiry_source}
                        onChange={e => handleColumnFilterChange('enquiry_source', e.target.value)}
                        className="filter-input"
                      >
                        <option value="All">All Sources</option>
                        {sourceOptions.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Staff / counselor..."
                        value={columnFilters.handled_by}
                        onChange={e => handleColumnFilterChange('handled_by', e.target.value)}
                        className="filter-input"
                      />
                    </div>
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <input
                      type="text"
                      placeholder="Area / city..."
                      value={columnFilters.area_city}
                      onChange={e => handleColumnFilterChange('area_city', e.target.value)}
                      className="filter-input"
                    />
                  </th>
                  <th style={{ padding: '8px 10px' }}>
                    <select
                      value={selectedStatus}
                      onChange={e => setSelectedStatus(e.target.value)}
                      className="filter-input"
                    >
                      <option value="All">All Statuses</option>
                      <option value="New">New</option>
                      <option value="Follow_up">Follow-up</option>
                      <option value="Interested">Interested</option>
                      <option value="Admitted">Admitted</option>
                      <option value="Dropped">Dropped</option>
                    </select>
                  </th>
                  <th className="sticky-action-col" style={{ padding: '8px 10px', textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)' }}>
                    Filters active
                  </th>
                </tr>
              )}
            </thead>

            <tbody>
              {isLoading && enquiries.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '48px', textAlign: 'center' }}>
                    <div className="loading-container">
                      <span className="spinner spinner-lg" />
                      <span>Loading direct enquiries...</span>
                    </div>
                  </td>
                </tr>
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <PhoneIncoming size={36} style={{ opacity: 0.35, marginBottom: '10px' }} />
                    <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      No Direct Enquiries Found
                    </div>
                    <div style={{ fontSize: '13px', marginTop: '4px' }}>
                      {hasAnyFilter
                        ? 'Try clearing or adjusting your active filters.'
                        : 'Click "Add Direct Enquiry" or "Import Excel / CSV" to start tracking walk-in leads.'}
                    </div>
                  </td>
                </tr>
              ) : (
                enquiries.map(item => {
                  const statusStyle = getStatusStyle(item.lead_status);
                  const isAdmitted = item.lead_status === 'Admitted' || !!item.converted_student_id;

                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                      {/* Code & Date */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '12.5px', color: 'var(--primary)' }}>
                          {item.enquiry_code}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {item.enquiry_date ? String(item.enquiry_date).slice(0, 10) : '—'}
                        </div>
                      </td>

                      {/* Visitor */}
                      <td style={{ padding: '12px 14px', maxWidth: '200px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '13.5px', overflowWrap: 'anywhere' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                          <span>{item.gender || '—'}</span>
                          {item.area_city && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              • <MapPin size={10} /> {item.area_city}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Contact */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>
                          <Phone size={12} color="var(--primary)" /> {item.mobile}
                        </div>
                        {item.alternate_mobile && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Alt: {item.alternate_mobile}
                          </div>
                        )}
                      </td>

                      {/* Category & Background */}
                      <td style={{ padding: '12px 14px', maxWidth: '190px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: 'var(--primary-muted)',
                            color: 'var(--primary)',
                            display: 'inline-block',
                          }}
                        >
                          {item.category}
                        </span>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', overflowWrap: 'anywhere' }}>
                          {[item.standard_course, item.qualification_institution].filter(Boolean).join(' • ') || '—'}
                        </div>
                      </td>

                      {/* Interested Course */}
                      <td style={{ padding: '12px 14px', maxWidth: '180px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--accent-cyan)', overflowWrap: 'anywhere' }}>
                          {item.interested_course || item.interested_package?.package_name || '—'}
                        </div>
                        {item.preferred_timing && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Timing: {item.preferred_timing}
                          </div>
                        )}
                      </td>

                      {/* Source & Counselor */}
                      <td style={{ padding: '12px 14px', maxWidth: '170px' }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {item.enquiry_source}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px', overflowWrap: 'anywhere' }}>
                          {item.handled_by ? `By ${item.handled_by}` : item.referred_by ? `Ref: ${item.referred_by}` : '—'}
                        </div>
                      </td>

                      {/* Next Follow-up */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', fontSize: '12.5px' }}>
                        {item.next_follow_up_date ? (
                          <span style={{ color: 'var(--warning)', fontWeight: 600 }}>
                            {String(item.next_follow_up_date).slice(0, 10)}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '12px 14px' }}>
                        {checkPermission('students', 'edit') && !isAdmitted ? (
                          <select
                            value={item.lead_status}
                            onChange={e => handleQuickStatusChange(item, e.target.value as DirectEnquiryStatus)}
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 700,
                              padding: '4px 8px',
                              borderRadius: '9999px',
                              background: statusStyle.bg,
                              border: `1px solid ${statusStyle.border}`,
                              color: statusStyle.color,
                              cursor: 'pointer',
                              outline: 'none',
                            }}
                          >
                            <option value="New" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>New</option>
                            <option value="Follow_up" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Follow-up</option>
                            <option value="Interested" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Interested</option>
                            <option value="Admitted" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Admitted</option>
                            <option value="Dropped" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Dropped</option>
                          </select>
                        ) : (
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              background: statusStyle.bg,
                              border: `1px solid ${statusStyle.border}`,
                              color: statusStyle.color,
                              display: 'inline-block',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {statusStyle.label}
                          </span>
                        )}
                        {item.latest_whatsapp_log && (
                          <div
                            title={item.latest_whatsapp_log.error_message || item.latest_whatsapp_log.provider_message_id || 'WhatsApp Log'}
                            style={{
                              marginTop: '4px',
                              fontSize: '10.5px',
                              fontWeight: 600,
                              color:
                                item.latest_whatsapp_log.status === 'failed'
                                  ? 'var(--danger)'
                                  : item.latest_whatsapp_log.status === 'skipped'
                                  ? 'var(--text-muted)'
                                  : '#10b981',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <MessageCircle size={11} />
                            <span>
                              WA:{' '}
                              {item.latest_whatsapp_log.status === 'sent'
                                ? 'Accepted'
                                : item.latest_whatsapp_log.status}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="sticky-action-col" style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            className="icon-button"
                            style={{ width: '30px', height: '30px' }}
                            title="View Full Details"
                            onClick={() => {
                              setViewingEnquiry(item);
                              setIsViewOpen(true);
                            }}
                          >
                            <Eye size={14} />
                          </button>

                          {checkPermission('students', 'edit') && (
                            <button
                              type="button"
                              disabled={sendingWaId === item.id}
                              className="icon-button"
                              style={{
                                width: '30px',
                                height: '30px',
                                background: 'rgba(16, 185, 129, 0.12)',
                                borderColor: 'rgba(16, 185, 129, 0.35)',
                                color: 'var(--success)',
                              }}
                              title="Send / Resend Welcome WhatsApp"
                              onClick={() => handleSendWhatsApp(item)}
                            >
                              {sendingWaId === item.id ? (
                                <span className="spinner spinner-sm" />
                              ) : (
                                <MessageCircle size={14} />
                              )}
                            </button>
                          )}

                          {checkPermission('students', 'edit') && (
                            <button
                              type="button"
                              className="icon-button"
                              style={{ width: '30px', height: '30px', color: 'var(--primary)' }}
                              title="Edit Enquiry"
                              onClick={() => {
                                setEditingEnquiry(item);
                                setIsAddEditOpen(true);
                              }}
                            >
                              <Edit3 size={14} />
                            </button>
                          )}

                          {!isAdmitted && checkPermission('students', 'add') && (
                            <button
                              type="button"
                              className="icon-button"
                              style={{
                                width: '30px',
                                height: '30px',
                                background: 'var(--success-badge-bg)',
                                borderColor: 'var(--success-badge-border)',
                                color: 'var(--success)',
                              }}
                              title="Convert to Admission"
                              onClick={() => onConvertToAdmission(item)}
                            >
                              <GraduationCap size={15} />
                            </button>
                          )}

                          {checkPermission('students', 'delete') && (
                            <button
                              type="button"
                              className="icon-button"
                              style={{ width: '30px', height: '30px', color: 'var(--danger)' }}
                              title="Delete Enquiry"
                              onClick={() => handleDelete(item)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Infinite Scroll Sentinel inside scroll container */}
          {hasMore && (
            <div
              ref={loadMoreRef}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px 16px',
                color: 'var(--text-muted)',
                fontSize: '12px',
              }}
            >
              {isLoadingMore ? (
                <>
                  <span className="spinner spinner-sm" /> Loading more enquiries...
                </>
              ) : (
                <span>Scroll down for more...</span>
              )}
            </div>
          )}
        </div>

        {/* Anchored Footer */}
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
            Showing {enquiries.length} of {totalItems} enquiries
          </span>
          {!isLoading && !isLoadingMore && enquiries.length > 0 && !hasMore && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              All {totalItems} direct enquiries loaded
            </span>
          )}
        </div>
      </div>

      {/* MODALS */}
      <DirectEnquiryModal
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false);
          setEditingEnquiry(null);
        }}
        onSuccess={(msg, type) => {
          triggerToast(msg, type || 'success');
          fetchEnquiries(1, false);
          loadMeta();
        }}
        editingEnquiry={editingEnquiry}
        packages={packages}
        triggerToast={triggerToast}
      />

      <DirectEnquiryViewModal
        isOpen={isViewOpen}
        onClose={() => {
          setIsViewOpen(false);
          setViewingEnquiry(null);
        }}
        enquiry={viewingEnquiry}
        onEdit={item => {
          setEditingEnquiry(item);
          setIsAddEditOpen(true);
        }}
        onConvertToAdmission={onConvertToAdmission}
        onSendWhatsApp={checkPermission('students', 'edit') ? handleSendWhatsApp : undefined}
        isSendingWhatsApp={Boolean(viewingEnquiry && sendingWaId === viewingEnquiry.id)}
      />

      <DirectEnquiryImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={msg => {
          triggerToast(msg, 'success');
          fetchEnquiries(1, false);
          loadMeta();
        }}
        triggerToast={triggerToast}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Direct Enquiry"
        message={
          deleteTarget
            ? `Delete enquiry "${deleteTarget.name}" (${deleteTarget.enquiry_code})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Enquiry"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export default DirectEnquiriesTab;
