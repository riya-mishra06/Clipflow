export type AffiliateTab =
  | 'discover'
  | 'my_products'
  | 'links'
  | 'sources'
  | 'content'
  | 'performance'
  | 'commissions';

export type CommissionModel =
  | 'Percentage'
  | 'Fixed per Sale'
  | 'CPA'
  | 'CPL'
  | 'Recurring'
  | 'Hybrid';

export type ProductWorkflowStatus =
  | 'Discovered'
  | 'Saved'
  | 'Researching'
  | 'Affiliate Link Required'
  | 'Ready to Promote'
  | 'Content Planning'
  | 'Content Creation'
  | 'Published'
  | 'Monitoring'
  | 'Archived';

export type ProductKanbanColumnId =
  | 'Discovered & Saved'
  | 'Research & Link'
  | 'Ready to Promote'
  | 'Content Production'
  | 'Published & Monitoring';

export type SourceAccountStatus =
  | 'Connected'
  | 'Configured'
  | 'Manual Entry'
  | 'Application Required'
  | 'Approval Pending'
  | 'Integration Pending'
  | 'Unavailable'
  | 'Connection Error';

export type CommissionVerificationStatus =
  | 'Estimated'
  | 'User-Reported'
  | 'Pending Validation'
  | 'Approved'
  | 'Rejected'
  | 'Reversed'
  | 'Pending Payout'
  | 'Payment Received';

export interface AffiliateSourceDef {
  id: string;
  name: string;
  region: 'India' | 'International';
  description: string;
  categories: string[];
  countries: string[];
  status: SourceAccountStatus;
  approvalRequirement: string;
  linkMethod: string;
  commissionNote: string;
  minPayout: string;
  officialUrl: string;
  apiCapability: 'Integration Pending' | 'Manual Workflow' | 'Verification Required';
}

export interface AffiliateProduct {
  id: string;
  title: string;
  brand: string;
  merchant: string;
  category: string;
  affiliateSource: string;
  affiliateProgram?: string;
  description?: string;
  productUrl?: string;
  imageUrl?: string;
  price?: number | null;
  originalPrice?: number | null;
  currency: string;
  commissionModel: CommissionModel;
  commissionPercent?: number | null;
  fixedCommission?: number | null;
  commissionCurrency?: string;
  attributionDays?: number | null;
  availability: 'In Stock' | 'Out of Stock' | 'Limited Offer' | 'Unknown';
  offerExpiry?: string | null;
  eligibleCountries?: string;
  promotionalRestrictions?: string;
  tags: string[];
  workspaceId?: string;
  collectionId?: string;
  collectionIds?: string[];
  isSaved?: boolean;
  workflowStatus: ProductWorkflowStatus;
  priority: 'Low' | 'Medium' | 'High';
  notes?: string;
  targetAudience?: string;
  plannedPlatform?: string;
  verificationLabel?: 'User-Provided Product' | 'Existing Clipflow Record';
  dataOrigin?: 'User-Provided' | 'URL-Ingested' | 'Manually-Reported';
  createdAt?: string;
  lastUpdatedAt: string;
}

export interface AffiliateLinkItem {
  id: string;
  nickname: string;
  productId: string;
  productTitle: string;
  affiliateSource: string;
  merchant: string;
  originalUrl: string;
  trackingUrl: string;
  trackingId?: string;
  platform: string;
  projectId?: string;
  workspaceId?: string;
  status: 'Active' | 'Needs Review' | 'Expired' | 'Archived';
  expiresAt?: string | null;
  verificationState?: 'User-Entered (Unverified)';
  notes?: string;
  createdAt: string;
  reportedClicks?: number | null;
  reportedConversions?: number | null;
  reportedCommission?: number | null;
  currency?: string;
}

export interface AffiliateCollection {
  id: string;
  name: string;
  description?: string;
  productIds?: string[];
  productCount?: number;
  workspaceId?: string;
}

export interface AffiliatePerformanceRecord {
  id: string;
  recordType?: 'performance' | 'commission';
  reportingMode?: 'incremental' | 'cumulative_snapshot';
  recordDate: string;
  periodEndDate?: string | null;
  productId?: string;
  linkId?: string;
  productTitleSnapshot: string;
  affiliateSource: string;
  platform: string;
  views: number | null;
  clicks: number | null;
  conversions: number | null;
  orders?: number | null;
  returnedOrders?: number | null;
  orderValue?: number | null;
  commissionAmount?: number | null;
  currency: string;
  notes?: string;
  dataOrigin?: 'Manually Reported' | 'User-Reported';
}

export interface AffiliateCommissionRecord {
  id: string;
  recordType?: 'commission' | 'performance';
  productId?: string;
  linkId?: string;
  productTitleSnapshot: string;
  affiliateSource: string;
  recordDate: string;
  paymentReceivedDate?: string | null;
  externalReference?: string;
  orderValue?: number | null;
  commissionAmount: number | null;
  currency: string;
  commissionStatus: CommissionVerificationStatus;
  dataOrigin?: 'User-Reported' | 'Manually Reported';
  notes?: string;
  correctionHistory?: Array<{
    changedAt: string;
    previousStatus: string;
    nextStatus: string;
    previousAmount: number | null;
    nextAmount: number | null;
    reason: string;
  }>;
}

export interface WorkspaceOption {
  _id: string;
  name: string;
}

export interface ProjectOption {
  _id: string;
  title?: string;
  name?: string;
  workspaceId?: string;
  status?: string;
}

export const PRODUCT_CATEGORIES = [
  "Women's Fashion",
  "Men's Fashion",
  'Kids & Baby Products',
  'Makeup',
  'Skincare',
  'Haircare',
  'Beauty Accessories',
  'Jewellery',
  'Footwear',
  'Bags & Accessories',
  'Home & Kitchen',
  'Electronics',
  'Gadgets',
  'Fitness',
  'Food & Nutrition',
  'Travel Accessories',
  'Books & Education',
  'Software & AI Tools',
  'Digital Products',
  'Lifestyle',
  'Custom Categories',
];

export const AI_UGC_CONTENT_FORMATS = [
  'Faceless Product Showcase',
  'AI Product Demonstration',
  'Fashion Try-On Concept',
  'Outfit Styling Video',
  'Makeup Product Showcase',
  'Skincare Product Showcase',
  'Unboxing Concept',
  'Product Comparison',
  'Problem-Solution Video',
  'Before-and-After Concept (Truthful Only)',
  'Product Tutorial',
  'Product Feature Highlights',
  'Lifestyle Product Video',
  'Product Recommendation',
  'Product Collection Video',
  'Software or AI Tool Demonstration',
  'Kids and Baby Product Showcase',
  'Voiceover-Based Promotional Video',
];

export const PUBLISHING_PLATFORMS = [
  'Instagram Reels',
  'YouTube Shorts',
  'YouTube Long-form',
  'TikTok',
  'Facebook',
  'Pinterest',
  'X',
];

export const DISCLOSURE_CHECKLIST_ITEMS = [
  'Affiliate relationship clearly disclosed (#ad, #affiliate, or platform paid-partnership toggle).',
  'Product specifications, pricing, and availability verified against official merchant listing.',
  'No unverified medical, skincare, or guaranteed-outcome claims.',
  'Product images/videos used are authorized or original recordings.',
  'Merchant promotional and brand-bidding restrictions reviewed.',
  'Affiliate tracking link tested (not altered or broken).',
  'No fabricated customer testimonials or false personal-use claims.',
  'AI-generated content disclosure reviewed where required by platform policy.',
];

export const DEFAULT_COLLECTION_TEMPLATES: AffiliateCollection[] = [
  { id: 'col-fashion', name: 'Fashion Finds', description: 'Apparel & styling', productIds: [] },
  { id: 'col-skincare', name: 'Skincare Products', description: 'Routines & serums', productIds: [] },
  { id: 'col-ai', name: 'AI Tools', description: 'SaaS & creator tools', productIds: [] },
  { id: 'col-amazon', name: 'Amazon Finds', description: 'Everyday gadgets', productIds: [] },
];

export const AFFILIATE_SOURCES_DIRECTORY: AffiliateSourceDef[] = [
  // Indian Affiliate Sources
  {
    id: 'src-cuelinks',
    name: 'Cuelinks',
    region: 'India',
    description: 'Indian affiliate aggregator covering e-commerce, fashion, electronics, and D2C brands.',
    categories: ['Fashion', 'Electronics', 'Beauty', 'Home'],
    countries: ['India'],
    status: 'Integration Pending',
    approvalRequirement: 'Publisher account approval required',
    linkMethod: 'Generate link in Cuelinks dashboard & paste into Clipflow',
    commissionNote: 'Varies by merchant (percentage or fixed CPS)',
    minPayout: 'Per Cuelinks terms (check official dashboard)',
    officialUrl: 'https://www.cuelinks.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-wishlink',
    name: 'Wishlink',
    region: 'India',
    description: 'Creator-focused storefront and affiliate link platform for fashion, beauty, and lifestyle brands.',
    categories: ["Women's Fashion", 'Makeup', 'Skincare', 'Lifestyle'],
    countries: ['India'],
    status: 'Application Required',
    approvalRequirement: 'Creator eligibility & onboarding required',
    linkMethod: 'Generate creator links in Wishlink app & paste into Clipflow',
    commissionNote: 'Merchant-specific creator commission tiers',
    minPayout: 'Per Wishlink creator terms',
    officialUrl: 'https://www.wishlink.com/',
    apiCapability: 'Manual Workflow',
  },
  {
    id: 'src-amazon-in',
    name: 'Amazon Associates India',
    region: 'India',
    description: 'Amazon.in affiliate program across electronics, home, fashion, books, and baby products.',
    categories: ['Electronics', 'Home & Kitchen', 'Books & Education', 'Kids & Baby Products'],
    countries: ['India'],
    status: 'Application Required',
    approvalRequirement: 'Requires qualifying website/social channel & 3 sales within 180 days',
    linkMethod: 'Use Amazon SiteStripe in official portal & paste link',
    commissionNote: 'Category-based fixed advertising fees',
    minPayout: 'Per Amazon Associates India schedule',
    officialUrl: 'https://affiliate-program.amazon.in/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-flipkart',
    name: 'Flipkart Affiliate',
    region: 'India',
    description: 'Flipkart affiliate program (subject to current program enrollment availability).',
    categories: ['Electronics', 'Fashion', 'Home & Kitchen'],
    countries: ['India'],
    status: 'Unavailable',
    approvalRequirement: 'Subject to Flipkart Affiliate enrollment status',
    linkMethod: 'Official portal or supported partner networks only',
    commissionNote: 'Category-dependent when active',
    minPayout: 'Per program terms',
    officialUrl: 'https://affiliate.flipkart.com/',
    apiCapability: 'Verification Required',
  },
  {
    id: 'src-myntra',
    name: 'Myntra (via Supported Partners)',
    region: 'India',
    description: 'Myntra affiliate opportunities accessed through supported partner networks (no direct public Myntra API assumed).',
    categories: ["Women's Fashion", "Men's Fashion", 'Footwear', 'Beauty Accessories'],
    countries: ['India'],
    status: 'Manual Entry',
    approvalRequirement: 'Requires approval via partner network (e.g., Cuelinks, Admitad, Wishlink)',
    linkMethod: 'Generate via approved partner network & paste link',
    commissionNote: 'Partner-network dependent',
    minPayout: 'Per partner network terms',
    officialUrl: 'https://www.myntra.com/',
    apiCapability: 'Manual Workflow',
  },
  {
    id: 'src-earnkaro',
    name: 'EarnKaro',
    region: 'India',
    description: 'Indian affiliate deal-sharing network for retail and D2C merchants.',
    categories: ['Fashion', 'Electronics', 'Lifestyle'],
    countries: ['India'],
    status: 'Manual Entry',
    approvalRequirement: 'EarnKaro account registration',
    linkMethod: 'Convert link in EarnKaro & paste into Clipflow',
    commissionNote: 'Merchant-specific profit rates',
    minPayout: 'Per EarnKaro terms',
    officialUrl: 'https://earnkaro.com/',
    apiCapability: 'Manual Workflow',
  },
  {
    id: 'src-admitad',
    name: 'Admitad',
    region: 'India',
    description: 'Global & India affiliate network with e-commerce, finance, and SaaS offers.',
    categories: ['Fashion', 'Electronics', 'Software & AI Tools'],
    countries: ['India', 'Global'],
    status: 'Integration Pending',
    approvalRequirement: 'Publisher & per-offer approval required',
    linkMethod: 'Copy tracking link from Admitad dashboard',
    commissionNote: 'CPA / CPS per advertiser terms',
    minPayout: 'Per Admitad payout rules',
    officialUrl: 'https://www.admitad.com/',
    apiCapability: 'Integration Pending',
  },

  // International Affiliate Sources
  {
    id: 'src-amazon-global',
    name: 'Amazon Associates (Global)',
    region: 'International',
    description: 'Amazon US/UK/EU affiliate programs for physical products across all consumer categories.',
    categories: ['Gadgets', 'Home & Kitchen', 'Fitness', 'Beauty'],
    countries: ['US', 'UK', 'CA', 'EU'],
    status: 'Application Required',
    approvalRequirement: 'Regional Associates account & qualifying traffic source',
    linkMethod: 'Use Amazon SiteStripe & paste tracking URL',
    commissionNote: 'Category rate card per region',
    minPayout: 'Per regional Associates terms',
    officialUrl: 'https://affiliate-program.amazon.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-impact',
    name: 'Impact.com',
    region: 'International',
    description: 'Enterprise partnership platform hosting major SaaS, consumer tech, and lifestyle brands.',
    categories: ['Software & AI Tools', 'Lifestyle', 'Travel Accessories'],
    countries: ['Global'],
    status: 'Integration Pending',
    approvalRequirement: 'Brand-by-brand application & approval',
    linkMethod: 'Generate link in Impact dashboard & paste',
    commissionNote: 'CPA, recurring SaaS, or rev-share',
    minPayout: 'Per Impact account settings',
    officialUrl: 'https://impact.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-partnerstack',
    name: 'PartnerStack',
    region: 'International',
    description: 'B2B, SaaS, and AI tool affiliate network with recurring commission programs.',
    categories: ['Software & AI Tools', 'Digital Products'],
    countries: ['Global'],
    status: 'Integration Pending',
    approvalRequirement: 'Program-level application required',
    linkMethod: 'Copy PartnerStack referral link',
    commissionNote: 'Often recurring % or fixed CPA',
    minPayout: 'Per PartnerStack payout rules',
    officialUrl: 'https://partnerstack.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-awin',
    name: 'Awin',
    region: 'International',
    description: 'Global affiliate network spanning retail, fashion, travel, and telecom brands.',
    categories: ["Women's Fashion", 'Travel Accessories', 'Lifestyle'],
    countries: ['US', 'UK', 'EU', 'Global'],
    status: 'Application Required',
    approvalRequirement: 'Publisher verification & advertiser approval',
    linkMethod: 'Copy Awin link builder URL',
    commissionNote: 'Advertiser-specific CPS',
    minPayout: 'Per Awin terms',
    officialUrl: 'https://www.awin.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-cj',
    name: 'CJ Affiliate',
    region: 'International',
    description: 'Established global performance marketing network for retail and technology brands.',
    categories: ['Electronics', 'Fashion', 'Travel Accessories'],
    countries: ['Global'],
    status: 'Application Required',
    approvalRequirement: 'Publisher vetting & advertiser approval',
    linkMethod: 'Generate link in CJ Account Manager',
    commissionNote: 'Advertiser-specific terms',
    minPayout: 'Per CJ terms',
    officialUrl: 'https://www.cj.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-rakuten',
    name: 'Rakuten Advertising',
    region: 'International',
    description: 'Global affiliate network featuring luxury fashion, beauty, and retail brands.',
    categories: ["Women's Fashion", 'Makeup', 'Skincare'],
    countries: ['US', 'UK', 'EU', 'APAC'],
    status: 'Application Required',
    approvalRequirement: 'Advertiser approval required',
    linkMethod: 'Generate link in Rakuten publisher portal',
    commissionNote: 'Brand-defined commission rates',
    minPayout: 'Per Rakuten terms',
    officialUrl: 'https://rakutenadvertising.com/',
    apiCapability: 'Integration Pending',
  },
  {
    id: 'src-direct-saas',
    name: 'Direct Brand & SaaS Programs',
    region: 'International',
    description: 'First-party brand or SaaS affiliate programs managed directly with merchants.',
    categories: ['Software & AI Tools', 'Skincare', 'Fitness', 'Digital Products'],
    countries: ['Global'],
    status: 'Manual Entry',
    approvalRequirement: 'Varies by merchant',
    linkMethod: 'Paste merchant-issued affiliate URL',
    commissionNote: 'Custom / merchant-defined',
    minPayout: 'Per merchant agreement',
    officialUrl: '',
    apiCapability: 'Manual Workflow',
  },
];

export const VERIFIED_ROUTES = {
  affiliates: '/affiliates',
  affiliatesNew: '/affiliates/new',
  affiliatesSources: '/affiliates/sources',
  aiAssistant: '/ai-assistant',
  trends: '/trends',
  references: '/references',
  assets: '/assets',
  assetsUpload: '/assets/upload',
  projects: '/projects',
  newProject: '/projects/new',
  ugc: '/ugc',
  clipping: '/clipping',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  calendar: '/calendar',
  earnings: '/earnings',
  campaigns: '/campaigns',
  workspaces: '/workspaces',
} as const;

export const SESSION_PRODUCTS_STORAGE_KEY = 'clipflow_affiliates_session_products_v1';

export function loadSessionProducts(): AffiliateProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(SESSION_PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessionProducts(items: AffiliateProduct[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_PRODUCTS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildSafeHref(
  basePath: string,
  params: Record<string, string | undefined | null>,
): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v.trim()) qs.set(k, v.trim());
  });
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export function formatMoney(amount?: number | null, currency = 'INR'): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return 'N/A';
  const sym =
    currency === 'USD'
      ? '$'
      : currency === 'EUR'
        ? '€'
        : currency === 'GBP'
          ? '£'
          : currency === 'JPY'
            ? '¥'
            : currency === 'CAD'
              ? 'CA$'
              : currency === 'AUD'
                ? 'A$'
                : '₹';
  const decimals = currency === 'JPY' ? 0 : 2;
  return `${sym}${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
