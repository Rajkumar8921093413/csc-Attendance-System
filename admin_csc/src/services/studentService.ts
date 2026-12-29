import type { Student } from '../types';
import { apiFetch, handleApiError } from '../utils/api';
import type { WhatsAppSendResult } from './whatsappService';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface PaginatedStudents {
  data: Student[];
  current_page: number;
  last_page: number;
  total: number;
}

export const studentService = {
  /**
   * Fetch students from the backend database with pagination and search.
   */
  async getStudents(
    page: number = 1, 
    search: string = '', 
    category: string = 'All', 
    signal?: AbortSignal
  ): Promise<PaginatedStudents> {
    const query = new URLSearchParams({ page: page.toString() });
    if (search.trim()) query.append('search', search);
    if (category !== 'All') query.append('category', category);

    const response = await apiFetch(`${API_BASE_URL}/students?${query.toString()}`, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch students: ${response.statusText}`);
    }
    const json = await response.json();
    
    // Laravel paginate returns { data: [...], current_page: 1, ... }
    const rawData = json.data || [];
    
    const students = rawData.map((item: any) => {
      const feesList = Array.isArray(item.fees) ? item.fees : [];
      const latestFee = feesList.length > 0 ? feesList[feesList.length - 1] : null;
      const resolvedFeeStatus = latestFee
        ? latestFee.payment_status === 'Completed' || Number(latestFee.pending_amount) <= 0
          ? 'Paid'
          : latestFee.payment_status || 'Pending'
        : 'No Fee';

      return {
        id: item.id.toString(),
        code: item.student_code,
        name: `${item.first_name || ''} ${item.last_name || ''}`.trim(),
        type: item.category,
        schoolCollegeCompany:
          item.category === 'School' || item.category === 'College'
            ? item.school_college_name
            : item.company_name,
        detail:
          item.category === 'School' || item.category === 'College'
            ? item.standard
            : item.manager_name,
        mobile: item.mobile,
        package: item.package ? item.package.package_name : 'No Package',
        package_id: item.package_id ?? item.package?.id ?? null,
        fee_status: resolvedFeeStatus,
        latest_fee_id: latestFee?.id ?? null,
        pending_amount: latestFee ? Number(latestFee.pending_amount || 0) : 0,
        status: item.status || 'Active',
        enrollment_no: item.enrollment_no,
        common_ent_no: item.common_ent_no,
        device_user_id: item.device_user_id,
        face_encoding: item.face_encoding,
        fingerprint_template: item.fingerprint_template,
        certificate_status: item.certificate_status || 'Not Issued',
        book_status: item.book_summary?.book_status || item.book_status || 'Not Issued',
        book_summary: item.book_summary || null,
      };
    });

    return {
      data: students,
      current_page: json.current_page || 1,
      last_page: json.last_page || 1,
      total: json.total || 0
    };
  },

  /**
   * Fetch a single student's complete profile by ID.
   */
  async getStudentById(id: string | number, signal?: AbortSignal): Promise<any> {
    const response = await apiFetch(`${API_BASE_URL}/students/${id}`, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch student profile: ${response.statusText}`);
    }
    return await response.json();
  },

  /**
   * Update an existing student's core profile fields.
   */
  async updateStudent(id: string | number, payload: any): Promise<any> {
    const isFormData = payload instanceof FormData;
    const headers: any = {
      'Accept': 'application/json'
    };

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    } else {
      payload.append('_method', 'PUT');
    }

    const response = await apiFetch(`${API_BASE_URL}/students/${id}`, {
      method: isFormData ? 'POST' : 'PUT',
      headers,
      body: isFormData ? payload : JSON.stringify(payload)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update student.');
    }
    return await response.json();
  },

  /**
   * Create a new student (Supports FormData for files)
   */
  async createStudent(payload: FormData | any): Promise<any> {
    const isFormData = payload instanceof FormData;
    
    const headers: any = {
      'Accept': 'application/json'
    };
    
    // Do NOT set Content-Type for FormData, fetch does it automatically with boundaries
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await apiFetch(`${API_BASE_URL}/students`, {
      method: 'POST',
      headers,
      body: isFormData ? payload : JSON.stringify(payload)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to create student.');
    }
    
    return await response.json();
  },

  /**
   * Manually send or resend admission confirmation WhatsApp message for a student.
   */
  async sendAdmissionWhatsApp(
    id: string | number,
    sendToParent = true
  ): Promise<{ success: boolean; message: string; whatsapp: WhatsAppSendResult }> {
    const response = await apiFetch(`${API_BASE_URL}/students/${id}/send-whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ send_whatsapp_parent: sendToParent }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.whatsapp?.error || 'Failed to send admission WhatsApp message');
    }
    return data;
  },

  /**
   * Delete an enrolled student record (cascades ledger/attendance/documents).
   */
  async deleteStudent(id: string | number): Promise<{ success: boolean; message: string }> {
    const response = await apiFetch(`${API_BASE_URL}/students/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to delete student.');
    }
    return await response.json();
  },

  /**
   * Update student profile photo via image File or live webcam data URL.
   */
  async updateStudentPhoto(
    id: string | number,
    options: { file?: File; dataUrl?: string }
  ): Promise<{ success: boolean; photo: string; photo_url: string }> {
    const payload = new FormData();
    if (options.file) {
      payload.append('photo', options.file);
    }
    if (options.dataUrl) {
      payload.append('photo_data_url', options.dataUrl);
    }

    const response = await apiFetch(`${API_BASE_URL}/students/${id}/photo`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: payload,
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update student photo.');
    }
    return await response.json();
  },

  /**
   * Upload a signed course completion sheet or student document.
   */
  async uploadStudentDocument(
    id: string | number,
    file: File,
    documentName: string
  ): Promise<{ success: boolean; document: any }> {
    const payload = new FormData();
    payload.append('file', file);
    payload.append('document_name', documentName);

    const response = await apiFetch(`${API_BASE_URL}/students/${id}/documents`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: payload,
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to upload document.');
    }
    return await response.json();
  },

  /**
   * Delete a student document.
   */
  async deleteStudentDocument(id: string | number, docId: number | string): Promise<{ success: boolean }> {
    const response = await apiFetch(`${API_BASE_URL}/students/${id}/documents/${docId}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to delete document.');
    }
    return await response.json();
  }
};
