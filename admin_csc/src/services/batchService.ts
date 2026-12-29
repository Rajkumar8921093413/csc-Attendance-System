import { apiFetch, handleApiError } from '../utils/api';
const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export const batchService = {
  /**
   * Fetch all batches with their eagerly loaded relations (package, trainer).
   */
  async getBatches(page: number = 1, search: string = '', signal?: AbortSignal): Promise<{ data: any[]; current_page: number; last_page: number; total: number }> {
    const url = new URL(`${API_BASE_URL}/batches`, window.location.origin);
    url.searchParams.append('page', page.toString());
    if (search) url.searchParams.append('search', search);

    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch batches: ${response.statusText}`);
    }
    return await response.json();
  },

  async getBatchesList(search: string = '', trainerId?: string | number, signal?: AbortSignal): Promise<any[]> {
    const url = new URL(`${API_BASE_URL}/batches/list`, window.location.origin);
    if (search) url.searchParams.append('search', search);
    if (trainerId) url.searchParams.append('trainer_id', trainerId.toString());
    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) throw new Error('Failed to fetch batch list');
    return await response.json();
  },

  /**
   * Create a new batch.
   */
  async createBatch(payload: any): Promise<any> {
    const response = await apiFetch(`${API_BASE_URL}/batches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to create batch.');
    }
    return await response.json();
  },

  /**
   * Update an existing batch.
   */
  async updateBatch(id: string | number, payload: any): Promise<any> {
    const response = await apiFetch(`${API_BASE_URL}/batches/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update batch.');
    }
    return await response.json();
  },

  /**
   * Delete a batch.
   */
  async deleteBatch(id: string | number): Promise<any> {
    const response = await apiFetch(`${API_BASE_URL}/batches/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw await handleApiError(response, 'Failed to delete batch.');
    }
    return await response.json();
  },

  /**
   * Fetch students enrolled in a specific package.
   */
  async getStudentsByCourse(courseId: string | number): Promise<any[]> {
    const response = await apiFetch(`${API_BASE_URL}/courses/${courseId}/students`);
    if (!response.ok) {
      throw new Error(`Failed to fetch students for course: ${response.statusText}`);
    }
    return await response.json();
  }
};
