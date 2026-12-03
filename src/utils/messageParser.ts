import {
  FIELD_LIMITS,
  type FixtureCategory,
  type GstMode,
  type QuoteLineItem,
} from '../types/studio';
import { clampNumber } from './pricing';

export interface ParsedMessageQuoteData {
  items: QuoteLineItem[];
  clientPhone?: string;
  clientEmail?: string;
  installationFeeInr?: number;
  globalDiscountPercent?: number;
  gstPercent?: number;
  gstMode?: GstMode;
  warnings: string[];
}

function parseIndianNumberToken(rawNum: string, unitSuffix?: string): number | null {
  const cleaned = rawNum.replace(/,/g, '').trim();
  if (!cleaned) return null;
  const base = Number.parseFloat(cleaned);
  if (!Number.isFinite(base) || base < 0) return null;

  const suffix = (unitSuffix ?? '').trim().toLowerCase();
  let multiplier = 1;
  if (suffix === 'k') multiplier = 1000;
  else if (suffix === 'l' || suffix === 'lac' || suffix === 'lakh' || suffix === 'lakhs')
    multiplier = 100000;
  else if (suffix === 'cr' || suffix === 'crore' || suffix === 'crores')
    multiplier = 10000000;

  return Math.round(base * multiplier * 100) / 100;
}

function inferCategory(text: string): FixtureCategory {
  const lower = text.toLowerCase();
  if (/\bchandeliers?\b/.test(lower)) return 'Chandelier';
  if (/\b(sconces?|wall\s*(?:lights?|lamps?|washers?)?)\b/.test(lower)) return 'Wall Sconce';
  if (/\b(tracks?|spots?|downlights?|cob|magnetic)\b/.test(lower)) return 'Track & Spot';
  if (/\b(floor|table|desk|bedside)\s*(?:lamps?|lights?)?\b/.test(lower)) return 'Floor & Table';
  if (/\b(profiles?|linear|strips?|bollards?|floods?|facade|architectural|recessed|cove)\b/.test(lower)) {
    return 'Architectural';
  }
  return 'Pendant';
}

function splitMessageSegments(rawText: string): string[] {
  // Protect valid Indian (e.g. 1,25,000) or Western (e.g. 125,000) formatted numbers before splitting on commas
  const protectedText = rawText.replace(
    /\b(?:\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d+)?\b/g,
    (match) => match.replace(/,/g, '__COMMA__')
  );

  // Split on newlines, semicolons, pipes, list commas, or spaced `+` expressions (e.g. "15000 + 8000")
  const rawSegments = protectedText
    .split(/[\r\n;|]+|,\s*|\s+\+\s+/)
    .map((seg) => seg.replace(/__COMMA__/g, ',').trim())
    .filter(Boolean);

  return rawSegments;
}

function cleanFixtureTitle(raw: string, fallbackIndex: number): string {
  const stripped = raw
    .replace(/^[\s•\-*#>\d.)]+(?=\s|[A-Za-z])/g, (m) => {
      // Only strip list prefixes like "1.", "2)", "-", "•", "*"
      return /^[\s•\-*#>]+$|^\d+[.)]\s*$/.test(m) ? '' : m;
    })
    .replace(/[@:=\-–—]+/g, ' ')
    .replace(/\b(?:each|per\s*(?:unit|pc|piece|no)|approx|only)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped || /^[\d.,₹\s]+$/.test(stripped)) {
    return `Extracted Item ${fallbackIndex}`;
  }

  return stripped.slice(0, FIELD_LIMITS.productName);
}

export function parseQuoteMessage(rawInput: string): ParsedMessageQuoteData {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { items: [], warnings: [] };
  }

  const result: ParsedMessageQuoteData = {
    items: [],
    warnings: [],
  };

  let workingText = trimmed;

  // 1. Extract email at message level so numbers inside emails aren't parsed as prices
  const emailMatch = workingText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    result.clientEmail = emailMatch[0].slice(0, FIELD_LIMITS.email);
    workingText = workingText.replace(emailMatch[0], ' ');
  }

  // 2. Extract Indian / standard phone numbers (10 digits starting 6-9, optionally +91)
  const phoneRegex = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/;
  const phoneMatch = workingText.match(phoneRegex);
  if (phoneMatch) {
    result.clientPhone = phoneMatch[0].replace(/\s+/g, ' ').trim().slice(0, FIELD_LIMITS.phone);
    workingText = workingText.replace(phoneMatch[0], ' ');
  }

  const segments = splitMessageSegments(workingText);
  let extractedIndex = 1;

  for (const originalSegment of segments) {
    let seg = originalSegment.trim();
    if (!seg) continue;

    // Strip leading list markers like "1. " or "2) " or "- " or "• "
    seg = seg.replace(/^(?:[•\-*>]+|\d+[.)])\s+/, '').trim();
    if (!seg) continue;

    // Check if segment is a quote-level installation/commissioning fee line
    const installMatch = seg.match(
      /^(?:install(?:ation)?|commissioning|wiring|fitting|site\s*charges?)(?:\s+(?:fee|charges?|cost))?\s*[:=\-@]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lac|lakh|lakhs|cr|crore|l)?\b/i
    );
    if (installMatch && seg.length < 70) {
      const fee = parseIndianNumberToken(installMatch[1], installMatch[2]);
      if (fee !== null) {
        result.installationFeeInr = clampNumber(fee, 0, 100000000);
        continue;
      }
    }

    // Check if segment is a quote-level overall discount line
    const globalDiscMatch = seg.match(
      /^(?:overall|total|extra|studio|flat)\s+disc(?:ount)?\s*[:=\-@]?\s*(\d+(?:\.\d+)?)\s*%/i
    );
    if (globalDiscMatch && seg.length < 60) {
      result.globalDiscountPercent = clampNumber(
        Number.parseFloat(globalDiscMatch[1]),
        0,
        100
      );
      continue;
    }

    // Check if segment is a GST specification line (handles both "GST 18%" and "18% GST")
    const isPureGstLine =
      /^(?:(?:no|without)\s*gst|\d{1,2}\s*%\s*(?:gst|igst|cgst(?:\s*\+?\s*sgst)?)|(?:gst|igst|cgst(?:\s*\+?\s*sgst)?)\s*@?\s*(?:\d{1,2}\s*%)?)$/i.test(
        seg
      );
    if (isPureGstLine) {
      if (/\b(?:no|without|0\s*%)\s*gst\b/i.test(seg)) {
        result.gstMode = 'NONE';
        result.gstPercent = 0;
      } else {
        if (/\bigst\b/i.test(seg)) result.gstMode = 'IGST';
        else if (/\bcgst\b|\bsgst\b/i.test(seg)) result.gstMode = 'CGST_SGST';

        const pctMatch = seg.match(/(\d{1,2})\s*%/);
        if (pctMatch) {
          result.gstPercent = clampNumber(Number.parseInt(pctMatch[1], 10), 0, 28);
        }
      }
      continue;
    }

    // Inline GST mention (keep parsing line if it also looks like an item, or skip if just GST note)
    const specParts: string[] = [];
    let work = seg;

    // Extract SKU like "SKU: LA-01" or "Code #WS12"
    let sku = '';
    const skuMatch = work.match(/\b(?:sku|code|model)\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-/]{1,20})\b/i);
    if (skuMatch) {
      sku = skuMatch[1].toUpperCase().slice(0, FIELD_LIMITS.sku);
      work = work.replace(skuMatch[0], ' ');
    }

    // Extract Kelvin (e.g. 2700K, 3000K, 4000K) before general numbers
    work = work.replace(/\b(\d{4}\s*k)\b/gi, (m) => {
      specParts.push(m.replace(/\s+/g, '').toUpperCase());
      return ' ';
    });

    // Extract wattage (e.g. 18W, 24 W)
    work = work.replace(/\b(\d+(?:\.\d+)?)\s*w(?:att)?s?\b/gi, (_, w) => {
      specParts.push(`${w}W`);
      return ' ';
    });

    // Extract dimensions (e.g. 600mm, 120x40cm)
    work = work.replace(
      /\b(\d+(?:\s*[x×]\s*\d+)*\s*(?:mm|cm|inch|in|ft))\b/gi,
      (m) => {
        specParts.push(m.replace(/\s+/g, ''));
        return ' ';
      }
    );

    // Extract line discount percentage (e.g. "10% off", "disc 5%")
    let discountPercent = 0;
    work = work.replace(
      /\b(\d+(?:\.\d+)?)\s*%\s*(?:off|disc(?:ount)?)\b|\bdisc(?:ount)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*%/gi,
      (_, p1, p2) => {
        const val = Number.parseFloat(p1 || p2);
        if (Number.isFinite(val)) {
          discountPercent = clampNumber(val, 0, 100);
        }
        return ' ';
      }
    );

    // Strip "= <calculated total>" tail when someone pastes "4 x 12500 = 50000"
    work = work.replace(/\s*=\s*(?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k|lac|lakh|lakhs|cr|crore|l)?\s*$/i, ' ');

    // Extract explicit "qty x price" or "qty * price" (e.g. "4 x 12,500", "3*8.5k", "2x ₹14,000")
    let quantity: number | null = null;
    let unitPriceInr: number | null = null;

    const mulMatch = work.match(
      /(?:^|\s)(\d{1,4})\s*[x×*]\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lac|lakh|lakhs|cr|crore|l)?(?=\s|$)/i
    );
    if (mulMatch) {
      const parsedQty = Number.parseInt(mulMatch[1], 10);
      const parsedRate = parseIndianNumberToken(mulMatch[2], mulMatch[3]);
      if (parsedQty >= 1 && parsedQty <= 10000 && parsedRate !== null) {
        quantity = parsedQty;
        unitPriceInr = parsedRate;
        work = work.replace(mulMatch[0], ' ');
      }
    }

    // Extract explicit quantity patterns if not yet found
    if (quantity === null) {
      const qtyExplicit = work.match(
        /\bqty\s*[:=\-]?\s*(\d{1,4})\b|\b(\d{1,4})\s*(?:nos?|pcs?|pieces?|units?|lights?|fixtures?|sets?)\b|\b(\d{1,4})\s*[x×]\b|\b[x×]\s*(\d{1,4})\b/i
      );
      if (qtyExplicit) {
        const rawQty =
          qtyExplicit[1] || qtyExplicit[2] || qtyExplicit[3] || qtyExplicit[4];
        const parsedQty = Number.parseInt(rawQty, 10);
        if (Number.isFinite(parsedQty) && parsedQty >= 1 && parsedQty <= 10000) {
          quantity = parsedQty;
          work = work.replace(qtyExplicit[0], ' ');
        }
      }
    }

    // Extract explicit currency / rate price if not yet found
    if (unitPriceInr === null) {
      const priceExplicit = work.match(
        /(?:₹|rs\.?|inr|@|rate|price|mrp|cost)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lac|lakh|lakhs|cr|crore|l)?\b/i
      );
      if (priceExplicit) {
        const parsedRate = parseIndianNumberToken(priceExplicit[1], priceExplicit[2]);
        if (parsedRate !== null) {
          unitPriceInr = parsedRate;
          work = work.replace(priceExplicit[0], ' ');
        }
      }
    }

    // Extract suffixed prices like "25k" or "1.5 lakh"
    if (unitPriceInr === null) {
      const suffixPrice = work.match(
        /\b(\d[\d,]*(?:\.\d+)?)\s*(k|lac|lakh|lakhs|cr|crore)\b/i
      );
      if (suffixPrice) {
        const parsedRate = parseIndianNumberToken(suffixPrice[1], suffixPrice[2]);
        if (parsedRate !== null) {
          unitPriceInr = parsedRate;
          work = work.replace(suffixPrice[0], ' ');
        }
      }
    }

    // Fallback: inspect remaining standalone numbers in the segment
    const standaloneMatches = Array.from(
      work.matchAll(/(?:^|\s)(\d[\d,]*(?:\.\d+)?)(?=\s|$)/g)
    );
    if (standaloneMatches.length > 0) {
      const parsedNums = standaloneMatches
        .map((m) => ({
          raw: m[0],
          val: parseIndianNumberToken(m[1]),
        }))
        .filter((x): x is { raw: string; val: number } => x.val !== null);

      if (unitPriceInr === null && parsedNums.length === 1) {
        unitPriceInr = parsedNums[0].val;
        work = work.replace(parsedNums[0].raw, ' ');
      } else if (unitPriceInr === null && quantity === null && parsedNums.length >= 2) {
        // Heuristic: e.g. "4 Brass Pendant 14500" -> smaller whole number is qty, larger is price
        const first = parsedNums[0];
        const last = parsedNums[parsedNums.length - 1];
        if (Number.isInteger(first.val) && first.val >= 1 && first.val <= 500 && last.val >= 100) {
          quantity = first.val;
          unitPriceInr = last.val;
          work = work.replace(first.raw, ' ').replace(last.raw, ' ');
        } else {
          unitPriceInr = last.val;
          work = work.replace(last.raw, ' ');
        }
      } else if (quantity === null && unitPriceInr !== null && parsedNums.length === 1) {
        const candidate = parsedNums[0];
        if (Number.isInteger(candidate.val) && candidate.val >= 1 && candidate.val <= 500) {
          quantity = candidate.val;
          work = work.replace(candidate.raw, ' ');
        }
      }
    }

    // Only create a line item if we extracted a valid price OR explicit qty+name
    if (unitPriceInr === null && quantity === null) {
      continue;
    }

    const title = cleanFixtureTitle(work, extractedIndex);
    const category = inferCategory(originalSegment);

    result.items.push({
      id: `item_${Date.now()}_${extractedIndex}_${Math.random().toString(36).slice(2, 6)}`,
      name: title,
      sku,
      category,
      specs: specParts.join(' · ').slice(0, FIELD_LIMITS.itemSpecs),
      imageDataUrl: '',
      quantity: Math.round(clampNumber(quantity ?? 1, 1, 10000)),
      unitPriceInr: clampNumber(unitPriceInr ?? 0, 0, 100000000),
      discountPercent,
    });

    extractedIndex += 1;
  }

  return result;
}
