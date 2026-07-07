const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const offerService = {
  getOffers: async (signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE_URL}/offers`, { signal });
    if (!response.ok) throw new Error('Failed to fetch offers');
    return await response.json();
  },

  createOffer: async (data: any) => {
    const response = await fetch(`${API_BASE_URL}/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create offer');
    }
    return await response.json();
  },

  updateOffer: async (id: number | string, data: any) => {
    const response = await fetch(`${API_BASE_URL}/offers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update offer');
    }
    return await response.json();
  },

  deleteOffer: async (id: number | string) => {
    const response = await fetch(`${API_BASE_URL}/offers/${id}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' },
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete offer');
    }
    return await response.json();
  }
};
