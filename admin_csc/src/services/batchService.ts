const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const batchService = {
  /**
   * Fetch all batches with their eagerly loaded relations (package, trainer).
   */
  async getBatches(signal?: AbortSignal): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/batches`, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch batches: ${response.statusText}`);
    }
    return await response.json();
  },

  /**
   * Create a new batch.
   */
  async createBatch(payload: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/batches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Failed to create batch: ${response.statusText}`);
    }
    return await response.json();
  },

  /**
   * Update an existing batch.
   */
  async updateBatch(id: string | number, payload: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/batches/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Failed to update batch: ${response.statusText}`);
    }
    return await response.json();
  },

  /**
   * Delete a batch.
   */
  async deleteBatch(id: string | number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/batches/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete batch: ${response.statusText}`);
    }
  },

  /**
   * Fetch students enrolled in a specific package.
   */
  async getStudentsByPackage(packageId: string | number): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/packages/${packageId}/students`);
    if (!response.ok) {
      throw new Error(`Failed to fetch students for package: ${response.statusText}`);
    }
    return await response.json();
  }
};
