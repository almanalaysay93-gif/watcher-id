import { z } from 'zod';

export const ALLOWED_URL_SCHEMES = ['https:', 'http:', 'tel:', 'mailto:'] as const;

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{2,47}$/;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Prevents spreadsheet formula injection (C3) when values are written to Google Sheets.
 * Prefixes values starting with =, +, -, @, tab, or CR with a single quote.
 */
export function formulaSafe(value: string): string {
  const normalized = value.replace(/\r\n/g, '\n');
  if (/^[=+\-@\t\r]/.test(normalized)) {
    return `'${normalized}`;
  }
  return normalized;
}

/**
 * Converts arbitrary input (such as a card code or ward label) into a valid permanent slug.
 */
export function generateSlug(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned;
}

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug.trim().toLowerCase());
}

/**
 * Strict URL scheme allowlist. Rejects javascript:, data:, vbscript:, file:, etc.
 */
export function isAllowedUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 512) return false;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    return (ALLOWED_URL_SCHEMES as readonly string[]).includes(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

export function buildPublicCardUrl(slug: string): string {
  if (typeof window === 'undefined') return `#/c/${encodeURIComponent(slug)}`;
  const { origin, pathname } = window.location;
  return `${origin}${pathname}#/c/${encodeURIComponent(slug.trim().toLowerCase())}`;
}

export const cardStatusSchema = z.enum(['available', 'assigned', 'inactive', 'lost']);

export const linkCategorySchema = z.enum([
  'general',
  'instructions',
  'contact',
  'forms',
  'emergency',
]);

const optionalIsoDateSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || ISO_DATE_REGEX.test(v), {
    message: 'Use YYYY-MM-DD date format.',
  });

export const cardFormSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        SLUG_REGEX,
        'Slug must be 3-48 lowercase letters, numbers, or hyphens, starting with a letter or number.'
      ),
    card_code: z
      .string()
      .trim()
      .min(2, 'Card code must be at least 2 characters.')
      .max(32, 'Card code must be 32 characters or fewer.'),
    title: z
      .string()
      .trim()
      .min(2, 'Card title must be at least 2 characters.')
      .max(80, 'Card title must be 80 characters or fewer.'),
    watcher_name: z.string().trim().max(80, 'Watcher name must be 80 characters or fewer.'),
    patient_label: z.string().trim().max(80, 'Patient label must be 80 characters or fewer.'),
    patient_room: z.string().trim().max(40, 'Room / bed must be 40 characters or fewer.'),
    ward_unit: z.string().trim().max(60, 'Ward / unit must be 60 characters or fewer.'),
    contact_number: z.string().trim().max(32, 'Contact number must be 32 characters or fewer.'),
    status: cardStatusSchema,
    valid_from: optionalIsoDateSchema,
    valid_until: optionalIsoDateSchema,
    notes: z.string().trim().max(500, 'Internal notes must be 500 characters or fewer.'),
    show_watcher_name: z.boolean(),
    show_patient_label: z.boolean(),
    show_patient_room: z.boolean(),
    show_ward_unit: z.boolean(),
    show_contact: z.boolean(),
    show_valid_dates: z.boolean(),
  })
  .refine(
    (data) => {
      if (!data.valid_from || !data.valid_until) return true;
      return data.valid_until >= data.valid_from;
    },
    {
      message: 'Valid until date must be on or after valid from date.',
      path: ['valid_until'],
    }
  );

export const linkFormSchema = z.object({
  id: z.string().trim().optional(),
  label: z
    .string()
    .trim()
    .min(1, 'Link label is required.')
    .max(60, 'Link label must be 60 characters or fewer.'),
  url: z
    .string()
    .trim()
    .min(1, 'URL is required.')
    .max(512, 'URL must be 512 characters or fewer.')
    .refine(isAllowedUrl, {
      message: 'URL must start with https:, http:, tel:, or mailto:.',
    }),
  category: linkCategorySchema,
  sort_order: z.number().int().min(0),
  is_enabled: z.boolean(),
});

export type ValidatedCardFormInput = z.infer<typeof cardFormSchema>;
export type ValidatedLinkFormInput = z.infer<typeof linkFormSchema>;
