export const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface AttendanceRecord {
  id: number;
  student_id: number;
  batch_id: number;
  attendance_date: string;
  check_in?: string;
  check_out?: string;
  method?: string;
  status: 'Present' | 'Absent' | 'Late' | 'Half-day';
  created_at: string;
  student?: {
    id: number;
    name: string;
    student_id_string: string;
    photo_url?: string;
  };
  batch?: {
    id: number;
    batch_name: string;
  };
}

export interface AttendanceSheetRecord {
  id: number;
  name: string;
  student_code: string;
  enrollment_no?: string;
  common_ent_no?: string;
  photo?: string;
  attendance: {
    [date: string]: { status: string; check_in?: string; check_out?: string } | undefined;
  };
}

export interface AttendanceAnalytics {
  date: string;
  total_marked: number;
  expected_students: number;
  present: number;
  absent: number;
  late: number;
  attendance_percentage: number;
}

export const attendanceService = {
  getAttendance: async (filters: Record<string, string> = {}): Promise<AttendanceRecord[]> => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value);
      }
    });
    
    // Setting a high limit to avoid pagination for now
    params.append('limit', '500');

    const response = await fetch(`${API_URL}/attendance?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch attendance');
    const data = await response.json();
    return data.data;
  },

  getAttendanceSheet: async (month: string, batchId?: string, search?: string, page: number = 1): Promise<{ data: AttendanceSheetRecord[], current_page: number, last_page: number }> => {
    let url = `${API_URL}/attendance/sheet?month=${month}&page=${page}`;
    if (batchId) {
      url += `&batch_id=${batchId}`;
    }
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch attendance sheet');
    return response.json();
  },

  getAnalytics: async (date: string): Promise<AttendanceAnalytics> => {
    const params = new URLSearchParams({ date });
    const response = await fetch(`${API_URL}/attendance/analytics?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch analytics');
    return await response.json();
  },

  markAttendance: async (data: Partial<AttendanceRecord>): Promise<AttendanceRecord> => {
    const response = await fetch(`${API_URL}/attendance/mark`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) throw new Error('Failed to mark attendance');
    return await response.json();
  },

  getAttendanceLogsList: async (date?: string, batch_id?: string, search?: string, page: number = 1): Promise<any> => {
    let url = `${API_URL}/attendance/logs?page=${page}`;
    if (date) url += `&date=${encodeURIComponent(date)}`;
    if (batch_id) url += `&batch_id=${encodeURIComponent(batch_id)}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch attendance logs list');
    return response.json();
  }
};
