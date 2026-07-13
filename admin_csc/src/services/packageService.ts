import type { PackageItem } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const packageService = {
  /**
   * Fetch all packages from the backend database.
   */
  async getPackages(signal?: AbortSignal): Promise<PackageItem[]> {
    const response = await fetch(`${API_BASE_URL}/packages`, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch packages: ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Invalid response format: expected array of packages.');
    }
    return data.map((item: any) => ({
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
    const response = await fetch(`${API_BASE_URL}/packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to create package.');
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
    const response = await fetch(`${API_BASE_URL}/packages/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to update package.');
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
