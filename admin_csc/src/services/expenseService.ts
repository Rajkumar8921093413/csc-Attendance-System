const API_URL = import.meta.env.VITE_API_URL || '/api';

export interface ExpenseRecord {
  id: number;
  category: string;
  amount: string;
  expense_date: string;
  payment_method?: string;
  reference_no?: string;
  description?: string;
  status: 'Paid' | 'Pending' | 'Cancelled';
  created_at: string;
}

export interface ExpenseAnalytics {
  total_expenses: number;
  pending_bills: number;
  highest_category: string;
  highest_category_amount: number;
  average_daily: number;
  category_breakdown: { category: string; total: number }[];
}

export const expenseService = {
  getExpenses: async (filters: Record<string, string> = {}): Promise<ExpenseRecord[]> => {
    const params = new URLSearchParams(filters);
    params.append('limit', '500');
    
    const response = await fetch(`${API_URL}/expenses?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch expenses');
    const data = await response.json();
    return data.data;
  },

  getAnalytics: async (month?: string, year?: string): Promise<ExpenseAnalytics> => {
    const params = new URLSearchParams();
    if (month) params.append('month', month);
    if (year) params.append('year', year);

    const response = await fetch(`${API_URL}/expenses/analytics?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch analytics');
    return await response.json();
  },

  createExpense: async (data: Partial<ExpenseRecord>): Promise<ExpenseRecord> => {
    const response = await fetch(`${API_URL}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to create expense');
    return await response.json();
  },

  updateExpense: async (id: number, data: Partial<ExpenseRecord>): Promise<ExpenseRecord> => {
    const response = await fetch(`${API_URL}/expenses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to update expense');
    return await response.json();
  },

  deleteExpense: async (id: number): Promise<void> => {
    const response = await fetch(`${API_URL}/expenses/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Failed to delete expense');
  }
};
