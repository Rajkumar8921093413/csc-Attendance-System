import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  Plus,
  Upload,
  Download,
  School,
  Users,
  GraduationCap,
  Edit3,
  Eye,
  Trash2,
  Phone,
  CheckCircle,
  Clock,
  UserCheck,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal
} from 'lucide-react';
import type { StudentLead, LeadStats, User } from '../types';
import { studentLeadService } from '../services/studentLeadService';
import StudentLeadModal from './StudentLeadModal';
import StudentLeadImportModal from './StudentLeadImportModal';
import StudentLeadViewModal from './StudentLeadViewModal';
import ConfirmDialog from './ConfirmDialog';
import { STUDENT_LEAD_STANDARD_LABELS } from '../constants/studentLeadClasses';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

interface StudentLeadsTabProps {
  currentUser: User | null;
  onConvertToAdmission: (lead: StudentLead) => void;
  showToast?: (message: string, type?: 'success' | 'info') => void;
}

const StudentLeadsTab: React.FC<StudentLeadsTabProps> = ({
  currentUser: _currentUser,
  onConvertToAdmission,
  showToast,
}) => {
  const [leads, setLeads] = useState<StudentLead[]>([]);
  const [stats, setStats] = useState<LeadStats>({
    total: 0,
    new: 0,
    follow_up: 0,
    interested: 0,
    admitted: 0,
    dropped: 0,
    schools_count: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedStandard, setSelectedStandard] = useState<string>('All');
  const [showColumnFilters, setShowColumnFilters] = useState<boolean>(true);
  const [columnFilters, setColumnFilters] = useState({
    admit_card_number: '',
    student_query: '',
    gender: 'All',
    school_query: '',
    parent_query: '',
    contact_query: '',
    siblings_filter: 'All',
  });
  const abortControllerRef = useRef<AbortController | null>(null);

  // Dropdown options for modals & filter
  const [schoolsList, setSchoolsList] = useState<string[]>([]);
  const [standardsList, setStandardsList] = useState<string[]>([]);

  // Modals
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<StudentLead | null>(null);
  const [viewingLead, setViewingLead] = useState<StudentLead | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const hasSavedInModalRef = useRef(false);
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(tableCardRef, tableScrollRef);

  const handleColumnFilterChange = (key: keyof typeof columnFilters, value: string) => {
    setColumnFilters(prev => ({ ...prev, [key]: value }));
  };

  const nonStatusFilterCount = [
    Boolean(search.trim()),
    selectedStandard !== 'All',
    Boolean(columnFilters.admit_card_number.trim()),
    Boolean(columnFilters.student_query.trim()),
    columnFilters.gender !== 'All',
    Boolean(columnFilters.school_query.trim()),
    Boolean(columnFilters.parent_query.trim()),
    Boolean(columnFilters.contact_query.trim()),
    columnFilters.siblings_filter !== 'All',
  ].filter(Boolean).length;

  const activeFilterCount = nonStatusFilterCount + (selectedStatus !== 'All' ? 1 : 0);
  const hasNonStatusFilters = nonStatusFilterCount > 0;
  const hasActiveFilters = activeFilterCount > 0;

  const clearAllFilters = () => {
    setSearch('');
    setSelectedStatus('All');
    setSelectedStandard('All');
    setColumnFilters({
      admit_card_number: '',
      student_query: '',
      gender: 'All',
      school_query: '',
      parent_query: '',
      contact_query: '',
      siblings_filter: 'All',
    });
  };

  const fetchSchoolsAndStandards = useCallback(async () => {
    try {
      const data = await studentLeadService.getSchoolsAndStandards();
      setSchoolsList(data.schools);
      const mergedStandards = Array.from(
        new Set([...STUDENT_LEAD_STANDARD_LABELS, ...(data.standards || [])])
      );
      setStandardsList(mergedStandards);
    } catch (e) {
      console.error('Error fetching schools list', e);
      setStandardsList(STUDENT_LEAD_STANDARD_LABELS);
    }
  }, []);

  const fetchLeads = useCallback(async (targetPage = 1, isAppend = false) => {
    if (!isAppend && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    if (!isAppend) {
      abortControllerRef.current = controller;
    }

    try {
      if (isAppend) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      const res = await studentLeadService.getLeads({
        page: targetPage,
        per_page: 20,
        search,
        standard: selectedStandard,
        lead_status: selectedStatus,
        gender: columnFilters.gender,
        admit_card_number: columnFilters.admit_card_number,
        student_query: columnFilters.student_query,
        school_query: columnFilters.school_query,
        parent_query: columnFilters.parent_query,
        contact_query: columnFilters.contact_query,
        siblings_filter: columnFilters.siblings_filter,
      }, controller.signal);

      const incoming = res.leads.data || [];
      setLeads(prev => {
        if (!isAppend) return incoming;
        const existingIds = new Set(prev.map(l => l.id));
        return [...prev, ...incoming.filter(l => !existingIds.has(l.id))];
      });
      setStats(res.stats);
      setPage(res.leads.current_page || targetPage);
      setLastPage(res.leads.last_page || 1);
      setTotalLeads(res.leads.total || 0);
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.error('Failed to fetch leads', e);
      if (showToast) showToast(e?.message || 'Failed to fetch student leads', 'info');
    } finally {
      if (isAppend) {
        setIsLoadingMore(false);
      } else if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [search, selectedStandard, selectedStatus, columnFilters, showToast]);

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: page < lastPage,
    isLoading: isLoading || isLoadingMore,
    onLoadMore: () => fetchLeads(page + 1, true),
    rootRef: tableScrollRef,
    rootMargin: '160px',
  });

  useEffect(() => {
    fetchSchoolsAndStandards();
  }, [fetchSchoolsAndStandards]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads(1, false);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, selectedStandard, selectedStatus, columnFilters]);

  const handleSaveLead = async (data: any): Promise<StudentLead> => {
    if (editingLead) {
      const updated = await studentLeadService.updateLead(editingLead.id, data);
      setLeads(prev => prev.map(item => (item.id === updated.id ? updated : item)));
      if (showToast) showToast('Student lead updated successfully');
      fetchLeads(1, false);
      fetchSchoolsAndStandards();
      return updated;
    }

    const created = await studentLeadService.createLead(data);
    hasSavedInModalRef.current = true;

    // Only apply instant optimistic prepend & KPI increment when no conflicting filters hide the new record;
    // closing the modal still triggers a full filtered refresh via hasSavedInModalRef.
    const matchesStatusFilter =
      selectedStatus === 'All' || selectedStatus === (created.lead_status || 'New');

    if (!hasNonStatusFilters && matchesStatusFilter) {
      setLeads(prev => [created, ...prev.filter(item => item.id !== created.id)]);
      setTotalLeads(prev => prev + 1);
    }

    if (!hasNonStatusFilters) {
      setStats(prev => {
        const statusKey = (created.lead_status || 'New').toLowerCase() as keyof LeadStats;
        const nextStats: LeadStats = {
          ...prev,
          total: prev.total + 1,
        };
        if (statusKey in nextStats && statusKey !== 'total' && statusKey !== 'schools_count') {
          nextStats[statusKey] = (nextStats[statusKey] as number) + 1;
        }
        return nextStats;
      });
    }

    if (created.school_name) {
      setSchoolsList(prev =>
        prev.includes(created.school_name!) ? prev : [...prev, created.school_name!].sort()
      );
    }
    if (created.standard) {
      setStandardsList(prev =>
        prev.includes(created.standard!) ? prev : [...prev, created.standard!].sort()
      );
    }

    if (showToast) {
      showToast(
        created.admit_card_number
          ? `Saved ${created.name} • Admit Card: ${created.admit_card_number}`
          : `Saved ${created.name}`
      );
    }

    return created;
  };

  const handleDeleteLead = (id: number) => {
    setConfirmDeleteId(id);
  };

  const executeDeleteLead = async () => {
    if (confirmDeleteId === null) return;
    setIsDeleting(true);
    try {
      await studentLeadService.deleteLead(confirmDeleteId);
      if (showToast) showToast('Student lead deleted successfully');
      setConfirmDeleteId(null);
      fetchLeads(1, false);
      fetchSchoolsAndStandards();
    } catch (e: any) {
      if (showToast) showToast(e?.message || 'Failed to delete lead', 'info');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportLeads = async () => {
    try {
      setIsExporting(true);
      const count = await studentLeadService.exportLeads({
        search,
        standard: selectedStandard,
        lead_status: selectedStatus,
        gender: columnFilters.gender,
        admit_card_number: columnFilters.admit_card_number,
        student_query: columnFilters.student_query,
        school_query: columnFilters.school_query,
        parent_query: columnFilters.parent_query,
        contact_query: columnFilters.contact_query,
        siblings_filter: columnFilters.siblings_filter,
      });
      if (showToast) showToast(`Successfully exported ${count} leads to Excel/CSV`);
    } catch (e: any) {
      console.error('Failed to export leads', e);
      if (showToast) showToast(e?.message || 'Failed to export leads', 'info');
    } finally {
      setIsExporting(false);
    }
  };

  const openCreateModal = () => {
    setEditingLead(null);
    setIsLeadModalOpen(true);
  };

  const openEditModal = (lead: StudentLead) => {
    setEditingLead(lead);
    setIsLeadModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'New':
        return <span className="status-pill status-new">New</span>;
      case 'Follow_up':
        return <span className="status-pill status-late">Follow-up</span>;
      case 'Interested':
        return (
          <span
            className="status-pill"
            style={{
              backgroundColor: 'rgba(168, 85, 247, 0.14)',
              color: '#a855f7',
              border: '1px solid rgba(168, 85, 247, 0.28)',
            }}
          >
            Interested
          </span>
        );
      case 'Admitted':
        return <span className="status-pill status-present">Admitted</span>;
      case 'Dropped':
        return <span className="status-pill status-absent">Dropped</span>;
      default:
        return <span className="status-pill">{status}</span>;
    }
  };

  const kpiCards = [
    {
      label: 'Total Leads',
      value: stats.total,
      statusKey: 'All',
      icon: Users,
      accent: 'var(--primary)',
      bg: 'var(--primary-muted)',
    },
    {
      label: 'New',
      value: stats.new,
      statusKey: 'New',
      icon: Clock,
      accent: 'var(--info)',
      bg: 'var(--info-muted)',
    },
    {
      label: 'Follow-up',
      value: stats.follow_up,
      statusKey: 'Follow_up',
      icon: Phone,
      accent: 'var(--warning)',
      bg: 'var(--warning-muted)',
    },
    {
      label: 'Interested',
      value: stats.interested,
      statusKey: 'Interested',
      icon: UserCheck,
      accent: '#a855f7',
      bg: 'rgba(168, 85, 247, 0.14)',
    },
    {
      label: 'Admitted',
      value: stats.admitted,
      statusKey: 'Admitted',
      icon: GraduationCap,
      accent: 'var(--success)',
      bg: 'var(--success-muted)',
    },
    {
      label: 'Schools',
      value: stats.schools_count,
      statusKey: null,
      icon: School,
      accent: 'var(--accent-cyan)',
      bg: 'var(--accent-cyan-muted)',
    },
  ];

  const compactInputStyle: React.CSSProperties = {
    height: '32px',
    padding: '4px 9px',
    fontSize: '12px',
    borderRadius: '7px',
  };

  return (
    <div className="page-transition">
      {/* CLEAN SAAS PAGE HEADER */}
      <div className="page-title-section" style={{ marginBottom: '20px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--primary-muted)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <School size={20} />
            </span>
            School Leads & Inquiries
          </h1>
          <p className="page-subtitle">
            Pre-admission school student database with class-wise admit card generation.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportLeads}
            disabled={isExporting}
          >
            {isExporting ? <span className="spinner spinner-sm" /> : <Download size={15} />}
            {isExporting ? 'Exporting...' : 'Export Excel'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setIsImportModalOpen(true)}
          >
            <Upload size={15} /> Import CSV
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={openCreateModal}
          >
            <Plus size={16} /> Add Lead
          </button>
        </div>
      </div>

      {/* COMPACT CLICKABLE KPI STRIP (Hidden cleanly while add/edit modal is open) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px',
          marginBottom: '18px',
          visibility: isLeadModalOpen ? 'hidden' : 'visible',
        }}
      >
        {kpiCards.map(card => {
          const Icon = card.icon;
          const isSelected = card.statusKey !== null && selectedStatus === card.statusKey;
          return (
            <div
              key={card.label}
              className="glass-panel"
              onClick={() => {
                if (card.statusKey !== null) {
                  setSelectedStatus(card.statusKey);
                }
              }}
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: card.statusKey !== null ? 'pointer' : 'default',
                borderColor: isSelected ? card.accent : 'var(--border-glass)',
                boxShadow: isSelected ? `0 0 0 1px ${card.accent}` : undefined,
              }}
              title={card.statusKey !== null ? `Filter by ${card.label}` : undefined}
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
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{card.label}</span>
                  {card.statusKey === 'All' && hasNonStatusFilters && (
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: '9999px',
                        background: 'var(--primary-muted)',
                        color: 'var(--primary)',
                        letterSpacing: '0.2px',
                      }}
                    >
                      Filtered
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* UNIFIED DATA TABLE CARD (Hidden cleanly while add/edit modal is open) */}
      <div
        ref={tableCardRef}
        className="glass-panel sticky-table-card"
        style={{
          visibility: isLeadModalOpen ? 'hidden' : 'visible',
        }}
      >
        {/* Sleek Single-Row Toolbar */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '240px', maxWidth: '500px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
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
                placeholder="Quick search across all columns..."
                className="glass-input"
                style={{ paddingLeft: '34px', height: '36px', fontSize: '13px' }}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className="glass-input"
              style={{ width: '120px', height: '36px', fontSize: '12.5px', padding: '4px 10px' }}
              value={columnFilters.gender}
              onChange={e => handleColumnFilterChange('gender', e.target.value)}
              title="Filter by Gender"
            >
              <option value="All">All Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setShowColumnFilters(v => !v)}
              className="btn-secondary"
              style={{
                height: '36px',
                padding: '0 12px',
                fontSize: '12.5px',
                borderColor: showColumnFilters || activeFilterCount > 0 ? 'var(--primary)' : 'var(--border-glass)',
                color: showColumnFilters || activeFilterCount > 0 ? 'var(--primary)' : 'var(--text-secondary)',
                background: showColumnFilters ? 'var(--primary-muted)' : 'var(--bg-card)',
              }}
              title="Toggle per-column filters"
            >
              <SlidersHorizontal size={14} />
              <span>Column Filters</span>
              {activeFilterCount > 0 && (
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
                  {activeFilterCount}
                </span>
              )}
            </button>

            {hasActiveFilters && (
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
                title="Clear all filters"
              >
                <RotateCcw size={13} /> Clear
              </button>
            )}

            <button
              type="button"
              className="icon-button"
              style={{ width: '36px', height: '36px' }}
              onClick={() => fetchLeads(1, false)}
              title="Refresh Data"
            >
              <RefreshCw size={15} className={isLoading ? 'spin' : ''} />
            </button>
          </div>
        </div>

        {/* Clean Frozen-Header Scroll Area */}
        <div
          ref={tableScrollRef}
          className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
        >
          <table className="glass-table sticky-header-table">
            <thead>
              <tr className="sticky-col-header-row">
                <th>Admit Card</th>
                <th>Student</th>
                <th>School & Sec</th>
                <th>Class / Standard</th>
                <th>Parent / Guardian</th>
                <th>Contact & IG</th>
                <th>Siblings</th>
                <th>Status</th>
                <th className="sticky-action-col" style={{ textAlign: 'right' }}>Actions</th>
              </tr>

              {/* Clean Single-Line Per-Column Filter Row */}
              {showColumnFilters && (
                <tr className="sticky-col-filter-row">
                  <th style={{ padding: '7px 10px', minWidth: '105px' }}>
                    <input
                      type="text"
                      placeholder="XE0001..."
                      className="filter-input"
                      style={compactInputStyle}
                      value={columnFilters.admit_card_number}
                      onChange={e => handleColumnFilterChange('admit_card_number', e.target.value)}
                    />
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '140px' }}>
                    <input
                      type="text"
                      placeholder="Name / DOB..."
                      className="filter-input"
                      style={compactInputStyle}
                      value={columnFilters.student_query}
                      onChange={e => handleColumnFilterChange('student_query', e.target.value)}
                    />
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '150px' }}>
                    <input
                      type="text"
                      placeholder="School / Sec..."
                      className="filter-input"
                      style={compactInputStyle}
                      value={columnFilters.school_query}
                      onChange={e => handleColumnFilterChange('school_query', e.target.value)}
                    />
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '165px' }}>
                    <select
                      className="filter-input"
                      style={compactInputStyle}
                      value={selectedStandard}
                      onChange={e => setSelectedStandard(e.target.value)}
                    >
                      <option value="All">All Classes</option>
                      {standardsList.map((std, i) => (
                        <option key={i} value={std}>
                          {std}
                        </option>
                      ))}
                    </select>
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '145px' }}>
                    <input
                      type="text"
                      placeholder="Parent / Phone..."
                      className="filter-input"
                      style={compactInputStyle}
                      value={columnFilters.parent_query}
                      onChange={e => handleColumnFilterChange('parent_query', e.target.value)}
                    />
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '145px' }}>
                    <input
                      type="text"
                      placeholder="Mobile / IG..."
                      className="filter-input"
                      style={compactInputStyle}
                      value={columnFilters.contact_query}
                      onChange={e => handleColumnFilterChange('contact_query', e.target.value)}
                    />
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '115px' }}>
                    <select
                      className="filter-input"
                      style={compactInputStyle}
                      value={columnFilters.siblings_filter}
                      onChange={e => handleColumnFilterChange('siblings_filter', e.target.value)}
                    >
                      <option value="All">All</option>
                      <option value="has">Has Siblings</option>
                      <option value="none">No Siblings</option>
                    </select>
                  </th>
                  <th style={{ padding: '7px 10px', minWidth: '115px' }}>
                    <select
                      className="filter-input"
                      style={compactInputStyle}
                      value={selectedStatus}
                      onChange={e => setSelectedStatus(e.target.value)}
                    >
                      <option value="All">All Status</option>
                      <option value="New">New</option>
                      <option value="Follow_up">Follow-up</option>
                      <option value="Interested">Interested</option>
                      <option value="Admitted">Admitted</option>
                      <option value="Dropped">Dropped</option>
                    </select>
                  </th>
                  <th className="sticky-action-col" style={{ padding: '7px 10px', textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>
                    {totalLeads} found
                  </th>
                </tr>
              )}
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} style={{ padding: '56px 20px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                      <div className="loader" style={{ width: '36px', height: '36px', borderWidth: '3px' }}></div>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                        Loading prospective student leads...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '56px 20px', textAlign: 'center' }}>
                    <School size={42} style={{ color: 'var(--text-muted)', opacity: 0.35, marginBottom: '12px' }} />
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                      No School Leads Found
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto 18px', fontSize: '13px' }}>
                      {hasActiveFilters
                        ? 'No student leads match your current filter criteria.'
                        : 'Start adding prospective students from schools or upload your school CSV.'}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {hasActiveFilters && (
                        <button type="button" className="btn-secondary" onClick={clearAllFilters}>
                          <RotateCcw size={14} /> Clear Filters
                        </button>
                      )}
                      <button type="button" className="btn-secondary" onClick={() => setIsImportModalOpen(true)}>
                        <Upload size={14} /> Import CSV
                      </button>
                      <button type="button" className="btn-primary" onClick={openCreateModal}>
                        <Plus size={15} /> Add Lead
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                leads.map(lead => {
                  const isAdmitted = lead.lead_status === 'Admitted';
                  const siblingCount = lead.siblings?.length || 0;

                  return (
                    <tr
                      key={lead.id}
                      style={{
                        backgroundColor: isAdmitted ? 'var(--success-muted)' : undefined,
                      }}
                    >
                      {/* 1. Admit Card */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        {lead.admit_card_number ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 700,
                              letterSpacing: '0.4px',
                              backgroundColor: 'var(--info-badge-bg)',
                              color: 'var(--info)',
                              border: '1px solid var(--info-badge-border)',
                            }}
                          >
                            {lead.admit_card_number}
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      {/* 2. Student Info */}
                      <td style={{ padding: '12px 14px' }}>
                        <div
                          onClick={() => setViewingLead(lead)}
                          style={{
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            fontSize: '13.5px',
                            cursor: 'pointer',
                            display: 'inline-block',
                          }}
                          title="Click to view full student details"
                        >
                          {lead.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                          <span>{lead.gender}</span>
                          {lead.dob && (
                            <>
                              <span>•</span>
                              <span>{lead.dob.split('T')[0]}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* 3. School & Section */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '13px' }}>
                          {lead.school_name || '—'}
                        </div>
                        {lead.section && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Sec {lead.section}
                          </div>
                        )}
                      </td>

                      {/* 4. Class / Standard */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        {lead.standard ? (
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--primary)' }}>
                            {lead.standard}
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      {/* 5. Parent / Guardian */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 500 }}>
                          {lead.father_guardian_name || '—'}
                        </div>
                        {lead.father_guardian_mobile && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {lead.father_guardian_mobile}
                          </div>
                        )}
                      </td>

                      {/* 6. Contact & Social */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontSize: '12.5px', color: 'var(--text-primary)' }}>
                          {lead.student_mobile_number || '—'}
                        </div>
                        {lead.instagram_id && (
                          <div style={{ fontSize: '11.5px', color: 'var(--secondary)', marginTop: '2px' }}>
                            {lead.instagram_id}
                          </div>
                        )}
                      </td>

                      {/* 7. Siblings */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        {siblingCount > 0 ? (
                          <span
                            title={lead.siblings?.map(s => `${s.sibling_name} (${s.sex}, ${s.age ? `${s.age}y` : ''}) - ${s.education_details || ''}`).join('\n')}
                            className="status-pill status-info"
                            style={{ cursor: 'help', textTransform: 'none' }}
                          >
                            <Users size={11} /> {siblingCount}
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      {/* 8. Lead Status */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        {getStatusBadge(lead.lead_status)}
                      </td>

                      {/* 9. Action Buttons */}
                      <td className="sticky-action-col" style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          {!isAdmitted ? (
                            <button
                              type="button"
                              onClick={() => onConvertToAdmission(lead)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '5px 10px',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                background: 'var(--success-badge-bg)',
                                color: 'var(--success)',
                                border: '1px solid var(--success-badge-border)',
                                borderRadius: '7px',
                                cursor: 'pointer',
                              }}
                              title="Convert this lead into a regular student admission"
                            >
                              <GraduationCap size={14} /> Admit
                            </button>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                color: 'var(--success)',
                                padding: '4px 8px',
                              }}
                              title="Already converted to enrolled student"
                            >
                              <CheckCircle size={13} /> Done
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setViewingLead(lead)}
                            className="icon-button"
                            style={{ width: '30px', height: '30px', borderRadius: '7px' }}
                            title="View Details"
                          >
                            <Eye size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            className="icon-button"
                            style={{ width: '30px', height: '30px', borderRadius: '7px' }}
                            title="Edit Lead"
                          >
                            <Edit3 size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead.id)}
                            className="icon-button"
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '7px',
                              color: 'var(--danger)',
                              borderColor: 'var(--danger-badge-border)',
                              background: 'var(--danger-badge-bg)',
                            }}
                            title="Delete Lead"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {page < lastPage && (
            <div
              ref={observerTarget}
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
                  <span className="spinner spinner-sm" />
                  <span>Loading more leads...</span>
                </>
              ) : (
                <span>Scroll down for more...</span>
              )}
            </div>
          )}
        </div>

        {/* Clean Anchored Footer */}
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
            Showing {leads.length} of {totalLeads} leads
          </span>

          {page < lastPage && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {isLoadingMore ? 'Loading more leads...' : 'More leads available on scroll'}
            </span>
          )}
        </div>
      </div>

      {/* CREATE / EDIT MODAL */}
      <StudentLeadModal
        isOpen={isLeadModalOpen}
        onClose={() => {
          setIsLeadModalOpen(false);
          if (hasSavedInModalRef.current) {
            hasSavedInModalRef.current = false;
            fetchLeads(1, false);
            fetchSchoolsAndStandards();
          }
        }}
        lead={editingLead}
        onSave={handleSaveLead}
        existingSchools={schoolsList}
        existingStandards={standardsList}
      />

      {/* BULK IMPORT MODAL */}
      <StudentLeadImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={() => {
          if (showToast) showToast('School database imported successfully!');
          fetchLeads(1);
          fetchSchoolsAndStandards();
        }}
      />

      {/* VIEW LEAD DETAILS MODAL */}
      <StudentLeadViewModal
        isOpen={!!viewingLead}
        onClose={() => setViewingLead(null)}
        lead={viewingLead}
        onEdit={openEditModal}
        onConvertToAdmission={onConvertToAdmission}
      />

      <ConfirmDialog
        isOpen={confirmDeleteId !== null}
        title="Delete Student Lead"
        message="Are you sure you want to delete this student lead? This action cannot be undone."
        confirmLabel="Delete Lead"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={executeDeleteLead}
        onCancel={() => { if (!isDeleting) setConfirmDeleteId(null); }}
      />
    </div>
  );
};

export default StudentLeadsTab;
