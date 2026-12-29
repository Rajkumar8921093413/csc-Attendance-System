import type { PackageItem } from '../types';
import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export const packageService = {
  /**
   * Fetch all packages from the backend database.
   */
  async getPackages(page: number = 1, search: string = '', signal?: AbortSignal): Promise<{ data: PackageItem[]; current_page: number; last_page: number; total: number; stats?: { total: number, active: number, inactive: number } }> {
    const url = new URL(`${API_BASE_URL}/packages`, window.location.origin);
    url.searchParams.append('page', page.toString());
    if (search) url.searchParams.append('search', search);

    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch packages: ${response.statusText}`);
    }
    const res = await response.json();
    const data = res.data;
    if (!Array.isArray(data)) {
      throw new Error('Invalid response format: expected array of packages.');
    }
    return {
      current_page: res.current_page,
      last_page: res.last_page,
      total: res.total,
      stats: res.stats,
      data: data.map((item: any) => ({
        id: item.id.toString(),
        package_name: item.package_name,
        description: item.description || '',
        original_amount: Number(item.original_amount),
        discount_amount: Number(item.discount_amount),
        gst_percentage: Number(item.gst_percentage || 0),
        final_amount: Number(item.final_amount),
        duration_hours: Number(item.duration_hours),
        daily_hours: Number(item.daily_hours),
        status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
        courses: item.courses ? item.courses.map((c: any) => ({
          id: c.id.toString(),
          name: c.course_name || c.name, // Support both formats
          duration: c.duration,
          level: c.level,
          status: c.status === 'active' || c.status === 'Active' ? 'Active' : 'Inactive'
        })) : []
      }))
    };
  },

  async getPackagesList(search: string = '', signal?: AbortSignal): Promise<{ id: string; package_name: string; name: string; final_amount: number; status: string; courses?: { id: number; course_name: string }[] }[]> {
    const url = new URL(`${API_BASE_URL}/packages/list`, window.location.origin);
    if (search) url.searchParams.append('search', search);
    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) throw new Error('Failed to fetch package list');
    const data = await response.json();
    return data.map((item: any) => ({
      ...item,
      id: item.id.toString(),
      package_name: item.package_name,
      name: item.package_name,
      final_amount: Number(item.final_amount),
      status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
      courses: Array.isArray(item.courses) ? item.courses : [],
    }));
  },

  /**
   * Create a new package in the backend database.
   */
  async createPackage(payload: {
    package_name: string;
    description: string;
    original_amount: number;
    discount_amount: number;
    gst_percentage: number;
    final_amount: number;
    duration_hours: number;
    daily_hours: number;
    status: string;
    course_ids: number[];
  }): Promise<PackageItem> {
    const response = await apiFetch(`${API_BASE_URL}/packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to create package.');
    }

    const item = await response.json();
    return {
      id: item.id.toString(),
      package_name: item.package_name,
      description: item.description || '',
      original_amount: Number(item.original_amount),
      discount_amount: Number(item.discount_amount),
      gst_percentage: Number(item.gst_percentage || 0),
      final_amount: Number(item.final_amount),
      duration_hours: Number(item.duration_hours),
      daily_hours: Number(item.daily_hours),
      status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
      courses: item.courses ? item.courses.map((c: any) => ({
        id: c.id.toString(),
        name: c.course_name || c.name,
        duration: c.duration,
        level: c.level,
        status: c.status === 'active' || c.status === 'Active' ? 'Active' : 'Inactive'
      })) : []
    };
  },

  /**
   * Update an existing package in the backend database.
   */
  async updatePackage(id: string, payload: {
    package_name: string;
    description: string;
    original_amount: number;
    discount_amount: number;
    gst_percentage: number;
    final_amount: number;
    duration_hours: number;
    daily_hours: number;
    status: string;
    course_ids: number[];
  }): Promise<PackageItem> {
    const response = await apiFetch(`${API_BASE_URL}/packages/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update package.');
    }

    const item = await response.json();
    return {
      id: item.id.toString(),
      package_name: item.package_name,
      description: item.description || '',
      original_amount: Number(item.original_amount),
      discount_amount: Number(item.discount_amount),
      gst_percentage: Number(item.gst_percentage || 0),
      final_amount: Number(item.final_amount),
      duration_hours: Number(item.duration_hours),
      daily_hours: Number(item.daily_hours),
      status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
      courses: item.courses ? item.courses.map((c: any) => ({
        id: c.id.toString(),
        name: c.course_name || c.name,
        duration: c.duration,
        level: c.level,
        status: c.status === 'active' || c.status === 'Active' ? 'Active' : 'Inactive'
      })) : []
    };
  }
};
