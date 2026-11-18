import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface StaffAttendance {
  id?: number;
  staff_id: number;
  attendance_date: string;
  check_in?: string | null;
  check_out?: string | null;
  method?: string | null;
  status: 'Present' | 'Absent' | 'Late' | 'Half-day' | string;
  created_at?: string;
  updated_at?: string;
}

export interface StaffAttendanceSheetResponse {
  staff: any[];
  attendance: Record<number, Record<string, StaffAttendance>>;
  month: string;
  unlocked_dates: string[];
  user_role: string;
}

export const staffAttendanceService = {
  getStaffAttendanceSheet: async (month: string, search?: string): Promise<StaffAttendanceSheetResponse> => {
    let url = `${API_BASE_URL}/staff-attendance/sheet?month=${month}`;
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await apiFetch(url);
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to fetch staff attendance sheet');
    }
    return response.json();
  },

  markStaffAttendance: async (data: {
    staff_id: number;
    attendance_date: string;
    status: string;
    check_in?: string | null;
    check_out?: string | null;
    method?: string | null;
  }): Promise<StaffAttendance> => {
    const response = await apiFetch(`${API_BASE_URL}/staff-attendance/mark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to mark attendance');
    }
    return response.json();
  },

  toggleDateLock: async (dateStr: string): Promise<{message: string, is_locked: boolean, unlocked_dates: string[]}> => {
    const response = await apiFetch(`${API_BASE_URL}/staff-attendance/toggle-lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr })
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to toggle date lock');
    }
    return response.json();
  },
};
