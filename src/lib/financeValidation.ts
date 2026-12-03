import { z } from 'zod';
import mongoose from 'mongoose';

export const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const CURRENCY_DECIMALS: Record<SupportedCurrency, number> = {
  USD: 2,
  INR: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  JPY: 0,
};

export const MAX_MONETARY_DECIMAL = 100_000_000;

export function decimalToMinor(value: number, currency: SupportedCurrency): number {
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  return Math.round(value * 10 ** decimals);
}

export function minorToDecimal(minor: number | null | undefined, currency: SupportedCurrency): number | null {
  if (typeof minor !== 'number' || !Number.isFinite(minor)) return null;
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  return Number((minor / 10 ** decimals).toFixed(decimals));
}

export function isValidMonetaryValue(val: number, currency: SupportedCurrency): boolean {
  if (!Number.isFinite(val) || val < 0 || val > MAX_MONETARY_DECIMAL) return false;
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  const factor = 10 ** decimals;
  return Math.abs(val * factor - Math.round(val * factor)) < 1e-6;
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const INCOME_STATUSES = [
  'Estimated',
  'Recorded',
  'Pending Review',
  'Internally Approved',
  'Payment Expected',
  'Received — User Reported',
  'Externally Verified',
  'Cancelled',
  'Refunded',
] as const;

export const BUDGET_PERIODS = ['Monthly', 'Quarterly', 'Yearly'] as const;
export const SUBSCRIPTION_CYCLES = ['Monthly', 'Yearly', 'Weekly'] as const;
export const SUBSCRIPTION_STATUSES = ['Active', 'Paused', 'Cancelled'] as const;
export const GOAL_STATUSES = ['Active', 'Completed', 'Paused'] as const;

const DateYmdSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Invalid calendar date');

const OptionalDateYmdSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))), {
    message: 'Date must be YYYY-MM-DD',
  });

const OptionalObjectIdSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || mongoose.Types.ObjectId.isValid(v), 'Invalid ObjectId');

const TransactionBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  type: z.enum(['income', 'expense']),
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: z.string().trim().min(1, 'Category is required').max(80),
  sourceName: z.string().trim().max(120),
  platform: z.string().trim().max(80),
  projectId: OptionalObjectIdSchema.optional().nullable(),
  campaignId: OptionalObjectIdSchema.optional().nullable(),
  affiliateLogId: OptionalObjectIdSchema.optional().nullable(),
  affiliateProduct: z.string().trim().max(200),
  grossAmount: z.number().min(0).max(MAX_MONETARY_DECIMAL),
  fees: z.number().min(0).max(MAX_MONETARY_DECIMAL).nullable().optional(),
  feesConfirmedZero: z.boolean(),
  currency: z.enum(SUPPORTED_CURRENCIES),
  transactionDate: DateYmdSchema,
  expectedPaymentDate: OptionalDateYmdSchema.nullable().optional(),
  receivedDate: OptionalDateYmdSchema.nullable().optional(),
  paymentStatus: z.enum(INCOME_STATUSES),
  externalRef: z.string().trim().max(120),
  notes: z.string().trim().max(1500),
  isCorrectionOrRefund: z.boolean(),
  sourceOrigin: z.enum(['manual_entry', 'csv_import', 'json_import']),
};

export const TransactionCreateSchema = z
  .object({
    ...TransactionBaseShape,
    sourceName: TransactionBaseShape.sourceName.default(''),
    platform: TransactionBaseShape.platform.default(''),
    affiliateProduct: TransactionBaseShape.affiliateProduct.default(''),
    feesConfirmedZero: TransactionBaseShape.feesConfirmedZero.default(false),
    currency: TransactionBaseShape.currency.default('USD'),
    paymentStatus: TransactionBaseShape.paymentStatus.default('Recorded'),
    externalRef: TransactionBaseShape.externalRef.default(''),
    notes: TransactionBaseShape.notes.default(''),
    isCorrectionOrRefund: TransactionBaseShape.isCorrectionOrRefund.default(false),
    sourceOrigin: TransactionBaseShape.sourceOrigin.default('manual_entry'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!isValidMonetaryValue(data.grossAmount, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['grossAmount'], message: `Invalid precision for ${data.currency}` });
    }
    if (typeof data.fees === 'number' && !isValidMonetaryValue(data.fees, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['fees'], message: `Invalid precision for ${data.currency}` });
    }
  });

export const BulkTransactionCreateSchema = z
  .object({
    items: z.array(TransactionCreateSchema).min(1).max(100),
  })
  .strict();

export const TransactionPatchSchema = z.object(TransactionBaseShape).partial().strict();

const BudgetBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  name: z.string().trim().min(1, 'Budget name is required').max(120),
  category: z.string().trim().min(1, 'Category is required').max(80),
  limitAmount: z.number().min(0).max(MAX_MONETARY_DECIMAL),
  currency: z.enum(SUPPORTED_CURRENCIES),
  period: z.enum(BUDGET_PERIODS),
  alertThresholdPercent: z.number().int().min(1).max(100),
  notes: z.string().trim().max(1000),
};

export const BudgetCreateSchema = z
  .object({
    ...BudgetBaseShape,
    currency: BudgetBaseShape.currency.default('USD'),
    period: BudgetBaseShape.period.default('Monthly'),
    alertThresholdPercent: BudgetBaseShape.alertThresholdPercent.default(80),
    notes: BudgetBaseShape.notes.default(''),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!isValidMonetaryValue(data.limitAmount, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['limitAmount'], message: `Invalid precision for ${data.currency}` });
    }
  });

export const BudgetPatchSchema = z.object(BudgetBaseShape).partial().strict();

const SubscriptionBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  name: z.string().trim().min(1, 'Subscription name is required').max(120),
  vendor: z.string().trim().max(120),
  category: z.string().trim().min(1).max(80),
  amount: z.number().min(0).max(MAX_MONETARY_DECIMAL),
  currency: z.enum(SUPPORTED_CURRENCIES),
  billingCycle: z.enum(SUBSCRIPTION_CYCLES),
  nextRenewalDate: OptionalDateYmdSchema.nullable().optional(),
  status: z.enum(SUBSCRIPTION_STATUSES),
  notes: z.string().trim().max(1000),
};

export const SubscriptionCreateSchema = z
  .object({
    ...SubscriptionBaseShape,
    vendor: SubscriptionBaseShape.vendor.default(''),
    category: SubscriptionBaseShape.category.default('AI Tool Subscriptions'),
    currency: SubscriptionBaseShape.currency.default('USD'),
    billingCycle: SubscriptionBaseShape.billingCycle.default('Monthly'),
    status: SubscriptionBaseShape.status.default('Active'),
    notes: SubscriptionBaseShape.notes.default(''),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!isValidMonetaryValue(data.amount, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['amount'], message: `Invalid precision for ${data.currency}` });
    }
  });

export const SubscriptionPatchSchema = z.object(SubscriptionBaseShape).partial().strict();

const GoalBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  title: z.string().trim().min(1, 'Goal title is required').max(160),
  targetAmount: z.number().min(0).max(MAX_MONETARY_DECIMAL),
  currentAmount: z.number().min(0).max(MAX_MONETARY_DECIMAL),
  currency: z.enum(SUPPORTED_CURRENCIES),
  targetDate: OptionalDateYmdSchema.nullable().optional(),
  status: z.enum(GOAL_STATUSES),
  notes: z.string().trim().max(1000),
};

export const GoalCreateSchema = z
  .object({
    ...GoalBaseShape,
    currentAmount: GoalBaseShape.currentAmount.default(0),
    currency: GoalBaseShape.currency.default('USD'),
    status: GoalBaseShape.status.default('Active'),
    notes: GoalBaseShape.notes.default(''),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!isValidMonetaryValue(data.targetAmount, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['targetAmount'], message: `Invalid precision for ${data.currency}` });
    }
    if (!isValidMonetaryValue(data.currentAmount, data.currency)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['currentAmount'], message: `Invalid precision for ${data.currency}` });
    }
  });

export const GoalPatchSchema = z.object(GoalBaseShape).partial().strict();
