import {
  ActivityCategoryId,
  ActivityProgramSection,
  ActivityProposedChanges,
  ActivityPublicationStatus,
  AuthUser,
  BilingualText,
  ClubActivity,
  ClubMemberRecord,
} from '../types';
import { getSupabaseClient } from './supabaseClient';
import { canManageActivity, canMutateActivityDirect, hasPermission } from './rbac';

/**
 * Erth Club — Supabase Activities Synchronization & Validation Layer
 * ---------------------------------------------------------------------------
 * Maps strictly to the EXISTING `public.activities` table:
 *   - Relational columns: id, organizer_id, title, slug, summary, category,
 *     cover_image_url, status, capacity, participants_count (READ-ONLY!),
 *     starts_at, ends_at, registration_starts_at, registration_ends_at,
 *     location, attendance_threshold, published_at, published_by,
 *     archived_at, archived_by, archive_reason, created_at, updated_at.
 *   - Structured JSONB column: `description` — holds the synchronized
 *     bilingual domain metadata matching existing database rows.
 *
 * SECURITY RULES:
 *   - NEVER includes `participants_count` in INSERT or UPDATE payloads.
 *   - Organizers cannot publish directly or reassign `organizer_id`.
 *   - Preserves existing RLS and column-level GRANT enforcement.
 *   - Returns clear Arabic and English error messages on failure.
 */

export const WEEKDAY_OPTIONS: ReadonlyArray<{
  id: string;
  ar: string;
  en: string;
  shortAr: string;
}> = [
  { id: 'saturday', ar: 'السبت', en: 'Saturday', shortAr: 'سبت' },
  { id: 'sunday', ar: 'الأحد', en: 'Sunday', shortAr: 'أحد' },
  { id: 'monday', ar: 'الاثنين', en: 'Monday', shortAr: 'اثنين' },
  { id: 'tuesday', ar: 'الثلاثاء', en: 'Tuesday', shortAr: 'ثلاثاء' },
  { id: 'wednesday', ar: 'الأربعاء', en: 'Wednesday', shortAr: 'أربعاء' },
  { id: 'thursday', ar: 'الخميس', en: 'Thursday', shortAr: 'خميس' },
  { id: 'friday', ar: 'الجمعة', en: 'Friday', shortAr: 'جمعة' },
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_CATEGORIES = new Set<ActivityCategoryId>([
  'volunteer',
  'art',
  'cultural',
  'sports',
  'tech',
  'environmental',
  'media',
  'social',
  'scouting',
]);

export function isValidUuid(value: string | null | undefined): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export interface ActivityDescriptionJson {
  title?: BilingualText;
  description?: BilingualText;
  tagline?: BilingualText | null;
  ageGroup?: BilingualText | null;
  minAge?: number | null;
  maxAge?: number | null;
  location?: BilingualText;
  schedule?: BilingualText;
  scheduleDays?: string[] | null;
  scheduleTime?: string | null;
  isRecurring?: boolean | null;
  detailedSchedule?: BilingualText | null;
  startDate?: string | null;
  endDate?: string | null;
  dateRange?: string;
  conditions?: BilingualText | null;
  registrationDeadline?: string | null;
  detailedProgram?: BilingualText | null;
  programSections?: ActivityProgramSection[] | null;
  additionalDetails?: BilingualText | null;
  supervisor?: BilingualText;
  supervisorEmail?: string | null;
  gallery?: string[];
  iconName?: string;
  uiStatus?: 'active' | 'upcoming' | 'closed';
  publicationStatus?: ActivityPublicationStatus;
  rejectionReason?: BilingualText | null;
}

export interface ActivityDbRow {
  id: string;
  organizer_id: string | null;
  title: string;
  slug: string | null;
  summary: string | null;
  description: ActivityDescriptionJson | string | null;
  category: string | null;
  cover_image_url: string | null;
  status: string | null;
  capacity: number | null;
  participants_count: number | null;
  starts_at: string | null;
  ends_at: string | null;
  registration_starts_at: string | null;
  registration_ends_at: string | null;
  location: string | null;
  attendance_threshold: number | null;
  published_at: string | null;
  published_by: string | null;
  archived_at: string | null;
  archived_by: string | null;
  archive_reason: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface EligibleOrganizerOption {
  id: string;
  email: string;
  fullName: string;
  role: 'organizer' | 'admin';
}

export interface ActivityValidationInput {
  title: string;
  category: ActivityCategoryId;
  description: string;
  location: string;
  image: string;
  minAge?: string | number | null;
  maxAge?: string | number | null;
  capacity?: string | number | null;
  registrationDeadline?: string;
  startDate: string;
  endDate: string;
  scheduleDays: string[];
  scheduleDayLabel?: string;
  scheduleTime: string;
  isRecurring?: boolean;
  detailedSchedule?: string;
}

export interface ActivityValidationResult {
  valid: boolean;
  fieldErrors: Partial<Record<keyof ActivityValidationInput, string>>;
  firstErrorAr?: string;
  firstErrorEn?: string;
}

function normalizeBilingual(
  value: BilingualText | string | null | undefined,
  fallbackText = ''
): BilingualText | undefined {
  if (value && typeof value === 'object') {
    const ar = String(value.ar ?? '').trim();
    const en = String(value.en ?? '').trim();
    if (!ar && !en) return undefined;
    return { ar: ar || en, en: en || ar };
  }
  if (typeof value === 'string') {
    const clean = value.trim();
    if (!clean) return undefined;
    return { ar: clean, en: clean };
  }
  if (fallbackText.trim()) {
    const clean = fallbackText.trim();
    return { ar: clean, en: clean };
  }
  return undefined;
}

function normalizeIsoDateInput(value: string | null | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (!isoMatch) return '';
  return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
}

export function formatSlashDate(isoDate: string | null | undefined): string {
  const clean = normalizeIsoDateInput(isoDate);
  return clean ? clean.replace(/-/g, '/') : '';
}

function toTimestampStartOfDay(isoDate: string | null | undefined, time?: string): string | null {
  const clean = normalizeIsoDateInput(isoDate);
  if (!clean) return null;
  const hhmm = time && /^\d{2}:\d{2}$/.test(time.trim()) ? time.trim() : '00:00';
  const parsed = new Date(`${clean}T${hhmm}:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function toTimestampEndOfDay(isoDate: string | null | undefined): string | null {
  const clean = normalizeIsoDateInput(isoDate);
  if (!clean) return null;
  const parsed = new Date(`${clean}T23:59:59Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function formatAgeRangeBilingual(
  minAge?: number | null,
  maxAge?: number | null
): BilingualText | undefined {
  const hasMin = typeof minAge === 'number' && Number.isFinite(minAge) && minAge > 0;
  const hasMax = typeof maxAge === 'number' && Number.isFinite(maxAge) && maxAge > 0;

  if (hasMin && hasMax) {
    if (minAge === maxAge) {
      return { ar: `${minAge} سنة`, en: `${minAge} years` };
    }
    return {
      ar: `${minAge}–${maxAge} سنة`,
      en: `${minAge}–${maxAge} years`,
    };
  }
  if (hasMin) {
    return {
      ar: `${minAge} سنة فأكثر`,
      en: `${minAge}+ years`,
    };
  }
  if (hasMax) {
    return {
      ar: `حتى ${maxAge} سنة`,
      en: `Up to ${maxAge} years`,
    };
  }
  return undefined;
}

export function parseAgeBoundsFromLabel(
  label: string | null | undefined
): { minAge?: number; maxAge?: number } {
  if (!label) return {};
  const matches = label.match(/\d+/g);
  if (!matches || matches.length === 0) return {};
  const first = Number(matches[0]);
  const second = matches.length > 1 ? Number(matches[1]) : undefined;
  return {
    minAge: Number.isFinite(first) && first > 0 ? first : undefined,
    maxAge: second !== undefined && Number.isFinite(second) && second > 0 ? second : undefined,
  };
}

export function parseDaysFromScheduleText(text: string | null | undefined): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const day of WEEKDAY_OPTIONS) {
    if (
      lower.includes(day.id) ||
      text.includes(day.ar) ||
      text.includes(day.shortAr)
    ) {
      found.push(day.id);
    }
  }
  return found;
}

export function formatScheduleBilingual(params: {
  days: string[];
  time?: string;
  isRecurring?: boolean;
  customDayLabel?: string;
}): BilingualText {
  const { days, time = '', isRecurring = false, customDayLabel = '' } = params;
  const cleanTime = time.trim();

  if (days.length > 0) {
    const selected = WEEKDAY_OPTIONS.filter((d) => days.includes(d.id));
    const arNames = selected.map((d) => d.ar).join('، ');
    const enNames = selected.map((d) => d.en).join(', ');
    const arPrefix = isRecurring ? `كل ${arNames}` : arNames;
    const enPrefix = isRecurring ? `Every ${enNames}` : enNames;
    return {
      ar: [arPrefix, cleanTime].filter(Boolean).join(' • '),
      en: [enPrefix, cleanTime].filter(Boolean).join(' • '),
    };
  }

  const label = customDayLabel.trim();
  if (label) {
    const arPrefix =
      isRecurring && !label.startsWith('كل') ? `كل ${label}` : label;
    const enPrefix =
      isRecurring && !/^every\b/i.test(label) ? `Every ${label}` : label;
    return {
      ar: [arPrefix, cleanTime].filter(Boolean).join(' • '),
      en: [enPrefix, cleanTime].filter(Boolean).join(' • '),
    };
  }

  return {
    ar: cleanTime || 'وفق جدول النشاط',
    en: cleanTime || 'Per activity schedule',
  };
}

export function validateActivityFormInput(
  input: ActivityValidationInput,
  isAr: boolean
): ActivityValidationResult {
  const fieldErrors: Partial<Record<keyof ActivityValidationInput, string>> = {};
  const setError = (
    field: keyof ActivityValidationInput,
    ar: string,
    en: string
  ) => {
    if (!fieldErrors[field]) {
      fieldErrors[field] = isAr ? ar : en;
    }
  };

  if (!input.title.trim()) {
    setError('title', 'يرجى إدخال اسم النشاط.', 'Activity name is required.');
  } else if (input.title.trim().length < 3) {
    setError(
      'title',
      'يجب أن لا يقل اسم النشاط عن 3 أحرف.',
      'Activity name must be at least 3 characters.'
    );
  }

  if (!VALID_CATEGORIES.has(input.category)) {
    setError('category', 'يرجى اختيار مجال نشاط صالح.', 'Please select a valid category.');
  }

  if (!input.description.trim()) {
    setError('description', 'يرجى إدخال وصف النشاط.', 'Activity description is required.');
  }

  if (!input.location.trim()) {
    setError('location', 'يرجى إدخال مكان إقامة النشاط.', 'Activity location is required.');
  }

  const hasMinAge =
    input.minAge !== undefined &&
    input.minAge !== null &&
    String(input.minAge).trim() !== '';
  const hasMaxAge =
    input.maxAge !== undefined &&
    input.maxAge !== null &&
    String(input.maxAge).trim() !== '';
  const minAgeNum = hasMinAge ? Number(input.minAge) : undefined;
  const maxAgeNum = hasMaxAge ? Number(input.maxAge) : undefined;

  if (hasMinAge && (!Number.isInteger(minAgeNum) || (minAgeNum as number) < 1 || (minAgeNum as number) > 120)) {
    setError(
      'minAge',
      'الحد الأدنى للعمر يجب أن يكون عدداً صحيحاً موجباً.',
      'Minimum age must be a positive whole number.'
    );
  }
  if (hasMaxAge && (!Number.isInteger(maxAgeNum) || (maxAgeNum as number) < 1 || (maxAgeNum as number) > 120)) {
    setError(
      'maxAge',
      'الحد الأقصى للعمر يجب أن يكون عدداً صحيحاً موجباً.',
      'Maximum age must be a positive whole number.'
    );
  }
  if (
    minAgeNum !== undefined &&
    maxAgeNum !== undefined &&
    Number.isInteger(minAgeNum) &&
    Number.isInteger(maxAgeNum) &&
    minAgeNum > maxAgeNum
  ) {
    setError(
      'minAge',
      'لا يمكن أن يكون الحد الأدنى للعمر أكبر من الحد الأقصى.',
      'Minimum age cannot exceed maximum age.'
    );
  }

  const hasCapacity =
    input.capacity !== undefined &&
    input.capacity !== null &&
    String(input.capacity).trim() !== '';
  const capacityNum = hasCapacity ? Number(input.capacity) : NaN;
  if (!hasCapacity || !Number.isInteger(capacityNum) || capacityNum < 1 || capacityNum > 2000) {
    setError(
      'capacity',
      'الحد الأقصى للمقاعد يجب أن يكون عدداً صحيحاً موجباً (من 1 إلى 2000).',
      'Maximum capacity must be a positive whole number (1–2000).'
    );
  }

  const startDate = normalizeIsoDateInput(input.startDate);
  const endDate = normalizeIsoDateInput(input.endDate);
  if (!startDate) {
    setError('startDate', 'يرجى تحديد تاريخ بداية النشاط.', 'Start date is required.');
  }
  if (!endDate) {
    setError('endDate', 'يرجى تحديد تاريخ نهاية النشاط.', 'End date is required.');
  }
  if (startDate && endDate && endDate < startDate) {
    setError(
      'endDate',
      'تاريخ نهاية النشاط لا يمكن أن يسبق تاريخ البداية.',
      'End date cannot precede start date.'
    );
  }

  const deadline = normalizeIsoDateInput(input.registrationDeadline);
  if (input.registrationDeadline && input.registrationDeadline.trim() && !deadline) {
    setError(
      'registrationDeadline',
      'صيغة آخر أجل للتسجيل غير صحيحة.',
      'Invalid registration deadline date.'
    );
  } else if (deadline && endDate && deadline > endDate) {
    setError(
      'registrationDeadline',
      'لا يمكن أن يتجاوز آخر أجل للتسجيل تاريخ نهاية النشاط.',
      'Registration deadline cannot be after the activity end date.'
    );
  }

  const hasDays = input.scheduleDays.length > 0;
  const hasDayLabel = Boolean(input.scheduleDayLabel?.trim());
  const hasDetailedSchedule = Boolean(input.detailedSchedule?.trim());
  if (!hasDays && !hasDayLabel && !hasDetailedSchedule) {
    setError(
      'scheduleDays',
      'يرجى اختيار يوم واحد على الأقل للنشاط أو توضيح الجدول التفصيلي.',
      'Select at least one activity day or provide a detailed schedule.'
    );
  }

  if (!input.scheduleTime.trim() || !/^\d{2}:\d{2}$/.test(input.scheduleTime.trim())) {
    setError('scheduleTime', 'يرجى تحديد وقت صحيح للنشاط.', 'Please enter a valid activity time.');
  }

  const keys = Object.keys(fieldErrors) as Array<keyof ActivityValidationInput>;
  if (keys.length > 0) {
    return {
      valid: false,
      fieldErrors,
      firstErrorAr: fieldErrors[keys[0]],
      firstErrorEn: fieldErrors[keys[0]],
    };
  }

  return { valid: true, fieldErrors: {} };
}

function normalizePublicationStatus(raw: string | null | undefined): ActivityPublicationStatus {
  if (
    raw === 'published' ||
    raw === 'draft' ||
    raw === 'pending_approval' ||
    raw === 'rejected' ||
    raw === 'archived'
  ) {
    return raw;
  }
  return 'published';
}

function normalizeCategory(raw: string | null | undefined): ActivityCategoryId {
  if (raw && VALID_CATEGORIES.has(raw as ActivityCategoryId)) {
    return raw as ActivityCategoryId;
  }
  return 'cultural';
}

function normalizeProgramSections(raw: unknown): ActivityProgramSection[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Partial<ActivityProgramSection>;
      const title = String(obj.title ?? '').trim();
      const timing = String(obj.timing ?? '').trim();
      const details = String(obj.details ?? '').trim();
      if (!title && !details) return null;
      return {
        id: String(obj.id || `sec-${idx + 1}`),
        title: title || details,
        timing: timing || undefined,
        details: details || undefined,
      };
    })
    .filter(Boolean) as ActivityProgramSection[];
  return cleaned.length > 0 ? cleaned : undefined;
}

export function mapActivityRowToDomain(row: ActivityDbRow): ClubActivity {
  let meta: ActivityDescriptionJson = {};
  if (row.description && typeof row.description === 'object') {
    meta = row.description;
  } else if (typeof row.description === 'string') {
    try {
      const parsed = JSON.parse(row.description) as ActivityDescriptionJson;
      if (parsed && typeof parsed === 'object') {
        meta = parsed;
      }
    } catch {
      meta = { description: { ar: row.description, en: row.description } };
    }
  }

  const title =
    normalizeBilingual(meta.title, row.title) || { ar: row.title || '', en: row.title || '' };
  const description =
    normalizeBilingual(meta.description, row.summary || '') || { ar: '', en: '' };
  const location =
    normalizeBilingual(meta.location, row.location || '') || { ar: '', en: '' };

  const relStart = normalizeIsoDateInput(row.starts_at);
  const relEnd = normalizeIsoDateInput(row.ends_at);
  const [legacyStart = '', legacyEnd = ''] = (meta.dateRange || '').split(' - ');
  const startDate = relStart || normalizeIsoDateInput(meta.startDate) || normalizeIsoDateInput(legacyStart);
  const endDate =
    relEnd || normalizeIsoDateInput(meta.endDate) || normalizeIsoDateInput(legacyEnd) || startDate;

  const dateRange =
    startDate && endDate
      ? `${formatSlashDate(startDate)} - ${formatSlashDate(endDate)}`
      : startDate
        ? formatSlashDate(startDate)
        : meta.dateRange || '';

  const relDeadline = normalizeIsoDateInput(row.registration_ends_at);
  const deadlineIso = relDeadline || normalizeIsoDateInput(meta.registrationDeadline);
  const registrationDeadline = deadlineIso ? formatSlashDate(deadlineIso) : undefined;

  const minAge =
    typeof meta.minAge === 'number' && Number.isFinite(meta.minAge) && meta.minAge > 0
      ? meta.minAge
      : undefined;
  const maxAge =
    typeof meta.maxAge === 'number' && Number.isFinite(meta.maxAge) && meta.maxAge > 0
      ? meta.maxAge
      : undefined;
  const explicitAgeGroup = normalizeBilingual(meta.ageGroup);
  const ageGroup = formatAgeRangeBilingual(minAge, maxAge) || explicitAgeGroup;

  const scheduleDays = Array.isArray(meta.scheduleDays)
    ? meta.scheduleDays.filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
    : undefined;
  const scheduleTime =
    typeof meta.scheduleTime === 'string' && meta.scheduleTime.trim()
      ? meta.scheduleTime.trim()
      : undefined;
  const isRecurring = typeof meta.isRecurring === 'boolean' ? meta.isRecurring : undefined;

  const schedule =
    normalizeBilingual(meta.schedule) ||
    formatScheduleBilingual({
      days: scheduleDays || [],
      time: scheduleTime || '',
      isRecurring,
    });

  const pubStatus = normalizePublicationStatus(row.status || meta.publicationStatus);
  const supervisor =
    normalizeBilingual(meta.supervisor) || {
      ar: 'لجنة الإشراف — نادي إرث',
      en: 'Club Supervision Committee',
    };

  return {
    id: row.id,
    organizerId: row.organizer_id,
    category: normalizeCategory(row.category),
    title,
    tagline: normalizeBilingual(meta.tagline),
    description,
    schedule,
    scheduleDays,
    scheduleTime,
    isRecurring,
    detailedSchedule: normalizeBilingual(meta.detailedSchedule),
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    dateRange,
    minAge,
    maxAge,
    ageGroup,
    supervisor,
    supervisorEmail: meta.supervisorEmail?.trim() || undefined,
    participantsCount: Math.max(0, Number(row.participants_count) || 0),
    capacity: Math.max(1, Number(row.capacity) || 40),
    image: row.cover_image_url || '',
    gallery: Array.isArray(meta.gallery) && meta.gallery.length > 0 ? meta.gallery : undefined,
    iconName: (meta.iconName as ClubActivity['iconName']) || undefined,
    location,
    status: pubStatus === 'archived' ? 'closed' : meta.uiStatus || 'active',
    publicationStatus: pubStatus,
    rejectionReason: normalizeBilingual(meta.rejectionReason),
    archiveReason: row.archive_reason || undefined,
    archivedAt: row.archived_at || undefined,
    conditions: normalizeBilingual(meta.conditions),
    registrationDeadline,
    detailedProgram: normalizeBilingual(meta.detailedProgram),
    programSections: normalizeProgramSections(meta.programSections),
    additionalDetails: normalizeBilingual(meta.additionalDetails),
  };
}

/**
 * Serializes a domain activity into the exact allowed column payload for `public.activities`.
 * STRICTLY omits `participants_count` and DB-managed audit timestamps.
 */
function buildWritePayload(
  activity: Omit<ClubActivity, 'id' | 'participantsCount'>,
  statusOverride?: ActivityPublicationStatus
): Record<string, unknown> {
  const pubStatus = statusOverride || activity.publicationStatus || 'draft';
  const [fallbackStart = '', fallbackEnd = ''] = (activity.dateRange || '').split(' - ');
  const startDate = normalizeIsoDateInput(activity.startDate) || normalizeIsoDateInput(fallbackStart);
  const endDate =
    normalizeIsoDateInput(activity.endDate) ||
    normalizeIsoDateInput(fallbackEnd) ||
    startDate;
  const deadlineIso = normalizeIsoDateInput(activity.registrationDeadline);
  const formattedDateRange =
    startDate && endDate
      ? `${formatSlashDate(startDate)} - ${formatSlashDate(endDate)}`
      : startDate
        ? formatSlashDate(startDate)
        : activity.dateRange || '';

  const ageGroup =
    formatAgeRangeBilingual(activity.minAge, activity.maxAge) ||
    normalizeBilingual(activity.ageGroup) ||
    null;

  const descriptionJson: ActivityDescriptionJson = {
    title: activity.title,
    description: activity.description,
    tagline: activity.tagline ?? null,
    ageGroup,
    minAge: activity.minAge ?? null,
    maxAge: activity.maxAge ?? null,
    location: activity.location,
    schedule: activity.schedule,
    scheduleDays: activity.scheduleDays && activity.scheduleDays.length > 0 ? activity.scheduleDays : null,
    scheduleTime: activity.scheduleTime?.trim() || null,
    isRecurring: activity.isRecurring ?? null,
    detailedSchedule: activity.detailedSchedule ?? null,
    startDate: startDate || null,
    endDate: endDate || null,
    dateRange: formattedDateRange,
    conditions: activity.conditions ?? null,
    registrationDeadline: deadlineIso ? formatSlashDate(deadlineIso) : null,
    detailedProgram: activity.detailedProgram ?? null,
    programSections:
      activity.programSections && activity.programSections.length > 0
        ? activity.programSections
        : null,
    additionalDetails: activity.additionalDetails ?? null,
    supervisor: activity.supervisor,
    supervisorEmail: activity.supervisorEmail?.trim() || null,
    gallery: activity.gallery || [],
    iconName: activity.iconName || '',
    uiStatus: pubStatus === 'archived' ? 'closed' : activity.status || 'active',
    publicationStatus: pubStatus,
    rejectionReason: activity.rejectionReason ?? null,
  };

  const payload: Record<string, unknown> = {
    title: activity.title.ar || activity.title.en,
    summary: (activity.description.ar || activity.description.en || '').slice(0, 300),
    description: descriptionJson,
    category: activity.category,
    cover_image_url: activity.image || null,
    status: pubStatus,
    capacity: Math.max(1, Math.round(Number(activity.capacity) || 40)),
    starts_at: toTimestampStartOfDay(startDate, activity.scheduleTime),
    ends_at: toTimestampEndOfDay(endDate),
    registration_ends_at: toTimestampEndOfDay(deadlineIso),
    location: activity.location.ar || activity.location.en,
  };

  if (activity.organizerId && isValidUuid(activity.organizerId)) {
    payload.organizer_id = activity.organizerId.trim();
  } else if (activity.organizerId === null) {
    payload.organizer_id = null;
  }

  return payload;
}

const SELECT_ACTIVITY_COLUMNS =
  'id, organizer_id, title, slug, summary, description, category, cover_image_url, status, capacity, participants_count, starts_at, ends_at, registration_starts_at, registration_ends_at, location, attendance_threshold, published_at, published_by, archived_at, archived_by, archive_reason, created_at, updated_at';

function translateActivityError(
  error: { code?: string; message?: string } | null | undefined,
  fallbackAr: string,
  fallbackEn: string
): { errorAr: string; errorEn: string } {
  const code = error?.code || '';
  const msg = (error?.message || '').toLowerCase();

  if (code === '42501' || msg.includes('permission denied') || msg.includes('row-level security')) {
    return {
      errorAr: 'ليست لديك الصلاحية الكافية في قاعدة البيانات لتنفيذ هذا الإجراء.',
      errorEn: 'Database permissions (RLS/GRANT) denied this action.',
    };
  }
  if (msg.includes('participants_count')) {
    return {
      errorAr: 'عدد المشاركين المسجلين يُحتسب تلقائياً من قاعدة البيانات ولا يمكن تعديله يدوياً.',
      errorEn: 'Registered participants count is managed automatically by the database.',
    };
  }
  if (code === '23514' || msg.includes('check constraint')) {
    return {
      errorAr: 'بعض القيم المدخلة تخالف قيود التحقق المعتمدة في قاعدة البيانات. يرجى مراجعة الحقول.',
      errorEn: 'One or more fields violated database validation constraints.',
    };
  }

  return { errorAr: fallbackAr, errorEn: fallbackEn };
}

export async function fetchActivitiesFromSupabase(): Promise<{
  ok: boolean;
  activities: ClubActivity[];
  errorAr?: string;
  errorEn?: string;
}> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      activities: [],
      errorAr: 'تعذر الاتصال بقاعدة بيانات Supabase.',
      errorEn: 'Unable to connect to Supabase.',
    };
  }

  const { data, error } = await supabase
    .from('activities')
    .select(SELECT_ACTIVITY_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) {
    return {
      ok: false,
      activities: [],
      ...translateActivityError(
        error,
        'تعذر جلب قائمة الأنشطة من قاعدة البيانات.',
        'Failed to fetch activities from Supabase.'
      ),
    };
  }

  const mapped = ((data || []) as ActivityDbRow[]).map(mapActivityRowToDomain);

  // Enrich supervisor display names from live profiles when readable under RLS.
  // Silently falls back to the stored JSONB supervisor value if restricted.
  const organizerIds = Array.from(
    new Set(
      mapped
        .map((act) => act.organizerId)
        .filter((id): id is string => Boolean(id && isValidUuid(id)))
    )
  );
  if (organizerIds.length > 0) {
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', organizerIds);

    if (!profilesError && Array.isArray(profilesData) && profilesData.length > 0) {
      const profileMap = new Map<string, { fullName: string; email?: string }>();
      for (const p of profilesData) {
        if (p && p.id && typeof p.full_name === 'string' && p.full_name.trim()) {
          profileMap.set(String(p.id), {
            fullName: p.full_name.trim(),
            email: typeof p.email === 'string' && p.email.trim() ? p.email.trim() : undefined,
          });
        }
      }
      if (profileMap.size > 0) {
        return {
          ok: true,
          activities: mapped.map((act) => {
            if (!act.organizerId) return act;
            const liveProfile = profileMap.get(act.organizerId);
            if (!liveProfile) return act;
            return {
              ...act,
              supervisor: { ar: liveProfile.fullName, en: liveProfile.fullName },
              supervisorEmail: liveProfile.email || act.supervisorEmail,
            };
          }),
        };
      }
    }
  }

  return {
    ok: true,
    activities: mapped,
  };
}

export async function fetchEligibleOrganizersFromSupabase(): Promise<EligibleOrganizerOption[]> {
  const supabase = await getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, auth_status, membership_status')
    .in('role', ['organizer', 'admin'])
    .eq('auth_status', 'active')
    .eq('membership_status', 'approved')
    .order('full_name', { ascending: true });

  if (error || !data) return [];

  return data
    .filter((row) => row && row.id && (row.role === 'organizer' || row.role === 'admin'))
    .map((row) => ({
      id: String(row.id),
      email: String(row.email || ''),
      fullName: String(row.full_name || row.email || 'منظّم'),
      role: row.role === 'admin' ? 'admin' : 'organizer',
    }));
}

export async function createActivityInSupabase(
  draft: Omit<ClubActivity, 'id' | 'participantsCount'>,
  actingActor: AuthUser | null
): Promise<{
  ok: boolean;
  activity?: ClubActivity;
  errorAr?: string;
  errorEn?: string;
}> {
  if (!actingActor) {
    return {
      ok: false,
      errorAr: 'يجب تسجيل الدخول لإنشاء نشاط جديد.',
      errorEn: 'Sign in required to create an activity.',
    };
  }

  const isAdmin = hasPermission(actingActor, 'admin:approve_activities_and_edits');
  const isOrganizer =
    hasPermission(actingActor, 'organizer:create_drafts') ||
    hasPermission(actingActor, 'organizer:submit_activities');

  if (!isAdmin && !isOrganizer) {
    return {
      ok: false,
      errorAr: 'ليست لديك صلاحية إنشاء الأنشطة.',
      errorEn: 'You do not have permission to create activities.',
    };
  }

  const pubStatus: ActivityPublicationStatus = isAdmin
    ? draft.publicationStatus || 'published'
    : draft.publicationStatus === 'draft'
      ? 'draft'
      : 'pending_approval';

  const creatorName = (actingActor.fullName || actingActor.email || '').trim() || 'مشرف النشاط';
  const normalizedDraft: Omit<ClubActivity, 'id' | 'participantsCount'> = {
    ...draft,
    // Always bind a newly created activity to the authenticated creator (Admin or Organizer).
    organizerId: isValidUuid(actingActor.id) ? actingActor.id : null,
    supervisor: { ar: creatorName, en: creatorName },
    supervisorEmail: actingActor.email,
    publicationStatus: pubStatus,
  };

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات لحفظ النشاط.',
      errorEn: 'Unable to reach Supabase to save activity.',
    };
  }

  const payload = buildWritePayload(normalizedDraft, pubStatus);

  const { data, error } = await supabase
    .from('activities')
    .insert(payload)
    .select(SELECT_ACTIVITY_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      ...translateActivityError(
        error,
        'تعذر حفظ النشاط في قاعدة البيانات. يرجى التأكد من البيانات والصلاحيات.',
        'Could not create activity in Supabase.'
      ),
    };
  }

  return {
    ok: true,
    activity: mapActivityRowToDomain(data as ActivityDbRow),
  };
}

export async function updateActivityInSupabase(
  activityId: string,
  changes: ActivityProposedChanges,
  existing: ClubActivity,
  actingActor: AuthUser | null
): Promise<{
  ok: boolean;
  activity?: ClubActivity;
  errorAr?: string;
  errorEn?: string;
}> {
  if (!isValidUuid(activityId)) {
    return {
      ok: false,
      errorAr: 'معرّف النشاط غير صالح للتحديث في قاعدة البيانات.',
      errorEn: 'Invalid activity UUID for database update.',
    };
  }

  if (!canMutateActivityDirect(actingActor, existing)) {
    return {
      ok: false,
      errorAr: 'لا يمكنك تعديل هذا النشاط مباشرة. يرجى إرسال طلب تعديل لمدير الموقع.',
      errorEn: 'Direct edit denied. Please submit an edit request for admin approval.',
    };
  }

  const isAdmin = hasPermission(actingActor, 'admin:approve_activities_and_edits');
  // Regular edits ALWAYS preserve the original assigned supervisor/organizer.
  // Explicit reassignment is performed strictly via assignActivityOrganizerInSupabase.
  const merged: Omit<ClubActivity, 'id' | 'participantsCount'> = {
    organizerId: existing.organizerId,
    category: changes.category,
    title: changes.title,
    tagline: existing.tagline,
    description: changes.description,
    schedule: changes.schedule,
    scheduleDays: changes.scheduleDays,
    scheduleTime: changes.scheduleTime,
    isRecurring: changes.isRecurring,
    detailedSchedule: changes.detailedSchedule,
    startDate: changes.startDate,
    endDate: changes.endDate,
    dateRange: changes.dateRange,
    minAge: changes.minAge,
    maxAge: changes.maxAge,
    ageGroup: changes.ageGroup,
    supervisor: existing.supervisor,
    supervisorEmail: existing.supervisorEmail,
    capacity: Math.max(existing.participantsCount, changes.capacity),
    image: changes.image,
    gallery: existing.gallery,
    iconName: existing.iconName,
    location: changes.location,
    status: existing.status,
    publicationStatus: existing.publicationStatus || 'draft',
    rejectionReason: existing.rejectionReason,
    conditions: changes.conditions,
    registrationDeadline: changes.registrationDeadline,
    detailedProgram: changes.detailedProgram,
    programSections: changes.programSections,
    additionalDetails: changes.additionalDetails,
  };

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات لتحديث النشاط.',
      errorEn: 'Unable to reach Supabase to update activity.',
    };
  }

  const payload = buildWritePayload(merged, existing.publicationStatus || 'draft');
  // Never alter organizer_id through general activity editing.
  delete payload.organizer_id;
  // Organizers must never alter status via direct draft update.
  if (!isAdmin) {
    delete payload.status;
  }

  const { data, error } = await supabase
    .from('activities')
    .update(payload)
    .eq('id', activityId)
    .select(SELECT_ACTIVITY_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      ...translateActivityError(
        error,
        'تعذر تحديث بيانات النشاط في قاعدة البيانات.',
        'Could not update activity in Supabase.'
      ),
    };
  }

  return {
    ok: true,
    activity: mapActivityRowToDomain(data as ActivityDbRow),
  };
}

export async function updateActivityStatusInSupabase(
  existing: ClubActivity,
  nextStatus: ActivityPublicationStatus,
  actingActor: AuthUser | null,
  reason?: string
): Promise<{
  ok: boolean;
  activity?: ClubActivity;
  errorAr?: string;
  errorEn?: string;
}> {
  if (!isValidUuid(existing.id)) {
    return {
      ok: false,
      errorAr: 'معرّف النشاط غير صالح في قاعدة البيانات.',
      errorEn: 'Invalid activity UUID.',
    };
  }

  const isAdmin = hasPermission(actingActor, 'admin:approve_activities_and_edits');
  const isOwnerSubmitting =
    nextStatus === 'pending_approval' &&
    canManageActivity(actingActor, existing) &&
    (existing.publicationStatus === 'draft' || existing.publicationStatus === 'rejected');

  if (!isAdmin && !isOwnerSubmitting) {
    return {
      ok: false,
      errorAr: 'ليست لديك صلاحية تغيير حالة نشر هذا النشاط.',
      errorEn: 'Not authorized to change this activity publication status.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات.',
      errorEn: 'Unable to reach Supabase.',
    };
  }

  const updated: Omit<ClubActivity, 'id' | 'participantsCount'> = {
    ...existing,
    publicationStatus: nextStatus,
    rejectionReason:
      nextStatus === 'rejected' && reason
        ? { ar: reason.trim(), en: reason.trim() }
        : nextStatus === 'published' || nextStatus === 'pending_approval'
          ? undefined
          : existing.rejectionReason,
  };
  const payload = buildWritePayload(updated, nextStatus);
  if (nextStatus === 'archived') {
    payload.archive_reason = reason?.trim() || null;
  }

  const { data, error } = await supabase
    .from('activities')
    .update({
      status: payload.status,
      description: payload.description,
      ...(nextStatus === 'archived' ? { archive_reason: payload.archive_reason } : {}),
    })
    .eq('id', existing.id)
    .select(SELECT_ACTIVITY_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      ...translateActivityError(
        error,
        'تعذر تحديث حالة النشاط في قاعدة البيانات.',
        'Could not update activity status in Supabase.'
      ),
    };
  }

  return {
    ok: true,
    activity: mapActivityRowToDomain(data as ActivityDbRow),
  };
}

export async function assignActivityOrganizerInSupabase(
  existing: ClubActivity,
  supervisorMember: Pick<ClubMemberRecord, 'name' | 'email'> & { id?: string },
  actingActor: AuthUser | null
): Promise<{
  ok: boolean;
  activity?: ClubActivity;
  errorAr?: string;
  errorEn?: string;
}> {
  if (!isValidUuid(existing.id)) {
    return {
      ok: false,
      errorAr: 'معرّف النشاط غير صالح في قاعدة البيانات.',
      errorEn: 'Invalid activity UUID.',
    };
  }

  if (!hasPermission(actingActor, 'admin:approve_activities_and_edits')) {
    return {
      ok: false,
      errorAr: 'تعيين المشرفين صلاحية مقتصرة على مدير الموقع.',
      errorEn: 'Only admins can assign activity organizers.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات.',
      errorEn: 'Unable to reach Supabase.',
    };
  }

  const nextOrganizerId =
    supervisorMember.id && isValidUuid(supervisorMember.id)
      ? supervisorMember.id
      : null;

  const updated: Omit<ClubActivity, 'id' | 'participantsCount'> = {
    ...existing,
    organizerId: nextOrganizerId,
    supervisor: supervisorMember.name,
    supervisorEmail: supervisorMember.email,
  };
  const payload = buildWritePayload(updated, existing.publicationStatus || 'published');

  const { data, error } = await supabase
    .from('activities')
    .update({
      organizer_id: nextOrganizerId,
      description: payload.description,
    })
    .eq('id', existing.id)
    .select(SELECT_ACTIVITY_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      ...translateActivityError(
        error,
        'تعذر تعيين المنظّم في قاعدة البيانات.',
        'Could not assign organizer in Supabase.'
      ),
    };
  }

  return {
    ok: true,
    activity: mapActivityRowToDomain(data as ActivityDbRow),
  };
}

export async function deleteActivityInSupabase(
  activityId: string
): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> {
  if (!isValidUuid(activityId)) {
    return {
      ok: false,
      errorAr: 'معرّف النشاط غير صالح.',
      errorEn: 'Invalid activity UUID.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات.',
      errorEn: 'Unable to reach Supabase.',
    };
  }

  const { error } = await supabase.from('activities').delete().eq('id', activityId);
  if (error) {
    return {
      ok: false,
      ...translateActivityError(
        error,
        'تعذر حذف النشاط من قاعدة البيانات.',
        'Could not delete activity from Supabase.'
      ),
    };
  }

  return { ok: true };
}
