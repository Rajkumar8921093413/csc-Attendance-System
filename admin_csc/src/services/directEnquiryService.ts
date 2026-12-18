import { apiFetch, handleApiError } from '../utils/api';
import * as XLSX from 'xlsx';
import type { DirectEnquiry, DirectEnquiryFilters, DirectEnquiryStats } from '../types';
import type { WhatsAppSendResult } from './whatsappService';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface DirectEnquiriesResponse {
  success: boolean;
  stats: DirectEnquiryStats;
  enquiries: {
    data: DirectEnquiry[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface DirectEnquiryMetaResponse {
  success: boolean;
  interested_courses: string[];
  enquiry_sources: string[];
  areas: string[];
  handlers: string[];
  categories: string[];
}

export const getDirectEnquiries = async (
  filters: DirectEnquiryFilters = {}
): Promise<DirectEnquiriesResponse> => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      params.append(key, String(value));
    }
  });

  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries?${params.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to fetch direct enquiries');
  return res.json();
};

export const getDirectEnquiryMeta = async (): Promise<DirectEnquiryMetaResponse> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries/meta`);
  if (!res.ok) throw await handleApiError(res, 'Failed to fetch direct enquiry metadata');
  return res.json();
};

export const getDirectEnquiry = async (id: number): Promise<{ success: boolean; enquiry: DirectEnquiry }> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries/${id}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load direct enquiry details');
  return res.json();
};

export const createDirectEnquiry = async (
  payload: Partial<DirectEnquiry> & { send_whatsapp?: boolean; send_whatsapp_parent?: boolean }
): Promise<{ success: boolean; message: string; enquiry: DirectEnquiry; whatsapp?: WhatsAppSendResult }> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to create direct enquiry');
  return res.json();
};

export const sendDirectEnquiryWhatsApp = async (
  id: number,
  sendParent = false
): Promise<{ success: boolean; message: string; whatsapp: WhatsAppSendResult }> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries/${id}/send-whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ send_whatsapp_parent: sendParent }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.whatsapp?.error || 'Failed to send WhatsApp message');
  }
  return data;
};

export const updateDirectEnquiry = async (
  id: number,
  payload: Partial<DirectEnquiry>
): Promise<{ success: boolean; message: string; enquiry: DirectEnquiry }> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to update direct enquiry');
  return res.json();
};

export const deleteDirectEnquiry = async (id: number): Promise<{ success: boolean; message: string }> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to delete direct enquiry');
  return res.json();
};

export const importBulkDirectEnquiries = async (
  rows: Record<string, any>[]
): Promise<{
  success: boolean;
  message: string;
  imported_count: number;
  skipped_count: number;
  errors: string[];
}> => {
  const res = await apiFetch(`${API_BASE_URL}/direct-enquiries/import-bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows }),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to import direct enquiries');
  return res.json();
};

export const exportDirectEnquiriesExcel = async (
  filters: Omit<DirectEnquiryFilters, 'page' | 'per_page'> = {}
): Promise<number> => {
  const res = await getDirectEnquiries({
    ...filters,
    page: 1,
    per_page: 5000,
  });

  const rows = res.enquiries.data || [];
  if (rows.length === 0) {
    throw new Error('No direct enquiries found matching the current filters.');
  }

  const sheetData = rows.map(item => ({
    'Enquiry Code': item.enquiry_code || '',
    'Enquiry Date': item.enquiry_date ? String(item.enquiry_date).slice(0, 10) : '',
    'Name': item.name || '',
    'Mobile': item.mobile || '',
    'Alternate Mobile': item.alternate_mobile || '',
    'Email': item.email || '',
    'Gender': item.gender || '',
    'DOB': item.dob ? String(item.dob).slice(0, 10) : '',
    'Category': item.category || '',
    'Institution / Company': item.qualification_institution || '',
    'Class / Degree / Role': item.standard_course || '',
    'Interested Course': item.interested_course || '',
    'Preferred Timing': item.preferred_timing || '',
    'Enquiry Source': item.enquiry_source || '',
    'Referred By': item.referred_by || '',
    'Handled By': item.handled_by || '',
    'Father / Guardian Name': item.father_guardian_name || '',
    'Father / Guardian Mobile': item.father_guardian_mobile || '',
    'Area / City': item.area_city || '',
    'Pincode': item.pincode || '',
    'Address': item.address || '',
    'Lead Status': item.lead_status || 'New',
    'Next Follow-up Date': item.next_follow_up_date ? String(item.next_follow_up_date).slice(0, 10) : '',
    'Notes': item.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Direct Enquiries');

  const today = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `CSC_Direct_Enquiries_${today}.xlsx`);
  return rows.length;
};

export const downloadDirectEnquirySampleExcel = () => {
  const sampleRows = [
    {
      name: 'Karthik Rajan',
      mobile: '9876543210',
      alternate_mobile: '9876500001',
      email: 'karthik@example.com',
      dob: '2007-05-14',
      gender: 'Male',
      category: 'School',
      qualification_institution: 'Govt Higher Secondary School',
      standard_course: '12th Standard',
      interested_course: 'PGDCA & Python',
      preferred_timing: 'Evening',
      enquiry_source: 'Walk-in',
      referred_by: 'Friend',
      handled_by: 'Counselor Priya',
      father_guardian_name: 'Rajan S',
      father_guardian_mobile: '9443322110',
      area_city: 'Anna Nagar',
      pincode: '600040',
      address: '12 Main Road, Anna Nagar',
      enquiry_date: new Date().toISOString().split('T')[0],
      next_follow_up_date: '',
      lead_status: 'New',
      notes: 'Interested in evening batch after school',
    },
    {
      name: 'Divya Bharathi',
      mobile: '9123456789',
      alternate_mobile: '',
      email: 'divya.b@example.com',
      dob: '2003-08-22',
      gender: 'Female',
      category: 'College',
      qualification_institution: 'ABC Arts & Science College',
      standard_course: 'B.Sc Computer Science',
      interested_course: 'Full Stack Web Development',
      preferred_timing: 'Weekend',
      enquiry_source: 'WhatsApp',
      referred_by: 'Instagram Ad',
      handled_by: 'Counselor Arun',
      father_guardian_name: 'Murugan K',
      father_guardian_mobile: '9444455555',
      area_city: 'T. Nagar',
      pincode: '600017',
      address: '45 South Usman Road',
      enquiry_date: new Date().toISOString().split('T')[0],
      next_follow_up_date: '',
      lead_status: 'Interested',
      notes: 'Wants syllabus details and fee breakup',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sample Enquiries');
  XLSX.writeFile(workbook, 'Direct_Enquiry_Import_Template.xlsx');
};

export const parseSpreadsheetFile = async (file: File): Promise<Record<string, any>[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, {
    defval: '',
    raw: false,
  });
  return rows.filter(row =>
    Object.values(row).some(v => v !== null && v !== undefined && String(v).trim() !== '')
  );
};
