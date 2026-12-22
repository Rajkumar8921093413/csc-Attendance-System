import React, { useId } from 'react';

export interface BrandIconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const WhatsAppIcon: React.FC<BrandIconProps> = ({ size = 18, className, style }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
      aria-hidden="true"
    >
      <path
        d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.2 21.8l4.756-1.213A9.956 9.956 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2Z"
        fill="#25D366"
      />
      <path
        d="M16.92 14.37c-.26-.13-1.54-.76-1.78-.85-.24-.09-.41-.13-.59.13-.17.26-.67.85-.82 1.02-.15.17-.3.2-.56.07-.26-.13-1.1-.41-2.1-1.3-.78-.7-1.3-1.56-1.46-1.82-.15-.26-.02-.4.11-.53.12-.12.26-.3.39-.46.13-.15.17-.26.26-.43.09-.17.04-.33-.02-.46-.07-.13-.59-1.41-.8-1.93-.21-.51-.43-.44-.59-.45h-.5c-.17 0-.46.07-.7.33-.24.26-.91.89-.91 2.17s.93 2.52 1.06 2.69c.13.17 1.84 2.8 4.45 3.93.62.27 1.11.43 1.49.55.63.2 1.2.17 1.65.1.5-.07 1.54-.63 1.76-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.17-.5-.3Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

export const ExcelIcon: React.FC<BrandIconProps> = ({ size = 18, className, style }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
      aria-hidden="true"
    >
      <rect x="7" y="3" width="14" height="18" rx="2" fill="#21A366" />
      <path d="M14 3h5a2 2 0 0 1 2 2v4h-7V3Z" fill="#33C481" />
      <path d="M14 9h7v6h-7V9Z" fill="#107C41" />
      <path d="M14 15h7v4a2 2 0 0 1-2 2h-5v-6Z" fill="#185C37" />
      <rect x="2" y="6" width="11" height="12" rx="2" fill="#1D6F42" />
      <path
        d="M5.2 9.2 7.5 12l-2.3 2.8h1.55L8.3 12.8l1.55 2h1.55L9.1 12l2.3-2.8H9.85L8.3 11.2 6.75 9.2H5.2Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

export const CsvFileIcon: React.FC<BrandIconProps> = ({ size = 18, className, style }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
      aria-hidden="true"
    >
      <path
        d="M6 2.5h7.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z"
        fill="#0F766E"
      />
      <path d="M13.5 2.5 19 8h-4a1.5 1.5 0 0 1-1.5-1.5v-4Z" fill="#5EEAD4" />
      <rect x="7.5" y="11" width="9" height="1.5" rx="0.75" fill="#CCFBF1" />
      <rect x="7.5" y="14" width="9" height="1.5" rx="0.75" fill="#99F6E4" />
      <rect x="7.5" y="17" width="6" height="1.5" rx="0.75" fill="#5EEAD4" />
    </svg>
  );
};

export const GeminiSparkIcon: React.FC<BrandIconProps> = ({ size = 18, className, style }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `gemini-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <path
        d="M12 2c.4 5.2 4.8 9.6 10 10-5.2.4-9.6 4.8-10 10-.4-5.2-4.8-9.6-10-10 5.2-.4 9.6-4.8 10-10Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
};

export const InstagramIcon: React.FC<BrandIconProps> = ({ size = 14, className, style }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `ig-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="3" y1="21" x2="21" y2="3" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="45%" stopColor="#DD2A7B" />
          <stop offset="100%" stopColor="#8134AF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${gradId})`} />
      <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="3.4" stroke="#FFFFFF" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="2.8" stroke="#FFFFFF" strokeWidth="1.7" />
      <circle cx="16.2" cy="7.8" r="0.95" fill="#FFFFFF" />
    </svg>
  );
};

export const BiometricIcon: React.FC<BrandIconProps> = ({ size = 16, className, style }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
      aria-hidden="true"
    >
      <path
        d="M5 9.5A7.5 7.5 0 0 1 19 9.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M7.5 11.5A4.7 4.7 0 0 1 16.5 11.5c0 2.5-.6 4.7-1.6 6.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 10.2v4.6c0 1.8-.5 3.6-1.4 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M9.5 13.5c0 2-.5 3.8-1.5 5.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M4.2 14.5c.3-1.2.5-2.2.5-3.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M19.3 12c0 2-.4 3.8-1.1 5.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
};
