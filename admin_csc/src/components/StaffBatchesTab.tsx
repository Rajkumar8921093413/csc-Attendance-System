import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Send, Users, CheckSquare } from 'lucide-react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import EmptyState from './EmptyState';
import ConfirmDialog from './ConfirmDialog';
import {
  batchPlannerService,
  type PlannerBatch,
  type PlannerStaff,
} from '../services/batchPlannerService';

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

  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [sendingWaBatchId, setSendingWaBatchId] = useState<number | null>(null);
  const [markAllTarget, setMarkAllTarget] = useState<PlannerBatch | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const checkPermission = (action: 'view' | 'edit') => {
    if (currentUser?.role === 'Super Admin') return true;
    const perm = currentUser?.permissions?.find((p: any) => p.module_name === 'batches');
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };
  const canEdit = checkPermission('edit');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await batchPlannerService.bootstrap(showCompleted);
      setStaffList(data.staff || []);
      setBatches(data.batches || []);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load trainer batches.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [showCompleted, triggerToast]);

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

  const selectedTrainer = useMemo(
    () => (selectedStaffId === 'all' ? null : staffList.find((s) => String(s.id) === selectedStaffId) || null),
    [staffList, selectedStaffId]
  );

  const handleToggleStudent = async (batch: PlannerBatch, studentId: number, nextCompleted: boolean) => {
    if (!canEdit) {
      triggerToast('You do not have permission to update batch completion.', 'warning');
      return;
    }

    const key = `${batch.id}:${studentId}`;
    setTogglingKey(key);
    try {
      const res = await batchPlannerService.toggleCompletion({
        batch_id: batch.id,
        student_ids: [studentId],
        completed: nextCompleted,
        staff_id: batch.trainer_id,
      });

      if (res.batch_auto_closed) {
        triggerToast('All students completed! Batch automatically closed as Completed.', 'success');
      } else {
        triggerToast(
          nextCompleted ? 'Marked student course as Completed.' : 'Reverted student status to In Progress.',
          nextCompleted ? 'success' : 'info'
        );
      }

      await loadData();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to update student completion.', 'warning');
    } finally {
      setTogglingKey(null);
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
      const res = await batchPlannerService.toggleCompletion({
        batch_id: markAllTarget.id,
        student_ids: studentIds,
        completed: true,
        staff_id: markAllTarget.trainer_id,
      });
      setMarkAllTarget(null);
      if (res.batch_auto_closed) {
        triggerToast('All students completed! Batch automatically closed as Completed.', 'success');
      } else {
        triggerToast(`Marked ${studentIds.length} student(s) completed.`, 'success');
      }
      await loadData();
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
            Tick completed students per batch — batches automatically close as Completed once 100% of enrolled students finish.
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

      {/* Staff Selector Bar */}
      <div className="glass-panel" style={{ padding: '14px 16px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '320px' }}>
            <App3DIcon
              name="search"
              size={14}
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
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

      {/* Assigned Batches Grid */}
      {visibleBatches.length === 0 ? (
        <div className="glass-panel">
          <EmptyState
            icon="school"
            title="No Assigned Batches"
            description="No active batches match this trainer selection. Schedule one in Batch Planner Studio."
          />
        </div>
      ) : (
        <div className="responsive-grid-2" style={{ gap: '16px', alignItems: 'start' }}>
          {visibleBatches.map((batch) => {
            const students = batch.students || [];
            const totalCount = students.length;
            const completedCount = students.filter((s) => s.course_progress_status === 'completed').length;
            const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
            const isCompletedBatch = String(batch.status).toLowerCase() === 'completed';

            return (
              <div
                key={batch.id}
                className="glass-panel"
                style={{
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  borderColor: isCompletedBatch ? 'var(--success-badge-border)' : undefined,
                }}
              >
                {/* Batch Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {batch.batch_name}
                      </h3>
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
                    </div>

                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span><strong>{batch.course?.course_name || 'Course'}</strong></span>
                      <span>&bull; Trainer: <strong>{batch.trainer?.name || '—'}</strong></span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> {fmtTime12(batch.start_time)} – {fmtTime12(batch.end_time)}
                      </span>
                      <span>{normDate(batch.start_date)} &rarr; {normDate(batch.end_date)}</span>
                      {batch.room_name && <span>&bull; {batch.room_name}</span>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {canEdit && (
                      <button
                        type="button"
                        className="glass-btn glass-btn-sm"
                        disabled={sendingWaBatchId === batch.id}
                        onClick={() => handleSendWhatsapp(batch)}
                        title="Send WhatsApp notice to batch students"
                      >
                        {sendingWaBatchId === batch.id ? <span className="spinner spinner-sm" /> : <Send size={13} />}
                        <span>WhatsApp</span>
                      </button>
                    )}

                    {canEdit && !isCompletedBatch && totalCount > 0 && completedCount < totalCount && (
                      <button
                        type="button"
                        className="btn-primary glass-btn-sm"
                        onClick={() => setMarkAllTarget(batch)}
                      >
                        <CheckSquare size={13} />
                        <span>Mark All Completed</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Users size={13} /> Course Completion Progress
                    </span>
                    <span style={{ fontWeight: 800, color: pct === 100 ? 'var(--success)' : 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                      {completedCount} / {totalCount} Completed ({pct}%)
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

                {/* Student Checklist */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {totalCount === 0 ? (
                    <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', padding: '12px', textAlign: 'center', background: 'var(--bg-main)', borderRadius: '10px' }}>
                      No students enrolled in this batch yet.
                    </div>
                  ) : (
                    students.map((stu) => {
                      const isDone = stu.course_progress_status === 'completed';
                      const fullName = `${stu.first_name || ''} ${stu.last_name || ''}`.replace(/\s+/g, ' ').trim();
                      const key = `${batch.id}:${stu.id}`;
                      const busy = togglingKey === key;

                      return (
                        <label
                          key={stu.id}
                          style={{
                            padding: '9px 12px',
                            borderRadius: '10px',
                            background: 'var(--bg-main)',
                            border: `1px solid ${isDone ? 'var(--success-badge-border)' : 'var(--border-glass)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            cursor: canEdit && !busy ? 'pointer' : 'default',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                            <input
                              type="checkbox"
                              checked={isDone}
                              disabled={!canEdit || busy}
                              onChange={(e) => handleToggleStudent(batch, Number(stu.id), e.target.checked)}
                              style={{ width: '16px', height: '16px', accentColor: 'var(--success)', cursor: canEdit ? 'pointer' : 'default', flexShrink: 0 }}
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {fullName}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                {stu.enrollment_no || stu.student_code || '—'}
                                {stu.mobile ? ` • ${stu.mobile}` : ''}
                              </div>
                            </div>
                          </div>

                          <div style={{ flexShrink: 0 }}>
                            {busy ? (
                              <span className="spinner spinner-sm" />
                            ) : isDone ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  background: 'var(--success-badge-bg)',
                                  color: 'var(--success)',
                                  border: '1px solid var(--success-badge-border)',
                                }}
                              >
                                <CheckCircle2 size={12} /> Completed
                              </span>
                            ) : (
                              <span
                                style={{
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  background: 'var(--primary-muted)',
                                  color: 'var(--primary)',
                                  border: '1px solid var(--primary-glow)',
                                }}
                              >
                                In Progress
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
