import type { StudentLead, StudentLeadSibling, LeadStats } from '../types';
import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface GetLeadsParams {
  page?: number;
  per_page?: number;
  search?: string;
  school_name?: string;
  standard?: string;
  lead_status?: string;
  gender?: string;
  admit_card_number?: string;
  student_query?: string;
  school_query?: string;
  parent_query?: string;
  contact_query?: string;
  siblings_filter?: string;
  sibling_name?: string;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface GetLeadsResponse {
  success: boolean;
  stats: LeadStats;
  leads: {
    data: StudentLead[];
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  };
}

export const studentLeadService = {
  /**
   * Fetch paginated leads with filters and statistics
   */
  async getLeads(params: GetLeadsParams = {}, signal?: AbortSignal): Promise<GetLeadsResponse> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.per_page) query.append('per_page', params.per_page.toString());
    if (params.search?.trim()) query.append('search', params.search.trim());
    if (params.school_name && params.school_name !== 'All') query.append('school_name', params.school_name);
    if (params.standard && params.standard !== 'All') query.append('standard', params.standard);
    if (params.lead_status && params.lead_status !== 'All') query.append('lead_status', params.lead_status);
    if (params.gender && params.gender !== 'All') query.append('gender', params.gender);
    if (params.admit_card_number?.trim()) query.append('admit_card_number', params.admit_card_number.trim());
    if (params.student_query?.trim()) query.append('student_query', params.student_query.trim());
    if (params.school_query?.trim()) query.append('school_query', params.school_query.trim());
    if (params.parent_query?.trim()) query.append('parent_query', params.parent_query.trim());
    if (params.contact_query?.trim()) query.append('contact_query', params.contact_query.trim());
    if (params.siblings_filter && params.siblings_filter !== 'All') query.append('siblings_filter', params.siblings_filter);
    if (params.sibling_name?.trim()) query.append('sibling_name', params.sibling_name.trim());
    if (params.sortField) query.append('sortField', params.sortField);
    if (params.sortOrder) query.append('sortOrder', params.sortOrder);

    const res = await apiFetch(`${API_BASE_URL}/student-leads?${query.toString()}`, { signal });
    if (!res.ok) {
      throw await handleApiError(res, 'Failed to fetch student leads');
    }
    return await res.json();
  },

  /**
   * Get a single lead with full sibling details
   */
  async getLeadById(id: number | string, signal?: AbortSignal): Promise<StudentLead> {
    const res = await apiFetch(`${API_BASE_URL}/student-leads/${id}`, { signal });
    if (!res.ok) {
      throw await handleApiError(res, 'Failed to fetch lead details');
    }
    const json = await res.json();
    return json.lead;
  },

  /**
   * Create a new student lead with optional siblings
   */
  async createLead(data: Partial<StudentLead> & { siblings?: Partial<StudentLeadSibling>[] }): Promise<StudentLead> {
    const res = await apiFetch(`${API_BASE_URL}/student-leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await handleApiError(res, 'Failed to create student lead');
    }
    const json = await res.json();
    return json.lead;
  },

  /**
   * Update an existing student lead
   */
  async updateLead(id: number | string, data: Partial<StudentLead> & { siblings?: Partial<StudentLeadSibling>[] }): Promise<StudentLead> {
    const res = await apiFetch(`${API_BASE_URL}/student-leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await handleApiError(res, 'Failed to update student lead');
    }
    const json = await res.json();
    return json.lead;
  },

  /**
   * Delete a student lead
   */
  async deleteLead(id: number | string): Promise<void> {
    const res = await apiFetch(`${API_BASE_URL}/student-leads/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw await handleApiError(res, 'Failed to delete student lead');
    }
  },

  /**
   * Get distinct schools and standards list for dropdown filters
   */
  async getSchoolsAndStandards(signal?: AbortSignal): Promise<{ schools: string[]; standards: string[] }> {
    const res = await apiFetch(`${API_BASE_URL}/student-leads/schools`, { signal });
    if (!res.ok) {
      return { schools: [], standards: [] };
    }
    const json = await res.json();
    return {
      schools: json.schools || [],
      standards: json.standards || [],
    };
  },

  /**
   * Bulk import student leads via CSV
   */
  async importCsv(file: File): Promise<{
    success: boolean;
    message: string;
    imported_count: number;
    skipped_count: number;
    admit_cards_generated?: number;
    unmatched_standard_count?: number;
  }> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await apiFetch(`${API_BASE_URL}/student-leads/import-csv`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      throw await handleApiError(res, 'Failed to import CSV file');
    }
    return await res.json();
  },

  /**
   * Export all filtered leads to an Excel-friendly CSV with BOM for proper UTF-8 formatting in MS Excel
   */
  async exportLeads(params: GetLeadsParams = {}): Promise<number> {
    const exportParams = { ...params, page: 1, per_page: 5000 };
    const res = await this.getLeads(exportParams);
    const leads = res.leads.data || [];

    const headers = [
      'Lead ID',
      'Admit Card Number',
      'Student Name',
      'Date of Birth',
      'Gender',
      'School Name',
      'Standard',
      'Section',
      'Father / Guardian Name',
      'Father / Guardian Mobile',
      'Student Mobile Number',
      'Residential Address',
      'Pincode',
      'Instagram ID',
      'Siblings Count',
      'Siblings Details',
      'Status',
      'Notes',
      'Created Date'
    ];

    const escapeCsv = (str: any) => {
      if (str === null || str === undefined) return '""';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = leads.map(l => {
      const siblingDetails = (l.siblings || [])
        .map(s => `${s.sibling_name} (${s.sex || 'Male'}, Age: ${s.age ?? 'N/A'}, Edu: ${s.education_details || 'N/A'})`)
        .join('; ');

      return [
        l.id,
        escapeCsv(l.admit_card_number || ''),
        escapeCsv(l.name),
        escapeCsv(l.dob ? l.dob.split('T')[0] : ''),
        escapeCsv(l.gender || 'Male'),
        escapeCsv(l.school_name || ''),
        escapeCsv(l.standard || ''),
        escapeCsv(l.section || ''),
        escapeCsv(l.father_guardian_name || ''),
        escapeCsv(l.father_guardian_mobile || ''),
        escapeCsv(l.student_mobile_number || ''),
        escapeCsv(l.residential_address || ''),
        escapeCsv(l.pincode || ''),
        escapeCsv(l.instagram_id || ''),
        (l.siblings || []).length,
        escapeCsv(siblingDetails),
        escapeCsv(l.lead_status),
        escapeCsv(l.notes || ''),
        escapeCsv(l.created_at ? new Date(l.created_at).toLocaleDateString() : '')
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `school_leads_export_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return leads.length;
  },
};
