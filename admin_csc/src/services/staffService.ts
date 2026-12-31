import type { StaffMember } from '../types';
import { apiFetch, handleApiError } from '../utils/api';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export const staffService = {
  /**
   * Fetch all staff members from the backend database.
   */
  async getStaff(page: number = 1, search: string = '', signal?: AbortSignal): Promise<{ data: StaffMember[]; current_page: number; last_page: number; total: number }> {
    const url = new URL(`${API_URL}/staff`, window.location.origin);
    url.searchParams.append('page', page.toString());
    if (search) url.searchParams.append('search', search);

    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch staff: ${response.statusText}`);
    }
    const res = await response.json();
    const data = res.data;
    if (!Array.isArray(data)) {
      throw new Error('Invalid response format: expected array of staff.');
    }
    return {
      current_page: res.current_page,
      last_page: res.last_page,
      total: res.total,
      data: data.map((item: any) => ({
        id: item.id.toString(),
        code: item.staff_code,
        name: item.name,
        email: item.email,
        mobile: item.mobile,
        gender: item.gender,
        dob: item.dob ? new Date(item.dob).toISOString().split('T')[0] : '',
        department: item.department,
        designation: item.designation,
        qualification: item.qualification,
        experience: item.experience || '',
        salary: Number(item.salary) || 0,
        joining_date: item.joining_date ? new Date(item.joining_date).toISOString().split('T')[0] : '',
        emergency_contact: item.emergency_contact,
        address: item.address,
        status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
        shift_time_from: item.shift_time_from || '',
        shift_time_to: item.shift_time_to || '',
        courses: Array.isArray(item.courses) ? item.courses : [],
        active_batches_count: typeof item.active_batches_count === 'number' ? item.active_batches_count : (Array.isArray(item.batches) ? item.batches.length : 0),
        batches: Array.isArray(item.batches) ? item.batches : [],
        user: item.user
      }))
    };
  },

  async getStaffList(search: string = '', signal?: AbortSignal): Promise<{ id: string, name: string, code: string, status: string, shift_time_from: string, shift_time_to: string, courses?: any[] }[]> {
    const url = new URL(`${API_URL}/staff/list`, window.location.origin);
    if (search) url.searchParams.append('search', search);
    const response = await apiFetch(url.toString(), { 
      signal,
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });
    if (!response.ok) throw new Error('Failed to fetch staff list');
    const data = await response.json();
    return data.map((item: any) => ({
      id: item.id.toString(),
      name: item.name,
      code: item.staff_code,
      status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
      shift_time_from: item.shift_time_from || '',
      shift_time_to: item.shift_time_to || '',
      courses: Array.isArray(item.courses) ? item.courses : [],
    }));
  },

  /**
   * Fetch detailed profile of a staff member, including batches and attendance.
   */
  async getStaffDetails(id: string, signal?: AbortSignal): Promise<StaffMember> {
    const response = await apiFetch(`${API_URL}/staff/${id}`, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch staff details: ${response.statusText}`);
    }
    const item = await response.json();
    return {
      id: item.id.toString(),
      code: item.staff_code,
      name: item.name,
      email: item.email,
      mobile: item.mobile,
      gender: item.gender,
      dob: item.dob ? new Date(item.dob).toISOString().split('T')[0] : '',
      department: item.department,
      designation: item.designation,
      qualification: item.qualification,
      experience: item.experience || '',
      salary: Number(item.salary) || 0,
      joining_date: item.joining_date ? new Date(item.joining_date).toISOString().split('T')[0] : '',
      emergency_contact: item.emergency_contact,
      address: item.address,
      status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
      shift_time_from: item.shift_time_from || '',
      shift_time_to: item.shift_time_to || '',
      courses: Array.isArray(item.courses) ? item.courses : [],
      batches: Array.isArray(item.batches) ? item.batches : [],
      attendance: Array.isArray(item.attendance) ? item.attendance : [],
      user: item.user
    };
  },

  /**
   * Create a new staff member in the backend database.
   */
  async createStaff(payload: {
    name: string;
    email: string;
    mobile: string;
    gender: string;
    dob: string;
    department: string;
    designation: string;
    qualification: string;
    experience?: string;
    salary: number;
    joining_date: string;
    emergency_contact: string;
    address: string;
    shift_time_from?: string;
    shift_time_to?: string;
    role_id: number;
    course_ids?: number[];
  }): Promise<StaffMember> {
    const response = await apiFetch(`${API_URL}/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to create staff member.');
    }
    const createdItem = await response.json();
    return {
      id: createdItem.id.toString(),
      code: createdItem.staff_code,
      name: createdItem.name,
      email: createdItem.email,
      mobile: createdItem.mobile,
      gender: createdItem.gender,
      dob: createdItem.dob ? new Date(createdItem.dob).toISOString().split('T')[0] : '',
      department: createdItem.department,
      designation: createdItem.designation,
      qualification: createdItem.qualification,
      experience: createdItem.experience || '',
      salary: Number(createdItem.salary) || 0,
      joining_date: createdItem.joining_date ? new Date(createdItem.joining_date).toISOString().split('T')[0] : '',
      emergency_contact: createdItem.emergency_contact,
      address: createdItem.address,
      status: createdItem.status === 'active' || createdItem.status === 'Active' ? 'Active' : 'Inactive',
      shift_time_from: createdItem.shift_time_from || '',
      shift_time_to: createdItem.shift_time_to || '',
      courses: Array.isArray(createdItem.courses) ? createdItem.courses : [],
      user: createdItem.user
    };
  },

  /**
   * Update an existing staff member in the backend database.
   */
  async updateStaff(id: string, staffData: any): Promise<StaffMember> {
    const response = await apiFetch(`${API_URL}/staff/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(staffData)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update staff member.');
    }

    const updatedItem = await response.json();
    
    // Map backend snake_case to frontend camelCase/interfaces
    return {
      id: updatedItem.id.toString(),
      code: updatedItem.staff_code,
      name: updatedItem.name,
      email: updatedItem.email,
      mobile: updatedItem.mobile,
      gender: updatedItem.gender,
      dob: updatedItem.dob ? new Date(updatedItem.dob).toISOString().split('T')[0] : '',
      department: updatedItem.department,
      designation: updatedItem.designation,
      qualification: updatedItem.qualification,
      experience: updatedItem.experience || '',
      salary: Number(updatedItem.salary) || 0,
      joining_date: updatedItem.joining_date ? new Date(updatedItem.joining_date).toISOString().split('T')[0] : '',
      emergency_contact: updatedItem.emergency_contact,
      address: updatedItem.address,
      status: updatedItem.status === 'active' || updatedItem.status === 'Active' ? 'Active' : 'Inactive',
      shift_time_from: updatedItem.shift_time_from || '',
      shift_time_to: updatedItem.shift_time_to || '',
      courses: Array.isArray(updatedItem.courses) ? updatedItem.courses : [],
      user: updatedItem.user
    };
  },

  /**
   * Update system access permissions for a specific staff member.
   */
  async updateStaffPermissions(id: string, permissions: Record<string, boolean>): Promise<{ success: boolean, message: string }> {
    // Simulated API call for UI/UX demonstration purposes.
    // In a full integration, this would PUT/POST to `${API_URL}/staff/${id}/permissions`
    console.log(`Updating permissions for staff ${id}`, permissions);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true, message: 'Permissions successfully mapped to user role.' });
      }, 800);
    });
  },

  /**
   * Update the login credentials of a staff member.
   */
  async updateStaffCredentials(id: string, payload: { email: string; password?: string }): Promise<any> {
    const response = await apiFetch(`${API_URL}/staff/${id}/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to update credentials.');
    }
    return data;
  },

  /**
   * Safely delete a staff member when no Active or Upcoming batches are assigned.
   */
  async deleteStaff(id: string | number): Promise<{ success: boolean; message: string }> {
    const response = await apiFetch(`${API_URL}/staff/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to delete staff member.');
    }
    return await response.json();
  }
};
