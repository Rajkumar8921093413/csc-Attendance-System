import type { CourseItem } from '../types';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export const courseService = {
  /**
   * Fetch all courses from the backend database.
   */
  async getCourses(signal?: AbortSignal): Promise<CourseItem[]> {
    const response = await fetch(`${API_URL}/courses`, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch courses: ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Invalid response format: expected array of courses.');
    }
    return data.map((item: any) => ({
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
    }));
  },

  /**
   * Create a new course in the backend database.
   */
  async createCourse(payload: Omit<CourseItem, 'id' | 'status'>): Promise<CourseItem> {
    const response = await fetch(`${API_URL}/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || 'Failed to save course on backend.');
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
    const response = await fetch(`${API_URL}/courses/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || 'Failed to update course on backend.');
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
