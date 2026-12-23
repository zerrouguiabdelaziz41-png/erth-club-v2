import React, { useEffect, useState } from 'react';
import { ERTH_LOGO_PATH, resolveErthLogoUrl } from '../data/clubData';
import { useSiteBranding } from './SiteBrandingContext';

interface ErthLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const ErthLogo: React.FC<ErthLogoProps> = ({ size = 'md', className = '' }) => {
  const { logoUrl } = useSiteBranding();
  const resolvedLogo = resolveErthLogoUrl(logoUrl);
  const [imgSrc, setImgSrc] = useState(resolvedLogo);

  useEffect(() => {
    setImgSrc(resolveErthLogoUrl(logoUrl));
  }, [logoUrl]);

  const sizeClasses = {
    sm: 'h-10 w-[60px]',
    md: 'h-12 w-[72px]',
    lg: 'h-16 w-[96px]',
    xl: 'w-48 sm:w-52 h-32 sm:h-36',
  }[size];

  const handleImgError = () => {
    if (imgSrc !== ERTH_LOGO_PATH) {
      setImgSrc(ERTH_LOGO_PATH);
    }
  };

  if (size === 'xl') {
    return (
      <div
        className={`relative overflow-hidden ${sizeClasses} rounded-2xl erth-glass bg-[#03172e]/75 p-3 flex items-center justify-center shrink-0 ${className}`}
      >
        <img
          src={imgSrc}
          alt="شعار نادي إرث"
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const hasCustomSize = /(?:^|\s)(?:[a-z]+:)?[wh]-(?:\[|\d)/.test(className);

  return (
    <img
      src={imgSrc}
      alt="شعار نادي إرث"
      referrerPolicy="no-referrer"
      onError={handleImgError}
      className={`shrink-0 object-contain ${hasCustomSize ? '' : sizeClasses} ${className}`}
    />
  );
};

interface AvatarIllustrationProps {
  name: string;
  gender: 'male' | 'female';
  variant?: number;
  size?: 'sm' | 'md' | 'lg';
  avatarUrl?: string;
  className?: string;
}

export const AvatarIllustration: React.FC<AvatarIllustrationProps> = ({
  name,
  gender,
  variant = 0,
  size = 'md',
  avatarUrl,
  className = '',
}) => {
  const dims = {
    sm: 'w-9 h-9',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  }[size];

  const bgGradients = [
    'from-[#0d3b66] to-[#041932]',
    'from-[#114275] to-[#051c38]',
    'from-[#0b355e] to-[#04182e]',
    'from-[#134a80] to-[#051e3b]',
    'from-[#0c3963] to-[#04172b]',
  ];
  const bg = bgGradients[variant % bgGradients.length];

  if (avatarUrl) {
    return (
      <div
        aria-label={name}
        className={`relative shrink-0 ${dims} rounded-full overflow-hidden bg-gradient-to-b ${bg} border-2 border-[#fb923c]/85 shadow-[0_0_18px_rgba(249,115,22,0.34),inset_0_1px_4px_rgba(0,0,0,0.45)] flex items-center justify-center ${className}`}
      >
        <img
          src={avatarUrl}
          alt={name}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      className={`relative shrink-0 ${dims} rounded-full overflow-hidden bg-gradient-to-b ${bg} border-2 border-[#fb923c]/85 shadow-[0_0_18px_rgba(249,115,22,0.34),inset_0_1px_4px_rgba(0,0,0,0.45)] flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`skin-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f3cfb6" />
            <stop offset="100%" stopColor="#dfb091" />
          </linearGradient>
        </defs>
        {gender === 'male' ? (
          <>
            {/* Traditional thobe / collar */}
            <path d="M16 80 C16 61 27 54 40 54 C53 54 64 61 64 80 Z" fill="#f1f5f9" />
            <path d="M34 54 L40 65 L46 54" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
            {/* Neck */}
            <rect x="35" y="46" width="10" height="10" rx="4" fill={`url(#skin-${variant})`} />
            {/* Ghutra / Shemagh drape */}
            <path
              d="M20 44 C20 22 30 16 40 16 C50 16 60 22 60 44 L65 64 L54 64 L52 44 L28 44 L26 64 L15 64 Z"
              fill={variant % 2 === 0 ? '#f8fafc' : '#e2e8f0'}
            />
            {variant % 2 === 0 && (
              <path
                d="M22 34 Q40 28 58 34"
                fill="none"
                stroke="#f97316"
                strokeWidth="1.2"
                strokeDasharray="2 2"
                opacity="0.65"
              />
            )}
            {/* Face */}
            <ellipse cx="40" cy="36" rx="11.5" ry="13.5" fill={`url(#skin-${variant})`} />
            {/* Agal (black headband) */}
            <ellipse cx="40" cy="22" rx="13" ry="3.2" fill="#0f172a" />
            <ellipse cx="40" cy="24" rx="13" ry="2.2" fill="#1e293b" />
            {/* Eyes & Beard */}
            <circle cx="35.5" cy="35" r="1.4" fill="#1e293b" />
            <circle cx="44.5" cy="35" r="1.4" fill="#1e293b" />
            <path
              d="M31 40 Q40 50 49 40 Q47 48 40 49 Q33 48 31 40 Z"
              fill="#334155"
              opacity="0.85"
            />
            <path d="M36.5 41.5 Q40 44 43.5 41.5" fill="none" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Abaya / Blazer */}
            <path d="M15 80 C15 60 26 53 40 53 C54 53 65 60 65 80 Z" fill="#0f172a" />
            {/* Hijab drape */}
            <path
              d="M19 46 C19 21 29 14 40 14 C51 14 61 21 61 46 L63 72 L17 72 Z"
              fill="#1e293b"
            />
            <path
              d="M22 45 C22 24 30 18 40 18 C50 18 58 24 58 45"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.2"
              opacity="0.55"
            />
            {/* Face */}
            <ellipse cx="40" cy="37" rx="11" ry="13" fill={`url(#skin-${variant})`} />
            {/* Eyes & Smile */}
            <circle cx="35.5" cy="36" r="1.4" fill="#1e293b" />
            <circle cx="44.5" cy="36" r="1.4" fill="#1e293b" />
            <path d="M36.5 42.5 Q40 45 43.5 42.5" fill="none" stroke="#9a3412" strokeWidth="1.3" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
};
