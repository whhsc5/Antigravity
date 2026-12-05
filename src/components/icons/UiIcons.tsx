import React from 'react';

interface IconProps {
  className?: string;
}

const S = '#1E1B18';

export const IconSpeakerOn: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M5 11 H10 L16.5 6 V22 L10 17 H5 C3.8 17 3 16.2 3 15 V13 C3 11.8 3.8 11 5 11 Z"
      fill="#FFD447"
      stroke={S}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path d="M20 10.5 C21.8 12.2 21.8 15.8 20 17.5" fill="none" stroke={S} strokeWidth="2.3" strokeLinecap="round" />
    <path d="M23 7.5 C26.2 10.7 26.2 17.3 23 20.5" fill="none" stroke={S} strokeWidth="2.3" strokeLinecap="round" />
  </svg>
);

export const IconSpeakerOff: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M5 11 H10 L16.5 6 V22 L10 17 H5 C3.8 17 3 16.2 3 15 V13 C3 11.8 3.8 11 5 11 Z"
      fill="#E5DFD8"
      stroke={S}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path d="M20 11 L25.5 16.5 M25.5 11 L20 16.5" fill="none" stroke="#E85D5A" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export const IconShuffle: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M4 9 H9 C12 9 14 19 19 19 H24 M21 15.5 L24.5 19 L21 22.5"
      fill="none"
      stroke={S}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M4 19 H9 C12 19 14 9 19 9 H24 M21 5.5 L24.5 9 L21 12.5"
      fill="none"
      stroke={S}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconHome: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M4 13 L14 4.5 L24 13 V23 C24 23.8 23.3 24.5 22.5 24.5 H5.5 C4.7 24.5 4 23.8 4 23 Z"
      fill="#FFE8B6"
      stroke={S}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <rect x="11" y="16" width="6" height="8.5" rx="1.5" fill="#E85D5A" stroke={S} strokeWidth="2.1" />
  </svg>
);

export const IconPlay: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M8 5.5 L23 14 L8 22.5 Z"
      fill="currentColor"
      stroke={S}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconPause: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <rect x="6.5" y="5.5" width="5.5" height="17" rx="2.2" fill="currentColor" stroke={S} strokeWidth="2.2" />
    <rect x="16" y="5.5" width="5.5" height="17" rx="2.2" fill="currentColor" stroke={S} strokeWidth="2.2" />
  </svg>
);

export const IconMegaphone: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M5 12 H10 L21 6 V22 L10 16 H5 C3.8 16 3 15.2 3 14 C3 12.8 3.8 12 5 12 Z"
      fill="#FF7B7B"
      stroke={S}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path d="M8 16 L9.5 22.5" stroke={S} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M24 11 L26 10 M24 14 H26.5 M24 17 L26 18" stroke="#F49D37" strokeWidth="2.3" strokeLinecap="round" />
  </svg>
);

export const IconGrid: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <rect x="4" y="4" width="8.5" height="8.5" rx="2.2" fill="#FFE28A" stroke={S} strokeWidth="2.2" />
    <rect x="15.5" y="4" width="8.5" height="8.5" rx="2.2" fill="#B5E8C3" stroke={S} strokeWidth="2.2" />
    <rect x="4" y="15.5" width="8.5" height="8.5" rx="2.2" fill="#C4E6FF" stroke={S} strokeWidth="2.2" />
    <rect x="15.5" y="15.5" width="8.5" height="8.5" rx="2.2" fill="#FFC9D4" stroke={S} strokeWidth="2.2" />
  </svg>
);

export const IconStarMini: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M14 3.5 L17.1 10.1 L24.5 11.1 L19.1 16.2 L20.4 23.5 L14 19.9 L7.6 23.5 L8.9 16.2 L3.5 11.1 L10.9 10.1 Z"
      fill="#FFD447"
      stroke={S}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconSparkle: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M14 3 C15.2 10.5 17.5 12.8 25 14 C17.5 15.2 15.2 17.5 14 25 C12.8 17.5 10.5 15.2 3 14 C10.5 12.8 12.8 10.5 14 3 Z"
      fill="#FFD447"
      stroke={S}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M6 14.5 L11.5 20 L22.5 8.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M7.5 7.5 L20.5 20.5 M20.5 7.5 L7.5 20.5"
      fill="none"
      stroke={S}
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const IconTrophyMini: React.FC<IconProps> = ({ className = 'ui-icon' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path d="M8 6 H20 C20 13.5 17.8 17.5 14 17.5 C10.2 17.5 8 13.5 8 6 Z" fill="#FFD447" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M8 8 C4 8 4 14 8 14.5 M20 8 C24 8 24 14 20 14.5" fill="none" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M14 17.5 V22 M9.5 22.5 H18.5" stroke={S} strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);
