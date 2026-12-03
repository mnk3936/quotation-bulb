import type { ComputedTotals, PricingConfig, QuoteLineItem } from '../types/studio';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function formatInr(amount: number): string {
  return inrFormatter.format(roundMoney(amount));
}

export function formatInrWhole(amount: number): string {
  return inrWholeFormatter.format(Math.round(amount));
}

export function computeLineItemAmounts(item: QuoteLineItem): {
  gross: number;
  discount: number;
  net: number;
} {
  const qty = clampNumber(item.quantity, 1, 10000);
  const unitPrice = clampNumber(item.unitPriceInr, 0, 100000000);
  const discountPct = clampNumber(item.discountPercent, 0, 100);

  const gross = roundMoney(qty * unitPrice);
  const discount = roundMoney((gross * discountPct) / 100);
  const net = roundMoney(Math.max(0, gross - discount));

  return { gross, discount, net };
}

export function computeQuotationTotals(
  items: QuoteLineItem[],
  config: PricingConfig
): ComputedTotals {
  let subtotal = 0;
  let itemDiscountTotal = 0;
  let netItemsTotal = 0;

  for (const item of items) {
    const { gross, discount, net } = computeLineItemAmounts(item);
    subtotal = roundMoney(subtotal + gross);
    itemDiscountTotal = roundMoney(itemDiscountTotal + discount);
    netItemsTotal = roundMoney(netItemsTotal + net);
  }

  const globalDiscPct = clampNumber(config.globalDiscountPercent, 0, 100);
  const globalDiscountAmount = roundMoney((netItemsTotal * globalDiscPct) / 100);
  const discountedItemsTotal = roundMoney(Math.max(0, netItemsTotal - globalDiscountAmount));

  const installationFeeInr = roundMoney(clampNumber(config.installationFeeInr, 0, 100000000));
  const taxableValue = roundMoney(discountedItemsTotal + installationFeeInr);

  const gstPct = config.gstMode === 'NONE' ? 0 : clampNumber(config.gstPercent, 0, 28);
  const totalGst = roundMoney((taxableValue * gstPct) / 100);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (config.gstMode === 'CGST_SGST') {
    cgst = roundMoney(totalGst / 2);
    sgst = roundMoney(totalGst - cgst);
  } else if (config.gstMode === 'IGST') {
    igst = totalGst;
  }

  const grandTotal = roundMoney(taxableValue + cgst + sgst + igst);

  return {
    subtotal,
    itemDiscountTotal,
    globalDiscountAmount,
    installationFeeInr,
    taxableValue,
    cgst,
    sgst,
    igst,
    grandTotal,
  };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(num: number): string {
  if (num < 20) return ONES[num];
  const t = Math.floor(num / 10);
  const o = num % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(num: number): string {
  const h = Math.floor(num / 100);
  const rem = num % 100;
  if (h > 0 && rem > 0) return `${ONES[h]} Hundred ${twoDigitsToWords(rem)}`;
  if (h > 0) return `${ONES[h]} Hundred`;
  return twoDigitsToWords(rem);
}

export function amountInIndianWords(amount: number): string {
  const safe = Math.max(0, roundMoney(amount));
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);

  if (rupees === 0 && paise === 0) return 'Rupees Zero Only';

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${threeDigitsToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));

  const rupeeText = parts.length > 0 ? `Rupees ${parts.join(' ')}` : 'Rupees Zero';
  if (paise > 0) {
    return `${rupeeText} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeText} Only`;
}

export function generateNextQuoteNumber(existingQuoteNumbers: string[] = []): string {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^([A-Za-z0-9]+)-${year}-(\\d+)$`);

  let maxSeq = 0;
  let prefix = 'LA';

  for (const num of existingQuoteNumbers) {
    const match = num.trim().match(pattern);
    if (match) {
      const seq = Number.parseInt(match[2], 10);
      if (Number.isFinite(seq) && seq >= maxSeq) {
        maxSeq = seq;
        prefix = match[1];
      }
    }
  }

  const nextSeq = maxSeq + 1;
  return `${prefix}-${year}-${String(nextSeq).padStart(3, '0')}`;
}

export function getDefaultDates(): { issueDate: string; validUntil: string } {
  const now = new Date();
  const valid = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  return {
    issueDate: now.toISOString().slice(0, 10),
    validUntil: valid.toISOString().slice(0, 10),
  };
}
