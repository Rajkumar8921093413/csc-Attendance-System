import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowLeft,
  Phone,
  MapPin,
  Award,
  Briefcase,
  ShieldAlert,
  User,
  CheckCircle,
  ShieldCheck,
  BookOpen,
  Search,
  RotateCcw,
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import TableSkeleton from './TableSkeleton';
import EmptyState from './EmptyState';
import RowActionMenu, { type RowActionItem } from './RowActionMenu';
import ConfirmDialog from './ConfirmDialog';
import ChangePasswordModal from './ChangePasswordModal';
import type { StaffMember } from '../types';
import { staffService } from '../services/staffService';
import { groupCoursesByCategory } from '../utils/courseCategories';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

interface StaffTabProps {
  staff: StaffMember[];
  staffLoading: boolean;
  hasMoreStaff?: boolean;
  loadMore?: () => void;
  onAddStaffTrigger: () => void;
  onEditStaffTrigger: (staff: StaffMember) => void;
  onDeleteStaffTrigger?: (staff: StaffMember) => Promise<void>;
  onRefreshStaff?: () => void;
  currentUser: any;
  triggerToast?: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

type KpiFilterKey = 'all' | 'active' | 'eligible' | 'with_batches';
type ProfileTabKey = 'overview' | 'courses' | 'batches' | 'attendance';

function parseTimeToMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const match = String(raw).trim().match(/^(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function calcDailyTeachingHours(batches?: any[]): number {
  if (!Array.isArray(batches) || batches.length === 0) return 0;
  let totalMins = 0;
  for (const b of batches) {
    const st = String(b?.status || 'Active').toLowerCase();
    if (st === 'completed' || st === 'cancelled') continue;
    const start = parseTimeToMinutes(b?.start_time);
    const end = parseTimeToMinutes(b?.end_time);
    if (start !== null && end !== null && end > start) {
      totalMins += end - start;
    }
  }
  return Math.round((totalMins / 60) * 10) / 10;
}

function formatShiftRange(from?: string, to?: string): string {
  if (!from || !to) return '—';
  const fmt = (t: string) => {
    const m = String(t).match(/^(\d{2}):(\d{2})/);
    if (!m) return t;
    const h = Number(m[1]);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m[2]} ${period}`;
  };
  return `${fmt(from)} – ${fmt(to)}`;
}

const StaffTab: React.FC<StaffTabProps> = ({
  staff,
  staffLoading,
  hasMoreStaff,
  loadMore,
  onAddStaffTrigger,
  onEditStaffTrigger,
  onDeleteStaffTrigger,
  onRefreshStaff,
  currentUser,
  triggerToast,
}) => {
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [profileTab, setProfileTab] = useState<ProfileTabKey>('overview');
  const [profileCourseSearch, setProfileCourseSearch] = useState('');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);

  const [kpiFilter, setKpiFilter] = useState<KpiFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [localToast, setLocalToast] = useState<string | null>(null);

  const notify = (msg: string, type: 'success' | 'info' | 'warning' = 'info') => {
    if (triggerToast) {
      triggerToast(msg, type);
    } else {
      setLocalToast(msg);
      window.setTimeout(() => setLocalToast(null), 3500);
    }
  };

  // Keep selectedStaff synced when staff list refreshes after Edit / Delete
  React.useEffect(() => {
    if (selectedStaff) {
      const updatedMatch = staff.find((s) => s.id === selectedStaff.id);
      if (updatedMatch) {
        setSelectedStaff((prev) =>
          prev
            ? {
                ...prev,
                ...updatedMatch,
                batches: prev.batches?.length ? prev.batches : updatedMatch.batches,
                attendance: prev.attendance,
              }
            : null
        );
      }
    }
  }, [staff]);

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const canAdd = checkPermission('staff', 'add');
  const canEdit = checkPermission('staff', 'edit');
  const canDelete = checkPermission('staff', 'delete');

  const departments = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((s) => {
      if (s.department) set.add(s.department);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [staff]);

  const kpiStats = useMemo(() => {
    let active = 0;
    let eligible = 0;
    let activeBatches = 0;
    for (const s of staff) {
      if (s.status === 'Active') active += 1;
      if ((s.courses?.length || 0) > 0) eligible += 1;
      activeBatches += s.active_batches_count ?? (s.batches?.length || 0);
    }
    return {
      total: staff.length,
      active,
      eligible,
      activeBatches,
    };
  }, [staff]);

  const hasAnyFilter =
    searchQuery.trim() !== '' ||
    deptFilter !== 'All' ||
    statusFilter !== 'All' ||
    kpiFilter !== 'all';

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staff.filter((stf) => {
      const batchCount = stf.active_batches_count ?? (stf.batches?.length || 0);
      if (kpiFilter === 'active' && stf.status !== 'Active') return false;
      if (kpiFilter === 'eligible' && (stf.courses?.length || 0) === 0) return false;
      if (kpiFilter === 'with_batches' && batchCount === 0) return false;

      if (deptFilter !== 'All' && stf.department !== deptFilter) return false;
      if (statusFilter !== 'All' && stf.status !== statusFilter) return false;

      if (q) {
        const courseText = (stf.courses || []).map((c) => c.course_name || c.name || '').join(' ');
        const hay = `${stf.name} ${stf.code} ${stf.email} ${stf.mobile} ${stf.department} ${stf.designation} ${courseText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [staff, kpiFilter, deptFilter, statusFilter, searchQuery]);

  const { isTableScrolled } = useStickyTableScroll(
    tableCardRef,
    tableScrollRef,
    !staffLoading && filteredStaff.length > 0 && !selectedStaff
  );

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMoreStaff),
    isLoading: staffLoading,
    onLoadMore: loadMore,
    rootRef: tableScrollRef,
    rootMargin: '160px',
    enabled: !hasAnyFilter && !selectedStaff,
  });

  const handleViewProfile = async (stf: StaffMember, initialTab: ProfileTabKey = 'overview') => {
    setProfileTab(initialTab);
    setProfileCourseSearch('');
    setSelectedStaff({
      ...stf,
      batches: stf.batches || [],
      attendance: stf.attendance || [],
    });
    setDetailsLoading(true);
    try {
      const fullDetails = await staffService.getStaffDetails(stf.id);
      setSelectedStaff(fullDetails);
    } catch (err) {
      console.error('Failed to load staff details from database:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleOpenCredentials = async (stf: StaffMember) => {
    if (!selectedStaff || selectedStaff.id !== stf.id) {
      await handleViewProfile(stf, 'overview');
    }
    setIsChangePasswordOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (onDeleteStaffTrigger) {
        await onDeleteStaffTrigger(deleteTarget);
      } else {
        await staffService.deleteStaff(deleteTarget.id);
        notify(`${deleteTarget.name} (${deleteTarget.code}) deleted successfully.`, 'success');
        onRefreshStaff?.();
      }
      if (selectedStaff?.id === deleteTarget.id) {
        setSelectedStaff(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      notify(err?.message || 'Failed to delete staff member.', 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportExcel = () => {
    if (filteredStaff.length === 0) {
      notify('No staff records to export.', 'warning');
      return;
    }
    const rows = filteredStaff.map((s, idx) => ({
      'S.No': idx + 1,
      'Staff Code': s.code,
      Name: s.name,
      Designation: s.designation,
      Department: s.department,
      Mobile: s.mobile,
      Email: s.email,
      'Shift Timing': formatShiftRange(s.shift_time_from, s.shift_time_to),
      'Eligible Courses': (s.courses || []).map((c) => c.course_name || c.name).filter(Boolean).join(', ') || 'None',
      'Active Batches': s.active_batches_count ?? (s.batches?.length || 0),
      'Daily Teaching Hrs': calcDailyTeachingHours(s.batches),
      Status: s.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Staff');
    XLSX.writeFile(wb, `CSC_Staff_${new Date().toISOString().slice(0, 10)}.xlsx`);
    notify(`Exported ${rows.length} staff records to Excel.`, 'success');
  };

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase() || 'S';

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // ============================================================================
  // EXECUTIVE STAFF PROFILE VIEW
  // ============================================================================
  if (selectedStaff) {
    const staffCourses = selectedStaff.courses || [];
    const filteredProfileCourses = staffCourses.filter((c) => {
      const label = String(c.course_name || c.name || '');
      return !profileCourseSearch.trim()
        ? true
        : label.toLowerCase().includes(profileCourseSearch.trim().toLowerCase());
    });
    const categorizedCourses = groupCoursesByCategory(filteredProfileCourses);

    const activeBatches = (selectedStaff.batches || []).filter(
      (b: any) => !['completed', 'cancelled'].includes(String(b.status || 'active').toLowerCase())
    );
    const dailyTeachingHrs = calcDailyTeachingHours(activeBatches);

    return (
      <div className="page-transition">
        {/* Top Hero Header Card */}
        <div
          className="glass-panel"
          style={{
            padding: '20px 22px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0, flex: '1 1 300px' }}>
            <button
              type="button"
              className="glass-btn"
              onClick={() => setSelectedStaff(null)}
              title="Back to Staff List"
              style={{ flexShrink: 0 }}
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>

            <div
              style={{
                width: '62px',
                height: '62px',
                borderRadius: '18px',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontSize: '22px',
                fontWeight: 800,
                flexShrink: 0,
                boxShadow: 'var(--shadow-md)',
              }}
            >
              {getInitials(selectedStaff.name)}
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {selectedStaff.name}
                </h1>
                <span className="pos-code-pill">{selectedStaff.code}</span>
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: '9999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background:
                      selectedStaff.status === 'Active' ? 'var(--success-badge-bg)' : 'var(--danger-badge-bg)',
                    color: selectedStaff.status === 'Active' ? 'var(--success)' : 'var(--danger)',
                    border: `1px solid ${
                      selectedStaff.status === 'Active'
                        ? 'var(--success-badge-border)'
                        : 'var(--danger-badge-border)'
                    }`,
                  }}
                >
                  {selectedStaff.status}
                </span>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', fontWeight: 600 }}>
                {selectedStaff.designation} &bull; {selectedStaff.department}
                {selectedStaff.user?.role?.role_name ? ` • Role: ${selectedStaff.user.role.role_name}` : ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {canEdit && (
              <>
                <button
                  type="button"
                  className="glass-btn"
                  onClick={() => setIsChangePasswordOpen(true)}
                >
                  <App3DIcon name="key" size={15} />
                  <span>Credentials</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onEditStaffTrigger(selectedStaff)}
                >
                  <App3DIcon name="edit" size={15} />
                  <span>Edit Staff</span>
                </button>
              </>
            )}
            {canDelete && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => setDeleteTarget(selectedStaff)}
              >
                <App3DIcon name="trash" size={15} />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>

        {/* 4-Card KPI Summary */}
        <div className="student-profile-kpi-4">
          <div
            className="glass-panel pos-kpi-card"
            onClick={() => setProfileTab('courses')}
            style={{ cursor: 'pointer' }}
          >
            <span className="royal-icon-badge" style={{ width: 40, height: 40, background: 'var(--primary-muted)' }}>
              <App3DIcon name="books" size={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Eligible Courses
              </div>
              <div style={{ fontSize: '19px', fontWeight: 800, color: 'var(--primary)' }}>
                {staffCourses.length} Course{staffCourses.length === 1 ? '' : 's'}
              </div>
            </div>
          </div>

          <div
            className="glass-panel pos-kpi-card"
            onClick={() => setProfileTab('batches')}
            style={{ cursor: 'pointer' }}
          >
            <span className="royal-icon-badge" style={{ width: 40, height: 40, background: 'rgba(6,182,212,0.12)' }}>
              <App3DIcon name="calendar" size={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Active Batches &amp; Load
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {activeBatches.length} Active &bull; {dailyTeachingHrs} hrs/day
              </div>
            </div>
          </div>

          <div className="glass-panel pos-kpi-card">
            <span className="royal-icon-badge" style={{ width: 40, height: 40, background: 'var(--warning-badge-bg)' }}>
              <App3DIcon name="clock" size={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Shift Window
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                {formatShiftRange(selectedStaff.shift_time_from, selectedStaff.shift_time_to)}
              </div>
            </div>
          </div>

          <div className="glass-panel pos-kpi-card">
            <span className="royal-icon-badge" style={{ width: 40, height: 40, background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="money-bag" size={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Monthly Salary
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--success)' }}>
                {formatCurrency(selectedStaff.salary)}
              </div>
            </div>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div style={{ marginBottom: '16px' }}>
          <div className="pos-segmented-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={profileTab === 'overview'}
              className={`pos-segmented-btn${profileTab === 'overview' ? ' active' : ''}`}
              onClick={() => setProfileTab('overview')}
            >
              <User size={15} />
              <span>Overview &amp; Contact</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={profileTab === 'courses'}
              className={`pos-segmented-btn${profileTab === 'courses' ? ' active' : ''}`}
              onClick={() => setProfileTab('courses')}
            >
              <BookOpen size={15} />
              <span>Eligible Courses ({staffCourses.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={profileTab === 'batches'}
              className={`pos-segmented-btn${profileTab === 'batches' ? ' active' : ''}`}
              onClick={() => setProfileTab('batches')}
            >
              <Briefcase size={15} />
              <span>Assigned Batches ({selectedStaff.batches?.length || 0})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={profileTab === 'attendance'}
              className={`pos-segmented-btn${profileTab === 'attendance' ? ' active' : ''}`}
              onClick={() => setProfileTab('attendance')}
            >
              <CheckCircle size={15} />
              <span>Attendance Log</span>
            </button>
          </div>
        </div>

        {/* TAB 1: Overview & Contact */}
        {profileTab === 'overview' && (
          <div className="bento-grid-2">
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15.5px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={16} style={{ color: 'var(--primary)' }} /> Personal &amp; Professional Info
              </h3>
              <div className="student-kv-row">
                <span className="student-kv-label">Qualification</span>
                <span className="student-kv-val">{selectedStaff.qualification || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Experience</span>
                <span className="student-kv-val">{selectedStaff.experience || 'Not Specified'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">System Role</span>
                <span className="student-kv-val" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <ShieldCheck size={13} style={{ color: 'var(--primary)' }} />
                  {selectedStaff.user?.role?.role_name || 'No Role Assigned'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Gender</span>
                <span className="student-kv-val">{selectedStaff.gender || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Date of Birth</span>
                <span className="student-kv-val">{formatDate(selectedStaff.dob)}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Joining Date</span>
                <span className="student-kv-val">{formatDate(selectedStaff.joining_date)}</span>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15.5px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Phone size={16} style={{ color: 'var(--accent-cyan)' }} /> Contact &amp; Address
              </h3>
              <div className="student-kv-row">
                <span className="student-kv-label">Mobile Number</span>
                <span className="student-kv-val">{selectedStaff.mobile || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Email Address</span>
                <span className="student-kv-val" style={{ overflowWrap: 'anywhere' }}>{selectedStaff.email || '—'}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Emergency Contact</span>
                <span className="student-kv-val" style={{ color: 'var(--danger)' }}>
                  <ShieldAlert size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  {selectedStaff.emergency_contact || '—'}
                </span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Shift Timing</span>
                <span className="student-kv-val">{formatShiftRange(selectedStaff.shift_time_from, selectedStaff.shift_time_to)}</span>
              </div>
              <div className="student-kv-row">
                <span className="student-kv-label">Permanent Address</span>
                <span className="student-kv-val" style={{ overflowWrap: 'anywhere' }}>
                  <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: '4px', color: 'var(--primary)' }} />
                  {selectedStaff.address || '—'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Eligible Courses (Categorized) */}
        {profileTab === 'courses' && (
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <App3DIcon name="books" size={20} />
                  <span>Categorized Eligible Courses</span>
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Courses {selectedStaff.name} is certified to teach in Batch Planner Studio.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', minWidth: '210px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="Filter eligible courses..."
                    value={profileCourseSearch}
                    onChange={(e) => setProfileCourseSearch(e.target.value)}
                    style={{ paddingLeft: '30px', height: '36px', fontSize: '12.5px' }}
                  />
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onEditStaffTrigger(selectedStaff)}
                  >
                    <App3DIcon name="edit" size={14} />
                    <span>Edit Eligible Courses</span>
                  </button>
                )}
              </div>
            </div>

            {staffCourses.length === 0 ? (
              <EmptyState
                icon="books"
                title="No Courses Mapped Yet"
                description="Assign eligible courses so Batch Planner automatically recommends this trainer."
                actionLabel={canEdit ? 'Edit Eligible Courses' : undefined}
                onAction={canEdit ? () => onEditStaffTrigger(selectedStaff) : undefined}
              />
            ) : categorizedCourses.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No assigned courses match "{profileCourseSearch}".
              </div>
            ) : (
              <div className="bento-grid-2">
                {categorizedCourses.map((group) => (
                  <div
                    key={group.category}
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--primary)' }}>
                        {group.category}
                      </span>
                      <span className="pos-code-pill">{group.items.length}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                      {group.items.map((course) => (
                        <span
                          key={course.id}
                          style={{
                            padding: '5px 11px',
                            borderRadius: '9999px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            background: 'var(--bg-card)',
                            border: '1px solid var(--primary-glow)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {course.course_name || course.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Assigned Batches */}
        {profileTab === 'batches' && (
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Briefcase size={16} style={{ color: 'var(--accent-cyan)' }} /> Assigned Batches
            </h3>
            {detailsLoading ? (
              <CardGridSkeletonPlaceholder />
            ) : !selectedStaff.batches || selectedStaff.batches.length === 0 ? (
              <EmptyState
                icon="school"
                title="No Batches Assigned"
                description="This staff member has no scheduled active or completed batches yet."
              />
            ) : (
              <div className="responsive-grid-2" style={{ gap: '14px' }}>
                {selectedStaff.batches.map((batch: any) => {
                  const st = String(batch.status || 'Active');
                  const isDone = st.toLowerCase() === 'completed';
                  const studentCnt = Array.isArray(batch.students) ? batch.students.length : 0;
                  return (
                    <div
                      key={batch.id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        background: 'var(--bg-main)',
                        border: `1px solid ${isDone ? 'var(--success-badge-border)' : 'var(--border-glass)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ fontWeight: 800, fontSize: '14.5px', color: 'var(--text-primary)' }}>
                          {batch.batch_name}
                        </span>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: isDone ? 'var(--success-badge-bg)' : 'var(--primary-muted)',
                            color: isDone ? 'var(--success)' : 'var(--primary)',
                            border: `1px solid ${isDone ? 'var(--success-badge-border)' : 'var(--primary-glow)'}`,
                          }}
                        >
                          {st}
                        </span>
                      </div>
                      <div className="student-kv-row">
                        <span className="student-kv-label">Course</span>
                        <span className="student-kv-val" style={{ color: 'var(--primary)' }}>
                          {batch.course?.course_name || 'N/A'}
                        </span>
                      </div>
                      <div className="student-kv-row">
                        <span className="student-kv-label">Timing</span>
                        <span className="student-kv-val">{formatShiftRange(batch.start_time, batch.end_time)}</span>
                      </div>
                      <div className="student-kv-row">
                        <span className="student-kv-label">Students / Cap</span>
                        <span className="student-kv-val">
                          {studentCnt} / {batch.max_students || '—'}
                        </span>
                      </div>
                      {batch.room_name && (
                        <div className="student-kv-row">
                          <span className="student-kv-label">Room</span>
                          <span className="student-kv-val">{batch.room_name}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Attendance Log */}
        {profileTab === 'attendance' && (
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={16} style={{ color: 'var(--success)' }} /> Recent Attendance History
            </h3>
            {detailsLoading ? (
              <AppLoader variant="inline" label="Loading attendance history..." />
            ) : !selectedStaff.attendance || selectedStaff.attendance.length === 0 ? (
              <EmptyState
                icon="fingerprint"
                title="No Attendance Records"
                description="No biometric check-in or manual attendance logs recorded yet."
              />
            ) : (
              <div className="table-responsive-wrapper">
                <table className="glass-table" style={{ fontSize: '13px', minWidth: '580px' }}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Method</th>
                      <th style={{ textAlign: 'right' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStaff.attendance.map((log: any) => (
                      <tr key={log.id}>
                        <td>{formatDate(log.attendance_date)}</td>
                        <td>{log.check_in || '--'}</td>
                        <td>{log.check_out || '--'}</td>
                        <td>{log.method || 'Manual'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: '9999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background:
                                log.status === 'Present' ? 'var(--success-badge-bg)' : 'var(--danger-badge-bg)',
                              color: log.status === 'Present' ? 'var(--success)' : 'var(--danger)',
                            }}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <ChangePasswordModal
          show={isChangePasswordOpen}
          staff={selectedStaff}
          onClose={() => setIsChangePasswordOpen(false)}
          onSubmit={async (id, payload) => {
            try {
              await staffService.updateStaffCredentials(id, payload);
              setIsChangePasswordOpen(false);
              notify('Credentials updated successfully!', 'success');
              setSelectedStaff((prev) => (prev ? { ...prev, email: payload.email } : null));
            } catch (err: any) {
              notify(err.message || 'Failed to update credentials.', 'warning');
            }
          }}
          triggerToast={(msg, type) => notify(msg, type === 'success' ? 'success' : 'info')}
        />

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Delete Staff Member?"
          message={
            deleteTarget
              ? `Permanently delete ${deleteTarget.name} (${deleteTarget.code})? Active/upcoming batches must be reassigned or completed first.`
              : ''
          }
          confirmLabel="Yes, Delete Staff"
          variant="danger"
          isLoading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        />
      </div>
    );
  }

  // ============================================================================
  // DEFAULT ROYAL EXECUTIVE LIST / TABLE VIEW
  // ============================================================================
  return (
    <div className="page-transition">
      {/* Compact Header */}
      <div className="page-title-section" style={{ marginBottom: '14px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="manager" size={26} />
            </span>
            <span>Staff Management</span>
          </h1>
          <p className="page-subtitle">
            Manage instructors, eligible teaching courses, daily batch workload, and access credentials.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="glass-btn" onClick={handleExportExcel}>
            <App3DIcon name="download" size={15} />
            <span>Export Excel</span>
          </button>
          {onRefreshStaff && (
            <button
              type="button"
              className="glass-btn"
              onClick={onRefreshStaff}
              disabled={staffLoading}
            >
              <App3DIcon name="refresh" size={15} className={staffLoading ? 'spin-animation' : ''} />
              <span>Refresh</span>
            </button>
          )}
          {canAdd && (
            <button type="button" className="btn-primary" onClick={onAddStaffTrigger}>
              <App3DIcon name="plus" size={15} />
              <span>Add Staff</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Card Clickable KPI Strip */}
      <div className="student-profile-kpi-4" style={{ marginBottom: '16px' }}>
        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter('all')}
          style={{
            borderColor: kpiFilter === 'all' ? 'var(--primary)' : undefined,
            boxShadow: kpiFilter === 'all' ? '0 0 0 1px var(--primary-glow)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--primary-muted)' }}>
            <App3DIcon name="manager" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Total Staff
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
              Active Staff
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.active}
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter((prev) => (prev === 'eligible' ? 'all' : 'eligible'))}
          style={{
            borderColor: kpiFilter === 'eligible' ? 'var(--primary)' : undefined,
            boxShadow: kpiFilter === 'eligible' ? '0 0 0 1px var(--primary-glow)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--primary-muted)' }}>
            <App3DIcon name="books" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Eligible Trainers
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.eligible}
            </div>
          </div>
        </div>

        <div
          className="glass-panel pos-kpi-card"
          onClick={() => setKpiFilter((prev) => (prev === 'with_batches' ? 'all' : 'with_batches'))}
          style={{
            borderColor: kpiFilter === 'with_batches' ? 'var(--primary)' : undefined,
            boxShadow: kpiFilter === 'with_batches' ? '0 0 0 1px var(--primary-glow)' : undefined,
          }}
        >
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'rgba(6,182,212,0.12)' }}>
            <App3DIcon name="calendar" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Active Batches Assigned
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiStats.activeBatches}
            </div>
          </div>
        </div>
      </div>

      {/* Main Sticky Data Table Card */}
      <div ref={tableCardRef} className="glass-panel sticky-table-card">
        {/* Toolbar */}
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
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '380px' }}>
              <App3DIcon
                name="search"
                size={15}
                style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                placeholder="Search name, code, mobile, email, course..."
                className="glass-input"
                style={{ width: '100%', paddingLeft: '34px', height: '36px', fontSize: '13px' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="glass-input"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{ width: 'auto', minWidth: '170px', height: '36px', fontSize: '12.5px' }}
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              className="glass-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: 'auto', minWidth: '130px', height: '36px', fontSize: '12.5px' }}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDeptFilter('All');
                setStatusFilter('All');
                setKpiFilter('all');
              }}
              className="quick-pill"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--danger)' }}
            >
              <RotateCcw size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Scrollable Table Viewport */}
        <div ref={tableScrollRef} className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}>
          <table className="glass-table sticky-header-table" style={{ fontSize: '13px', minWidth: '1080px' }}>
            <thead>
              <tr className="sticky-col-header-row">
                <th style={{ minWidth: '210px', width: 'max-content', whiteSpace: 'nowrap' }}>Staff &amp; Code</th>
                <th>Role &amp; Dept</th>
                <th>Contact</th>
                <th>Shift Timing</th>
                <th>Eligible Courses</th>
                <th>Workload</th>
                <th>Status</th>
                <th className="sticky-action-col" style={{ textAlign: 'center', width: '76px' }}>
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {staffLoading && staff.length === 0 ? (
                <TableSkeleton rows={7} columns={8} />
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: 0, border: 'none' }}>
                    <EmptyState
                      icon="manager"
                      title={hasAnyFilter ? 'No Matching Staff' : 'No Staff Found'}
                      description={
                        hasAnyFilter
                          ? 'No staff records match your current search or filters.'
                          : 'Add instructors and map their eligible teaching courses to start planning batches.'
                      }
                      actionLabel={hasAnyFilter ? 'Clear Filters' : canAdd ? 'Add Staff' : undefined}
                      onAction={
                        hasAnyFilter
                          ? () => {
                              setSearchQuery('');
                              setDeptFilter('All');
                              setStatusFilter('All');
                              setKpiFilter('all');
                            }
                          : canAdd
                          ? onAddStaffTrigger
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                filteredStaff.map((stf) => {
                  const staffCourses = stf.courses || [];
                  const activeBatchesCount = stf.active_batches_count ?? (stf.batches?.length || 0);
                  const dailyHrs = calcDailyTeachingHours(stf.batches);

                  const menuItems: RowActionItem[] = [
                    {
                      key: 'view',
                      label: 'View Profile',
                      icon: <App3DIcon name="visible" size={17} />,
                      onClick: () => handleViewProfile(stf, 'overview'),
                    },
                    {
                      key: 'edit',
                      label: 'Edit Staff',
                      icon: <App3DIcon name="edit" size={17} />,
                      variant: 'primary',
                      hidden: !canEdit,
                      onClick: () => onEditStaffTrigger(stf),
                    },
                    {
                      key: 'credentials',
                      label: 'Change Credentials',
                      icon: <App3DIcon name="key" size={17} />,
                      hidden: !canEdit,
                      onClick: () => handleOpenCredentials(stf),
                    },
                    {
                      key: 'delete',
                      label: 'Delete Staff',
                      icon: <App3DIcon name="trash" size={17} />,
                      variant: 'danger',
                      dividerBefore: true,
                      hidden: !canDelete,
                      onClick: () => setDeleteTarget(stf),
                    },
                  ];

                  return (
                    <tr
                      key={stf.id}
                      className="activity-row-tr"
                      onClick={() => handleViewProfile(stf, 'overview')}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ padding: '12px 14px', width: 'max-content', minWidth: '210px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '10px',
                              background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)',
                              color: '#ffffff',
                              fontWeight: 800,
                              fontSize: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(stf.name)}
                          </span>
                          <div style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3, whiteSpace: 'nowrap' }}>
                              {stf.name.replace(/\s+/g, ' ').trim()}
                            </div>
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: '3px',
                                fontSize: '11px',
                                fontWeight: 700,
                                fontFamily: 'monospace',
                                color: 'var(--primary)',
                                background: 'var(--primary-muted)',
                                padding: '1px 6px',
                                borderRadius: '4px',
                              }}
                            >
                              {stf.code}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{stf.designation}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {stf.department}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                          {stf.mobile || '—'}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {stf.email || '—'}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {formatShiftRange(stf.shift_time_from, stf.shift_time_to)}
                      </td>

                      <td
                        style={{ padding: '12px 14px', maxWidth: '250px' }}
                        title={staffCourses.map((c) => c.course_name || c.name).join(', ') || 'No courses mapped'}
                      >
                        {staffCourses.length === 0 ? (
                          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>None mapped</span>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {staffCourses.slice(0, 3).map((c) => (
                              <span
                                key={c.id}
                                style={{
                                  padding: '2px 7px',
                                  borderRadius: '9999px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  background: 'var(--primary-muted)',
                                  border: '1px solid var(--primary-glow)',
                                  color: 'var(--primary)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {c.course_name || c.name}
                              </span>
                            ))}
                            {staffCourses.length > 3 && (
                              <span
                                style={{
                                  padding: '2px 7px',
                                  borderRadius: '9999px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  background: 'var(--bg-main)',
                                  border: '1px solid var(--border-glass)',
                                  color: 'var(--text-secondary)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                +{staffCourses.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: '9999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              background:
                                activeBatchesCount > 0 ? 'rgba(6,182,212,0.12)' : 'var(--bg-main)',
                              color:
                                activeBatchesCount > 0 ? 'var(--accent-cyan)' : 'var(--text-muted)',
                              border: `1px solid ${
                                activeBatchesCount > 0 ? 'rgba(6,182,212,0.28)' : 'var(--border-glass)'
                              }`,
                            }}
                          >
                            {activeBatchesCount} active
                          </span>
                          {dailyHrs > 0 && (
                            <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                              {dailyHrs}h/d
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 9px',
                            borderRadius: '9999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            background:
                              stf.status === 'Active' ? 'var(--success-badge-bg)' : 'var(--danger-badge-bg)',
                            color: stf.status === 'Active' ? 'var(--success)' : 'var(--danger)',
                            border: `1px solid ${
                              stf.status === 'Active'
                                ? 'var(--success-badge-border)'
                                : 'var(--danger-badge-border)'
                            }`,
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: stf.status === 'Active' ? 'var(--success)' : 'var(--danger)',
                            }}
                          />
                          {stf.status}
                        </span>
                      </td>

                      <td
                        className="sticky-action-col"
                        style={{ padding: '10px 12px', textAlign: 'center' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RowActionMenu ariaLabel={`Actions for ${stf.name}`} items={menuItems} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {hasMoreStaff && !hasAnyFilter && (
            <div ref={observerTarget} style={{ padding: '14px 16px', textAlign: 'center' }}>
              {staffLoading ? (
                <AppLoader variant="inline" label="Loading more staff..." />
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scroll for more staff...</span>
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
            Showing {filteredStaff.length}
            {filteredStaff.length !== staff.length ? ` of ${staff.length} loaded` : ''} staff members
          </span>
          {!hasMoreStaff && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>All staff loaded</span>
          )}
        </div>
      </div>

      <ChangePasswordModal
        show={isChangePasswordOpen}
        staff={selectedStaff}
        onClose={() => setIsChangePasswordOpen(false)}
        onSubmit={async (id, payload) => {
          try {
            await staffService.updateStaffCredentials(id, payload);
            setIsChangePasswordOpen(false);
            notify('Credentials updated successfully!', 'success');
          } catch (err: any) {
            notify(err.message || 'Failed to update credentials.', 'warning');
          }
        }}
        triggerToast={(msg, type) => notify(msg, type === 'success' ? 'success' : 'info')}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Staff Member?"
        message={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.code})? Active/upcoming batches must be reassigned or completed first.`
            : ''
        }
        confirmLabel="Yes, Delete Staff"
        variant="danger"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />

      {localToast && (
        <div className="toast" style={{ borderColor: 'var(--primary)' }}>
          <span className="toast-msg">{localToast}</span>
        </div>
      )}
    </div>
  );
};

const CardGridSkeletonPlaceholder: React.FC = () => (
  <AppLoader variant="inline" label="Loading batches..." />
);

export default StaffTab;
