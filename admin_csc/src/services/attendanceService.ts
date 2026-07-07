export const API_URL = import.meta.env.VITE_API_URL || '/api';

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
  }
};
