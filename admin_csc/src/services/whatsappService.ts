import { apiFetch, handleApiError } from '../utils/api';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface WhatsAppConfig {
  whatsapp_enabled: boolean;
  whatsapp_api_url: string;
  whatsapp_phone_number_id: string;
  whatsapp_sender_number: string;
  whatsapp_header_logo_url: string;
  whatsapp_auto_direct_enquiry: boolean;
  whatsapp_auto_new_admission?: boolean;
  whatsapp_auto_birthday_wish?: boolean;
  has_token: boolean;
  masked_token: string;
  webhook_url?: string;
  webhook_verify_token?: string;
}

export interface WhatsAppLogItem {
  id: number;
  module: string;
  reference_id?: number | null;
  reference_code?: string | null;
  recipient_name?: string | null;
  recipient_phone: string;
  template_name: string;
  category: string;
  status: string;
  provider_message_id?: string | null;
  error_message?: string | null;
  created_at: string;
}

export interface WhatsAppConfigUpdatePayload {
  whatsapp_enabled: boolean;
  whatsapp_auto_direct_enquiry: boolean;
  whatsapp_auto_new_admission?: boolean;
  whatsapp_auto_birthday_wish?: boolean;
  whatsapp_api_url: string;
  whatsapp_phone_number_id: string;
  whatsapp_sender_number: string;
  whatsapp_header_logo_url: string;
  whatsapp_access_token?: string;
}

export interface WhatsAppDefaults {
  success: boolean;
  whatsapp_enabled: boolean;
  whatsapp_auto_direct_enquiry: boolean;
  whatsapp_auto_new_admission?: boolean;
  whatsapp_auto_birthday_wish?: boolean;
  whatsapp_sender_number: string;
}

export interface WhatsAppSendResult {
  success: boolean;
  status: 'sent' | 'failed' | 'skipped';
  message_status?: string | null;
  phone?: string;
  message_id?: string | null;
  error?: string | null;
  parent_result?: WhatsAppSendResult | null;
}

export const getWhatsAppConfig = async (): Promise<{ success: boolean; config: WhatsAppConfig }> => {
  const res = await apiFetch(`${API_BASE_URL}/settings/whatsapp`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load WhatsApp configuration');
  return res.json();
};

export const saveWhatsAppConfig = async (
  payload: WhatsAppConfigUpdatePayload
): Promise<{ success: boolean; config: WhatsAppConfig }> => {
  const res = await apiFetch(`${API_BASE_URL}/settings/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await handleApiError(res, 'Failed to save WhatsApp settings');
  return res.json();
};

export const testWhatsAppConnection = async (
  testPhone: string,
  templateName: 'csc_utility_update' | 'csc_greetings_offers' = 'csc_utility_update'
): Promise<{ success: boolean; message: string; whatsapp: WhatsAppSendResult }> => {
  const res = await apiFetch(`${API_BASE_URL}/settings/test-whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      test_phone: testPhone,
      template_name: templateName,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.whatsapp?.error || 'Failed to send test WhatsApp message');
  }
  return data;
};

export const getWhatsAppDefaults = async (): Promise<WhatsAppDefaults> => {
  const res = await apiFetch(`${API_BASE_URL}/whatsapp/defaults`);
  if (!res.ok) throw await handleApiError(res, 'Failed to fetch WhatsApp defaults');
  return res.json();
};

export const getWhatsAppLogs = async (
  perPage = 20
): Promise<{ success: boolean; logs: { data: WhatsAppLogItem[]; total: number } }> => {
  const res = await apiFetch(`${API_BASE_URL}/settings/whatsapp-logs?per_page=${perPage}`);
  if (!res.ok) throw await handleApiError(res, 'Failed to load WhatsApp delivery logs');
  return res.json();
};

export interface BirthdayWhatsAppResponse {
  success: boolean;
  message: string;
  whatsapp: {
    success?: boolean;
    status: 'sent' | 'already_sent' | 'skipped' | 'failed';
    message?: string;
    phone?: string;
    message_id?: string | null;
    error?: string | null;
  };
}

export const sendBirthdayWhatsApp = async (
  type: 'student' | 'school_lead' | 'direct_enquiry',
  id: number,
  forceResend = false
): Promise<BirthdayWhatsAppResponse> => {
  const res = await apiFetch(`${API_BASE_URL}/birthdays/send-whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, id, force_resend: forceResend }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.whatsapp?.error || 'Failed to send birthday WhatsApp wish');
  }
  return data;
};

export const sendAllBirthdaysWhatsApp = async (): Promise<{
  success: boolean;
  message: string;
  sent_count: number;
  skipped_count: number;
  failed_count: number;
  results: Array<{ type: string; id: number; name: string; status: string; error?: string | null }>;
}> => {
  const res = await apiFetch(`${API_BASE_URL}/birthdays/send-all-whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to send bulk birthday wishes');
  }
  return data;
};
