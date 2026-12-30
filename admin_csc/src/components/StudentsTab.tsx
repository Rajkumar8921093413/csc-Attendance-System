import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { RotateCcw, Copy, Check } from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import TableSkeleton from './TableSkeleton';
import EmptyState from './EmptyState';
import RowActionMenu, { type RowActionItem } from './RowActionMenu';
import ConfirmDialog from './ConfirmDialog';
import IssueBookModal from './pos/IssueBookModal';
import StudentEditModal from './StudentEditModal';
import type { Student, User } from '../types';
import { studentService } from '../services/studentService';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

interface StudentsTabProps {
  students: Student[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterType: string;
  setFilterType: (type: string) => void;
  currentUser: User | null;
  studentsLoading: boolean;
  hasMoreStudents?: boolean;
  loadMore?: () => void;
  onStudentClick?: (id: string) => void;
  onAddStudent: () => void;
  onRefreshStudents?: () => void;
  onLowStockChanged?: () => void;
  triggerToast?: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

type KpiFilterKey = 'all' | 'active' | 'full_paid' | 'books_pending' | 'cert_issued';

interface ColumnFilters {
  student: string;
  enrollNo: string;
  commonEntNo: string;
  mobile: string;
  pkg: string;
  fees: string;
  books: string;
  status: string;
  certificate: string;
}

const INITIAL_COL_FILTERS: ColumnFilters = {
  student: '',
  enrollNo: '',
  commonEntNo: '',
  mobile: '',
  pkg: '',
  fees: '',
  books: '',
  status: '',
  certificate: '',
};

const StudentsTab: React.FC<StudentsTabProps> = ({
  students,
  searchQuery,
  setSearchQuery,
  filterType,
  setFilterType,
  currentUser,
  studentsLoading,
  hasMoreStudents,
  loadMore,
  onStudentClick,
  onAddStudent,
  onRefreshStudents,
  onLowStockChanged,
  triggerToast,
}) => {
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  const [kpiFilter, setKpiFilter] = useState<KpiFilterKey>('all');
  const [showColumnFilters, setShowColumnFilters] = useState(false);
  const [colFilters, setColFilters] = useState<ColumnFilters>(INITIAL_COL_FILTERS);

  // Edit student modal state (loads full record cleanly on demand)
  const [editingStudent, setEditingStudent] = useState<any | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);

  // Issue books modal state
  const [issueBookStudent, setIssueBookStudent] = useState<{
    id: number | string;
    name: string;
    enrollment_no?: string;
    package_id?: number | null;
    package_name?: string;
    feeId?: number | null;
  } | null>(null);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedIdKey, setCopiedIdKey] = useState<string | null>(null);

  const handleCopyCell = (e: React.MouseEvent, key: string, text: string) => {
    e.stopPropagation();
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedIdKey(key);
      window.setTimeout(() => setCopiedIdKey(null), 1300);
    });
  };

  const notify = (msg: string, type: 'success' | 'info' | 'warning' = 'info') => {
    if (triggerToast) {
      triggerToast(msg, type);
    }
  };

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const canAdd = checkPermission('students', 'add');
  const canEdit = checkPermission('students', 'edit');
  const canDelete = checkPermission('students', 'delete');
  const canIssuePos = checkPermission('pos', 'add') || canEdit;

  const kpiStats = useMemo(() => {
    let active = 0;
    let fullPaid = 0;
    let booksPending = 0;
    let certIssued = 0;

    for (const s of students) {
      if (s.status === 'Active') active += 1;
      const isPaid = s.fee_status === 'Paid' || Boolean(s.book_summary?.is_full_fees_paid);
      if (isPaid) fullPaid += 1;
      if (Boolean(s.book_summary?.needs_book_attention)) booksPending += 1;
      if (s.certificate_status === 'Issued') certIssued += 1;
    }

    return {
      total: students.length,
      active,
      fullPaid,
      booksPending,
      certIssued,
    };
  }, [students]);

  const activeColFilterCount = useMemo(
    () => Object.values(colFilters).filter((v) => v.trim() !== '').length,
    [colFilters]
  );

  const hasAnyFilter =
    searchQuery.trim() !== '' ||
    filterType !== 'All' ||
    kpiFilter !== 'all' ||
    activeColFilterCount > 0;

  const filteredStudents = useMemo(() => {
    return students.filter((stu) => {
      const isPaid = stu.fee_status === 'Paid' || Boolean(stu.book_summary?.is_full_fees_paid);
      const bookStatus = stu.book_summary?.book_status || stu.book_status || 'Not Issued';
      const needsBookAttention = Boolean(stu.book_summary?.needs_book_attention);

      if (kpiFilter === 'active' && stu.status !== 'Active') return false;
      if (kpiFilter === 'full_paid' && !isPaid) return false;
      if (kpiFilter === 'books_pending' && !needsBookAttention) return false;
      if (kpiFilter === 'cert_issued' && stu.certificate_status !== 'Issued') return false;

      if (colFilters.student.trim()) {
        const q = colFilters.student.trim().toLowerCase();
        const hay = `${stu.name} ${stu.type} ${stu.code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (colFilters.enrollNo.trim()) {
        const q = colFilters.enrollNo.trim().toLowerCase();
        if (!(stu.enrollment_no || '').toLowerCase().includes(q)) return false;
      }

      if (colFilters.commonEntNo.trim()) {
        const q = colFilters.commonEntNo.trim().toLowerCase();
        if (!(stu.common_ent_no || '').toLowerCase().includes(q)) return false;
      }

      if (colFilters.mobile.trim()) {
        const q = colFilters.mobile.trim().toLowerCase();
        if (!(stu.mobile || '').toLowerCase().includes(q)) return false;
      }

      if (colFilters.pkg.trim()) {
        const q = colFilters.pkg.trim().toLowerCase();
        if (!(stu.package || '').toLowerCase().includes(q)) return false;
      }

      if (colFilters.fees) {
        const feeVal = stu.fee_status || (isPaid ? 'Paid' : 'Pending');
        if (feeVal !== colFilters.fees) return false;
      }

      if (colFilters.books) {
        if (colFilters.books === 'Attention') {
          if (!needsBookAttention) return false;
        } else if (bookStatus !== colFilters.books) {
          return false;
        }
      }

      if (colFilters.status && stu.status !== colFilters.status) return false;

      if (colFilters.certificate) {
        const certVal = stu.certificate_status === 'Issued' ? 'Issued' : 'Pending';
        if (certVal !== colFilters.certificate) return false;
      }

      return true;
    });
  }, [students, kpiFilter, colFilters]);

  const { isTableScrolled } = useStickyTableScroll(
    tableCardRef,
    tableScrollRef,
    !studentsLoading && filteredStudents.length > 0
  );

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMoreStudents),
    isLoading: studentsLoading,
    onLoadMore: loadMore,
    rootRef: tableScrollRef,
    rootMargin: '160px',
  });

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterType('All');
    setKpiFilter('all');
    setColFilters(INITIAL_COL_FILTERS);
  };

  const handleExportExcel = () => {
    if (filteredStudents.length === 0) {
      notify('No student records to export.', 'warning');
      return;
    }

    const rows = filteredStudents.map((stu, idx) => ({
      'S.No': idx + 1,
      'Student Code': stu.code || '',
      'Enrollment No': stu.enrollment_no || '',
      'Common Ent No': stu.common_ent_no || '',
      'Full Name': stu.name || '',
      Category: stu.type || '',
      'Institute / Company': stu.schoolCollegeCompany || '',
      'Class / Dept / Role': stu.detail || '',
      Mobile: stu.mobile || '',
      Package: stu.package || '',
      'Fee Status': stu.fee_status || '—',
      'Book Status': stu.book_summary?.book_status || stu.book_status || 'Not Issued',
      Status: stu.status || '',
      Certificate: stu.certificate_status === 'Issued' ? 'Issued' : 'Pending',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, `CSC_Students_${new Date().toISOString().slice(0, 10)}.xlsx`);
    notify(`Exported ${rows.length} student records to Excel.`, 'success');
  };

  const handleOpenEdit = async (stu: Student) => {
    try {
      setLoadingEditId(stu.id);
      const fullData = await studentService.getStudentById(stu.id);
      setEditingStudent(fullData);
    } catch (err: any) {
      notify(err?.message || 'Failed to load student details for editing.', 'warning');
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleSaveEditedStudent = async (id: string, updatedData: any) => {
    await studentService.updateStudent(id, updatedData);
    notify('Student profile updated successfully.', 'success');
    onRefreshStudents?.();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await studentService.deleteStudent(deleteTarget.id);
      notify(`${deleteTarget.name} has been deleted permanently.`, 'success');
      setDeleteTarget(null);
      onRefreshStudents?.();
      onLowStockChanged?.();
    } catch (err: any) {
      notify(err?.message || 'Failed to delete student.', 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const getFeeBadge = (stu: Student) => {
    const status = stu.fee_status || (stu.book_summary?.is_full_fees_paid ? 'Paid' : '—');
    if (status === 'Paid') {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 9px',
            borderRadius: '9999px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: 'var(--success)',
            background: 'var(--success-badge-bg)',
            border: '1px solid var(--success-badge-border)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)' }} />
          Full Paid
        </span>
      );
    }
    if (status === 'Partial') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              borderRadius: '9999px',
              fontSize: '11.5px',
              fontWeight: 700,
              color: 'var(--warning)',
              background: 'var(--warning-badge-bg)',
              border: '1px solid var(--warning-badge-border)',
              whiteSpace: 'nowrap',
            }}
          >
            Partial
          </span>
          {Number(stu.pending_amount || 0) > 0 && (
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--danger)', whiteSpace: 'nowrap' }}>
              Due: ₹{Number(stu.pending_amount).toLocaleString('en-IN')}
            </span>
          )}
        </div>
      );
    }
    if (status === 'Pending') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              borderRadius: '9999px',
              fontSize: '11.5px',
              fontWeight: 700,
              color: 'var(--danger)',
              background: 'var(--danger-badge-bg)',
              border: '1px solid var(--danger-badge-border)',
              whiteSpace: 'nowrap',
            }}
          >
            Pending
          </span>
          {Number(stu.pending_amount || 0) > 0 && (
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--danger)', whiteSpace: 'nowrap' }}>
              Due: ₹{Number(stu.pending_amount).toLocaleString('en-IN')}
            </span>
          )}
        </div>
      );
    }
    return <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>—</span>;
  };

  const getBookBadge = (stu: Student) => {
    const summary = stu.book_summary;
    const bookStatus = summary?.book_status || stu.book_status || 'Not Issued';
    const reqCount = summary?.required_count ?? 0;
    const issuedCount = summary?.issued_count ?? 0;
    const needsAttention = Boolean(summary?.needs_book_attention);

    const tooltip = summary?.required_books?.length
      ? summary.required_books
          .map(
            (b) =>
              `${b.is_issued ? '✓ Issued' : '✗ Pending'}: ${b.name}${b.issued_date ? ` (${b.issued_date})` : ''}`
          )
          .join('\n')
      : undefined;

    if (bookStatus === 'Issued') {
      return (
        <span
          title={tooltip}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            color: 'var(--success)',
            fontWeight: 700,
            fontSize: '11.5px',
            background: 'var(--success-badge-bg)',
            padding: '4px 9px',
            borderRadius: '9999px',
            border: '1px solid var(--success-badge-border)',
            whiteSpace: 'nowrap',
          }}
        >
          <App3DIcon name="books" size={13} />
          <span>{reqCount > 0 ? `All Issued (${issuedCount}/${reqCount})` : 'Issued'}</span>
        </span>
      );
    }

    if (needsAttention) {
      return (
        <span
          title={tooltip || 'Full fees paid — course books pending issuance'}
          className="book-alert-blink"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--danger)',
            fontWeight: 800,
            fontSize: '11.5px',
            background: 'var(--danger-badge-bg)',
            padding: '4px 9px',
            borderRadius: '9999px',
            border: '1px solid var(--danger)',
            whiteSpace: 'nowrap',
          }}
        >
          <span className="book-alert-dot" />
          <span>
            {reqCount > 0 && issuedCount > 0
              ? `${issuedCount}/${reqCount} Pending`
              : reqCount > 0
              ? `0/${reqCount} Pending`
              : 'Books Pending'}
          </span>
        </span>
      );
    }

    return (
      <span
        title={tooltip}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          color: bookStatus === 'Partial' ? 'var(--warning)' : 'var(--text-muted)',
          fontWeight: 600,
          fontSize: '11.5px',
          background: bookStatus === 'Partial' ? 'var(--warning-badge-bg)' : 'var(--bg-main)',
          padding: '4px 9px',
          borderRadius: '9999px',
          border: `1px solid ${bookStatus === 'Partial' ? 'var(--warning-badge-border)' : 'var(--border-glass)'}`,
          whiteSpace: 'nowrap',
        }}
      >
        {reqCount > 0 ? `${issuedCount}/${reqCount} Issued` : 'Not Issued'}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const colorMap: Record<string, { color: string; bg: string; border: string }> = {
      Active: {
        color: 'var(--success)',
        bg: 'var(--success-badge-bg)',
        border: 'var(--success-badge-border)',
      },
      Completed: {
        color: 'var(--primary)',
        bg: 'var(--primary-muted)',
        border: 'var(--primary-glow)',
      },
      Transfer: {
        color: 'var(--warning)',
        bg: 'var(--warning-badge-bg)',
        border: 'var(--warning-badge-border)',
      },
      Dropout: {
        color: 'var(--danger)',
        bg: 'var(--danger-badge-bg)',
        border: 'var(--danger-badge-border)',
      },
    };
    const palette = colorMap[status] || {
      color: 'var(--text-muted)',
      bg: 'var(--bg-main)',
      border: 'var(--border-glass)',
    };

    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          color: palette.color,
          background: palette.bg,
          border: `1px solid ${palette.border}`,
          padding: '4px 9px',
          borderRadius: '9999px',
          fontSize: '11.5px',
          fontWeight: 700,
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: palette.color }} />
        {status}
      </span>
    );
  };

  return (
    <div className="page-transition">
      {/* Compact Single-Row Page Header */}
      <div className="page-title-section" style={{ marginBottom: '14px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="conference-call" size={26} />
            </span>
            <span>Students Directory</span>
          </h1>
          <p className="page-subtitle">
            Track enrolled admissions, full-fee book alerts, batches, and certificates in one view.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="glass-btn"
            onClick={handleExportExcel}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
          >
            <App3DIcon name="download" size={15} />
            <span>Export Excel</span>
          </button>
          {onRefreshStudents && (
            <button
              type="button"
              className="glass-btn"
              onClick={onRefreshStudents}
              disabled={studentsLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
            >
              <App3DIcon name="refresh" size={15} className={studentsLoading ? 'spin-animation' : ''} />
              <span>Refresh</span>
            </button>
          )}
          {canAdd && (
            <button
              type="button"
              className="btn-primary"
              onClick={onAddStudent}
            >
              <App3DIcon name="plus" size={15} />
              <span>New Admission</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact 5-Card Horizontal KPI Strip */}
      <div className="students-kpi-strip-5">
        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter('all')}
          style={{
            borderColor: kpiFilter === 'all' ? 'var(--primary)' : undefined,
            boxShadow: kpiFilter === 'all' ? '0 0 0 1px var(--primary-glow)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--primary-muted)' }}>
            <App3DIcon name="conference-call" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Total Students
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.total}
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter((prev) => (prev === 'active' ? 'all' : 'active'))}
          style={{
            borderColor: kpiFilter === 'active' ? 'var(--success)' : undefined,
            boxShadow: kpiFilter === 'active' ? '0 0 0 1px rgba(16,185,129,0.28)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--success-badge-bg)' }}>
            <App3DIcon name="ok" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Active
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.active}
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter((prev) => (prev === 'full_paid' ? 'all' : 'full_paid'))}
          style={{
            borderColor: kpiFilter === 'full_paid' ? 'var(--primary)' : undefined,
            boxShadow: kpiFilter === 'full_paid' ? '0 0 0 1px var(--primary-glow)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--primary-muted)' }}>
            <App3DIcon name="money-bag" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Full Fees Paid
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.fullPaid}
            </div>
          </div>
        </div>

        <div
          className={`glass-panel pos-kpi-card${kpiStats.booksPending > 0 ? ' book-alert-blink' : ''}`}
          onClick={() => setKpiFilter((prev) => (prev === 'books_pending' ? 'all' : 'books_pending'))}
          style={{
            background: kpiStats.booksPending > 0 ? 'var(--danger-badge-bg)' : undefined,
            borderColor:
              kpiFilter === 'books_pending'
                ? 'var(--danger)'
                : kpiStats.booksPending > 0
                ? 'var(--danger-badge-border)'
                : undefined,
          }}
        >
          <span
            className="royal-icon-badge"
            style={{
              width: 38,
              height: 38,
              background: kpiStats.booksPending > 0 ? 'rgba(239,68,68,0.14)' : 'var(--bg-main)',
            }}
          >
            <App3DIcon name="books" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: kpiStats.booksPending > 0 ? 'var(--danger)' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              {kpiStats.booksPending > 0 && <span className="book-alert-dot" />}
              <span>Books Pending</span>
            </div>
            <div
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: kpiStats.booksPending > 0 ? 'var(--danger)' : 'var(--text-primary)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {kpiStats.booksPending}
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter((prev) => (prev === 'cert_issued' ? 'all' : 'cert_issued'))}
          style={{
            borderColor: kpiFilter === 'cert_issued' ? 'var(--primary)' : undefined,
            boxShadow: kpiFilter === 'cert_issued' ? '0 0 0 1px var(--primary-glow)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--primary-muted)' }}>
            <App3DIcon name="diploma" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Cert. Issued
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.certIssued}
            </div>
          </div>
        </div>
      </div>

      {/* Main Sticky Data Table Card */}
      <div ref={tableCardRef} className="glass-panel sticky-table-card">
        {/* Sleek Sticky Table Toolbar */}
        <div
          className="sticky-table-toolbar"
          style={{
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '240px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '380px' }}>
              <App3DIcon
                name="search"
                size={15}
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                placeholder="Search name, enrollment no, common ent no..."
                className="glass-input"
                style={{ width: '100%', paddingLeft: '34px', height: '36px', fontSize: '13px' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
              {(['All', 'School', 'College', 'Employee'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterType(cat)}
                  className={`quick-pill${filterType === cat ? ' active' : ''}`}
                >
                  {cat === 'All' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowColumnFilters((prev) => !prev)}
              className={`quick-pill${showColumnFilters || activeColFilterCount > 0 ? ' active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <App3DIcon name="filter" size={15} />
              <span>Column Filters</span>
              {activeColFilterCount > 0 && (
                <span
                  style={{
                    background: 'var(--primary)',
                    color: 'var(--btn-primary-text)',
                    borderRadius: '9999px',
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '1px 6px',
                  }}
                >
                  {activeColFilterCount}
                </span>
              )}
            </button>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="quick-pill"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--danger)' }}
              >
                <RotateCcw size={13} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Table Viewport */}
        <div
          ref={tableScrollRef}
          className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
        >
          <table className="glass-table sticky-header-table" style={{ fontSize: '13px', minWidth: '1020px' }}>
            <thead>
              <tr className="sticky-col-header-row">
                <th style={{ minWidth: '210px', width: 'max-content', whiteSpace: 'nowrap' }}>Student</th>
                <th>Enroll No</th>
                <th>Common Ent No</th>
                <th>Mobile</th>
                <th>Enrolled Package</th>
                <th>Fees</th>
                <th>Books</th>
                <th>Status</th>
                <th>Certificate</th>
                <th className="sticky-action-col" style={{ textAlign: 'center', width: '76px' }}>
                  Actions
                </th>
              </tr>

              {showColumnFilters && (
                <tr className="sticky-col-filter-row">
                  <th style={{ padding: '6px 10px' }}>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="Name / Category..."
                      value={colFilters.student}
                      onChange={(e) => setColFilters((f) => ({ ...f, student: e.target.value }))}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '11.5px' }}
                    />
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="Enroll No..."
                      value={colFilters.enrollNo}
                      onChange={(e) => setColFilters((f) => ({ ...f, enrollNo: e.target.value }))}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '11.5px' }}
                    />
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="Common Ent No..."
                      value={colFilters.commonEntNo}
                      onChange={(e) => setColFilters((f) => ({ ...f, commonEntNo: e.target.value }))}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '11.5px' }}
                    />
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="Mobile..."
                      value={colFilters.mobile}
                      onChange={(e) => setColFilters((f) => ({ ...f, mobile: e.target.value }))}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '11.5px' }}
                    />
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="Package..."
                      value={colFilters.pkg}
                      onChange={(e) => setColFilters((f) => ({ ...f, pkg: e.target.value }))}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '11.5px' }}
                    />
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <select
                      className="filter-input"
                      value={colFilters.fees}
                      onChange={(e) => setColFilters((f) => ({ ...f, fees: e.target.value }))}
                      style={{ width: '100%', padding: '5px 6px', fontSize: '11.5px' }}
                    >
                      <option value="">All</option>
                      <option value="Paid">Full Paid</option>
                      <option value="Partial">Partial</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <select
                      className="filter-input"
                      value={colFilters.books}
                      onChange={(e) => setColFilters((f) => ({ ...f, books: e.target.value }))}
                      style={{ width: '100%', padding: '5px 6px', fontSize: '11.5px' }}
                    >
                      <option value="">All</option>
                      <option value="Attention">Books Pending Alert</option>
                      <option value="Issued">All Issued</option>
                      <option value="Partial">Partial</option>
                      <option value="Not Issued">Not Issued</option>
                    </select>
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <select
                      className="filter-input"
                      value={colFilters.status}
                      onChange={(e) => setColFilters((f) => ({ ...f, status: e.target.value }))}
                      style={{ width: '100%', padding: '5px 6px', fontSize: '11.5px' }}
                    >
                      <option value="">All</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="Transfer">Transfer</option>
                      <option value="Dropout">Dropout</option>
                    </select>
                  </th>
                  <th style={{ padding: '6px 10px' }}>
                    <select
                      className="filter-input"
                      value={colFilters.certificate}
                      onChange={(e) => setColFilters((f) => ({ ...f, certificate: e.target.value }))}
                      style={{ width: '100%', padding: '5px 6px', fontSize: '11.5px' }}
                    >
                      <option value="">All</option>
                      <option value="Issued">Issued</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </th>
                  <th className="sticky-action-col" style={{ padding: '6px 8px', textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
                    —
                  </th>
                </tr>
              )}
            </thead>

            <tbody>
              {studentsLoading && students.length === 0 ? (
                <TableSkeleton rows={8} columns={10} />
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: 0, border: 'none' }}>
                    <EmptyState
                      icon="conference-call"
                      title={hasAnyFilter ? 'No Matching Students' : 'No Students Enrolled'}
                      description={
                        hasAnyFilter
                          ? 'No enrolled students match your current search or column filters.'
                          : 'Create your first student admission to track fees, course books, batches, and attendance.'
                      }
                      actionLabel={hasAnyFilter ? 'Clear All Filters' : canAdd ? 'New Admission' : undefined}
                      onAction={hasAnyFilter ? handleClearFilters : canAdd ? onAddStudent : undefined}
                    />
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu, index) => {
                  const needsBookAttention = Boolean(stu.book_summary?.needs_book_attention);
                  const menuItems: RowActionItem[] = [
                    {
                      key: 'view',
                      label: 'View Profile',
                      icon: <App3DIcon name="visible" size={17} />,
                      onClick: () => onStudentClick?.(stu.id),
                    },
                    {
                      key: 'edit',
                      label: loadingEditId === stu.id ? 'Loading...' : 'Edit Student',
                      icon: loadingEditId === stu.id ? <span className="spinner spinner-sm" /> : <App3DIcon name="edit" size={17} />,
                      variant: 'primary',
                      loading: loadingEditId === stu.id,
                      hidden: !canEdit,
                      disabled: loadingEditId === stu.id,
                      onClick: () => handleOpenEdit(stu),
                    },
                    {
                      key: 'issue-books',
                      label: needsBookAttention ? 'Issue Pending Books' : 'Manage Books',
                      icon: <App3DIcon name="books" size={17} />,
                      variant: needsBookAttention ? 'primary' : 'default',
                      hidden: !canIssuePos,
                      onClick: () =>
                        setIssueBookStudent({
                          id: stu.id,
                          name: stu.name,
                          enrollment_no: stu.enrollment_no || stu.code,
                          package_id: stu.package_id ?? null,
                          package_name: stu.package,
                          feeId: stu.latest_fee_id ?? null,
                        }),
                    },
                    {
                      key: 'delete',
                      label: 'Delete Student',
                      icon: <App3DIcon name="trash" size={17} />,
                      variant: 'danger',
                      dividerBefore: true,
                      hidden: !canDelete,
                      onClick: () => setDeleteTarget(stu),
                    },
                  ];

                  return (
                    <tr
                      key={stu.id}
                      className="activity-row-tr"
                      onClick={() => onStudentClick && onStudentClick(stu.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ padding: '12px 14px', width: 'max-content', minWidth: '210px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '10px',
                              background: 'var(--primary-muted)',
                              color: 'var(--primary)',
                              fontWeight: 800,
                              fontSize: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              border: '1px solid var(--primary-glow)',
                            }}
                            title={`#${index + 1}`}
                          >
                            {(stu.name || 'S')
                              .trim()
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((p) => p[0] || '')
                              .join('')
                              .toUpperCase() || 'S'}
                          </span>
                          <div style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3, whiteSpace: 'nowrap' }}>
                              {(stu.name || '').replace(/\s+/g, ' ').trim()}
                            </div>
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: '3px',
                                padding: '2px 7px',
                                borderRadius: '9999px',
                                fontSize: '10.5px',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                backgroundColor:
                                  stu.type === 'School'
                                    ? 'rgba(236,72,153,0.12)'
                                    : stu.type === 'College'
                                    ? 'rgba(6,182,212,0.12)'
                                    : 'rgba(16,185,129,0.12)',
                                color:
                                  stu.type === 'School'
                                    ? 'var(--secondary)'
                                    : stu.type === 'College'
                                    ? 'var(--accent-cyan)'
                                    : 'var(--success)',
                              }}
                            >
                              {stu.type}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        {stu.enrollment_no ? (
                          <button
                            type="button"
                            onClick={(e) => handleCopyCell(e, `enr-${stu.id}`, stu.enrollment_no!)}
                            title="Copy Enroll No"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontSize: '12px',
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              color: 'var(--accent-cyan)',
                              background: 'rgba(6, 182, 212, 0.1)',
                              border: '1px solid rgba(6, 182, 212, 0.25)',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span>{stu.enrollment_no}</span>
                            {copiedIdKey === `enr-${stu.id}` ? (
                              <Check size={11} style={{ color: 'var(--success)' }} />
                            ) : (
                              <Copy size={11} style={{ opacity: 0.7 }} />
                            )}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        {stu.common_ent_no ? (
                          <button
                            type="button"
                            onClick={(e) => handleCopyCell(e, `cen-${stu.id}`, stu.common_ent_no!)}
                            title="Copy Common Ent No"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontSize: '12px',
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              color: 'var(--primary)',
                              background: 'var(--primary-muted)',
                              border: '1px solid var(--primary-glow)',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span>{stu.common_ent_no}</span>
                            {copiedIdKey === `cen-${stu.id}` ? (
                              <Check size={11} style={{ color: 'var(--success)' }} />
                            ) : (
                              <Copy size={11} style={{ opacity: 0.7 }} />
                            )}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {stu.mobile || '—'}
                      </td>

                      <td style={{ padding: '12px 14px', color: 'var(--text-primary)', fontWeight: 600 }}>
                        {stu.package || '—'}
                      </td>

                      <td style={{ padding: '12px 14px' }}>{getFeeBadge(stu)}</td>

                      <td style={{ padding: '12px 14px' }}>{getBookBadge(stu)}</td>

                      <td style={{ padding: '12px 14px' }}>{getStatusBadge(stu.status)}</td>

                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: stu.certificate_status === 'Issued' ? 'var(--success)' : 'var(--text-muted)',
                            fontWeight: 700,
                            fontSize: '11.5px',
                            background:
                              stu.certificate_status === 'Issued'
                                ? 'var(--success-badge-bg)'
                                : 'var(--bg-main)',
                            padding: '4px 9px',
                            borderRadius: '9999px',
                            border: `1px solid ${
                              stu.certificate_status === 'Issued'
                                ? 'var(--success-badge-border)'
                                : 'var(--border-glass)'
                            }`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {stu.certificate_status === 'Issued' && <App3DIcon name="diploma" size={13} />}
                          <span>{stu.certificate_status === 'Issued' ? 'Issued' : 'Pending'}</span>
                        </span>
                      </td>

                      <td
                        className="sticky-action-col"
                        style={{ padding: '10px 12px', textAlign: 'center' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RowActionMenu
                          ariaLabel={`Actions for ${stu.name}`}
                          items={menuItems}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {hasMoreStudents && (
            <div ref={observerTarget} style={{ padding: '14px 16px', textAlign: 'center' }}>
              {studentsLoading ? (
                <AppLoader variant="inline" label="Loading more students..." />
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scroll for more...</span>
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
            padding: '10px 16px',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Showing {filteredStudents.length}
            {filteredStudents.length !== students.length ? ` of ${students.length} loaded` : ''} enrolled students
          </span>
          {!hasMoreStudents && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              All matching students loaded
            </span>
          )}
        </div>
      </div>

      {/* Direct Edit Modal */}
      {editingStudent && (
        <StudentEditModal
          show={Boolean(editingStudent)}
          studentData={editingStudent}
          onClose={() => setEditingStudent(null)}
          onSave={handleSaveEditedStudent}
          triggerToast={(msg, type) => notify(msg, type === 'info' ? 'info' : 'success')}
        />
      )}

      {/* Direct Book Issuance Modal */}
      <IssueBookModal
        isOpen={Boolean(issueBookStudent)}
        onClose={() => setIssueBookStudent(null)}
        student={issueBookStudent}
        feeId={issueBookStudent?.feeId}
        onIssued={() => {
          onRefreshStudents?.();
          onLowStockChanged?.();
        }}
        triggerToast={(msg, type) => notify(msg, type)}
      />

      {/* Safe Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Enrolled Student?"
        message={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.enrollment_no || deleteTarget.code})? This will remove their fees, payments, attendance, documents, and book issue history.`
            : ''
        }
        confirmLabel="Yes, Delete Student"
        variant="danger"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export default StudentsTab;
