export type FixtureCategory =
  | 'Pendant'
  | 'Chandelier'
  | 'Wall Sconce'
  | 'Track & Spot'
  | 'Floor & Table'
  | 'Architectural';

export type GstMode = 'CGST_SGST' | 'IGST' | 'NONE';

export type QuoteStatus = 'Draft' | 'Sent' | 'Approved';

export interface StudioProfile {
  uid: string;
  studioName: string;
  tagline: string;
  gstin: string;
  address: string;
  phone: string;
  email: string;
  logoDataUrl: string;
  defaultGstPercent: number;
  defaultGstMode: GstMode;
  defaultTerms: string;
  bankDetails: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FixtureProduct {
  id: string;
  uid: string;
  name: string;
  sku: string;
  category: FixtureCategory;
  finish: string;
  dimensions: string;
  wattage: string;
  kelvin: string;
  unitPriceInr: number;
  imageDataUrl: string;
  notes: string;
  isTemplate?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuoteLineItem {
  id: string;
  name: string;
  sku: string;
  category: FixtureCategory;
  specs: string;
  imageDataUrl: string;
  quantity: number;
  unitPriceInr: number;
  discountPercent: number;
}

export interface PricingConfig {
  globalDiscountPercent: number;
  installationFeeInr: number;
  gstMode: GstMode;
  gstPercent: number;
}

export interface ComputedTotals {
  subtotal: number;
  itemDiscountTotal: number;
  globalDiscountAmount: number;
  installationFeeInr: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
}

export interface Quotation {
  id: string;
  uid: string;
  quoteNumber: string;
  status: QuoteStatus;
  issueDate: string;
  validUntil: string;
  clientName: string;
  clientCompany: string;
  clientPhone: string;
  clientEmail: string;
  siteAddress: string;
  items: QuoteLineItem[];
  pricingConfig: PricingConfig;
  computedTotals: ComputedTotals;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const FIXTURE_CATEGORIES: FixtureCategory[] = [
  'Pendant',
  'Chandelier',
  'Wall Sconce',
  'Track & Spot',
  'Floor & Table',
  'Architectural',
];

export const GST_RATE_PRESETS = [0, 5, 12, 18, 28] as const;

export const MAX_QUOTE_ITEMS = 25;
export const MAX_IMAGE_DATA_URL_LENGTH = 120000;

export const FIELD_LIMITS = {
  studioName: 120,
  tagline: 160,
  gstin: 24,
  address: 300,
  phone: 40,
  email: 120,
  terms: 1500,
  bankDetails: 600,
  productName: 120,
  sku: 60,
  finish: 80,
  dimensions: 80,
  wattage: 40,
  kelvin: 40,
  productNotes: 400,
  quoteNumber: 48,
  date: 20,
  clientName: 120,
  clientCompany: 120,
  siteAddress: 300,
  itemSpecs: 200,
  quoteNotes: 1500,
} as const;
