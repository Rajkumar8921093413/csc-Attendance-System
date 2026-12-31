import { apiFetch, handleApiError } from '../utils/api';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface PlannerCourse {
  id: number;
  course_name: string;
  duration?: string | null;
  total_hours?: number | null;
  level?: string | null;
  status?: string | null;
}

export interface PlannerPackage {
  id: number;
  package_name: string;
  status?: string | null;
  courses: PlannerCourse[];
}

export interface PlannerBatchStudent {
  id: number;
  first_name: string;
  last_name?: string | null;
  student_code?: string;
  enrollment_no?: string | null;
  common_ent_no?: string | null;
  mobile?: string | null;
  package_id?: number | null;
  status?: string;
  course_progress_status?: 'pending' | 'in_progress' | 'completed';
  course_completed_at?: string | null;
}

export interface PlannerBatch {
  id: number;
  batch_name: string;
  course_id: number;
  trainer_id: number;
  room_name?: string | null;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  max_students: number;
  status: 'Active' | 'Upcoming' | 'Completed' | 'Cancelled' | string;
  course?: { id: number; course_name: string } | null;
  trainer?: { id: number; name: string; staff_code?: string; designation?: string } | null;
  students: PlannerBatchStudent[];
}

export interface PlannerStaff {
  id: number;
  name: string;
  staff_code?: string;
  designation?: string;
  department?: string;
  mobile?: string;
  status?: string;
  shift_time_from?: string | null;
  shift_time_to?: string | null;
  courses: PlannerCourse[];
  batches?: PlannerBatch[];
}

export interface PlannerStudentProgress {
  id?: number;
  student_id: number;
  course_id: number;
  batch_id?: number | null;
  status: 'pending' | 'in_progress' | 'completed';
  completed_by_staff_id?: number | null;
  completed_at?: string | null;
}

export interface PlannerStudent {
  id: number;
  first_name: string;
  last_name?: string | null;
  student_code?: string;
  enrollment_no?: string | null;
  common_ent_no?: string | null;
  mobile?: string | null;
  package_id?: number | null;
  status?: string;
  category?: string;
  package?: {
    id: number;
    package_name: string;
    courses: PlannerCourse[];
  } | null;
  batches: Array<{
    id: number;
    batch_name: string;
    course_id: number;
    trainer_id: number;
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
    status: string;
    trainer?: { id: number; name: string } | null;
    course?: { id: number; course_name: string } | null;
  }>;
  course_progress?: PlannerStudentProgress[];
}

export interface BatchPlannerBootstrapResponse {
  courses: PlannerCourse[];
  packages: PlannerPackage[];
  staff: PlannerStaff[];
  batches: PlannerBatch[];
  pending_students: PlannerStudent[];
}

export interface StagedBatchPayload {
  id?: number;
  batch_name: string;
  course_id: number;
  trainer_id: number;
  room_name?: string | null;
  start_date: string;
  end_date?: string | null;
  start_time: string;
  end_time: string;
  max_students: number;
  status?: string;
  student_ids: number[];
}

export interface StudentCourseProgressItem {
  course_id: number;
  course_name: string;
  duration?: string | null;
  total_hours?: number | null;
  status: 'pending' | 'in_progress' | 'completed' | string;
  completed_at?: string | null;
  completed_by_staff_name?: string | null;
  batch_id?: number | null;
  batch_name?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  trainer_name?: string | null;
}

export const batchPlannerService = {
  async bootstrap(
    includeCompleted: boolean = false,
    signal?: AbortSignal
  ): Promise<BatchPlannerBootstrapResponse> {
    const url = new URL(`${API_URL}/batch-planner/bootstrap`, window.location.origin);
    if (includeCompleted) url.searchParams.append('include_completed', '1');
    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to load batch planner data.');
    }
    return await response.json();
  },

  async publishBatches(payload: {
    batches: StagedBatchPayload[];
    send_whatsapp: boolean;
  }): Promise<{
    success: boolean;
    message: string;
    batches: PlannerBatch[];
    newly_assigned_count: number;
    whatsapp_summary: {
      enabled: boolean;
      total_targets: number;
      sent: number;
      skipped: number;
      failed: number;
    };
  }> {
    const response = await apiFetch(`${API_URL}/batch-planner/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to publish planned batches.');
    }
    return await response.json();
  },

  async toggleCompletion(payload: {
    batch_id: number;
    student_ids: number[];
    completed: boolean;
    staff_id?: number;
  }): Promise<{
    success: boolean;
    batch_id: number;
    batch_status: string;
    batch_auto_closed: boolean;
    completed_count: number;
    total_students: number;
  }> {
    const response = await apiFetch(`${API_URL}/batch-planner/toggle-completion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update course completion.');
    }
    return await response.json();
  },

  async sendBatchWhatsapp(payload: {
    batch_id: number;
    student_ids?: number[];
  }): Promise<{
    success: boolean;
    summary: { total: number; sent: number; skipped: number; failed: number };
    results: Array<{ student_id: number; name: string; status: string; error?: string | null }>;
  }> {
    const response = await apiFetch(`${API_URL}/batch-planner/send-whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to send batch WhatsApp notices.');
    }
    return await response.json();
  },

  async getStudentCourseProgress(
    studentId: string | number,
    signal?: AbortSignal
  ): Promise<{
    student_id: number;
    package_name?: string | null;
    courses: StudentCourseProgressItem[];
  }> {
    const response = await apiFetch(`${API_URL}/students/${studentId}/course-progress`, { signal });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to load student course progress.');
    }
    return await response.json();
  },
};
