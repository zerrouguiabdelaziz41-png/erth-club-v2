import React, { createContext, useContext } from 'react';
import { DEFAULT_SITE_CONTENT, ERTH_LOGO_PATH, resolveErthLogoUrl } from '../data/clubData';
import { SiteBrandingConfig, SiteFontPairId } from '../types';

export interface SiteBrandingContextValue {
  branding: SiteBrandingConfig;
  logoUrl: string;
  fallbackImageUrl: string;
}

const DEFAULT_BRANDING: SiteBrandingConfig = DEFAULT_SITE_CONTENT.branding || {
  primaryColor: '#f97316',
  secondaryColor: '#38bdf8',
  surfaceBgColor: '#03172e',
  textColor: '#ffffff',
  buttonTextColor: '#ffffff',
  fontPair: 'cairo_tajawal',
  clubName: { ar: 'نادي إرث', en: 'Erth Club' },
  logoUrl: ERTH_LOGO_PATH,
  fallbackImageUrl: '',
};

const SiteBrandingContext = createContext<SiteBrandingContextValue>({
  branding: DEFAULT_BRANDING,
  logoUrl: DEFAULT_BRANDING.logoUrl || ERTH_LOGO_PATH,
  fallbackImageUrl: DEFAULT_BRANDING.fallbackImageUrl || '',
});

export function getFontPairCssValues(pair?: SiteFontPairId): {
  display: string;
  body: string;
} {
  switch (pair) {
    case 'tajawal_cairo':
      return {
        display: "'Tajawal', 'Cairo', sans-serif",
        body: "'Cairo', 'Tajawal', sans-serif",
      };
    case 'ibm_plex_arabic':
      return {
        display: "'IBM Plex Sans Arabic', 'Cairo', sans-serif",
        body: "'IBM Plex Sans Arabic', 'Tajawal', sans-serif",
      };
    case 'system_arabic':
      return {
        display: "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif",
        body: "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif",
      };
    case 'cairo_tajawal':
    default:
      return {
        display: "'Cairo', 'Tajawal', sans-serif",
        body: "'Tajawal', 'Cairo', sans-serif",
      };
  }
}

export const SiteBrandingProvider: React.FC<{
  branding?: SiteBrandingConfig;
  children: React.ReactNode;
}> = ({ branding, children }) => {
  const merged = branding
    ? {
        ...DEFAULT_BRANDING,
        ...branding,
        clubName: {
          ar: branding.clubName?.ar || DEFAULT_BRANDING.clubName.ar,
          en: branding.clubName?.en || DEFAULT_BRANDING.clubName.en,
        },
      }
    : DEFAULT_BRANDING;

  return (
    <SiteBrandingContext.Provider
      value={{
        branding: merged,
        logoUrl: resolveErthLogoUrl(merged.logoUrl),
        fallbackImageUrl: merged.fallbackImageUrl?.trim() || '',
      }}
    >
      {children}
    </SiteBrandingContext.Provider>
  );
};

export const useSiteBranding = () => useContext(SiteBrandingContext);
