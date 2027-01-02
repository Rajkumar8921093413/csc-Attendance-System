import React from 'react';
import PANDA_AI_ICON from '../assets/mascot/panda-ai-icon.png';

export type Icon3DName =
  | 'control-panel'
  | 'graduation-cap'
  | 'phone'
  | 'conference-call'
  | 'fingerprint'
  | 'manager'
  | 'group'
  | 'checkmark'
  | 'books'
  | 'layers'
  | 'discount'
  | 'school'
  | 'calendar'
  | 'money-bag'
  | 'receipt'
  | 'combo-chart'
  | 'megaphone'
  | 'gear'
  | 'user-male-circle'
  | 'shutdown'
  | 'ai'
  | 'paint-palette'
  | 'sun'
  | 'crescent-moon'
  | 'bell'
  | 'whatsapp'
  | 'instagram-new'
  | 'table-1'
  | 'document'
  | 'wallet'
  | 'ok'
  | 'error'
  | 'clock'
  | 'bank-building'
  | 'search'
  | 'plus'
  | 'edit'
  | 'trash'
  | 'visible'
  | 'refresh'
  | 'filter'
  | 'print'
  | 'download'
  | 'upload'
  | 'shield'
  | 'key'
  | 'lock'
  | 'mail'
  | 'marker'
  | 'home'
  | 'diploma'
  | 'trophy'
  | 'star'
  | 'info';

export interface App3DIconProps {
  name: Icon3DName;
  size?: number;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}

const App3DIcon: React.FC<App3DIconProps> = ({
  name,
  size = 22,
  alt = '',
  className,
  style,
}) => {
  return (
    <img
      src={name === 'ai' ? PANDA_AI_ICON : `/icons/3d/${name}.png`}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      loading="eager"
      aria-hidden={alt === ''}
      className={`app-3d-icon${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size, ...style }}
    />
  );
};

export default App3DIcon;
