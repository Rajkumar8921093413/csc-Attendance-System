import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  CheckCircle2,
  Copy,
  X,
  Clock,
  Users,
  AlertTriangle,
  UserPlus,
  Calendar,
  Send,
  Layers,
  Search,
  BarChart3,
  User,
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import AiMascotAvatar from './AiMascotAvatar';
import AppLoader from './AppLoader';
import EmptyState from './EmptyState';
import {
  batchPlannerService,
  type PlannerBatch,
  type PlannerBatchStudent,
  type PlannerCourse,
  type PlannerPackage,
  type PlannerStaff,
  type PlannerStudent,
  type StagedBatchPayload,
} from '../services/batchPlannerService';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface BatchPlannerTabProps {
  currentUser: any;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
  onNavigateTab?: (tab: string) => void;
}

interface PlannerSlotCard {
  draftKey: string;
  id?: number;
  batch_name: string;
  course_id: number;
  course_name: string;
  trainer_id: number;
  trainer_name: string;
  room_name: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  max_students: number;
  status: string;
  students: PlannerBatchStudent[];
  isDirty: boolean;
}

interface NewSlotFormState {
  batch_name: string;
  nameTouched: boolean;
  course_id: string;
  trainer_id: string;
  room_name: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  max_students: number;
  status: 'Active' | 'Upcoming';
}

const TIME_PRESETS = [
  { label: '09:00–10:00', start: '09:00', end: '10:00' },
  { label: '10:00–11:00', start: '10:00', end: '11:00' },
  { label: '11:00–12:00', start: '11:00', end: '12:00' },
  { label: '13:00–14:00', start: '13:00', end: '14:00' },
  { label: '14:00–15:00', start: '14:00', end: '15:00' },
  { label: '15:00–16:00', start: '15:00', end: '16:00' },
  { label: '16:00–17:00', start: '16:00', end: '17:00' },
];

const STANDARD_PREDICT_SLOTS = [
  { start: '09:00', end: '10:00' },
  { start: '10:00', end: '11:00' },
  { start: '11:00', end: '12:00' },
  { start: '12:00', end: '13:00' },
  { start: '13:00', end: '14:00' },
  { start: '14:00', end: '15:00' },
  { start: '15:00', end: '16:00' },
  { start: '16:00', end: '17:00' },
  { start: '17:00', end: '18:00' },
  { start: '18:00', end: '19:00' },
];

function normTime(raw?: string | null): string {
  if (!raw) return '09:00';
  const trimmed = String(raw).trim();
  const match = trimmed.match(/^(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : trimmed;
}

function fmtTime12(raw?: string | null): string {
  const t = normTime(raw);
  const [hStr, mStr] = t.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return t;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function normDate(raw?: string | null, fallback?: string): string {
  if (!raw) return fallback || new Date().toISOString().split('T')[0];
  return String(raw).split('T')[0];
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && aEnd >= bStart;
}

function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function parseMinutes(raw?: string | null): number {
  const [h, m] = normTime(raw).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function studentFullName(s: { first_name?: string; last_name?: string | null }): string {
  return `${s.first_name || ''} ${s.last_name || ''}`.replace(/\s+/g, ' ').trim() || 'Student';
}

const BatchPlannerTab: React.FC<BatchPlannerTabProps> = ({
  currentUser,
  triggerToast,
}) => {
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [sendingWaKey, setSendingWaKey] = useState<string | null>(null);

  const [courses, setCourses] = useState<PlannerCourse[]>([]);
  const [packages, setPackages] = useState<PlannerPackage[]>([]);
  const [staffList, setStaffList] = useState<PlannerStaff[]>([]);
  const [pendingStudents, setPendingStudents] = useState<PlannerStudent[]>([]);
  const [plannerBatches, setPlannerBatches] = useState<PlannerSlotCard[]>([]);

  // Toolbar / filter states
  const [viewMode, setViewMode] = useState<'staff' | 'course'>('staff');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<string>('all');
  const [selectedPackageFilter, setSelectedPackageFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [poolSearchQuery, setPoolSearchQuery] = useState('');
  const [poolFreeOnly, setPoolFreeOnly] = useState(false);
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(true);
  const [showWorkloadGraph, setShowWorkloadGraph] = useState(true);
  const [selectedTrainerFilter, setSelectedTrainerFilter] = useState<number | null>(null);

  // Drag & conflict visual states
  const [dragPayload, setDragPayload] = useState<{
    studentId: number;
    fromBatchKey: string | null;
  } | null>(null);
  const [hoverDropKey, setHoverDropKey] = useState<string | null>(null);
  const [conflictFlash, setConflictFlash] = useState<{ key: string; message: string } | null>(null);

  // Smart Batch Predictor modal
  const [showPredictModal, setShowPredictModal] = useState(false);
  const [predictTab, setPredictTab] = useState<'existing' | 'new'>('existing');

  // Quick touch/mobile assign fallback modal/popover
  const [assignStudentTarget, setAssignStudentTarget] = useState<PlannerStudent | null>(null);

  // + New Batch Slot / Duplicate Modal
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [slotForm, setSlotForm] = useState<NewSlotFormState>({
    batch_name: '',
    nameTouched: false,
    course_id: '',
    trainer_id: '',
    room_name: 'Lab 1',
    start_date: new Date().toISOString().split('T')[0],
    end_date: addDaysIso(new Date().toISOString().split('T')[0], 30),
    start_time: '10:00',
    end_time: '11:00',
    max_students: 12,
    status: 'Active',
  });

  useEscapeKey(showSlotModal, () => setShowSlotModal(false));
  useEscapeKey(showPredictModal, () => setShowPredictModal(false));
  useEscapeKey(Boolean(assignStudentTarget), () => setAssignStudentTarget(null));

  const checkPermission = (action: 'view' | 'add' | 'edit') => {
    if (currentUser?.role === 'Super Admin') return true;
    const perm = currentUser?.permissions?.find((p: any) => p.module_name === 'batches');
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const canAdd = checkPermission('add');
  const canEdit = checkPermission('edit');

  const loadBootstrap = useCallback(async () => {
    try {
      setLoading(true);
      const data = await batchPlannerService.bootstrap(false);
      setCourses(data.courses || []);
      setPackages(data.packages || []);
      setStaffList(data.staff || []);
      setPendingStudents(data.pending_students || []);

      const mapped: PlannerSlotCard[] = (data.batches || []).map((b: PlannerBatch) => ({
        draftKey: `db-${b.id}`,
        id: b.id,
        batch_name: b.batch_name,
        course_id: Number(b.course_id),
        course_name: b.course?.course_name || 'Course',
        trainer_id: Number(b.trainer_id),
        trainer_name: b.trainer?.name || 'Trainer',
        room_name: b.room_name || '',
        start_date: normDate(b.start_date),
        end_date: normDate(b.end_date, addDaysIso(normDate(b.start_date), 30)),
        start_time: normTime(b.start_time),
        end_time: normTime(b.end_time),
        max_students: Number(b.max_students || 12),
        status: b.status || 'Active',
        students: Array.isArray(b.students) ? b.students : [],
        isDirty: false,
      }));
      setPlannerBatches(mapped);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load Batch Planner Studio.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [triggerToast]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const triggerConflictBlink = (key: string, message: string) => {
    setConflictFlash({ key, message });
    triggerToast(message, 'warning');
    window.setTimeout(() => {
      setConflictFlash((prev) => (prev?.key === key && prev?.message === message ? null : prev));
    }, 2200);
  };

  const dirtyBatches = useMemo(
    () => plannerBatches.filter((b) => b.isDirty),
    [plannerBatches]
  );

  // Check if a student already has an overlapping batch OR is already inside the candidate card
  const validateStudentDrop = (
    studentId: number,
    targetCard: PlannerSlotCard,
    fromBatchKey: string | null = null
  ): { ok: true } | { ok: false; message: string; conflictKey?: string } => {
    if (targetCard.students.some((s) => Number(s.id) === studentId)) {
      return { ok: false, message: 'Already in this batch!' };
    }

    if (targetCard.students.length >= targetCard.max_students) {
      return {
        ok: false,
        message: `Batch capacity reached (max ${targetCard.max_students} students).`,
      };
    }

    for (const other of plannerBatches) {
      if (other.draftKey === targetCard.draftKey || other.draftKey === fromBatchKey) continue;
      const otherStatus = other.status.toLowerCase();
      if (otherStatus === 'completed' || otherStatus === 'cancelled') continue;
      const hasStudent = other.students.some((s) => Number(s.id) === studentId);
      if (!hasStudent) continue;

      if (
        rangesOverlap(targetCard.start_date, targetCard.end_date, other.start_date, other.end_date) &&
        timesOverlap(targetCard.start_time, targetCard.end_time, other.start_time, other.end_time)
      ) {
        return {
          ok: false,
          conflictKey: other.draftKey,
          message: `Time Clash: ${other.course_name} (${fmtTime12(other.start_time)}–${fmtTime12(other.end_time)})!`,
        };
      }
    }

    return { ok: true };
  };

  const handleAssignStudent = (
    studentId: number,
    targetKey: string,
    fromBatchKey: string | null = null
  ) => {
    if (!canAdd && !canEdit) {
      triggerToast('You do not have permission to edit batches.', 'warning');
      return;
    }

    const targetCard = plannerBatches.find((b) => b.draftKey === targetKey);
    if (!targetCard) return;

    const validation = validateStudentDrop(studentId, targetCard, fromBatchKey);
    if (!validation.ok) {
      triggerConflictBlink(targetKey, validation.message);
      return;
    }

    const poolStu = pendingStudents.find((s) => Number(s.id) === studentId);
    const sourceCard = fromBatchKey
      ? plannerBatches.find((b) => b.draftKey === fromBatchKey)
      : null;
    const sourceStu = sourceCard?.students.find((s) => Number(s.id) === studentId);

    const newStudentObj: PlannerBatchStudent = poolStu
      ? {
          id: Number(poolStu.id),
          first_name: poolStu.first_name,
          last_name: poolStu.last_name,
          student_code: poolStu.student_code,
          enrollment_no: poolStu.enrollment_no,
          common_ent_no: poolStu.common_ent_no,
          mobile: poolStu.mobile,
          package_id: poolStu.package_id,
          status: poolStu.status,
          course_progress_status: 'in_progress',
        }
      : sourceStu || {
          id: studentId,
          first_name: 'Student',
        };

    setPlannerBatches((prev) =>
      prev.map((card) => {
        if (fromBatchKey && card.draftKey === fromBatchKey) {
          return {
            ...card,
            students: card.students.filter((s) => Number(s.id) !== studentId),
            isDirty: true,
          };
        }
        if (card.draftKey === targetKey) {
          return {
            ...card,
            students: [...card.students, newStudentObj],
            isDirty: true,
          };
        }
        return card;
      })
    );
  };

  const handleRemoveStudentFromBatch = (batchKey: string, studentId: number) => {
    setPlannerBatches((prev) =>
      prev.map((card) =>
        card.draftKey === batchKey
          ? {
              ...card,
              students: card.students.filter((s) => Number(s.id) !== studentId),
              isDirty: true,
            }
          : card
      )
    );
  };

  // Compute busy status per student for selected time slot (or first active time filter)
  const getStudentBusySlot = (stu: PlannerStudent): PlannerSlotCard | null => {
    const activeCards = plannerBatches.filter((b) =>
      b.students.some((ms) => Number(ms.id) === Number(stu.id))
    );
    if (selectedTimeFilter !== 'all') {
      const [fStart, fEnd] = selectedTimeFilter.split('-');
      const hit = activeCards.find((b) => timesOverlap(b.start_time, b.end_time, fStart, fEnd));
      return hit || null;
    }
    return activeCards[0] || null;
  };

  // Pending courses for a student based on package + student_course_progress + staged planner cards
  const getStudentCourseBadges = (stu: PlannerStudent) => {
    const pkgCourses = stu.package?.courses || [];
    const progMap = new Map<number, string>();
    (stu.course_progress || []).forEach((cp) => {
      progMap.set(Number(cp.course_id), cp.status);
    });
    // Reflect staged draft assignments right away
    plannerBatches.forEach((b) => {
      if (b.students.some((ms) => Number(ms.id) === Number(stu.id))) {
        const cur = progMap.get(Number(b.course_id));
        if (cur !== 'completed') {
          progMap.set(Number(b.course_id), 'in_progress');
        }
      }
    });

    return pkgCourses.map((c) => ({
      id: Number(c.id),
      course_name: c.course_name,
      status: progMap.get(Number(c.id)) || 'pending',
    }));
  };

  const filteredPoolStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const poolQ = poolSearchQuery.trim().toLowerCase();
    return pendingStudents.filter((stu) => {
      if (selectedPackageFilter !== 'all' && String(stu.package_id || '') !== selectedPackageFilter) {
        return false;
      }

      const badges = getStudentCourseBadges(stu);

      if (q) {
        const hay = `${studentFullName(stu)} ${stu.enrollment_no || ''} ${stu.common_ent_no || ''} ${stu.package?.package_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (poolQ) {
        const pendingCourseNames = badges
          .filter((c) => c.status !== 'completed')
          .map((c) => c.course_name)
          .join(' ');
        const poolHay = `${studentFullName(stu)} ${stu.enrollment_no || ''} ${stu.common_ent_no || ''} ${stu.student_code || ''} ${stu.mobile || ''} ${stu.package?.package_name || ''} ${pendingCourseNames}`.toLowerCase();
        if (!poolHay.includes(poolQ)) return false;
      }

      if (selectedCourseFilter !== 'all') {
        const cid = Number(selectedCourseFilter);
        const matchCourse = badges.find((c) => c.id === cid);
        if (!matchCourse || matchCourse.status === 'completed') return false;
      }

      if (poolFreeOnly && getStudentBusySlot(stu)) {
        return false;
      }

      return true;
    });
  }, [pendingStudents, selectedPackageFilter, selectedCourseFilter, searchTerm, poolSearchQuery, poolFreeOnly, selectedTimeFilter, plannerBatches]);

  // Unique available time slots across existing + preset slots
  const timeFilterOptions = useMemo(() => {
    const map = new Map<string, { value: string; label: string }>();
    TIME_PRESETS.forEach((p) => map.set(`${p.start}-${p.end}`, { value: `${p.start}-${p.end}`, label: p.label }));
    plannerBatches.forEach((b) => {
      const val = `${b.start_time}-${b.end_time}`;
      if (!map.has(val)) {
        map.set(val, { value: val, label: `${b.start_time}–${b.end_time}` });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.value.localeCompare(b.value));
  }, [plannerBatches]);

  const visibleBatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return plannerBatches.filter((b) => {
      if (selectedTrainerFilter !== null && Number(b.trainer_id) !== selectedTrainerFilter) {
        return false;
      }
      if (selectedCourseFilter !== 'all' && String(b.course_id) !== selectedCourseFilter) {
        return false;
      }
      if (selectedTimeFilter !== 'all' && `${b.start_time}-${b.end_time}` !== selectedTimeFilter) {
        return false;
      }
      if (q) {
        const studentHit = b.students.some((s) =>
          studentFullName(s).toLowerCase().includes(q)
        );
        const batchHit = `${b.batch_name} ${b.course_name} ${b.trainer_name} ${b.room_name}`.toLowerCase().includes(q);
        if (!studentHit && !batchHit) return false;
      }
      return true;
    });
  }, [plannerBatches, selectedTrainerFilter, selectedCourseFilter, selectedTimeFilter, searchTerm]);

  // Trainer workload computation across live + staged draft slots
  const trainerWorkloadStats = useMemo(() => {
    const rows = staffList.map((stf) => {
      const activeSlots = plannerBatches.filter(
        (b) =>
          Number(b.trainer_id) === Number(stf.id) &&
          !['completed', 'cancelled'].includes(b.status.toLowerCase())
      );
      let totalMinutes = 0;
      let totalStudents = 0;
      activeSlots.forEach((b) => {
        const diff = parseMinutes(b.end_time) - parseMinutes(b.start_time);
        if (diff > 0) totalMinutes += diff;
        totalStudents += b.students.length;
      });
      const dailyHours = Math.round((totalMinutes / 60) * 10) / 10;
      return {
        staffId: Number(stf.id),
        name: stf.name,
        designation: stf.designation || 'Trainer',
        dailyHours,
        slotCount: activeSlots.length,
        totalStudents,
      };
    });
    rows.sort((a, b) => b.dailyHours - a.dailyHours || b.slotCount - a.slotCount || a.name.localeCompare(b.name));
    return rows;
  }, [staffList, plannerBatches]);

  const trainerLoadMap = useMemo(() => {
    const map = new Map<number, number>();
    trainerWorkloadStats.forEach((row) => map.set(row.staffId, row.dailyHours));
    return map;
  }, [trainerWorkloadStats]);

  const maxWorkloadHours = useMemo(
    () => Math.max(8, ...trainerWorkloadStats.map((r) => r.dailyHours)),
    [trainerWorkloadStats]
  );

  // Pure recommendation helper: matches student's pending course, free capacity, zero clash, lowest trainer load
  const findRecommendedSlot = (studentId: number, pendingCourseIds: number[]): PlannerSlotCard | null => {
    if (pendingCourseIds.length === 0) return null;
    const preferredCid = selectedCourseFilter !== 'all' ? Number(selectedCourseFilter) : null;

    const candidates = plannerBatches.filter((b) => {
      const st = b.status.toLowerCase();
      if (st === 'completed' || st === 'cancelled') return false;
      if (preferredCid !== null && Number(b.course_id) !== preferredCid) return false;
      if (!pendingCourseIds.includes(Number(b.course_id))) return false;
      return validateStudentDrop(studentId, b).ok;
    });

    if (candidates.length === 0) return null;

    candidates.sort((a, b) => {
      const loadA = trainerLoadMap.get(Number(a.trainer_id)) ?? 0;
      const loadB = trainerLoadMap.get(Number(b.trainer_id)) ?? 0;
      if (loadA !== loadB) return loadA - loadB;
      return a.start_time.localeCompare(b.start_time);
    });

    return candidates[0];
  };

  // Smart Batch Predictor computations (Tab 1: existing open batches, Tab 2: suggested new batches)
  const smartPredictions = useMemo(() => {
    const todayIso = new Date().toISOString().split('T')[0];
    const defaultEndIso = addDaysIso(todayIso, 30);

    const activeCards = plannerBatches.filter((b) => {
      const st = b.status.toLowerCase();
      return st !== 'completed' && st !== 'cancelled';
    });

    // Track simulated batch occupancy & student busy slots so Assign All Safe Matches has zero conflicts
    const simCounts = new Map<string, number>();
    const simMemberSet = new Map<string, Set<number>>();
    const simStudentIntervals = new Map<number, Array<{ start_date: string; end_date: string; start_time: string; end_time: string }>>();

    activeCards.forEach((b) => {
      simCounts.set(b.draftKey, b.students.length);
      const ids = new Set(b.students.map((s) => Number(s.id)));
      simMemberSet.set(b.draftKey, ids);
      ids.forEach((sid) => {
        const list = simStudentIntervals.get(sid) || [];
        list.push({
          start_date: b.start_date,
          end_date: b.end_date,
          start_time: b.start_time,
          end_time: b.end_time,
        });
        simStudentIntervals.set(sid, list);
      });
    });

    const existingMatches: Array<{
      key: string;
      student: PlannerStudent;
      courseId: number;
      courseName: string;
      batch: PlannerSlotCard;
      occupiedBefore: number;
      maxStudents: number;
      seatsLeftBefore: number;
    }> = [];

    const waitingByCourse = new Map<number, { courseName: string; students: PlannerStudent[] }>();

    pendingStudents.forEach((stu) => {
      const badges = getStudentCourseBadges(stu);
      const pendingCourses = badges.filter((c) => c.status === 'pending');
      if (pendingCourses.length === 0) return;

      pendingCourses.forEach((pc) => {
        const sid = Number(stu.id);
        const currentIntervals = simStudentIntervals.get(sid) || [];

        const openCandidates = activeCards
          .filter((b) => {
            if (Number(b.course_id) !== pc.id) return false;
            const occ = simCounts.get(b.draftKey) ?? b.students.length;
            if (occ >= b.max_students) return false;
            if (simMemberSet.get(b.draftKey)?.has(sid)) return false;

            const hasOverlap = currentIntervals.some(
              (iv) =>
                rangesOverlap(b.start_date, b.end_date, iv.start_date, iv.end_date) &&
                timesOverlap(b.start_time, b.end_time, iv.start_time, iv.end_time)
            );
            return !hasOverlap;
          })
          .sort((a, b) => {
            const loadA = trainerLoadMap.get(Number(a.trainer_id)) ?? 0;
            const loadB = trainerLoadMap.get(Number(b.trainer_id)) ?? 0;
            if (loadA !== loadB) return loadA - loadB;
            return a.start_time.localeCompare(b.start_time);
          });

        if (openCandidates.length > 0) {
          const best = openCandidates[0];
          const occ = simCounts.get(best.draftKey) ?? best.students.length;
          existingMatches.push({
            key: `${sid}:${pc.id}:${best.draftKey}`,
            student: stu,
            courseId: pc.id,
            courseName: pc.course_name,
            batch: best,
            occupiedBefore: occ,
            maxStudents: best.max_students,
            seatsLeftBefore: Math.max(0, best.max_students - occ),
          });
          simCounts.set(best.draftKey, occ + 1);
          simMemberSet.get(best.draftKey)?.add(sid);
          simStudentIntervals.set(sid, [
            ...currentIntervals,
            {
              start_date: best.start_date,
              end_date: best.end_date,
              start_time: best.start_time,
              end_time: best.end_time,
            },
          ]);
        } else {
          const bucket = waitingByCourse.get(pc.id) || { courseName: pc.course_name, students: [] };
          if (!bucket.students.some((s) => Number(s.id) === sid)) {
            bucket.students.push(stu);
          }
          waitingByCourse.set(pc.id, bucket);
        }
      });
    });

    // Tab 2: Suggest new clash-free batches for remaining waiting courses
    const newBatchSuggestions: Array<{
      key: string;
      courseId: number;
      courseName: string;
      trainer: PlannerStaff;
      startTime: string;
      endTime: string;
      matchedStudents: PlannerStudent[];
      totalWaitingForCourse: number;
    }> = [];

    const reservedTrainerSlots = new Map<number, Array<{ start_time: string; end_time: string }>>();
    activeCards.forEach((b) => {
      const list = reservedTrainerSlots.get(Number(b.trainer_id)) || [];
      list.push({ start_time: b.start_time, end_time: b.end_time });
      reservedTrainerSlots.set(Number(b.trainer_id), list);
    });

    waitingByCourse.forEach((bucket, courseId) => {
      if (bucket.students.length === 0) return;

      const eligibleTrainers = staffList.filter((stf) =>
        (stf.courses || []).some((c) => Number(c.id) === courseId)
      );
      if (eligibleTrainers.length === 0) return;

      let bestProposal: {
        trainer: PlannerStaff;
        startTime: string;
        endTime: string;
        matched: PlannerStudent[];
        score: number;
      } | null = null;

      eligibleTrainers.forEach((trainer) => {
        const tid = Number(trainer.id);
        const trainerIntervals = [
          ...activeCards
            .filter((b) => Number(b.trainer_id) === tid)
            .map((b) => ({
              start_date: b.start_date,
              end_date: b.end_date,
              start_time: b.start_time,
              end_time: b.end_time,
            })),
          ...(reservedTrainerSlots.get(tid) || []).map((iv) => ({
            start_date: todayIso,
            end_date: defaultEndIso,
            start_time: iv.start_time,
            end_time: iv.end_time,
          })),
        ];

        const shiftStart = trainer.shift_time_from ? normTime(trainer.shift_time_from) : null;
        const shiftEnd = trainer.shift_time_to ? normTime(trainer.shift_time_to) : null;

        STANDARD_PREDICT_SLOTS.forEach((slot) => {
          const trainerClash = trainerIntervals.some(
            (iv) =>
              rangesOverlap(todayIso, defaultEndIso, iv.start_date, iv.end_date) &&
              timesOverlap(slot.start, slot.end, iv.start_time, iv.end_time)
          );
          if (trainerClash) return;

          const freeStudents = bucket.students.filter((stu) => {
            const ivs = simStudentIntervals.get(Number(stu.id)) || [];
            return !ivs.some(
              (iv) =>
                rangesOverlap(todayIso, defaultEndIso, iv.start_date, iv.end_date) &&
                timesOverlap(slot.start, slot.end, iv.start_time, iv.end_time)
            );
          });
          if (freeStudents.length === 0) return;

          const matched = freeStudents.slice(0, 12);
          const inShift =
            shiftStart && shiftEnd ? slot.start >= shiftStart && slot.end <= shiftEnd : true;
          const load = trainerLoadMap.get(tid) ?? 0;
          const score = matched.length * 1000 + (inShift ? 200 : 0) - load * 10;

          if (
            !bestProposal ||
            score > bestProposal.score ||
            (score === bestProposal.score && slot.start < bestProposal.startTime)
          ) {
            bestProposal = {
              trainer,
              startTime: slot.start,
              endTime: slot.end,
              matched,
              score,
            };
          }
        });
      });

      if (bestProposal) {
        const chosen = bestProposal as {
          trainer: PlannerStaff;
          startTime: string;
          endTime: string;
          matched: PlannerStudent[];
          score: number;
        };
        const tid = Number(chosen.trainer.id);
        reservedTrainerSlots.set(tid, [
          ...(reservedTrainerSlots.get(tid) || []),
          { start_time: chosen.startTime, end_time: chosen.endTime },
        ]);
        chosen.matched.forEach((stu) => {
          const sid = Number(stu.id);
          simStudentIntervals.set(sid, [
            ...(simStudentIntervals.get(sid) || []),
            {
              start_date: todayIso,
              end_date: defaultEndIso,
              start_time: chosen.startTime,
              end_time: chosen.endTime,
            },
          ]);
        });
        newBatchSuggestions.push({
          key: `suggest-${courseId}-${tid}-${chosen.startTime}`,
          courseId,
          courseName: bucket.courseName,
          trainer: chosen.trainer,
          startTime: chosen.startTime,
          endTime: chosen.endTime,
          matchedStudents: chosen.matched,
          totalWaitingForCourse: bucket.students.length,
        });
      }
    });

    newBatchSuggestions.sort((a, b) => b.matchedStudents.length - a.matchedStudents.length);

    return {
      existingMatches,
      newBatchSuggestions,
    };
  }, [plannerBatches, pendingStudents, staffList, trainerLoadMap]);

  const handleAssignAllSafeMatches = () => {
    if (!canAdd && !canEdit) {
      triggerToast('You do not have permission to edit batches.', 'warning');
      return;
    }
    const matches = smartPredictions.existingMatches;
    if (matches.length === 0) return;

    let applied = 0;
    setPlannerBatches((prev) => {
      const next = prev.map((b) => ({ ...b, students: [...b.students] }));

      matches.forEach((m) => {
        const target = next.find((b) => b.draftKey === m.batch.draftKey);
        if (!target) return;
        const sid = Number(m.student.id);
        if (target.students.some((s) => Number(s.id) === sid)) return;
        if (target.students.length >= target.max_students) return;

        const hasOverlap = next.some((other) => {
          const st = other.status.toLowerCase();
          if (st === 'completed' || st === 'cancelled') return false;
          if (!other.students.some((s) => Number(s.id) === sid)) return false;
          return (
            rangesOverlap(target.start_date, target.end_date, other.start_date, other.end_date) &&
            timesOverlap(target.start_time, target.end_time, other.start_time, other.end_time)
          );
        });
        if (hasOverlap) return;

        target.students.push({
          id: sid,
          first_name: m.student.first_name,
          last_name: m.student.last_name,
          student_code: m.student.student_code,
          enrollment_no: m.student.enrollment_no,
          common_ent_no: m.student.common_ent_no,
          mobile: m.student.mobile,
          package_id: m.student.package_id,
          status: m.student.status,
          course_progress_status: 'in_progress',
        });
        target.isDirty = true;
        applied += 1;
      });

      return next;
    });

    if (applied > 0) {
      triggerToast(
        `Assigned ${applied} student(s) into matching open batches. Review and click Save & Publish ✓.`,
        'success'
      );
    }
  };

  const handleCreatePredictedDraftBatch = (suggestion: {
    courseId: number;
    courseName: string;
    trainer: PlannerStaff;
    startTime: string;
    endTime: string;
    matchedStudents: PlannerStudent[];
  }) => {
    if (!canAdd) {
      triggerToast('You do not have permission to create batches.', 'warning');
      return;
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const draftCard: PlannerSlotCard = {
      draftKey: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      batch_name: `${suggestion.courseName} (${fmtTime12(suggestion.startTime)})`,
      course_id: suggestion.courseId,
      course_name: suggestion.courseName,
      trainer_id: Number(suggestion.trainer.id),
      trainer_name: suggestion.trainer.name,
      room_name: 'Lab 1',
      start_date: todayIso,
      end_date: addDaysIso(todayIso, 30),
      start_time: suggestion.startTime,
      end_time: suggestion.endTime,
      max_students: Math.max(12, suggestion.matchedStudents.length),
      status: 'Active',
      students: suggestion.matchedStudents.map((stu) => ({
        id: Number(stu.id),
        first_name: stu.first_name,
        last_name: stu.last_name,
        student_code: stu.student_code,
        enrollment_no: stu.enrollment_no,
        common_ent_no: stu.common_ent_no,
        mobile: stu.mobile,
        package_id: stu.package_id,
        status: stu.status,
        course_progress_status: 'in_progress',
      })),
      isDirty: true,
    };

    setPlannerBatches((prev) => [draftCard, ...prev]);
    triggerToast(
      `Created draft batch "${draftCard.batch_name}" with ${draftCard.students.length} student(s). Click Save & Publish ✓ when ready.`,
      'success'
    );
  };

  // Trainer columns sorted: eligible for selectedCourseFilter first, then trainers with visible batches
  const visibleStaffColumns = useMemo(() => {
    return staffList.filter((stf) => {
      if (selectedTrainerFilter !== null && Number(stf.id) !== selectedTrainerFilter) {
        return false;
      }
      const hasBatches = visibleBatches.some((b) => Number(b.trainer_id) === Number(stf.id));
      if (selectedCourseFilter === 'all') return true;
      const isEligible = (stf.courses || []).some((c) => String(c.id) === selectedCourseFilter);
      return isEligible || hasBatches;
    });
  }, [staffList, visibleBatches, selectedCourseFilter, selectedTrainerFilter]);

  const visibleCourseGroups = useMemo(() => {
    if (selectedCourseFilter !== 'all') {
      return courses.filter((c) => String(c.id) === selectedCourseFilter);
    }
    return courses.filter((c) =>
      visibleBatches.some((b) => Number(b.course_id) === Number(c.id))
    );
  }, [courses, visibleBatches, selectedCourseFilter]);

  // Smart trainer conflict check for New Slot Modal
  const getTrainerConflictForModal = (trainerId: number): PlannerSlotCard | null => {
    const sDate = slotForm.start_date;
    const eDate = slotForm.end_date || addDaysIso(sDate, 30);
    const sTime = normTime(slotForm.start_time);
    const eTime = normTime(slotForm.end_time);
    return (
      plannerBatches.find(
        (b) =>
          Number(b.trainer_id) === trainerId &&
          b.status.toLowerCase() !== 'completed' &&
          b.status.toLowerCase() !== 'cancelled' &&
          rangesOverlap(sDate, eDate, b.start_date, b.end_date) &&
          timesOverlap(sTime, eTime, b.start_time, b.end_time)
      ) || null
    );
  };

  const openNewSlotModal = (prefill?: Partial<NewSlotFormState>) => {
    const today = new Date().toISOString().split('T')[0];
    const defaultCourseId =
      prefill?.course_id ||
      (selectedCourseFilter !== 'all' ? selectedCourseFilter : courses[0]?.id ? String(courses[0].id) : '');
    const defaultCourseName = courses.find((c) => String(c.id) === defaultCourseId)?.course_name || 'Batch';
    const sTime = prefill?.start_time || '10:00';
    const eTime = prefill?.end_time || '11:00';

    setSlotForm({
      course_id: defaultCourseId,
      trainer_id: prefill?.trainer_id || '',
      room_name: prefill?.room_name ?? 'Lab 1',
      start_date: prefill?.start_date || today,
      end_date: prefill?.end_date || addDaysIso(today, 30),
      start_time: sTime,
      end_time: eTime,
      max_students: prefill?.max_students || 12,
      status: prefill?.status || 'Active',
      batch_name: prefill?.batch_name || `${defaultCourseName} (${fmtTime12(sTime)})`,
      nameTouched: Boolean(prefill?.batch_name),
    });
    setShowSlotModal(true);
  };

  const handleDuplicateBatchSlot = (b: PlannerSlotCard) => {
    // Pick next preset hour that doesn't match the current slot
    const curSlot = `${b.start_time}-${b.end_time}`;
    const idx = TIME_PRESETS.findIndex((p) => `${p.start}-${p.end}` === curSlot);
    const nextPreset = TIME_PRESETS[(idx + 1) % TIME_PRESETS.length] || { start: '14:00', end: '15:00' };
    openNewSlotModal({
      course_id: String(b.course_id),
      trainer_id: String(b.trainer_id),
      room_name: b.room_name || 'Lab 1',
      start_date: b.start_date,
      end_date: b.end_date,
      start_time: nextPreset.start,
      end_time: nextPreset.end,
      max_students: b.max_students,
      status: 'Active',
      batch_name: `${b.course_name} (${fmtTime12(nextPreset.start)})`,
    });
  };

  const handleStageNewSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const courseIdNum = Number(slotForm.course_id);
    const trainerIdNum = Number(slotForm.trainer_id);
    if (!courseIdNum || !trainerIdNum || !slotForm.batch_name.trim()) {
      triggerToast('Please select a course, trainer, and batch name.', 'warning');
      return;
    }

    if (normTime(slotForm.start_time) >= normTime(slotForm.end_time)) {
      triggerToast('End time must be after start time.', 'warning');
      return;
    }

    const conflict = getTrainerConflictForModal(trainerIdNum);
    if (conflict) {
      triggerToast(
        `Trainer already booked in "${conflict.batch_name}" (${fmtTime12(conflict.start_time)}–${fmtTime12(conflict.end_time)}).`,
        'warning'
      );
      return;
    }

    const courseObj = courses.find((c) => Number(c.id) === courseIdNum);
    const trainerObj = staffList.find((s) => Number(s.id) === trainerIdNum);
    const draftCard: PlannerSlotCard = {
      draftKey: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      batch_name: slotForm.batch_name.trim(),
      course_id: courseIdNum,
      course_name: courseObj?.course_name || 'Course',
      trainer_id: trainerIdNum,
      trainer_name: trainerObj?.name || 'Trainer',
      room_name: slotForm.room_name.trim(),
      start_date: slotForm.start_date,
      end_date: slotForm.end_date || addDaysIso(slotForm.start_date, 30),
      start_time: normTime(slotForm.start_time),
      end_time: normTime(slotForm.end_time),
      max_students: Math.max(1, Number(slotForm.max_students) || 12),
      status: slotForm.status,
      students: [],
      isDirty: true,
    };

    setPlannerBatches((prev) => [draftCard, ...prev]);
    setShowSlotModal(false);
    triggerToast(`Draft slot "${draftCard.batch_name}" added. Drag students onto it and click Save & Publish.`, 'info');
  };

  const handleDiscardDraftSlot = (card: PlannerSlotCard) => {
    if (card.id) return;
    setPlannerBatches((prev) => prev.filter((b) => b.draftKey !== card.draftKey));
  };

  const handlePublishAll = async () => {
    if (dirtyBatches.length === 0) {
      triggerToast('No draft changes to publish yet.', 'info');
      return;
    }

    setPublishing(true);
    try {
      const payloadBatches: StagedBatchPayload[] = dirtyBatches.map((b) => ({
        id: b.id,
        batch_name: b.batch_name,
        course_id: b.course_id,
        trainer_id: b.trainer_id,
        room_name: b.room_name || null,
        start_date: b.start_date,
        end_date: b.end_date,
        start_time: b.start_time,
        end_time: b.end_time,
        max_students: b.max_students,
        status: b.status,
        student_ids: b.students.map((s) => Number(s.id)),
      }));

      const res = await batchPlannerService.publishBatches({
        batches: payloadBatches,
        send_whatsapp: autoSendWhatsApp,
      });

      const wa = res.whatsapp_summary;
      const waNote =
        wa && wa.total_targets > 0
          ? autoSendWhatsApp
            ? ` • WhatsApp: ${wa.sent} sent, ${wa.skipped} skipped${wa.failed ? `, ${wa.failed} failed` : ''}`
            : ' • WhatsApp skipped'
          : '';

      triggerToast(
        `Published ${res.batches.length} batch(es) (${res.newly_assigned_count} new assignment${res.newly_assigned_count === 1 ? '' : 's'})${waNote}.`,
        'success'
      );
      await loadBootstrap();
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to publish batches.', 'warning');
    } finally {
      setPublishing(false);
    }
  };

  const handleManualSendWhatsapp = async (card: PlannerSlotCard) => {
    if (!card.id) {
      triggerToast('Save & Publish this draft batch first before sending WhatsApp.', 'info');
      return;
    }
    if (card.students.length === 0) {
      triggerToast('No students enrolled in this batch yet.', 'info');
      return;
    }

    setSendingWaKey(card.draftKey);
    try {
      const res = await batchPlannerService.sendBatchWhatsapp({ batch_id: card.id });
      const s = res.summary;
      triggerToast(
        `WhatsApp broadcast for ${card.batch_name}: ${s.sent} sent, ${s.skipped} skipped${s.failed ? `, ${s.failed} failed` : ''}.`,
        s.sent > 0 ? 'success' : 'info'
      );
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to send batch WhatsApp notices.', 'warning');
    } finally {
      setSendingWaKey(null);
    }
  };

  const renderBatchCard = (card: PlannerSlotCard) => {
    const isDropTarget = hoverDropKey === card.draftKey;
    const isFlashingConflict = conflictFlash?.key === card.draftKey;
    const pct = Math.min(100, Math.round((card.students.length / Math.max(1, card.max_students)) * 100));
    const isFull = card.students.length >= card.max_students;

    return (
      <div
        key={card.draftKey}
        onDragOver={(e) => {
          e.preventDefault();
          if (hoverDropKey !== card.draftKey) setHoverDropKey(card.draftKey);
        }}
        onDragLeave={() => {
          if (hoverDropKey === card.draftKey) setHoverDropKey(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setHoverDropKey(null);
          if (dragPayload) {
            handleAssignStudent(dragPayload.studentId, card.draftKey, dragPayload.fromBatchKey);
            setDragPayload(null);
          } else {
            const raw = e.dataTransfer.getData('application/json');
            if (raw) {
              try {
                const parsed = JSON.parse(raw);
                if (parsed?.studentId) {
                  handleAssignStudent(Number(parsed.studentId), card.draftKey, parsed.fromBatchKey || null);
                }
              } catch {
                // ignore bad payload
              }
            }
          }
        }}
        className={`glass-panel${isDropTarget ? ' planner-drop-active' : ''}${
          isFlashingConflict ? ' planner-conflict-blink' : ''
        }`}
        style={{
          padding: '12px 13px',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '9px',
          borderColor: isFlashingConflict
            ? 'var(--danger)'
            : isDropTarget
            ? 'var(--primary)'
            : card.isDirty
            ? 'var(--warning)'
            : undefined,
          background: isDropTarget ? 'var(--primary-muted)' : 'var(--bg-main)',
          transition: 'border-color 0.16s ease, background 0.16s ease, transform 0.16s ease',
        }}
      >
        {/* Top Row: Time Slot + Course + Badges */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 800,
                  background: 'var(--primary-muted)',
                  color: 'var(--primary)',
                  border: '1px solid var(--primary-glow)',
                  whiteSpace: 'nowrap',
                }}
              >
                <Clock size={11} />
                <span>{fmtTime12(card.start_time)} – {fmtTime12(card.end_time)}</span>
              </span>
              {card.isDirty && (
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '5px',
                    fontSize: '9.5px',
                    fontWeight: 800,
                    background: 'var(--warning-badge-bg)',
                    color: 'var(--warning)',
                    border: '1px solid var(--warning-badge-border)',
                    letterSpacing: '0.4px',
                  }}
                >
                  UNSAVED
                </span>
              )}
            </div>
            <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)', marginTop: '5px' }}>
              {card.batch_name}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              <strong>{card.course_name}</strong>
              {viewMode === 'course' && <> &bull; {card.trainer_name}</>}
              {card.room_name ? <> &bull; {card.room_name}</> : null}
            </div>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {canAdd && (
              <button
                type="button"
                className="glass-btn glass-btn-sm"
                title="Duplicate into a fresh time slot"
                onClick={() => handleDuplicateBatchSlot(card)}
                style={{ width: '28px', height: '28px', padding: 0 }}
              >
                <Copy size={12} />
              </button>
            )}
            {card.id && canEdit && (
              <button
                type="button"
                className="glass-btn glass-btn-sm"
                title="Send / Resend WhatsApp notices"
                disabled={sendingWaKey === card.draftKey}
                onClick={() => handleManualSendWhatsapp(card)}
                style={{ width: '28px', height: '28px', padding: 0, color: 'var(--success)' }}
              >
                {sendingWaKey === card.draftKey ? <span className="spinner spinner-sm" /> : <Send size={12} />}
              </button>
            )}
            {!card.id && (
              <button
                type="button"
                className="glass-btn glass-btn-sm"
                title="Discard unsaved draft slot"
                onClick={() => handleDiscardDraftSlot(card)}
                style={{ width: '28px', height: '28px', padding: 0, color: 'var(--danger)' }}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Date & Capacity Progress Bar */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '4px' }}>
            <span style={{ color: 'var(--text-muted)' }}>
              {card.start_date} &rarr; {card.end_date}
            </span>
            <span
              style={{
                fontWeight: 800,
                color: isFull ? 'var(--danger)' : 'var(--text-primary)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {card.students.length} / {card.max_students}
            </span>
          </div>
          <div style={{ height: '5px', borderRadius: '999px', background: 'var(--border-glass)', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${pct}%`,
                background: isFull ? 'var(--danger)' : pct > 75 ? 'var(--warning)' : 'var(--success)',
                borderRadius: '999px',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        </div>

        {/* Conflict Error Flash Banner */}
        {isFlashingConflict && (
          <div
            style={{
              padding: '6px 9px',
              borderRadius: '8px',
              background: 'var(--danger)',
              color: '#ffffff',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <AlertTriangle size={13} />
            <span>{conflictFlash?.message}</span>
          </div>
        )}

        {/* Enrolled Student Chips inside Batch Card */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '5px',
            minHeight: '34px',
            padding: '6px',
            borderRadius: '8px',
            border: '1px dashed var(--border-glass)',
            background: 'var(--bg-card)',
            alignItems: 'center',
          }}
        >
          {card.students.length === 0 ? (
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic', margin: '0 auto' }}>
              Drop students here
            </span>
          ) : (
            card.students.map((stu) => {
              const isCompleted = stu.course_progress_status === 'completed';
              return (
                <div
                  key={stu.id}
                  draggable
                  onDragStart={(e) => {
                    setDragPayload({ studentId: Number(stu.id), fromBatchKey: card.draftKey });
                    e.dataTransfer.setData(
                      'application/json',
                      JSON.stringify({ studentId: Number(stu.id), fromBatchKey: card.draftKey })
                    );
                  }}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setHoverDropKey(null);
                  }}
                  title={stu.enrollment_no || studentFullName(stu)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 7px',
                    borderRadius: '9999px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'grab',
                    background: isCompleted ? 'var(--success-badge-bg)' : 'var(--bg-main)',
                    border: `1px solid ${isCompleted ? 'var(--success-badge-border)' : 'var(--border-glass)'}`,
                    color: isCompleted ? 'var(--success)' : 'var(--text-primary)',
                    maxWidth: '100%',
                  }}
                >
                  {isCompleted && <CheckCircle2 size={11} />}
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '130px' }}>
                    {studentFullName(stu)}
                  </span>
                  {(canAdd || canEdit) && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStudentFromBatch(card.draftKey, Number(stu.id))}
                      aria-label={`Remove ${studentFullName(stu)}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  // Group trainers sorted by eligibility & availability for New Slot modal
  const sortedModalTrainers = useMemo(() => {
    const cid = Number(slotForm.course_id);
    return staffList
      .map((stf) => {
        const eligible = !cid || (stf.courses || []).some((c) => Number(c.id) === cid);
        const conflict = getTrainerConflictForModal(Number(stf.id));
        return {
          staff: stf,
          eligible,
          conflict,
          rank: (conflict ? 2 : 0) + (eligible ? 0 : 1),
        };
      })
      .sort((a, b) => a.rank - b.rank || a.staff.name.localeCompare(b.staff.name));
  }, [staffList, slotForm.course_id, slotForm.start_date, slotForm.end_date, slotForm.start_time, slotForm.end_time, plannerBatches]);

  if (loading) {
    return <AppLoader variant="section" label="Loading Batch Planner Studio..." minHeight="420px" />;
  }

  return (
    <div className="page-transition">
      {/* Top Studio Header & Actions */}
      <div className="page-title-section" style={{ marginBottom: '14px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="calendar" size={26} />
            </span>
            <span>Batch Planner Studio</span>
          </h1>
          <p className="page-subtitle">
            Drag active students into trainer time slots — duplicate slots, prevent time clashes, and broadcast WhatsApp schedules.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <label
            className="glass-panel"
            style={{
              padding: '7px 12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontSize: '12.5px',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            <App3DIcon name="whatsapp" size={16} />
            <span>Auto-send WhatsApp on Save</span>
            <input
              type="checkbox"
              checked={autoSendWhatsApp}
              onChange={(e) => setAutoSendWhatsApp(e.target.checked)}
              style={{ accentColor: 'var(--success)', width: '15px', height: '15px', cursor: 'pointer' }}
            />
          </label>

          <button
            type="button"
            className={showWorkloadGraph ? 'btn-primary glass-btn-sm' : 'glass-btn'}
            onClick={() => setShowWorkloadGraph((v) => !v)}
            title="Toggle Trainer Workload & Daily Teaching Hours Graph"
          >
            <BarChart3 size={15} />
            <span>Workload Graph</span>
          </button>

          {(canAdd || canEdit) && (
            <button
              type="button"
              className="glass-btn"
              onClick={() => {
                setPredictTab(smartPredictions.existingMatches.length > 0 ? 'existing' : 'new');
                setShowPredictModal(true);
              }}
              style={{
                borderColor: 'var(--primary)',
                color: 'var(--primary)',
                fontWeight: 700,
              }}
              title="Auto-match unassigned students to open slots or recommend clash-free new batches"
            >
              <AiMascotAvatar size={18} variant="head" animated={false} />
              <span>
                Smart Predict
                {smartPredictions.existingMatches.length + smartPredictions.newBatchSuggestions.length > 0
                  ? ` (${smartPredictions.existingMatches.length + smartPredictions.newBatchSuggestions.length})`
                  : ''}
              </span>
            </button>
          )}

          {canAdd && (
            <button type="button" className="glass-btn" onClick={() => openNewSlotModal()}>
              <Plus size={15} />
              <span>New Batch Slot</span>
            </button>
          )}

          {(canAdd || canEdit) && (
            <button
              type="button"
              className="btn-primary"
              disabled={publishing || dirtyBatches.length === 0}
              onClick={handlePublishAll}
              style={{ opacity: dirtyBatches.length === 0 ? 0.65 : 1 }}
            >
              {publishing ? <AppLoader variant="button" /> : <AiMascotAvatar size={18} variant="head" animated={false} />}
              <span>
                {publishing
                  ? 'Publishing...'
                  : `Save & Publish ✓${dirtyBatches.length > 0 ? ` (${dirtyBatches.length})` : ''}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Live Stats + Filter Strip */}
      <div className="glass-panel" style={{ padding: '12px 16px', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="quick-pill active" style={{ cursor: 'default' }}>
              Active Pool: {filteredPoolStudents.length}
            </span>
            <span className="quick-pill" style={{ cursor: 'default' }}>
              Trainers: {visibleStaffColumns.length}
            </span>
            <span className="quick-pill" style={{ cursor: 'default' }}>
              Slots: {visibleBatches.length}
            </span>
            {dirtyBatches.length > 0 && (
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  background: 'var(--warning-badge-bg)',
                  border: '1px solid var(--warning-badge-border)',
                  color: 'var(--warning)',
                }}
              >
                {dirtyBatches.length} Unsaved Draft{dirtyBatches.length === 1 ? '' : 's'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', background: 'var(--bg-main)', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
              <button
                type="button"
                className={`quick-pill${viewMode === 'staff' ? ' active' : ''}`}
                onClick={() => setViewMode('staff')}
              >
                <Users size={13} /> By Staff (Columns)
              </button>
              <button
                type="button"
                className={`quick-pill${viewMode === 'course' ? ' active' : ''}`}
                onClick={() => setViewMode('course')}
              >
                <Layers size={13} /> By Course (Grid)
              </button>
            </div>
          </div>
        </div>

        {/* Search + Package + Time Filters */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: '180px' }}>
            <App3DIcon
              name="search"
              size={14}
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="glass-input"
              placeholder="Search student, enroll no, batch, trainer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '32px', height: '36px', fontSize: '12.5px' }}
            />
          </div>

          <select
            className="glass-input"
            value={selectedPackageFilter}
            onChange={(e) => setSelectedPackageFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '160px', height: '36px', fontSize: '12.5px' }}
          >
            <option value="all">All Packages</option>
            {packages.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.package_name}
              </option>
            ))}
          </select>

          <select
            className="glass-input"
            value={selectedTimeFilter}
            onChange={(e) => setSelectedTimeFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '155px', height: '36px', fontSize: '12.5px' }}
          >
            <option value="all">All Time Slots</option>
            {timeFilterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {(selectedCourseFilter !== 'all' || selectedTimeFilter !== 'all' || selectedPackageFilter !== 'all' || searchTerm) && (
            <button
              type="button"
              className="glass-btn glass-btn-sm"
              onClick={() => {
                setSelectedCourseFilter('all');
                setSelectedTimeFilter('all');
                setSelectedPackageFilter('all');
                setSearchTerm('');
              }}
              style={{ color: 'var(--danger)' }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Course Quick Pills */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className={`quick-pill${selectedCourseFilter === 'all' ? ' active' : ''}`}
            onClick={() => setSelectedCourseFilter('all')}
          >
            All Courses ({courses.length})
          </button>
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`quick-pill${selectedCourseFilter === String(c.id) ? ' active' : ''}`}
              onClick={() => setSelectedCourseFilter((prev) => (prev === String(c.id) ? 'all' : String(c.id)))}
            >
              {c.course_name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Studio: Left Active Pending Pool + Right Interactive Scheduler */}
      {showWorkloadGraph && trainerWorkloadStats.length > 0 && (
        <div className="glass-panel" style={{ padding: '14px 16px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <BarChart3 size={16} style={{ color: 'var(--primary)' }} />
              <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Trainer Workload &amp; Daily Teaching Hours
              </h3>
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Click any trainer bar to filter the board
              </span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '11px', fontWeight: 700 }}>
              <span style={{ color: 'var(--success)' }}>&bull; &lt;4h Available</span>
              <span style={{ color: 'var(--warning)' }}>&bull; 4–6h Balanced</span>
              <span style={{ color: 'var(--danger)' }}>&bull; &gt;6h High Load</span>
              {selectedTrainerFilter !== null && (
                <button
                  type="button"
                  className="quick-pill active"
                  onClick={() => setSelectedTrainerFilter(null)}
                  style={{ fontSize: '11px', padding: '2px 8px' }}
                >
                  Clear Trainer Filter &times;
                </button>
              )}
            </div>
          </div>

          <div className="responsive-grid-2" style={{ gap: '10px 18px' }}>
            {trainerWorkloadStats.map((row) => {
              const barColor =
                row.dailyHours > 6
                  ? 'var(--danger)'
                  : row.dailyHours >= 4
                  ? 'var(--warning)'
                  : 'var(--success)';
              const widthPct = Math.min(100, Math.round((row.dailyHours / maxWorkloadHours) * 100));
              const isSelected = selectedTrainerFilter === row.staffId;

              return (
                <button
                  key={row.staffId}
                  type="button"
                  onClick={() =>
                    setSelectedTrainerFilter((prev) => (prev === row.staffId ? null : row.staffId))
                  }
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    background: isSelected ? 'var(--primary-muted)' : 'var(--bg-main)',
                    border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-glass)'}`,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {row.name}
                    </span>
                    <span style={{ fontWeight: 800, color: barColor, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {row.dailyHours.toFixed(1)} hrs/day &bull; {row.slotCount} slot{row.slotCount === 1 ? '' : 's'} &bull; {row.totalStudents} stu
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '7px', borderRadius: '999px', background: 'var(--border-glass)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.max(row.dailyHours > 0 ? 6 : 0, widthPct)}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: barColor,
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="planner-split-layout">
        {/* LEFT: Pending Students Pool */}
        <div className="glass-panel planner-pool-panel">
          <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Pending Students Pool
                </h3>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Active students only &bull; Drag to any slot
                </span>
              </div>
              <span className="pos-code-pill">
                {poolSearchQuery.trim() || poolFreeOnly
                  ? `${filteredPoolStudents.length} / ${pendingStudents.length}`
                  : filteredPoolStudents.length}
              </span>
            </div>

            {/* Sticky Search Bar inside Pending Pool */}
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                className="glass-input"
                placeholder="Search student name, enroll no, course..."
                value={poolSearchQuery}
                onChange={(e) => setPoolSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && poolSearchQuery) {
                    e.stopPropagation();
                    setPoolSearchQuery('');
                  }
                }}
                style={{
                  paddingLeft: '30px',
                  paddingRight: poolSearchQuery ? '28px' : '10px',
                  height: '34px',
                  fontSize: '12.5px',
                }}
              />
              {poolSearchQuery && (
                <button
                  type="button"
                  onClick={() => setPoolSearchQuery('')}
                  aria-label="Clear pool search"
                  title="Clear pool search"
                  style={{
                    position: 'absolute',
                    right: '7px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '18px',
                    height: '18px',
                    borderRadius: '9999px',
                    border: 'none',
                    background: 'var(--bg-card)',
                    color: 'var(--text-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Free Only & Quick Clear Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`quick-pill${poolFreeOnly ? ' active' : ''}`}
                onClick={() => setPoolFreeOnly((prev) => !prev)}
                style={{ fontSize: '11px', padding: '3px 9px' }}
              >
                Free Only
              </button>
              {(poolSearchQuery.trim() !== '' || poolFreeOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setPoolSearchQuery('');
                    setPoolFreeOnly(false);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--danger)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                >
                  Clear Pool Filter
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '2px' }}>
            {filteredPoolStudents.length === 0 ? (
              <EmptyState
                icon="conference-call"
                title="No Pending Students"
                description="No active students match the active course/package/search filter."
              />
            ) : (
              filteredPoolStudents.map((stu) => {
                const name = studentFullName(stu);
                const courseBadges = getStudentCourseBadges(stu);
                const busySlot = getStudentBusySlot(stu);
                const enrolledBatches = plannerBatches.filter(
                  (b) =>
                    !['completed', 'cancelled'].includes(b.status.toLowerCase()) &&
                    b.students.some((ms) => Number(ms.id) === Number(stu.id))
                );
                const pendingCourseIds = courseBadges
                  .filter((c) => c.status !== 'completed')
                  .map((c) => Number(c.id));
                const recommendedSlot = findRecommendedSlot(Number(stu.id), pendingCourseIds);
                const initials = name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0] || '')
                  .join('')
                  .toUpperCase() || 'S';

                return (
                  <div
                    key={stu.id}
                    draggable
                    onDragStart={(e) => {
                      setDragPayload({ studentId: Number(stu.id), fromBatchKey: null });
                      e.dataTransfer.setData(
                        'application/json',
                        JSON.stringify({ studentId: Number(stu.id), fromBatchKey: null })
                      );
                    }}
                    onDragEnd={() => {
                      setDragPayload(null);
                      setHoverDropKey(null);
                    }}
                    style={{
                      padding: '10px 11px',
                      borderRadius: '10px',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-glass)',
                      cursor: 'grab',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '8px',
                            background: 'var(--primary-muted)',
                            color: 'var(--primary)',
                            fontSize: '11px',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {stu.enrollment_no || stu.student_code || 'No ID'}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                        {busySlot ? (
                          <span
                            title={`Busy in ${busySlot.batch_name}`}
                            style={{
                              padding: '2px 7px',
                              borderRadius: '9999px',
                              fontSize: '10px',
                              fontWeight: 700,
                              background: 'var(--warning-badge-bg)',
                              color: 'var(--warning)',
                              border: '1px solid var(--warning-badge-border)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Busy: {busySlot.start_time}–{busySlot.end_time}
                          </span>
                        ) : (
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: '9999px',
                              fontSize: '10px',
                              fontWeight: 700,
                              background: 'var(--success-badge-bg)',
                              color: 'var(--success)',
                              border: '1px solid var(--success-badge-border)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Free
                          </span>
                        )}

                        {(canAdd || canEdit) && (
                          <button
                            type="button"
                            className="glass-btn glass-btn-sm"
                            title="Quick assign student to a slot"
                            onClick={() => setAssignStudentTarget(stu)}
                            style={{ width: '26px', height: '26px', padding: 0 }}
                          >
                            <UserPlus size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                      {stu.package?.package_name && (
                        <span
                          style={{
                            padding: '1px 6px',
                            borderRadius: '5px',
                            fontSize: '10px',
                            fontWeight: 800,
                            background: 'var(--primary-muted)',
                            color: 'var(--primary)',
                            border: '1px solid var(--primary-glow)',
                          }}
                        >
                          {stu.package.package_name}
                        </span>
                      )}
                      {courseBadges.map((cb) => {
                        const isMatched = selectedCourseFilter !== 'all' && String(cb.id) === selectedCourseFilter;
                        const isDone = cb.status === 'completed';
                        return (
                          <span
                            key={cb.id}
                            style={{
                              padding: '1px 6px',
                              borderRadius: '5px',
                              fontSize: '10px',
                              fontWeight: isMatched ? 800 : 600,
                              background: isDone
                                ? 'var(--success-badge-bg)'
                                : isMatched
                                ? 'var(--warning-badge-bg)'
                                : 'var(--bg-card)',
                              color: isDone
                                ? 'var(--success)'
                                : isMatched
                                ? 'var(--warning)'
                                : 'var(--text-secondary)',
                              border: `1px solid ${
                                isDone
                                  ? 'var(--success-badge-border)'
                                  : isMatched
                                  ? 'var(--warning-badge-border)'
                                  : 'var(--border-glass)'
                              }`,
                              opacity: isDone ? 0.65 : 1,
                              textDecoration: isDone ? 'line-through' : 'none',
                            }}
                          >
                            {cb.course_name}
                          </span>
                        );
                      })}
                    </div>

                    {/* Full Currently Enrolled Batch Details (2-Line Compact Card, Zero Clipping) */}
                    {enrolledBatches.length > 0 && (
                      <div
                        style={{
                          padding: '7px 8px',
                          borderRadius: '8px',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-glass)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ fontSize: '9.5px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)' }}>
                          Currently Enrolled ({enrolledBatches.length})
                        </div>
                        {enrolledBatches.map((eb) => {
                          const rawMatch = (stu.batches || []).find((sb) => Number(sb.id) === Number(eb.id));
                          const trainerName =
                            eb.trainer_name ||
                            staffList.find((st) => Number(st.id) === Number(eb.trainer_id))?.name ||
                            rawMatch?.trainer?.name ||
                            'Unassigned';
                          return (
                            <div
                              key={eb.draftKey}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: 'var(--bg-main)',
                                border: '1px solid var(--border-glass)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                              }}
                            >
                              {/* Line 1: Bold Batch Code/Name + Subtle Course Tag */}
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--primary)', lineHeight: 1.25 }}>
                                  {eb.batch_name}
                                </span>
                                <span
                                  style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: 'var(--text-secondary)',
                                    background: 'var(--bg-card)',
                                    border: '1px solid var(--border-glass)',
                                    padding: '1px 6px',
                                    borderRadius: '9999px',
                                  }}
                                >
                                  {eb.course_name}
                                </span>
                              </div>

                              {/* Line 2: Trainer/Staff Name + Full Unclipped Time Badge */}
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '10.5px',
                                    fontWeight: 600,
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  <User size={11} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                                  <span>{trainerName}</span>
                                </span>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    padding: '1px 6px',
                                    borderRadius: '5px',
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    background: 'var(--primary-muted)',
                                    color: 'var(--primary)',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <Clock size={10} />
                                  <span>{fmtTime12(eb.start_time)} – {fmtTime12(eb.end_time)}</span>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Smart Auto-Recommend Slot + 1-Click Assign */}
                    {recommendedSlot && (canAdd || canEdit) && (
                      <div
                        style={{
                          padding: '6px 8px',
                          borderRadius: '8px',
                          background: 'var(--primary-muted)',
                          border: '1px solid var(--primary-glow)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <AiMascotAvatar size={15} variant="head" animated={false} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              Best Match: {fmtTime12(recommendedSlot.start_time)}–{fmtTime12(recommendedSlot.end_time)} &bull; {recommendedSlot.course_name} ({recommendedSlot.trainer_name.split(' ')[0]})
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-primary glass-btn-sm"
                          onClick={() => handleAssignStudent(Number(stu.id), recommendedSlot.draftKey)}
                          style={{ height: '24px', padding: '0 8px', fontSize: '10.5px', flexShrink: 0 }}
                        >
                          Assign
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: Interactive Multi-Staff / Multi-Course Board */}
        <div className="planner-board-panel">
          {viewMode === 'staff' ? (
            visibleStaffColumns.length === 0 ? (
              <div className="glass-panel">
                <EmptyState
                  icon="manager"
                  title="No Eligible Trainers Found"
                  description="Map courses to staff inside Staff Management -> Edit Instructor Profile, or clear filters."
                />
              </div>
            ) : (
              <div className="planner-trainer-board">
                {visibleStaffColumns.map((stf) => {
                  const stfBatches = visibleBatches
                    .filter((b) => Number(b.trainer_id) === Number(stf.id))
                    .sort((a, b) => a.start_time.localeCompare(b.start_time));

                  return (
                    <div key={stf.id} className="glass-panel planner-column">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', paddingBottom: '10px', borderBottom: '1px solid var(--border-glass)' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: '14.5px', color: 'var(--text-primary)' }}>
                            {stf.name}
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                            {stf.designation || 'Trainer'} &bull; {stfBatches.length} slot{stfBatches.length === 1 ? '' : 's'}
                          </div>
                          {stf.courses && stf.courses.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                              {stf.courses.map((c) => (
                                <span
                                  key={c.id}
                                  style={{
                                    padding: '1px 6px',
                                    borderRadius: '9999px',
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    background:
                                      String(c.id) === selectedCourseFilter
                                        ? 'var(--primary)'
                                        : 'var(--primary-muted)',
                                    color:
                                      String(c.id) === selectedCourseFilter
                                        ? 'var(--btn-primary-text)'
                                        : 'var(--primary)',
                                  }}
                                >
                                  {c.course_name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {canAdd && (
                          <button
                            type="button"
                            className="glass-btn glass-btn-sm"
                            title={`Add batch slot for ${stf.name}`}
                            onClick={() =>
                              openNewSlotModal({
                                trainer_id: String(stf.id),
                                course_id:
                                  selectedCourseFilter !== 'all'
                                    ? selectedCourseFilter
                                    : stf.courses?.[0]?.id
                                    ? String(stf.courses[0].id)
                                    : undefined,
                              })
                            }
                          >
                            <Plus size={12} /> Slot
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                        {stfBatches.length === 0 ? (
                          <div
                            style={{
                              padding: '18px 12px',
                              borderRadius: '10px',
                              border: '1px dashed var(--border-glass)',
                              textAlign: 'center',
                              fontSize: '12px',
                              color: 'var(--text-muted)',
                            }}
                          >
                            No scheduled slots matching filters.
                          </div>
                        ) : (
                          stfBatches.map(renderBatchCard)
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : visibleCourseGroups.length === 0 ? (
            <div className="glass-panel">
              <EmptyState
                icon="books"
                title="No Course Slots Found"
                description="Create a new batch slot to schedule multiple time batches for any course."
                actionLabel={canAdd ? '+ New Batch Slot' : undefined}
                onAction={canAdd ? () => openNewSlotModal() : undefined}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {visibleCourseGroups.map((course) => {
                const cBatches = visibleBatches
                  .filter((b) => Number(b.course_id) === Number(course.id))
                  .sort((a, b) => a.start_time.localeCompare(b.start_time));

                return (
                  <div key={course.id} className="glass-panel" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <App3DIcon name="books" size={20} />
                        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {course.course_name}
                        </h3>
                        <span className="pos-code-pill">{cBatches.length} slot{cBatches.length === 1 ? '' : 's'}</span>
                      </div>
                      {canAdd && (
                        <button
                          type="button"
                          className="glass-btn glass-btn-sm"
                          onClick={() => openNewSlotModal({ course_id: String(course.id) })}
                        >
                          <Plus size={13} /> Add Time Slot
                        </button>
                      )}
                    </div>
                    <div className="responsive-grid-3" style={{ gap: '12px' }}>
                      {cBatches.map(renderBatchCard)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Assign Modal (Touch / Mobile Fallback) */}
      {assignStudentTarget && (
        <div className="forgot-overlay" style={{ zIndex: 3100, padding: '16px' }}>
          <div className="modern-modal-shell" style={{ maxWidth: '480px' }}>
            <div className="modern-modal-header">
              <div className="modern-modal-title-group">
                <div className="modern-modal-icon">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Assign {studentFullName(assignStudentTarget)}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Pick an active or draft batch slot
                  </p>
                </div>
              </div>
              <button type="button" className="icon-button" onClick={() => setAssignStudentTarget(null)}>
                <X size={17} />
              </button>
            </div>
            <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {plannerBatches.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Create a batch slot first.</p>
              ) : (
                plannerBatches.map((card) => {
                  const chk = validateStudentDrop(Number(assignStudentTarget.id), card);
                  return (
                    <button
                      key={card.draftKey}
                      type="button"
                      className="glass-panel"
                      disabled={!chk.ok}
                      onClick={() => {
                        handleAssignStudent(Number(assignStudentTarget.id), card.draftKey);
                        setAssignStudentTarget(null);
                      }}
                      style={{
                        padding: '10px 12px',
                        textAlign: 'left',
                        cursor: chk.ok ? 'pointer' : 'not-allowed',
                        opacity: chk.ok ? 1 : 0.6,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                          {card.batch_name} ({card.course_name})
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          {card.trainer_name} &bull; {fmtTime12(card.start_time)}–{fmtTime12(card.end_time)} ({card.students.length}/{card.max_students})
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: chk.ok ? 'var(--success)' : 'var(--danger)',
                          flexShrink: 0,
                        }}
                      >
                        {chk.ok ? 'Assign +' : chk.message}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* + New Batch Slot Modal */}
      {showSlotModal && (
        <div className="forgot-overlay" style={{ zIndex: 3100, padding: '16px' }}>
          <div className="modern-modal-shell" style={{ maxWidth: '580px' }}>
            <div className="modern-modal-header">
              <div className="modern-modal-title-group">
                <div className="modern-modal-icon">
                  <Calendar size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Schedule New Batch Slot
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Auto-suggests eligible and free trainers for this course and timing.
                  </p>
                </div>
              </div>
              <button type="button" className="icon-button" onClick={() => setShowSlotModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleStageNewSlot} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
              <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="responsive-grid-2" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Course <span className="required-star">*</span></label>
                    <select
                      className="glass-input"
                      required
                      value={slotForm.course_id}
                      onChange={(e) => {
                        const cid = e.target.value;
                        const cName = courses.find((c) => String(c.id) === cid)?.course_name || 'Batch';
                        setSlotForm((prev) => ({
                          ...prev,
                          course_id: cid,
                          batch_name: prev.nameTouched ? prev.batch_name : `${cName} (${fmtTime12(prev.start_time)})`,
                        }));
                      }}
                    >
                      <option value="">Select Course...</option>
                      {courses.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Batch Name <span className="required-star">*</span></label>
                    <input
                      type="text"
                      className="glass-input"
                      required
                      value={slotForm.batch_name}
                      onChange={(e) =>
                        setSlotForm((prev) => ({ ...prev, batch_name: e.target.value, nameTouched: true }))
                      }
                      placeholder="e.g. Python (10:00 AM)"
                    />
                  </div>
                </div>

                {/* Quick Time Presets */}
                <div className="form-group">
                  <label className="form-label">Quick Time Slots</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {TIME_PRESETS.map((p) => {
                      const active = slotForm.start_time === p.start && slotForm.end_time === p.end;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          className={`quick-pill${active ? ' active' : ''}`}
                          onClick={() => {
                            const cName = courses.find((c) => String(c.id) === slotForm.course_id)?.course_name || 'Batch';
                            setSlotForm((prev) => ({
                              ...prev,
                              start_time: p.start,
                              end_time: p.end,
                              batch_name: prev.nameTouched ? prev.batch_name : `${cName} (${fmtTime12(p.start)})`,
                            }));
                          }}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="responsive-grid-4" style={{ gap: '10px' }}>
                  <div className="form-group">
                    <label className="form-label">Start Time <span className="required-star">*</span></label>
                    <input
                      type="time"
                      className="glass-input"
                      required
                      value={slotForm.start_time}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, start_time: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Time <span className="required-star">*</span></label>
                    <input
                      type="time"
                      className="glass-input"
                      required
                      value={slotForm.end_time}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, end_time: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date <span className="required-star">*</span></label>
                    <input
                      type="date"
                      className="glass-input"
                      required
                      value={slotForm.start_date}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="glass-input"
                      value={slotForm.end_date}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="responsive-grid-3" style={{ gap: '10px' }}>
                  <div className="form-group">
                    <label className="form-label">Max Students</label>
                    <input
                      type="number"
                      className="glass-input"
                      min={1}
                      max={100}
                      value={slotForm.max_students}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, max_students: Number(e.target.value) || 12 }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room / Lab</label>
                    <input
                      type="text"
                      className="glass-input"
                      value={slotForm.room_name}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, room_name: e.target.value }))}
                      placeholder="e.g. Lab 1"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="glass-input"
                      value={slotForm.status}
                      onChange={(e) => setSlotForm((prev) => ({ ...prev, status: e.target.value as 'Active' | 'Upcoming' }))}
                    >
                      <option value="Active">Active</option>
                      <option value="Upcoming">Upcoming</option>
                    </select>
                  </div>
                </div>

                {/* Smart Trainer Picker */}
                <div className="form-group">
                  <label className="form-label">Select Trainer (Eligible &amp; Free Suggested First) <span className="required-star">*</span></label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '165px', overflowY: 'auto' }}>
                    {sortedModalTrainers.map(({ staff: stf, eligible, conflict }) => {
                      const isSelected = slotForm.trainer_id === String(stf.id);
                      return (
                        <button
                          key={stf.id}
                          type="button"
                          disabled={Boolean(conflict)}
                          onClick={() => setSlotForm((prev) => ({ ...prev, trainer_id: String(stf.id) }))}
                          style={{
                            padding: '8px 11px',
                            borderRadius: '9px',
                            border: `1px solid ${
                              isSelected
                                ? 'var(--primary)'
                                : conflict
                                ? 'var(--danger-badge-border)'
                                : eligible
                                ? 'var(--success-badge-border)'
                                : 'var(--border-glass)'
                            }`,
                            background: isSelected
                              ? 'var(--primary-muted)'
                              : conflict
                              ? 'var(--danger-badge-bg)'
                              : 'var(--bg-main)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: conflict ? 'not-allowed' : 'pointer',
                            opacity: conflict ? 0.65 : 1,
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                              {stf.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                              {stf.designation || 'Trainer'}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: conflict
                                ? 'var(--danger)'
                                : eligible
                                ? 'var(--success)'
                                : 'var(--text-muted)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {conflict
                              ? `Busy (${conflict.batch_name} ${fmtTime12(conflict.start_time)})`
                              : eligible
                              ? '✓ Eligible & Free'
                              : 'Free (Other Skill)'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="modern-modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowSlotModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <Plus size={15} />
                  <span>Add Draft Slot</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Smart Batch Predictor Portal Modal */}
      {showPredictModal &&
        createPortal(
          <div
            onClick={() => setShowPredictModal(false)}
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
              aria-label="Smart Batch Predictor"
              style={{
                width: 'min(820px, 100%)',
                maxHeight: '88vh',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Modal Header */}
              <div className="modern-modal-header">
                <div className="modern-modal-title-group">
                  <div className="modern-modal-icon" style={{ background: 'var(--primary-muted)', color: 'var(--primary)' }}>
                    <AiMascotAvatar size={24} variant="head" animated={false} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      Smart Batch Predictor
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Stage clash-free assignments into drafts — review on the board and click Save &amp; Publish ✓.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setShowPredictModal(false)}
                  aria-label="Close Smart Batch Predictor"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Tabs Bar */}
              <div
                style={{
                  padding: '10px 20px',
                  borderBottom: '1px solid var(--border-glass)',
                  background: 'var(--bg-card)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'inline-flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`quick-pill${predictTab === 'existing' ? ' active' : ''}`}
                    onClick={() => setPredictTab('existing')}
                    style={{ padding: '6px 13px', fontSize: '12.5px', fontWeight: 700 }}
                  >
                    Assign to Existing Batches ({smartPredictions.existingMatches.length})
                  </button>
                  <button
                    type="button"
                    className={`quick-pill${predictTab === 'new' ? ' active' : ''}`}
                    onClick={() => setPredictTab('new')}
                    style={{ padding: '6px 13px', fontSize: '12.5px', fontWeight: 700 }}
                  >
                    Recommend New Batches ({smartPredictions.newBatchSuggestions.length})
                  </button>
                </div>

                {predictTab === 'existing' && smartPredictions.existingMatches.length > 0 && (canAdd || canEdit) && (
                  <button
                    type="button"
                    className="btn-primary glass-btn-sm"
                    onClick={handleAssignAllSafeMatches}
                  >
                    <CheckCircle2 size={14} />
                    <span>Assign All Safe Matches ({smartPredictions.existingMatches.length})</span>
                  </button>
                )}
              </div>

              {/* Modal Body */}
              <div
                className="modern-modal-body"
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  padding: '16px 20px',
                }}
              >
                {predictTab === 'existing' ? (
                  smartPredictions.existingMatches.length === 0 ? (
                    <EmptyState
                      icon="checkmark"
                      title="No Open Existing-Batch Matches"
                      description="All pending student courses either already have batches, conflict on time slots, or need a new batch recommendation."
                      actionLabel={
                        smartPredictions.newBatchSuggestions.length > 0
                          ? `View ${smartPredictions.newBatchSuggestions.length} New Batch Suggestion(s)`
                          : undefined
                      }
                      onAction={
                        smartPredictions.newBatchSuggestions.length > 0
                          ? () => setPredictTab('new')
                          : undefined
                      }
                    />
                  ) : (
                    smartPredictions.existingMatches.map((m) => (
                      <div
                        key={m.key}
                        className="glass-panel"
                        style={{
                          padding: '12px 14px',
                          background: 'var(--bg-main)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: '1 1 280px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '13.5px', color: 'var(--text-primary)' }}>
                              {studentFullName(m.student)}
                            </strong>
                            <span style={{ fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                              {m.student.enrollment_no || m.student.student_code || 'No ID'}
                            </span>
                            <span
                              style={{
                                padding: '2px 7px',
                                borderRadius: '9999px',
                                fontSize: '10.5px',
                                fontWeight: 700,
                                background: 'var(--warning-badge-bg)',
                                color: 'var(--warning)',
                                border: '1px solid var(--warning-badge-border)',
                              }}
                            >
                              Needs: {m.courseName}
                            </span>
                          </div>

                          <div
                            style={{
                              marginTop: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              flexWrap: 'wrap',
                              fontSize: '12px',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <span>
                              Match: <strong style={{ color: 'var(--primary)' }}>{m.batch.batch_name}</strong>
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <User size={11} /> {m.batch.trainer_name}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '1px 6px',
                                borderRadius: '5px',
                                background: 'var(--primary-muted)',
                                color: 'var(--primary)',
                                fontWeight: 700,
                                fontSize: '11px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <Clock size={10} /> {fmtTime12(m.batch.start_time)} – {fmtTime12(m.batch.end_time)}
                            </span>
                            <span
                              style={{
                                padding: '1px 7px',
                                borderRadius: '9999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                background: 'var(--success-badge-bg)',
                                color: 'var(--success)',
                                border: '1px solid var(--success-badge-border)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {m.seatsLeftBefore} seats free ({m.occupiedBefore}/{m.maxStudents})
                            </span>
                          </div>
                        </div>

                        {(canAdd || canEdit) && (
                          <button
                            type="button"
                            className="btn-primary glass-btn-sm"
                            onClick={() => {
                              handleAssignStudent(Number(m.student.id), m.batch.draftKey);
                              triggerToast(
                                `Added ${studentFullName(m.student)} to "${m.batch.batch_name}" draft.`,
                                'success'
                              );
                            }}
                          >
                            <UserPlus size={13} />
                            <span>Assign</span>
                          </button>
                        )}
                      </div>
                    ))
                  )
                ) : smartPredictions.newBatchSuggestions.length === 0 ? (
                  <EmptyState
                    icon="calendar"
                    title="No New Batch Suggestions Needed"
                    description="Either all waiting students already fit open batches or no clash-free eligible trainer slots exist."
                  />
                ) : (
                  smartPredictions.newBatchSuggestions.map((sug) => (
                    <div
                      key={sug.key}
                      className="glass-panel"
                      style={{
                        padding: '14px 16px',
                        background: 'var(--bg-main)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                        <div style={{ minWidth: 0, flex: '1 1 280px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span className="pos-code-pill" style={{ fontSize: '12px', fontWeight: 800 }}>
                              {sug.courseName}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                background: 'var(--primary-muted)',
                                color: 'var(--primary)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <Clock size={12} /> {fmtTime12(sug.startTime)} – {fmtTime12(sug.endTime)}
                            </span>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: '9999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                background: 'var(--success-badge-bg)',
                                color: 'var(--success)',
                                border: '1px solid var(--success-badge-border)',
                              }}
                            >
                              {sug.matchedStudents.length} Waiting Student{sug.matchedStudents.length === 1 ? '' : 's'} Free
                            </span>
                          </div>

                          <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <User size={12} style={{ color: 'var(--primary)' }} />
                            <span>
                              Suggested Trainer: <strong style={{ color: 'var(--text-primary)' }}>{sug.trainer.name}</strong>
                            </span>
                            {sug.trainer.designation && (
                              <span style={{ color: 'var(--text-muted)' }}>({sug.trainer.designation})</span>
                            )}
                          </div>
                        </div>

                        {canAdd && (
                          <button
                            type="button"
                            className="btn-primary glass-btn-sm"
                            onClick={() => handleCreatePredictedDraftBatch(sug)}
                          >
                            <Plus size={14} />
                            <span>Create Draft Batch</span>
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                        {sug.matchedStudents.map((stu) => (
                          <span
                            key={stu.id}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '9999px',
                              fontSize: '11px',
                              fontWeight: 600,
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border-glass)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {studentFullName(stu)} ({stu.enrollment_no || stu.student_code || 'No ID'})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="modern-modal-footer">
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginRight: 'auto' }}>
                  {dirtyBatches.length > 0
                    ? `${dirtyBatches.length} unsaved draft(s) ready — click Save & Publish ✓ on the board.`
                    : 'Drafts remain unsaved until you click Save & Publish ✓.'}
                </span>
                <button type="button" className="btn-secondary" onClick={() => setShowPredictModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default BatchPlannerTab;
