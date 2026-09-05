import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';
export const offerService = {
  getOffers: async (page: number = 1, search: string = '', signal?: AbortSignal) => {
    const url = new URL(`${API_BASE_URL}/offers`, window.location.origin);
    url.searchParams.append('page', page.toString());
    if (search) url.searchParams.append('search', search);

    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) throw await handleApiError(response, 'Failed to fetch offers');
    return await response.json();
  },

  createOffer: async (data: any) => {
    const response = await apiFetch(`${API_BASE_URL}/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to create offer');
    }
    return await response.json();
  },

  updateOffer: async (id: number | string, data: any) => {
    const response = await apiFetch(`${API_BASE_URL}/offers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to update offer');
    }
    return await response.json();
  },

  deleteOffer: async (id: number | string) => {
    const response = await apiFetch(`${API_BASE_URL}/offers/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw await handleApiError(response, 'Failed to delete offer');
    }
    return await response.json();
  }
};
