import React, { useState } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-[#FFB15E]/30 bg-[#101024] shadow-[0_4px_16px_rgba(155,112,255,0.22)] ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src="/src/assets/images/attritionlens_logo_1796920530939.jpg"
          alt="AttritionLens astronomical constellation emblem"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full p-1.5"
          aria-label="AttritionLens constellation emblem fallback"
        >
          <circle cx="32" cy="32" r="24" fill="none" stroke="#FFB15E" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="17" fill="none" stroke="#9B70FF" strokeWidth="1.5" />
          <circle cx="24" cy="28" r="2.5" fill="#53DCCB" />
          <circle cx="34" cy="24" r="2.5" fill="#53DCCB" />
          <circle cx="40" cy="35" r="2.5" fill="#FF806E" />
          <line x1="24" y1="28" x2="34" y2="24" stroke="#D8C9FF" strokeWidth="1.2" />
          <line x1="34" y1="24" x2="40" y2="35" stroke="#D8C9FF" strokeWidth="1.2" />
        </svg>
      )}
    </div>
  );
};
