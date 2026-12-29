import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export const feeService = {
  async getFees(page: number = 1, search: string = '', signal?: AbortSignal) {
    const url = new URL(`${API_BASE_URL}/fees`, window.location.origin);
    url.searchParams.append('page', page.toString());
    if (search) url.searchParams.append('search', search);
    
    const response = await apiFetch(url.toString(), { signal });
    if (!response.ok) throw new Error('Failed to fetch fees');
    return await response.json();
  },

  async updateFeeDiscount(feeId: number | string, discount: number) {
    const response = await apiFetch(`${API_BASE_URL}/fees/${feeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ discount })
    });
    if (!response.ok) throw new Error('Failed to update fee discount');
    return await response.json();
  },

  async collectPayment(payload: {
    fee_id: number | string;
    amount: number;
    payment_date: string;
    payment_mode: string;
    reference_no?: string;
    receipt_no?: string;
    manual_bill_no?: string;
    bill_notes?: string;
    issue_book_item_id?: number | null;
    issue_book_item_ids?: number[];
    issue_book_remarks?: string;
  }) {
    const response = await apiFetch(`${API_BASE_URL}/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw await handleApiError(response, 'Failed to collect payment');
    return await response.json();
  },

  async updatePayment(
    paymentId: number | string,
    payload: {
      amount: number;
      payment_date: string;
      payment_mode: string;
      reference_no?: string;
      receipt_no?: string;
      manual_bill_no?: string;
      bill_notes?: string;
    }
  ) {
    const response = await apiFetch(`${API_BASE_URL}/payments/${paymentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw await handleApiError(response, 'Failed to update payment');
    return await response.json();
  },

  async deletePayment(paymentId: number | string) {
    const response = await apiFetch(`${API_BASE_URL}/payments/${paymentId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    if (!response.ok) throw new Error('Failed to delete payment');
    // 204 No Content typically doesn't return JSON
    return true;
  }
};
