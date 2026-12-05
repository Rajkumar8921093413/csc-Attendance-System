export interface StandardClassOption {
  code: string;
  label: string;
}

export const STUDENT_LEAD_CLASS_OPTIONS: StandardClassOption[] = [
  { code: 'XE', label: 'XE - 10th English' },
  { code: 'XT', label: 'XT - 10th Tamil' },
  { code: 'MT', label: 'MT - Maths CS - Tamil' },
  { code: 'ME', label: 'ME - Maths CS - English' },
  { code: 'BT', label: 'BT - Maths Bio - Tamil' },
  { code: 'BE', label: 'BE - Maths Bio - English' },
  { code: 'PE', label: 'PE - Pure Science - English' },
  { code: 'PT', label: 'PT - Pure Science - Tamil' },
  { code: 'AT', label: 'AT - Accounts - Tamil' },
  { code: 'AE', label: 'AE - Accounts - English' },
  { code: 'HT', label: 'HT - History - Tamil' },
  { code: 'HE', label: 'HE - History - English' },
  { code: 'CE', label: 'CE - Business Maths - English' },
  { code: 'CT', label: 'CT - Business Maths - Tamil' },
  { code: 'ET', label: 'ET - Geography - Tamil' },
  { code: 'BC', label: 'BC - Bio-CS - Tamil' },
];

export const STUDENT_LEAD_STANDARD_LABELS: string[] = STUDENT_LEAD_CLASS_OPTIONS.map(o => o.label);

export function getClassPrefixFromStandard(standard?: string | null): string | null {
  if (!standard) return null;
  const trimmed = standard.trim();
  const match = STUDENT_LEAD_CLASS_OPTIONS.find(
    o => o.label.toLowerCase() === trimmed.toLowerCase() || o.code.toLowerCase() === trimmed.toLowerCase()
  );
  return match ? match.code : null;
}
