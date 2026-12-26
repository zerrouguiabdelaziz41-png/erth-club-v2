import { getSupabaseClient, EXPECTED_SUPABASE_PROJECT_REF } from './supabaseClient';

/**
 * Erth Club — Activity Images Supabase Storage Helper
 * ---------------------------------------------------------------------------
 * Stores ONLY clean relative storage paths (`<ownerUid>/<uuid>.<ext>`) in
 * `public.activities.cover_image_url`, preventing large Base64 blobs in Postgres.
 *
 * Security rules:
 *   - Strict MIME allowlist: image/png, image/jpeg, image/webp (no SVG/HTML).
 *   - Strict 2 MB size cap matching the proposed Storage bucket limit.
 *   - Strict path confinement: rejects traversal (`..`), leading slashes,
 *     backslashes, URL schemes, and non-allowlisted characters.
 *   - Never falls back to saving Base64 data URLs into the database.
 */

export const ACTIVITY_IMAGES_BUCKET = 'activity-images';
export const MAX_ACTIVITY_IMAGE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_ACTIVITY_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SAFE_STORAGE_PATH_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/i;

export function isBase64DataUrl(value: string | null | undefined): boolean {
  return typeof value === 'string' && /^\s*data:/i.test(value);
}

export function isHttpUrl(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeStoragePath(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes('//')) return false;
  if (trimmed.startsWith('/') || trimmed.includes('?') || trimmed.includes('#')) return false;
  return SAFE_STORAGE_PATH_REGEX.test(trimmed);
}

export function isSafeActivityImageRefForWrite(value: string | null | undefined): boolean {
  if (!value || !value.trim()) return true;
  if (isBase64DataUrl(value)) return false;
  return isSafeStoragePath(value) || isHttpUrl(value);
}

export function validateActivityImageFile(
  file: { type?: string; size?: number; name?: string } | null | undefined,
  isAr: boolean
): { valid: boolean; error?: string; normalizedMime?: string; ext?: string } {
  if (!file) {
    return { valid: false, error: isAr ? 'لم يتم اختيار ملف صورة.' : 'No image file selected.' };
  }

  const rawMime = (file.type || '').trim().toLowerCase();
  const ext = MIME_TO_EXT[rawMime];
  if (!ext) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى اختيار صورة بصيغة PNG أو JPG أو WebP فقط.'
        : 'Please upload a PNG, JPG, or WebP image only.',
    };
  }

  if (typeof file.name === 'string' && file.name.trim()) {
    const nameExt = file.name.trim().split('.').pop()?.toLowerCase();
    const validNameExts = ext === 'jpg' ? ['jpg', 'jpeg'] : [ext];
    if (nameExt && !validNameExts.includes(nameExt)) {
      return {
        valid: false,
        error: isAr
          ? 'امتداد ملف الصورة لا يطابق نوع المحتوى الحقيقي.'
          : 'Image file extension does not match its MIME type.',
      };
    }
  }

  const size = typeof file.size === 'number' ? file.size : 0;
  if (size <= 0 || size > MAX_ACTIVITY_IMAGE_BYTES) {
    return {
      valid: false,
      error: isAr
        ? 'الحد الأقصى لحجم صورة النشاط هو 2MB.'
        : 'Maximum allowed activity image size is 2MB.',
    };
  }

  return {
    valid: true,
    normalizedMime: rawMime === 'image/jpg' ? 'image/jpeg' : rawMime,
    ext,
  };
}

function generateObjectId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function buildActivityImagePath(
  ownerId: string,
  mimeType: string,
  objectId?: string
): string | null {
  const cleanOwner = (ownerId || '').trim();
  if (!UUID_REGEX.test(cleanOwner)) return null;
  const ext = MIME_TO_EXT[(mimeType || '').trim().toLowerCase()];
  if (!ext) return null;
  const safeObjId = (objectId || generateObjectId()).replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeObjId) return null;
  const path = `${cleanOwner}/${safeObjId}.${ext}`;
  return isSafeStoragePath(path) ? path : null;
}

/**
 * Resolves a stored `cover_image_url` value to a displayable URL.
 * - Safe relative storage path -> Supabase public object URL
 * - Valid http(s) URL -> returned as-is
 * - Legacy Base64 `data:image/...` -> returned read-only so existing DB rows still render
 * - Unsafe schemes (`javascript:`, `vbscript:`, etc.) -> blocked (`''`)
 */
export function resolveActivityImageUrl(
  storedValue: string | null | undefined,
  supabaseBaseUrl = `https://${EXPECTED_SUPABASE_PROJECT_REF}.supabase.co`
): string {
  if (!storedValue) return '';
  const trimmed = storedValue.trim();
  if (!trimmed) return '';

  if (isSafeStoragePath(trimmed)) {
    const cleanBase = supabaseBaseUrl.replace(/\/+$/, '');
    return `${cleanBase}/storage/v1/object/public/${ACTIVITY_IMAGES_BUCKET}/${trimmed}`;
  }

  if (isHttpUrl(trimmed)) return trimmed;

  // Read-only compatibility for legacy pre-existing Base64 raster images in DB
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)) {
    return trimmed;
  }

  return '';
}

export async function uploadActivityImageToStorage(
  file: File,
  ownerId: string
): Promise<{
  ok: boolean;
  path?: string;
  publicUrl?: string;
  errorAr?: string;
  errorEn?: string;
}> {
  const validation = validateActivityImageFile(file, true);
  if (!validation.valid || !validation.normalizedMime) {
    const enValidation = validateActivityImageFile(file, false);
    return {
      ok: false,
      errorAr: validation.error,
      errorEn: enValidation.error,
    };
  }

  const objectPath = buildActivityImagePath(ownerId, validation.normalizedMime);
  if (!objectPath) {
    return {
      ok: false,
      errorAr: 'معرّف حساب المنشئ غير صالح لرفع الصورة إلى التخزين الآمن.',
      errorEn: 'Valid creator account UUID is required to upload image to Storage.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بخدمة تخزين الصور في Supabase.',
      errorEn: 'Unable to reach Supabase Storage.',
    };
  }

  const { error } = await supabase.storage
    .from(ACTIVITY_IMAGES_BUCKET)
    .upload(objectPath, file, {
      contentType: validation.normalizedMime,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('bucket not found') || msg.includes('nosuchbucket')) {
      return {
        ok: false,
        errorAr:
          'مساحة تخزين الصور (activity-images) غير منشأة بعد في Supabase. يرجى تطبيق migration التخزين أولاً قبل رفع صور جديدة.',
        errorEn:
          'Supabase Storage bucket "activity-images" does not exist yet. Apply the storage migration first before uploading new images.',
      };
    }
    if (msg.includes('row-level security') || msg.includes('permission') || msg.includes('not authorized')) {
      return {
        ok: false,
        errorAr: 'ليست لديك الصلاحية الكافية لرفع صور الأنشطة في التخزين.',
        errorEn: 'You do not have Storage permissions to upload activity images.',
      };
    }
    return {
      ok: false,
      errorAr: 'تعذر رفع الصورة إلى Supabase Storage. يرجى المحاولة مجدداً.',
      errorEn: 'Failed to upload image to Supabase Storage.',
    };
  }

  const { data: pubData } = supabase.storage
    .from(ACTIVITY_IMAGES_BUCKET)
    .getPublicUrl(objectPath);

  return {
    ok: true,
    path: objectPath,
    publicUrl: pubData?.publicUrl || resolveActivityImageUrl(objectPath),
  };
}

export async function removeActivityImageFromStorage(
  storagePath: string | null | undefined
): Promise<{ ok: boolean }> {
  if (!storagePath || !isSafeStoragePath(storagePath)) {
    return { ok: false };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false };

  const { error } = await supabase.storage
    .from(ACTIVITY_IMAGES_BUCKET)
    .remove([storagePath.trim()]);

  return { ok: !error };
}
