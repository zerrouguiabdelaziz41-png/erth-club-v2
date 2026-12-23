import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EXPECTED_PROJECT_REF = 'tsuqevlgkbvheenauplv';
const EXPECTED_HOST = `${EXPECTED_PROJECT_REF}.supabase.co`;
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

type SupabaseConfigFailureReason =
  | 'MISSING_CONFIG'
  | 'INVALID_URL'
  | 'PROJECT_REF_MISMATCH'
  | 'UNSAFE_KEY_BLOCKED';

interface PublicSupabaseConfigResponse {
  configured: boolean;
  url?: string;
  publishableKey?: string;
  projectRef: string;
  projectRefMatched: boolean;
  reason?: SupabaseConfigFailureReason;
}

function decodeJwtRole(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const decoded = JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as {
      role?: unknown;
    };
    return typeof decoded.role === 'string' ? decoded.role : null;
  } catch {
    return null;
  }
}

function isSafePublishableKey(candidate: string): boolean {
  const key = candidate.trim();
  if (!key) return false;

  // Strictly block secret/server keys from ever leaving the server.
  if (key.startsWith('sb_secret_')) return false;

  // Allow new Supabase publishable keys.
  if (key.startsWith('sb_publishable_')) return key.length > 'sb_publishable_'.length;

  // For legacy JWT-format keys, permit ONLY the public 'anon' role.
  if (key.startsWith('eyJ')) {
    return decodeJwtRole(key) === 'anon';
  }

  return false;
}

function resolvePublicSupabaseConfig(): PublicSupabaseConfigResponse {
  const rawUrl = (
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const rawKey = (
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!rawUrl || !rawKey) {
    return {
      configured: false,
      projectRef: EXPECTED_PROJECT_REF,
      projectRefMatched: false,
      reason: 'MISSING_CONFIG',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return {
      configured: false,
      projectRef: EXPECTED_PROJECT_REF,
      projectRefMatched: false,
      reason: 'INVALID_URL',
    };
  }

  const hostMatched =
    parsedUrl.protocol === 'https:' && parsedUrl.hostname === EXPECTED_HOST;
  if (!hostMatched) {
    return {
      configured: false,
      projectRef: EXPECTED_PROJECT_REF,
      projectRefMatched: false,
      reason: 'PROJECT_REF_MISMATCH',
    };
  }

  if (!isSafePublishableKey(rawKey)) {
    return {
      configured: false,
      projectRef: EXPECTED_PROJECT_REF,
      projectRefMatched: true,
      reason: 'UNSAFE_KEY_BLOCKED',
    };
  }

  return {
    configured: true,
    url: `${parsedUrl.protocol}//${parsedUrl.host}`,
    publishableKey: rawKey,
    projectRef: EXPECTED_PROJECT_REF,
    projectRefMatched: true,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  // Exposes strictly public Supabase client configuration (never GEMINI_API_KEY or secret keys).
  app.get('/api/config/supabase', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const payload = resolvePublicSupabaseConfig();
    res.status(200).json(payload);
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const cfg = resolvePublicSupabaseConfig();
    console.log(
      `[erth-server] listening on http://0.0.0.0:${PORT} (mode=${isProduction ? 'production' : 'development'}, supabaseConfigured=${cfg.configured}, projectRefMatched=${cfg.projectRefMatched})`
    );
  });
}

startServer().catch((err) => {
  console.error('[erth-server] failed to start:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
