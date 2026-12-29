import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export const POS_CATEGORIES = [
  'Course Book',
  'Calendar',
  'Diary',
  'Stationery',
  'Certificate Folder',
  'Kit / Bag',
  'Hardware / Spare',
  'Other',
] as const;

export const SERVICE_ASSET_CATEGORIES = [
  'CPU',
  'Monitor',
  'UPS',
  'Printer',
  'Keyboard / Mouse',
  'Networking',
  'AC / Electrical',
  'Other',
] as const;

export interface PosItem {
  id: number;
  item_code: string;
  name: string;
  category: string;
  package_id?: number | null;
  course_id?: number | null;
  unit: string;
  default_unit_cost: string | number;
  current_stock: number;
  low_stock_threshold: number;
  default_supplier?: string | null;
  status: 'Active' | 'Inactive';
  notes?: string | null;
  is_low_stock?: boolean;
  package_ids?: number[];
  course_ids?: number[];
  packages?: Array<{ id: number; package_name: string }>;
  courses?: Array<{ id: number; course_name?: string; name?: string }>;
  effective_packages?: Array<{ id: number; package_name: string }>;
  effective_packages_count?: number;
  package?: { id: number; package_name: string } | null;
  course?: { id: number; course_name?: string; name?: string } | null;
  created_at?: string;
}

export interface PosRequiredBookItem {
  id: number;
  item_code: string;
  name: string;
  unit: string;
  current_stock: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  effective_packages_count?: number;
  is_issued: boolean;
  issue_id?: number | null;
  issued_date?: string | null;
}

export interface StudentBookSummary {
  required_books: PosRequiredBookItem[];
  required_count: number;
  issued_count: number;
  pending_count: number;
  book_status: 'Not Issued' | 'Partial' | 'Issued' | string;
  is_full_fees_paid: boolean;
  needs_book_attention: boolean;
}

export interface StudentBooksResponse {
  success: boolean;
  student: {
    id: number;
    name: string;
    enrollment_no?: string;
    package_id?: number | null;
    package_name?: string | null;
  };
  required_books: PosRequiredBookItem[];
  extra_issued_books: Array<{
    issue_id: number;
    id: number;
    item_code?: string;
    name: string;
    category?: string;
    issued_date?: string | null;
    remarks?: string | null;
  }>;
  required_count: number;
  issued_count: number;
  pending_count: number;
  book_status: 'Not Issued' | 'Partial' | 'Issued' | string;
  is_full_fees_paid: boolean;
  needs_book_attention: boolean;
  all_active_books: PosItem[];
}

export interface PosPurchaseItemRow {
  id?: number;
  pos_item_id: number;
  quantity: number;
  unit_cost: number;
  line_total?: string | number;
  item?: PosItem;
}

export interface PosPurchase {
  id: number;
  purchase_no: string;
  purchase_date: string;
  supplier_name: string;
  invoice_no?: string | null;
  payment_mode: string;
  payment_status: string;
  total_amount: string | number;
  total_quantity: number;
  notes?: string | null;
  expense_id?: number | null;
  items?: PosPurchaseItemRow[];
  creator?: { id: number; name: string } | null;
  created_at?: string;
}

export interface PosStockMovement {
  id: number;
  pos_item_id: number;
  movement_type: string;
  quantity_change: number;
  stock_before: number;
  stock_after: number;
  reference_type?: string | null;
  reference_id?: number | null;
  notes?: string | null;
  item?: PosItem | null;
  creator?: { id: number; name: string } | null;
  created_at: string;
}

export interface PosBookIssue {
  id: number;
  student_id: number;
  fee_id?: number | null;
  pos_item_id: number;
  quantity: number;
  issued_date: string;
  status: 'Issued' | 'Returned';
  remarks?: string | null;
  returned_at?: string | null;
  student?: {
    id: number;
    first_name: string;
    last_name: string;
    student_code?: string;
    enrollment_no?: string;
    mobile?: string;
    package_id?: number | null;
    book_status?: string;
  } | null;
  item?: PosItem | null;
  issuer?: { id: number; name: string } | null;
}

export interface EligibleBookStudent {
  id: number;
  first_name: string;
  last_name: string;
  student_code?: string;
  enrollment_no?: string;
  mobile?: string;
  package_id?: number | null;
  book_status?: string;
  package?: { id: number; package_name: string } | null;
  fees?: Array<{
    id: number;
    final_amount: string | number;
    paid_amount: string | number;
    pending_amount: string | number;
    payment_status: string;
  }>;
  suggested_item?: PosRequiredBookItem | PosItem | null;
  book_summary?: StudentBookSummary | null;
}

export interface PosServiceLog {
  id: number;
  service_record_id: number;
  status: string;
  remarks: string;
  cost_delta?: string | number | null;
  logger?: { id: number; name: string } | null;
  created_at: string;
}

export interface PosServiceRecord {
  id: number;
  service_code: string;
  asset_name: string;
  asset_category: string;
  asset_tag?: string | null;
  issue_description: string;
  vendor_name: string;
  vendor_phone?: string | null;
  sent_out_date: string;
  expected_return_date?: string | null;
  returned_date?: string | null;
  status: 'Sent Out' | 'In Progress' | 'Completed' | 'Scrapped';
  service_cost: string | number;
  payment_status: 'Pending' | 'Paid';
  work_done_notes?: string | null;
  expense_id?: number | null;
  logs?: PosServiceLog[];
  handler?: { id: number; name: string } | null;
}

export interface PosSummary {
  total_items: number;
  total_stock_units: number;
  low_stock_count: number;
  out_of_stock_count: number;
  pending_book_issues_count: number;
  active_services_count: number;
  monthly_purchase_spend: number;
  monthly_service_spend: number;
}

export const getPosSummary = async (): Promise<PosSummary> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/summary`);
  if (!res.ok) throw await handleApiError(res, 'Failed to fetch POS summary');
  const data = await res.json();
  return data.summary;
};

export const getLowStockItems = async (): Promise<{ count: number; items: PosItem[] }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/low-stock`);
  if (!res.ok) throw await handleApiError(res, 'Failed to fetch low stock alerts');
  return res.json();
};

export const getPosItems = async (params: {
  search?: string;
  category?: string;
  status?: string;
  low_stock_only?: boolean;
  package_id?: number | string;
  all?: boolean;
  page?: number;
  per_page?: number;
} = {}): Promise<{ items: PosItem[] | { data: PosItem[]; current_page: number; last_page: number; total: number } }> => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') {
      query.append(k, String(v === true ? 1 : v === false ? 0 : v));
    }
  });
  const res = await apiFetch(`${API_BASE_URL}/pos/items?${query.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load inventory items');
  return res.json();
};

export const createPosItem = async (payload: Partial<PosItem>): Promise<{ message: string; item: PosItem }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to create inventory item');
  return res.json();
};

export const updatePosItem = async (id: number, payload: Partial<PosItem>): Promise<{ message: string; item: PosItem }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to update inventory item');
  return res.json();
};

export const deletePosItem = async (id: number): Promise<void> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/items/${id}`, { method: 'DELETE' });
  if (!res.ok) throw await handleApiError(res, 'Failed to delete inventory item');
};

export const adjustPosItem = async (
  id: number,
  payload: { movement_type: 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'GENERAL_OUT'; quantity: number; notes?: string }
): Promise<{ message: string; movement: PosStockMovement }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/items/${id}/adjust`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to adjust stock');
  return res.json();
};

export const getPosPurchases = async (params: { search?: string; page?: number; per_page?: number } = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await apiFetch(`${API_BASE_URL}/pos/purchases?${query.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load purchase history');
  return res.json();
};

export const createPosPurchase = async (payload: {
  purchase_date: string;
  supplier_name: string;
  invoice_no?: string;
  payment_mode: string;
  payment_status?: 'Paid' | 'Pending';
  notes?: string;
  sync_to_expense: boolean;
  items: Array<{ pos_item_id: number; quantity: number; unit_cost: number }>;
}): Promise<{ message: string; purchase: PosPurchase }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to record purchase');
  return res.json();
};

export const getPosMovements = async (params: {
  pos_item_id?: string | number;
  movement_type?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  page?: number;
  per_page?: number;
} = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') query.append(k, String(v));
  });
  const res = await apiFetch(`${API_BASE_URL}/pos/movements?${query.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load stock movements');
  return res.json();
};

export const getBookIssues = async (params: { status?: string; search?: string; page?: number; per_page?: number } = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') query.append(k, String(v));
  });
  const res = await apiFetch(`${API_BASE_URL}/pos/book-issues?${query.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load book issuance history');
  return res.json();
};

export const getEligibleBookStudents = async (search = ''): Promise<{ students: EligibleBookStudent[] }> => {
  const query = new URLSearchParams();
  if (search.trim()) query.append('search', search.trim());
  const res = await apiFetch(`${API_BASE_URL}/pos/book-issues/eligible-students?${query.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load eligible students');
  return res.json();
};

export const getStudentBookStatus = async (studentId: number | string): Promise<StudentBooksResponse> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/students/${studentId}/books`);
  if (!res.ok) throw await handleApiError(res, 'Failed to fetch student book checklist');
  return res.json();
};

export const issueStudentBook = async (payload: {
  student_id: number;
  pos_item_id?: number;
  pos_item_ids?: number[];
  fee_id?: number | null;
  quantity?: number;
  issued_date?: string;
  remarks?: string;
}): Promise<{ message: string; book_issue: PosBookIssue; book_issues?: PosBookIssue[]; book_summary?: StudentBookSummary }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/book-issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to issue student book');
  return res.json();
};

export const returnBookIssue = async (id: number, remarks?: string): Promise<{ message: string; book_issue: PosBookIssue }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/book-issues/${id}/return`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ remarks }),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to return book issue');
  return res.json();
};

export const getPosServices = async (params: { status?: string; asset_category?: string; search?: string; page?: number; per_page?: number } = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') query.append(k, String(v));
  });
  const res = await apiFetch(`${API_BASE_URL}/pos/services?${query.toString()}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load hardware service records');
  return res.json();
};

export const createPosService = async (payload: {
  asset_name: string;
  asset_category: string;
  asset_tag?: string;
  issue_description: string;
  vendor_name: string;
  vendor_phone?: string;
  sent_out_date: string;
  expected_return_date?: string;
  status?: string;
  service_cost?: number;
  payment_status?: 'Pending' | 'Paid';
  work_done_notes?: string;
  sync_to_expense?: boolean;
}): Promise<{ message: string; service: PosServiceRecord }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to create service ticket');
  return res.json();
};

export const updatePosServiceStatus = async (
  id: number,
  payload: {
    status: string;
    returned_date?: string;
    service_cost?: number;
    payment_status?: 'Pending' | 'Paid';
    work_done_notes?: string;
    remarks?: string;
    sync_to_expense?: boolean;
  }
): Promise<{ message: string; service: PosServiceRecord }> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/services/${id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to update service record');
  return res.json();
};

export const deletePosService = async (id: number): Promise<void> => {
  const res = await apiFetch(`${API_BASE_URL}/pos/services/${id}`, { method: 'DELETE' });
  if (!res.ok) throw await handleApiError(res, 'Failed to delete service record');
};
