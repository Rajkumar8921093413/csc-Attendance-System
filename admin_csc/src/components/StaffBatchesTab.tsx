import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  Send,
  Users,
  CheckSquare,
  Search,
  X,
  ClipboardCheck,
  Calendar,
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import EmptyState from './EmptyState';
import ConfirmDialog from './ConfirmDialog';
import {
  batchPlannerService,
  type PlannerBatch,
  type PlannerStaff,
} from '../services/batchPlannerService';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface StaffBatchesTabProps {
  currentUser: any;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

function fmtTime12(raw?: string | null): string {
  if (!raw) return '—';
  const m = String(raw).trim().match(/^(\d{2}):(\d{2})/);
  if (!m) return raw;
  const h = Number(m[1]);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${period}`;
}

function normDate(raw?: string | null): string {
  return raw ? String(raw).split('T')[0] : '—';
}

const StaffBatchesTab: React.FC<StaffBatchesTabProps> = ({ currentUser, triggerToast }) => {
  const [loading, setLoading] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  const [staffList, setStaffList] = useState<PlannerStaff[]>([]);
  const [batches, setBatches] = useState<PlannerBatch[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('all');
  const [staffSearch, setStaffSearch] = useState('');

  // Centered Checklist Modal state
  const [drawerBatchId, setDrawerBatchId] = useState<number | null>(null);
  const [drawerSearch, setDrawerSearch] = useState('');
  const [drawerFilter, setDrawerFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const [togglingKeys, setTogglingKeys] = useState<Set<string>>(() => new Set());
  const [sendingWaBatchId, setSendingWaBatchId] = useState<number | null>(null);
  const [markAllTarget, setMarkAllTarget] = useState<PlannerBatch | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEscapeKey(drawerBatchId !== null && !markAllTarget && !markingAll, () => setDrawerBatchId(null));

  const triggerToastRef = useRef(triggerToast);
  useEffect(() => {
    triggerToastRef.current = triggerToast;
  }, [triggerToast]);

  const checkPermission = (action: 'view' | 'edit') => {
    if (currentUser?.role === 'Super Admin') return true;
    const perm = currentUser?.permissions?.find((p: any) => p.module_name === 'batches');
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };
  const canEdit = checkPermission('edit');

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await batchPlannerService.bootstrap(showCompleted);
      setStaffList(data.staff || []);
      setBatches(data.batches || []);
    } catch (err: any) {
      triggerToastRef.current(err?.message || 'Failed to load trainer batches.', 'warning');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showCompleted]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredStaffPills = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return staffList.filter((s) =>
      !q
        ? true
        : `${s.name} ${s.designation || ''} ${(s.courses || []).map((c) => c.course_name).join(' ')}`
            .toLowerCase()
            .includes(q)
    );
  }, [staffList, staffSearch]);

  const visibleBatches = useMemo(() => {
    return batches.filter((b) => {
      if (selectedStaffId !== 'all' && String(b.trainer_id) !== selectedStaffId) {
        return false;
      }
      if (!showCompleted && String(b.status).toLowerCase() === 'completed') {
        return false;
      }
      return true;
    });
  }, [batches, selectedStaffId, showCompleted]);

  const kpiSummary = useMemo(() => {
    const activeBatches = visibleBatches.filter(
      (b) => String(b.status).toLowerCase() !== 'completed'
    );
    let inProgressStudents = 0;
    let readyToCloseCount = 0;
    activeBatches.forEach((b) => {
      const students = b.students || [];
      const pending = students.filter((s) => s.course_progress_status !== 'completed').length;
      inProgressStudents += pending;
      if (students.length > 0 && pending <= 1) {
        readyToCloseCount += 1;
      }
    });
    return {
      activeBatches: activeBatches.length,
      inProgressStudents,
      readyToCloseCount,
    };
  }, [visibleBatches]);

  const selectedTrainer = useMemo(
    () => (selectedStaffId === 'all' ? null : staffList.find((s) => String(s.id) === selectedStaffId) || null),
    [staffList, selectedStaffId]
  );

  const drawerBatch = useMemo(
    () => (drawerBatchId !== null ? batches.find((b) => b.id === drawerBatchId) || null : null),
    [batches, drawerBatchId]
  );

  const drawerStudents = useMemo(() => {
    if (!drawerBatch) return [];
    const q = drawerSearch.trim().toLowerCase();
    return (drawerBatch.students || []).filter((stu) => {
      const isDone = stu.course_progress_status === 'completed';
      if (drawerFilter === 'pending' && isDone) return false;
      if (drawerFilter === 'completed' && !isDone) return false;
      if (q) {
        const hay = `${stu.first_name || ''} ${stu.last_name || ''} ${stu.enrollment_no || ''} ${stu.student_code || ''} ${stu.mobile || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [drawerBatch, drawerSearch, drawerFilter]);

  const handleToggleStudent = async (batch: PlannerBatch, studentId: number, nextCompleted: boolean) => {
    if (!canEdit) {
      triggerToast('You do not have permission to update batch completion.', 'warning');
      return;
    }

    const key = `${batch.id}:${studentId}`;
    const targetStu = (batch.students || []).find((s) => Number(s.id) === studentId);
    const prevStatus = targetStu?.course_progress_status ?? 'in_progress';
    const prevCompletedAt = targetStu?.course_completed_at ?? null;
    const optimisticCompletedAt = nextCompleted ? new Date().toISOString() : null;

    setTogglingKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });

    // Immediate optimistic update without page reload
    setBatches((prev) =>
      prev.map((b) =>
        b.id !== batch.id
          ? b
          : {
              ...b,
              students: b.students.map((s) =>
                Number(s.id) === studentId
                  ? {
                      ...s,
                      course_progress_status: nextCompleted ? 'completed' : 'in_progress',
                      course_completed_at: optimisticCompletedAt,
                    }
                  : s
              ),
            }
      )
    );

    try {
      const res = await batchPlannerService.toggleCompletion({
        batch_id: batch.id,
        student_ids: [studentId],
        completed: nextCompleted,
        staff_id: batch.trainer_id,
      });

      if (res.batch_auto_closed || res.batch_status) {
        const updatedStatus = res.batch_auto_closed ? 'Completed' : (res.batch_status || batch.status);
        setBatches((prev) =>
          prev.map((b) => (b.id === batch.id ? { ...b, status: updatedStatus } : b))
        );
      }

      if (res.batch_auto_closed) {
        triggerToast('All students completed! Batch automatically closed as Completed.', 'success');
        if (!showCompleted && drawerBatchId === batch.id) {
          setDrawerBatchId(null);
        }
      } else {
        triggerToast(
          nextCompleted ? 'Marked student course as Completed.' : 'Reverted student status to In Progress.',
          nextCompleted ? 'success' : 'info'
        );
      }
    } catch (err: any) {
      // Revert only the failed student row cleanly
      setBatches((prev) =>
        prev.map((b) =>
          b.id !== batch.id
            ? b
            : {
                ...b,
                students: b.students.map((s) =>
                  Number(s.id) === studentId
                    ? {
                        ...s,
                        course_progress_status: prevStatus,
                        course_completed_at: prevCompletedAt,
                      }
                    : s
                ),
              }
        )
      );
      triggerToast(err?.message || 'Failed to update student completion.', 'warning');
    } finally {
      setTogglingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleConfirmMarkAll = async () => {
    if (!markAllTarget) return;
    const studentIds = (markAllTarget.students || []).map((s) => Number(s.id));
    if (studentIds.length === 0) {
      setMarkAllTarget(null);
      return;
    }

    setMarkingAll(true);
    try {
      const closedId = markAllTarget.id;
      const nowIso = new Date().toISOString();
      const res = await batchPlannerService.toggleCompletion({
        batch_id: closedId,
        student_ids: studentIds,
        completed: true,
        staff_id: markAllTarget.trainer_id,
      });

      setBatches((prev) =>
        prev.map((b) =>
          b.id !== closedId
            ? b
            : {
                ...b,
                status: res.batch_auto_closed ? 'Completed' : (res.batch_status || b.status),
                students: b.students.map((s) => ({
                  ...s,
                  course_progress_status: 'completed',
                  course_completed_at: s.course_completed_at || nowIso,
                })),
              }
        )
      );

      setMarkAllTarget(null);
      if (res.batch_auto_closed) {
        triggerToast('All students completed! Batch automatically closed as Completed.', 'success');
        if (!showCompleted && drawerBatchId === closedId) {
          setDrawerBatchId(null);
        }
      } else {
        triggerToast(`Marked ${studentIds.length} student(s) completed.`, 'success');
      }
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to mark all students completed.', 'warning');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleSendWhatsapp = async (batch: PlannerBatch) => {
    if (!batch.students || batch.students.length === 0) {
      triggerToast('No students enrolled in this batch yet.', 'info');
      return;
    }
    setSendingWaBatchId(batch.id);
    try {
      const res = await batchPlannerService.sendBatchWhatsapp({ batch_id: batch.id });
      const s = res.summary;
      triggerToast(
        `WhatsApp notice for ${batch.batch_name}: ${s.sent} sent, ${s.skipped} skipped${s.failed ? `, ${s.failed} failed` : ''}.`,
        s.sent > 0 ? 'success' : 'info'
      );
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to send batch WhatsApp notices.', 'warning');
    } finally {
      setSendingWaBatchId(null);
    }
  };

  if (loading) {
    return <AppLoader variant="section" label="Loading Staff Batches..." minHeight="380px" />;
  }

  return (
    <div className="page-transition">
      {/* Header */}
      <div className="page-title-section" style={{ marginBottom: '14px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="manager" size={26} />
            </span>
            <span>Staff Batches &amp; Completions</span>
          </h1>
          <p className="page-subtitle">
            Open any batch checklist to tick completed students — batches auto-close cleanly once 100% of students finish.
          </p>
        </div>

        <label
          className="glass-panel"
          style={{
            padding: '8px 14px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            fontSize: '12.5px',
            fontWeight: 600,
            color: 'var(--text-primary)',
          }}
        >
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            style={{ accentColor: 'var(--primary)', width: '15px', height: '15px', cursor: 'pointer' }}
          />
          <span>Show Completed History</span>
        </label>
      </div>

      {/* 3-Card Quick KPI Summary */}
      <div className="bento-grid-3" style={{ marginBottom: '14px', gap: '12px' }}>
        <div className="glass-panel pos-kpi-card">
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--primary-muted)' }}>
            <App3DIcon name="calendar" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Active Batches
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiSummary.activeBatches}
            </div>
          </div>
        </div>

        <div className="glass-panel pos-kpi-card">
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'rgba(6,182,212,0.12)' }}>
            <App3DIcon name="conference-call" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Students In Progress
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-cyan)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiSummary.inProgressStudents}
            </div>
          </div>
        </div>

        <div className="glass-panel pos-kpi-card">
          <span className="royal-icon-badge" style={{ width: 38, height: 38, background: 'var(--success-badge-bg)' }}>
            <App3DIcon name="ok" size={22} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Ready to Close
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
              {kpiSummary.readyToCloseCount}
            </div>
          </div>
        </div>
      </div>

      {/* Staff Selector Bar */}
      <div className="glass-panel" style={{ padding: '14px 16px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '320px' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="glass-input"
              placeholder="Filter trainers or skills..."
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
              style={{ paddingLeft: '32px', height: '36px', fontSize: '12.5px' }}
            />
          </div>

          <select
            className="glass-input"
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            style={{ width: 'auto', minWidth: '210px', height: '36px', fontSize: '12.5px' }}
          >
            <option value="all">All Trainers ({staffList.length})</option>
            {staffList.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name} ({s.designation || 'Trainer'})
              </option>
            ))}
          </select>

          {selectedTrainer && selectedTrainer.courses && selectedTrainer.courses.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)' }}>Teaches:</span>
              {selectedTrainer.courses.map((c) => (
                <span key={c.id} className="pos-code-pill">
                  {c.course_name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Clickable Trainer Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <button
            type="button"
            className={`quick-pill${selectedStaffId === 'all' ? ' active' : ''}`}
            onClick={() => setSelectedStaffId('all')}
          >
            All Trainers
          </button>
          {filteredStaffPills.map((stf) => {
            const count = batches.filter(
              (b) => Number(b.trainer_id) === Number(stf.id) && (showCompleted || String(b.status).toLowerCase() !== 'completed')
            ).length;
            return (
              <button
                key={stf.id}
                type="button"
                className={`quick-pill${selectedStaffId === String(stf.id) ? ' active' : ''}`}
                onClick={() => setSelectedStaffId((prev) => (prev === String(stf.id) ? 'all' : String(stf.id)))}
              >
                {stf.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Spacious Batch Overview List */}
      {visibleBatches.length === 0 ? (
        <div className="glass-panel">
          <EmptyState
            icon="school"
            title="No Assigned Batches"
            description="No active batches match this trainer selection. Schedule one in Batch Planner Studio."
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {visibleBatches.map((batch) => {
            const students = batch.students || [];
            const totalCount = students.length;
            const completedCount = students.filter((s) => s.course_progress_status === 'completed').length;
            const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
            const isCompletedBatch = String(batch.status).toLowerCase() === 'completed';
            const isReadyToClose = !isCompletedBatch && totalCount > 0 && completedCount === totalCount - 1;

            return (
              <div
                key={batch.id}
                className="glass-panel"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '18px',
                  flexWrap: 'wrap',
                  borderColor: isCompletedBatch
                    ? 'var(--success-badge-border)'
                    : isReadyToClose
                    ? 'var(--warning)'
                    : undefined,
                }}
              >
                {/* Left Metadata */}
                <div style={{ minWidth: 0, flex: '2 1 280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {batch.batch_name}
                    </h3>
                    <span className="pos-code-pill">{batch.course?.course_name || 'Course'}</span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: isCompletedBatch ? 'var(--success-badge-bg)' : 'var(--primary-muted)',
                        color: isCompletedBatch ? 'var(--success)' : 'var(--primary)',
                        border: `1px solid ${isCompletedBatch ? 'var(--success-badge-border)' : 'var(--primary-glow)'}`,
                      }}
                    >
                      {batch.status}
                    </span>
                    {isReadyToClose && (
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          background: 'var(--warning-badge-bg)',
                          color: 'var(--warning)',
                          border: '1px solid var(--warning-badge-border)',
                        }}
                      >
                        1 left to auto-close
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--text-secondary)',
                      marginTop: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      Trainer: <strong>{batch.trainer?.name || '—'}</strong>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} /> {fmtTime12(batch.start_time)} – {fmtTime12(batch.end_time)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} /> {normDate(batch.start_date)} &rarr; {normDate(batch.end_date)}
                    </span>
                    {batch.room_name && <span>Room: <strong>{batch.room_name}</strong></span>}
                  </div>
                </div>

                {/* Middle Progress Bar */}
                <div style={{ flex: '1 1 220px', minWidth: '190px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Users size={13} /> Completions
                    </span>
                    <span style={{ fontWeight: 800, color: pct === 100 ? 'var(--success)' : 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                      {completedCount} / {totalCount} &bull; {pct}%
                    </span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '999px', background: 'var(--border-glass)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        borderRadius: '999px',
                        background: pct === 100 ? 'var(--success)' : 'var(--primary)',
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {canEdit && (
                    <button
                      type="button"
                      className="glass-btn"
                      disabled={sendingWaBatchId === batch.id}
                      onClick={() => handleSendWhatsapp(batch)}
                    >
                      {sendingWaBatchId === batch.id ? <span className="spinner spinner-sm" /> : <Send size={14} />}
                      <span>WhatsApp</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setDrawerSearch('');
                      setDrawerFilter('all');
                      setDrawerBatchId(batch.id);
                    }}
                  >
                    <ClipboardCheck size={15} />
                    <span>Open Checklist</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Centered Portal Checklist Modal */}
      {drawerBatch &&
        createPortal(
          <div
            onClick={() => {
              if (!markingAll) setDrawerBatchId(null);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1200,
              background: 'rgba(15, 23, 42, 0.62)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              className="modern-modal-shell"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Completion checklist for ${drawerBatch.batch_name}`}
              style={{
                width: '100%',
                maxWidth: '680px',
                maxHeight: '86vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Sticky Modal Header */}
              <div
                style={{
                  padding: '18px 20px 14px',
                  borderBottom: '1px solid var(--border-glass)',
                  background: 'var(--bg-card)',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {drawerBatch.batch_name}
                      </h2>
                      <span className="pos-code-pill">{drawerBatch.course?.course_name || 'Course'}</span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background:
                            String(drawerBatch.status).toLowerCase() === 'completed'
                              ? 'var(--success-badge-bg)'
                              : 'var(--primary-muted)',
                          color:
                            String(drawerBatch.status).toLowerCase() === 'completed'
                              ? 'var(--success)'
                              : 'var(--primary)',
                        }}
                      >
                        {drawerBatch.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Trainer: <strong>{drawerBatch.trainer?.name || '—'}</strong> &bull; {fmtTime12(drawerBatch.start_time)}–{fmtTime12(drawerBatch.end_time)}
                      {drawerBatch.room_name ? ` • ${drawerBatch.room_name}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setDrawerBatchId(null)}
                    aria-label="Close checklist modal"
                  >
                    <X size={18} />
                  </button>
                </div>

                {(() => {
                  const total = drawerBatch.students?.length || 0;
                  const done = (drawerBatch.students || []).filter(
                    (s) => s.course_progress_status === 'completed'
                  ).length;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <div style={{ marginTop: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Batch Completion Progress</span>
                        <span style={{ color: pct === 100 ? 'var(--success)' : 'var(--primary)' }}>
                          {done} / {total} Students Completed ({pct}%)
                        </span>
                      </div>
                      <div style={{ height: '8px', borderRadius: '999px', background: 'var(--border-glass)', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            borderRadius: '999px',
                            background: pct === 100 ? 'var(--success)' : 'var(--primary)',
                            transition: 'width 0.25s ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Sticky Search & Filter Pills */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginTop: '12px' }}>
                  <div style={{ position: 'relative', flex: '1 1 180px' }}>
                    <Search
                      size={13}
                      style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
                    />
                    <input
                      type="text"
                      className="glass-input"
                      placeholder="Search student in this batch..."
                      value={drawerSearch}
                      onChange={(e) => setDrawerSearch(e.target.value)}
                      style={{ paddingLeft: '30px', height: '34px', fontSize: '12.5px' }}
                    />
                  </div>
                  <div style={{ display: 'inline-flex', gap: '5px' }}>
                    {(['all', 'pending', 'completed'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        className={`quick-pill${drawerFilter === f ? ' active' : ''}`}
                        onClick={() => setDrawerFilter(f)}
                        style={{ textTransform: 'capitalize', fontSize: '11.5px' }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Independently Scrollable Student Checklist Body */}
              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 20px' }}>
                {drawerStudents.length === 0 ? (
                  <EmptyState
                    icon="conference-call"
                    title="No Students Matching Filter"
                    description="Try clearing the search or filter pills above."
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                    {drawerStudents.map((stu) => {
                      const isDone = stu.course_progress_status === 'completed';
                      const fullName = `${stu.first_name || ''} ${stu.last_name || ''}`.replace(/\s+/g, ' ').trim();
                      const initials = fullName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0] || '')
                        .join('')
                        .toUpperCase() || 'S';
                      const key = `${drawerBatch.id}:${stu.id}`;
                      const busy = togglingKeys.has(key);

                      return (
                        <label
                          key={stu.id}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '12px',
                            background: 'var(--bg-main)',
                            border: `1px solid ${isDone ? 'var(--success-badge-border)' : 'var(--border-glass)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            cursor: canEdit && !busy ? 'pointer' : 'default',
                            transition: 'border-color 0.16s ease, background 0.16s ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0, flex: 1 }}>
                            <span
                              style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '10px',
                                background: isDone ? 'var(--success-badge-bg)' : 'var(--primary-muted)',
                                color: isDone ? 'var(--success)' : 'var(--primary)',
                                fontWeight: 800,
                                fontSize: '12px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {initials}
                            </span>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {fullName}
                              </div>
                              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                {stu.enrollment_no || stu.student_code || '—'}
                                {stu.mobile ? ` • ${stu.mobile}` : ''}
                                {isDone && stu.course_completed_at
                                  ? ` • Done ${new Date(stu.course_completed_at).toLocaleDateString('en-IN')}`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                            {busy ? (
                              <span className="spinner spinner-sm" />
                            ) : (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '4px 10px',
                                  borderRadius: '9999px',
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  background: isDone ? 'var(--success-badge-bg)' : 'var(--primary-muted)',
                                  color: isDone ? 'var(--success)' : 'var(--primary)',
                                  border: `1px solid ${isDone ? 'var(--success-badge-border)' : 'var(--primary-glow)'}`,
                                }}
                              >
                                {isDone && <CheckCircle2 size={12} />}
                                <span>{isDone ? 'Completed ✓' : 'In Progress'}</span>
                              </span>
                            )}
                            <input
                              type="checkbox"
                              checked={isDone}
                              disabled={!canEdit || busy}
                              onChange={(e) => handleToggleStudent(drawerBatch, Number(stu.id), e.target.checked)}
                              style={{ width: '18px', height: '18px', accentColor: 'var(--success)', cursor: canEdit ? 'pointer' : 'default' }}
                            />
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sticky Modal Footer */}
              <div
                style={{
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border-glass)',
                  background: 'var(--bg-card)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  flexWrap: 'wrap',
                  flexShrink: 0,
                }}
              >
                {canEdit && (
                  <button
                    type="button"
                    className="glass-btn"
                    disabled={sendingWaBatchId === drawerBatch.id}
                    onClick={() => handleSendWhatsapp(drawerBatch)}
                  >
                    {sendingWaBatchId === drawerBatch.id ? <span className="spinner spinner-sm" /> : <Send size={14} />}
                    <span>Send Batch WhatsApp</span>
                  </button>
                )}

                {canEdit &&
                  String(drawerBatch.status).toLowerCase() !== 'completed' &&
                  (drawerBatch.students?.length || 0) > 0 &&
                  (drawerBatch.students || []).some((s) => s.course_progress_status !== 'completed') && (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setMarkAllTarget(drawerBatch)}
                    >
                      <CheckSquare size={15} />
                      <span>Mark All Completed</span>
                    </button>
                  )}
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmDialog
        isOpen={Boolean(markAllTarget)}
        title="Mark All Students Completed?"
        message={
          markAllTarget
            ? `Mark all ${markAllTarget.students?.length || 0} student(s) in "${markAllTarget.batch_name}" as Completed for ${markAllTarget.course?.course_name || 'this course'}? The batch will automatically close as Completed.`
            : ''
        }
        confirmLabel="Yes, Complete & Close Batch"
        variant="primary"
        isLoading={markingAll}
        onConfirm={handleConfirmMarkAll}
        onCancel={() => {
          if (!markingAll) setMarkAllTarget(null);
        }}
      />
    </div>
  );
};

export default StaffBatchesTab;
