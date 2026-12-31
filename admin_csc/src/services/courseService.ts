import type { CourseItem } from '../types';
import { apiFetch, handleApiError } from '../utils/api';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export const courseService = {
  /**
   * Fetch all courses from the backend database.
   */
  async getCourses(page: number = 1, search: string = '', signal?: AbortSignal): Promise<{ data: CourseItem[]; current_page: number; last_page: number; total: number; stats?: { total: number, active: number, inactive: number } }> {
    const url = new URL(`${API_URL}/courses`, window.location.origin);
    url.searchParams.append('page', page.toString());
    if (search) url.searchParams.append('search', search);

    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch courses: ${response.statusText}`);
    }
    const res = await response.json();
    const data = res.data;
    if (!Array.isArray(data)) {
      throw new Error('Invalid response format: expected array of courses.');
    }
    return {
      current_page: res.current_page,
      last_page: res.last_page,
      total: res.total,
      stats: res.stats,
      data: data.map((item: any) => ({
        id: item.id.toString(),
        name: item.course_name,
        category: item.level || 'Java',
        description: item.description || '',
        duration: item.duration,
        hours: item.total_hours,
        status: item.status === 'active' || item.status === 'Active' ? 'Active' : 'Inactive',
        topics: Array.isArray(item.topics)
          ? item.topics.map((t: any) => t.topic_name)
          : []
      }))
    };
  },

  async getCoursesList(
    search: string = '',
    signal?: AbortSignal,
    includeInactive: boolean = false
  ): Promise<{ id: string; name: string; level?: string | null; packages?: { id: number; package_name: string }[] }[]> {
    const url = new URL(`${API_URL}/courses/list`, window.location.origin);
    const trimmedSearch = search.trim();
    if (trimmedSearch) url.searchParams.append('search', trimmedSearch);
    if (includeInactive) url.searchParams.append('include_inactive', '1');
    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) throw new Error('Failed to fetch course list');
    const data = await response.json();
    return data.map((item: any) => ({
      id: item.id.toString(),
      name: item.name || item.course_name,
      level: item.level || null,
      packages: Array.isArray(item.packages) ? item.packages : [],
    }));
  },

  /**
   * Create a new course in the backend database.
   */
  async createCourse(payload: Omit<CourseItem, 'id' | 'status'>): Promise<CourseItem> {
    const response = await apiFetch(`${API_URL}/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to save course on backend.');
    }
    const createdItem = await response.json();
    return {
      id: createdItem.id.toString(),
      name: createdItem.course_name,
      category: createdItem.level || payload.category,
      description: createdItem.description || '',
      duration: createdItem.duration,
      hours: createdItem.total_hours,
      status: createdItem.status === 'active' || createdItem.status === 'Active' ? 'Active' : 'Inactive',
      topics: Array.isArray(createdItem.topics)
        ? createdItem.topics.map((t: any) => t.topic_name)
        : payload.topics
    };
  },

  /**
   * Update an existing course in the backend database.
   */
  async updateCourse(id: string, payload: Omit<CourseItem, 'id' | 'status'>): Promise<CourseItem> {
    const response = await apiFetch(`${API_URL}/courses/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update course on backend.');
    }
    const updatedItem = await response.json();
    return {
      id: updatedItem.id.toString(),
      name: updatedItem.course_name,
      category: updatedItem.level || payload.category,
      description: updatedItem.description || '',
      duration: updatedItem.duration,
      hours: updatedItem.total_hours,
      status: updatedItem.status === 'active' || updatedItem.status === 'Active' ? 'Active' : 'Inactive',
      topics: Array.isArray(updatedItem.topics)
        ? updatedItem.topics.map((t: any) => t.topic_name)
        : payload.topics
    };
  }
};
