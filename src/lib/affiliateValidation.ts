import { z } from 'zod';
import mongoose from 'mongoose';

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const CURRENCY_DECIMALS: Record<SupportedCurrency, number> = {
  INR: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  JPY: 0,
};

export const MAX_MONETARY_DECIMAL = 100_000_000; // 100M max safe value

export function decimalToMinor(value: number, currency: SupportedCurrency): number {
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  const factor = 10 ** decimals;
  return Math.round(value * factor);
}

export function minorToDecimal(minor: number | null | undefined, currency: SupportedCurrency): number | null {
  if (typeof minor !== 'number' || !Number.isFinite(minor)) return null;
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  const factor = 10 ** decimals;
  return Number((minor / factor).toFixed(decimals));
}

export function isValidMonetaryValue(val: number, currency: SupportedCurrency): boolean {
  if (!Number.isFinite(val) || val < 0 || val > MAX_MONETARY_DECIMAL) return false;
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  const factor = 10 ** decimals;
  return Math.abs(val * factor - Math.round(val * factor)) < 1e-6;
}

export const COMMISSION_MODELS = [
  'Percentage',
  'Fixed per Sale',
  'CPA',
  'CPL',
  'Recurring',
  'Hybrid',
] as const;

export const AVAILABILITY_STATUSES = ['In Stock', 'Out of Stock', 'Limited Offer', 'Unknown'] as const;

export const WORKFLOW_STATUSES = [
  'Discovered',
  'Saved',
  'Researching',
  'Affiliate Link Required',
  'Ready to Promote',
  'Content Planning',
  'Content Creation',
  'Published',
  'Monitoring',
  'Archived',
] as const;

export const PRIORITY_LEVELS = ['Low', 'Medium', 'High'] as const;
export const LINK_STATUSES = ['Active', 'Needs Review', 'Expired', 'Archived'] as const;
export const COMMISSION_STATUSES = [
  'Estimated',
  'User-Reported',
  'Pending Validation',
  'Approved',
  'Rejected',
  'Reversed',
  'Pending Payout',
  'Payment Received',
] as const;

export const MAX_URL_LENGTH = 2000;

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || raw.length > MAX_URL_LENGTH) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.hostname) return false;
    return true;
  } catch {
    return false;
  }
}

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_',
  'tag',
  'aff_id',
  'affid',
  'affiliate_id',
  'psc',
  'spm',
]);

/**
 * Normalizes a product URL for duplicate detection:
 * - Lowercases scheme and host
 * - Removes trailing slash on non-root paths and strips hash fragments
 * - Strips known tracking/referral query parameters while preserving meaningful
 *   product variant parameters (e.g. variant, sku, color, size, pid, id)
 */
export function normalizeProductUrl(raw?: string | null): string | undefined {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return undefined;
  const parsed = new URL(trimmed);
  parsed.hash = '';
  const keptParams: [string, string][] = [];
  parsed.searchParams.forEach((v, k) => {
    const lowerKey = k.toLowerCase();
    if (!TRACKING_QUERY_PARAMS.has(lowerKey) && !lowerKey.startsWith('utm_')) {
      keptParams.push([k, v]);
    }
  });
  keptParams.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  parsed.search = '';
  for (const [k, v] of keptParams) {
    parsed.searchParams.append(k, v);
  }
  const normalizedPath =
    parsed.pathname.length > 1 && parsed.pathname.endsWith('/')
      ? parsed.pathname.slice(0, -1)
      : parsed.pathname;
  return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${normalizedPath}${parsed.search}`;
}

export function normalizeCollectionName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const OptionalSafeUrlSchema = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH)
  .refine((v) => v === '' || isSafeHttpUrl(v), {
    message: 'Must be a valid http:// or https:// URL without embedded credentials',
  });

const RequiredSafeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .max(MAX_URL_LENGTH)
  .refine(isSafeHttpUrl, {
    message: 'Must be a valid http:// or https:// URL without embedded credentials',
  });

const OptionalObjectIdSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || mongoose.Types.ObjectId.isValid(v), {
    message: 'Invalid ObjectId',
  });

const OptionalIsoDateSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || !Number.isNaN(Date.parse(v)), {
    message: 'Invalid ISO date',
  });

export const ProductCreateSchema = z
  .object({
    workspaceId: OptionalObjectIdSchema.optional().nullable(),
    title: z.string().trim().min(1, 'Title is required').max(200),
    brand: z.string().trim().max(100).default(''),
    merchant: z.string().trim().max(100).default(''),
    category: z.string().trim().min(1, 'Category is required').max(80),
    description: z.string().trim().max(2000).default(''),
    productUrl: OptionalSafeUrlSchema.default(''),
    imageUrl: OptionalSafeUrlSchema.default(''),
    affiliateSource: z.string().trim().min(1, 'Affiliate source is required').max(80),
    affiliateProgram: z.string().trim().max(120).default(''),
    price: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable().optional(),
    originalPrice: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable().optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
    commissionModel: z.enum(COMMISSION_MODELS).default('Percentage'),
    commissionPercent: z.number().min(0).max(100).nullable().optional(),
    fixedCommission: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable().optional(),
    commissionCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
    attributionDays: z.number().int().min(0).max(3650).nullable().optional(),
    availability: z.enum(AVAILABILITY_STATUSES).default('Unknown'),
    offerExpiry: OptionalIsoDateSchema.nullable().optional(),
    eligibleCountries: z.string().trim().max(200).default(''),
    promotionalRestrictions: z.string().trim().max(500).default(''),
    workflowStatus: z.enum(WORKFLOW_STATUSES).default('Saved'),
    priority: z.enum(PRIORITY_LEVELS).default('Medium'),
    isSaved: z.boolean().default(true),
    collectionIds: z.array(z.string().trim().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid collectionId')).max(20).default([]),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    notes: z.string().trim().max(3000).default(''),
    targetAudience: z.string().trim().max(200).default(''),
    plannedPlatform: z.string().trim().max(60).default(''),
    dataOrigin: z.enum(['User-Provided', 'URL-Ingested', 'Manually-Reported']).default('User-Provided'),
  })
  .strict()
  .superRefine((data, ctx) => {
    const cur = data.currency;
    if (typeof data.price === 'number' && !isValidMonetaryValue(data.price, cur)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['price'], message: `Invalid precision for ${cur}` });
    }
    if (typeof data.originalPrice === 'number' && !isValidMonetaryValue(data.originalPrice, cur)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['originalPrice'], message: `Invalid precision for ${cur}` });
    }
    const commCur = data.commissionCurrency ?? cur;
    if (typeof data.fixedCommission === 'number' && !isValidMonetaryValue(data.fixedCommission, commCur)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['fixedCommission'], message: `Invalid precision for ${commCur}` });
    }
    if (data.commissionModel === 'Percentage' && data.fixedCommission != null && data.commissionPercent == null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['commissionPercent'], message: 'Percentage model expects commissionPercent' });
    }
    if ((data.commissionModel === 'Fixed per Sale' || data.commissionModel === 'CPA' || data.commissionModel === 'CPL') && data.commissionPercent != null && data.fixedCommission == null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['fixedCommission'], message: `${data.commissionModel} model expects fixedCommission` });
    }
  });

export const ProductPatchSchema = z
  .object({
    workspaceId: OptionalObjectIdSchema.optional().nullable(),
    title: z.string().trim().min(1).max(200),
    brand: z.string().trim().max(100),
    merchant: z.string().trim().max(100),
    category: z.string().trim().min(1).max(80),
    description: z.string().trim().max(2000),
    productUrl: OptionalSafeUrlSchema,
    imageUrl: OptionalSafeUrlSchema,
    affiliateSource: z.string().trim().min(1).max(80),
    affiliateProgram: z.string().trim().max(120),
    price: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable(),
    originalPrice: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable(),
    currency: z.enum(SUPPORTED_CURRENCIES),
    commissionModel: z.enum(COMMISSION_MODELS),
    commissionPercent: z.number().min(0).max(100).nullable(),
    fixedCommission: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable(),
    commissionCurrency: z.enum(SUPPORTED_CURRENCIES),
    attributionDays: z.number().int().min(0).max(3650).nullable(),
    availability: z.enum(AVAILABILITY_STATUSES),
    offerExpiry: OptionalIsoDateSchema.nullable(),
    eligibleCountries: z.string().trim().max(200),
    promotionalRestrictions: z.string().trim().max(500),
    workflowStatus: z.enum(WORKFLOW_STATUSES),
    priority: z.enum(PRIORITY_LEVELS),
    isSaved: z.boolean(),
    collectionIds: z.array(z.string().trim().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid collectionId')).max(20),
    tags: z.array(z.string().trim().min(1).max(40)).max(20),
    notes: z.string().trim().max(3000),
    targetAudience: z.string().trim().max(200),
    plannedPlatform: z.string().trim().max(60),
  })
  .partial()
  .strict();

export const LinkCreateSchema = z
  .object({
    workspaceId: OptionalObjectIdSchema.optional().nullable(),
    productId: OptionalObjectIdSchema.optional().nullable(),
    projectId: OptionalObjectIdSchema.optional().nullable(),
    nickname: z.string().trim().min(1, 'Link nickname is required').max(120),
    affiliateSource: z.string().trim().min(1, 'Affiliate source is required').max(80),
    merchant: z.string().trim().max(100).default(''),
    originalUrl: OptionalSafeUrlSchema.default(''),
    trackingUrl: RequiredSafeUrlSchema,
    trackingId: z.string().trim().max(120).default(''),
    platform: z.string().trim().min(1).max(60).default('Instagram'),
    status: z.enum(LINK_STATUSES).default('Active'),
    expiresAt: OptionalIsoDateSchema.nullable().optional(),
    notes: z.string().trim().max(1000).default(''),
  })
  .strict();

export const LinkPatchSchema = z
  .object({
    workspaceId: OptionalObjectIdSchema.optional().nullable(),
    productId: OptionalObjectIdSchema.optional().nullable(),
    projectId: OptionalObjectIdSchema.optional().nullable(),
    nickname: z.string().trim().min(1).max(120),
    affiliateSource: z.string().trim().min(1).max(80),
    merchant: z.string().trim().max(100),
    originalUrl: OptionalSafeUrlSchema,
    trackingUrl: RequiredSafeUrlSchema,
    trackingId: z.string().trim().max(120),
    platform: z.string().trim().min(1).max(60),
    status: z.enum(LINK_STATUSES),
    expiresAt: OptionalIsoDateSchema.nullable(),
    notes: z.string().trim().max(1000),
  })
  .partial()
  .strict();

export const CollectionCreateSchema = z
  .object({
    workspaceId: OptionalObjectIdSchema.optional().nullable(),
    name: z.string().trim().min(1, 'Collection name is required').max(80),
    description: z.string().trim().max(300).default(''),
  })
  .strict();

export const CollectionPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300),
  })
  .partial()
  .strict();

export const RecordCreateSchema = z
  .object({
    workspaceId: OptionalObjectIdSchema.optional().nullable(),
    productId: OptionalObjectIdSchema.optional().nullable(),
    linkId: OptionalObjectIdSchema.optional().nullable(),
    recordType: z.enum(['performance', 'commission']),
    reportingMode: z.enum(['incremental', 'cumulative_snapshot']).default('incremental'),
    recordDate: z.string().trim().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid recordDate'),
    periodEndDate: OptionalIsoDateSchema.nullable().optional(),
    paymentReceivedDate: OptionalIsoDateSchema.nullable().optional(),
    externalReference: z.string().trim().max(120).default(''),
    productTitleSnapshot: z.string().trim().min(1, 'Product title is required').max(200),
    affiliateSource: z.string().trim().min(1).max(80).default('Manual Log'),
    platform: z.string().trim().max(60).default(''),
    views: z.number().int().min(0).nullable().optional(),
    clicks: z.number().int().min(0).nullable().optional(),
    conversions: z.number().int().min(0).nullable().optional(),
    orders: z.number().int().min(0).nullable().optional(),
    returnedOrders: z.number().int().min(0).nullable().optional(),
    orderValue: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable().optional(),
    commissionAmount: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable().optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
    commissionStatus: z.enum(COMMISSION_STATUSES).default('User-Reported'),
    notes: z.string().trim().max(1000).default(''),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (typeof data.orderValue === 'number' && !isValidMonetaryValue(data.orderValue, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['orderValue'], message: `Invalid precision for ${data.currency}` });
    }
    if (typeof data.commissionAmount === 'number' && !isValidMonetaryValue(data.commissionAmount, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['commissionAmount'], message: `Invalid precision for ${data.currency}` });
    }
    if (data.recordType === 'performance') {
      const hasAnyMetric =
        data.views !== undefined ||
        data.clicks !== undefined ||
        data.conversions !== undefined ||
        data.orders !== undefined ||
        data.returnedOrders !== undefined;
      if (!hasAnyMetric) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['views'], message: 'Performance record requires at least one metric' });
      }
      if (data.paymentReceivedDate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['paymentReceivedDate'], message: 'Performance records cannot set paymentReceivedDate' });
      }
    } else if (data.recordType === 'commission') {
      if (typeof data.commissionAmount !== 'number') {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['commissionAmount'], message: 'Commission record requires commissionAmount' });
      }
      if (data.commissionStatus === 'Payment Received' && !data.paymentReceivedDate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['paymentReceivedDate'], message: 'paymentReceivedDate is required when status is Payment Received' });
      }
    }
  });

export const RecordPatchSchema = z
  .object({
    commissionStatus: z.enum(COMMISSION_STATUSES),
    commissionAmount: z.number().min(0).max(MAX_MONETARY_DECIMAL),
    paymentReceivedDate: OptionalIsoDateSchema.nullable(),
    externalReference: z.string().trim().max(120),
    notes: z.string().trim().max(1000),
    reason: z.string().trim().max(240),
  })
  .partial()
  .strict();
