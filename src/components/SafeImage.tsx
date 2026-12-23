import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useSiteBranding } from './SiteBrandingContext';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...rest
}) => {
  const { fallbackImageUrl } = useSiteBranding();
  const [failed, setFailed] = useState(false);
  const [triedFallback, setTriedFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const primarySrc = src?.trim() || '';
  const hasUsableFallback =
    Boolean(fallbackImageUrl) && fallbackImageUrl !== primarySrc;
  const activeSrc =
    (!primarySrc || (failed && !triedFallback)) && hasUsableFallback
      ? fallbackImageUrl
      : primarySrc;

  useEffect(() => {
    setFailed(false);
    setTriedFallback(false);
    setLoaded(false);
  }, [src, fallbackImageUrl]);

  if (!activeSrc || (failed && (triedFallback || !hasUsableFallback))) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle || 'Erth Club image'}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#083562] to-[#03172e] text-sky-100/80 p-4 text-center ${className}`}
      >
        <ImageOff className="w-6 h-6 text-[#38bdf8]/80" />
        {(fallbackTitle || alt) && (
          <span className="text-xs font-medium line-clamp-2">{fallbackTitle || alt}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (!failed && hasUsableFallback && activeSrc !== fallbackImageUrl) {
          setFailed(true);
        } else {
          setFailed(true);
          setTriedFallback(true);
        }
      }}
      className={`transition-[opacity,transform] duration-300 ease-out ${
        loaded ? 'opacity-100 scale-100' : 'opacity-75 scale-[1.015]'
      } ${className}`}
      {...rest}
    />
  );
};
