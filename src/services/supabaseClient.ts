import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Erth Club — Phase 1 Safe Supabase Client Bootstrap
 * ---------------------------------------------------------------------------
 * - Reads public configuration from `import.meta.env` first, then falls back
 *   to the runtime server endpoint `GET /api/config/supabase`.
 * - Strictly validates that the URL matches the approved project reference
 *   and that the key is a public publishable/anon key (never a secret key).
 * - Initializes lazily and never throws or disrupts the app when unconfigured.
 * - Does NOT alter or persist auth sessions in this phase.
 */

export const EXPECTED_SUPABASE_PROJECT_REF = 'tsuqevlgkbvheenauplv';
const EXPECTED_SUPABASE_HOST = `${EXPECTED_SUPABASE_PROJECT_REF}.supabase.co`;

export type SupabaseConfigSource = 'vite_env' | 'runtime_api' | 'none';

export type SupabaseUnavailableReason =
  | 'MISSING_CONFIG'
  | 'INVALID_URL'
  | 'PROJECT_REF_MISMATCH'
  | 'UNSAFE_KEY_BLOCKED'
  | 'NETWORK_ERROR';

export interface SupabasePublicConfigResult {
  configured: boolean;
  source: SupabaseConfigSource;
  projectRef: string;
  projectRefMatched: boolean;
  reason?: SupabaseUnavailableReason;
  url?: string;
  publishableKey?: string;
}

let cachedConfig: SupabasePublicConfigResult | null = null;
let cachedClient: SupabaseClient | null = null;
let pendingLoad: Promise<SupabasePublicConfigResult> | null = null;

function decodeJwtRoleBrowser(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const decoded = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof decoded.role === 'string' ? decoded.role : null;
  } catch {
    return null;
  }
}

function isSafePublishableKey(candidate: string): boolean {
  const key = candidate.trim();
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return false;
  if (key.startsWith('sb_publishable_')) return key.length > 'sb_publishable_'.length;
  if (key.startsWith('eyJ')) return decodeJwtRoleBrowser(key) === 'anon';
  return false;
}

function validatePublicConfig(
  rawUrl: string,
  rawKey: string,
  source: SupabaseConfigSource
): SupabasePublicConfigResult {
  const url = rawUrl.trim();
  const publishableKey = rawKey.trim();

  if (!url || !publishableKey) {
    return {
      configured: false,
      source: 'none',
      projectRef: EXPECTED_SUPABASE_PROJECT_REF,
      projectRefMatched: false,
      reason: 'MISSING_CONFIG',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return {
      configured: false,
      source,
      projectRef: EXPECTED_SUPABASE_PROJECT_REF,
      projectRefMatched: false,
      reason: 'INVALID_URL',
    };
  }

  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== EXPECTED_SUPABASE_HOST) {
    return {
      configured: false,
      source,
      projectRef: EXPECTED_SUPABASE_PROJECT_REF,
      projectRefMatched: false,
      reason: 'PROJECT_REF_MISMATCH',
    };
  }

  if (!isSafePublishableKey(publishableKey)) {
    return {
      configured: false,
      source,
      projectRef: EXPECTED_SUPABASE_PROJECT_REF,
      projectRefMatched: true,
      reason: 'UNSAFE_KEY_BLOCKED',
    };
  }

  return {
    configured: true,
    source,
    projectRef: EXPECTED_SUPABASE_PROJECT_REF,
    projectRefMatched: true,
    url: `${parsedUrl.protocol}//${parsedUrl.host}`,
    publishableKey,
  };
}

function readFromViteEnv(): SupabasePublicConfigResult {
  const envUrl =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_URL ?? '' : '';
  const envKey =
    typeof import.meta !== 'undefined'
      ? import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
      : '';
  return validatePublicConfig(envUrl, envKey, 'vite_env');
}

export async function loadSupabasePublicConfig(): Promise<SupabasePublicConfigResult> {
  if (cachedConfig) return cachedConfig;

  const viteConfig = readFromViteEnv();
  if (viteConfig.configured) {
    cachedConfig = viteConfig;
    return cachedConfig;
  }

  if (pendingLoad) return pendingLoad;

  pendingLoad = (async () => {
    try {
      const response = await fetch('/api/config/supabase', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) {
        return {
          configured: false,
          source: 'none' as const,
          projectRef: EXPECTED_SUPABASE_PROJECT_REF,
          projectRefMatched: false,
          reason: 'NETWORK_ERROR' as const,
        };
      }
      const data = (await response.json()) as {
        configured?: boolean;
        url?: string;
        publishableKey?: string;
        projectRefMatched?: boolean;
        reason?: SupabaseUnavailableReason;
      };
      if (!data.configured || !data.url || !data.publishableKey) {
        return {
          configured: false,
          source: 'none' as const,
          projectRef: EXPECTED_SUPABASE_PROJECT_REF,
          projectRefMatched: Boolean(data.projectRefMatched),
          reason: data.reason || 'MISSING_CONFIG',
        };
      }
      return validatePublicConfig(data.url, data.publishableKey, 'runtime_api');
    } catch {
      return {
        configured: false,
        source: 'none' as const,
        projectRef: EXPECTED_SUPABASE_PROJECT_REF,
        projectRefMatched: false,
        reason: 'NETWORK_ERROR' as const,
      };
    }
  })()
    .then((result) => {
      cachedConfig = result;
      return result;
    })
    .finally(() => {
      pendingLoad = null;
    });

  return pendingLoad;
}

export function getSupabaseConfigSync(): SupabasePublicConfigResult | null {
  return cachedConfig;
}

/**
 * Returns a lazily initialized Supabase client when public configuration is valid,
 * or `null` when Supabase is not configured yet (so the app never crashes).
 */
export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (cachedClient) return cachedClient;

  const config = await loadSupabasePublicConfig();
  if (!config.configured || !config.url || !config.publishableKey) {
    return null;
  }

  cachedClient = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cachedClient;
}
