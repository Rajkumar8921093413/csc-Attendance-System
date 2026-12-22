export const normalizeIndianWhatsAppPhone = (raw?: string | null): string | null => {
  if (!raw) return null;
  const digits = String(raw).replace(/\D+/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 10) return digits;
  return null;
};

export const buildBirthdayWhatsAppUrl = (
  name: string,
  phone: string,
  instituteName?: string
): string | null => {
  const normalizedPhone = normalizeIndianWhatsAppPhone(phone);
  if (!normalizedPhone) return null;
  const cleanName = (name || 'Student').trim();
  const orgName = (instituteName || 'Computer Software College').trim();
  const message = `Happy Birthday ${cleanName}! Wishing you a wonderful year ahead filled with happiness, good health, and great success in all your studies and goals. Warm wishes from ${orgName}!`;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
};

export const isBirthdayToday = (dob?: string | null): boolean => {
  if (!dob) return false;
  const raw = String(dob).trim();
  const datePart = raw.includes('T') ? raw.split('T')[0] : raw.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return false;
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  if (!Number.isFinite(month) || !Number.isFinite(day)) return false;

  const today = new Date();
  return today.getMonth() + 1 === month && today.getDate() === day;
};
