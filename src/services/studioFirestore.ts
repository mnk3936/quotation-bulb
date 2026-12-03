import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  FIELD_LIMITS,
  FIXTURE_CATEGORIES,
  MAX_IMAGE_DATA_URL_LENGTH,
  MAX_QUOTE_ITEMS,
  type FixtureCategory,
  type FixtureProduct,
  type GstMode,
  type Quotation,
  type QuoteLineItem,
  type QuoteStatus,
  type StudioProfile,
} from '../types/studio';
import { clampNumber, computeQuotationTotals } from '../utils/pricing';

function clampText(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampImageUrl(val: string | undefined | null): string {
  const s = (val ?? '').trim();
  if (s.length > MAX_IMAGE_DATA_URL_LENGTH) {
    return '';
  }
  return s;
}

function safeCategory(val: string): FixtureCategory {
  return FIXTURE_CATEGORIES.includes(val as FixtureCategory)
    ? (val as FixtureCategory)
    : 'Pendant';
}

function safeGstMode(val: string): GstMode {
  if (val === 'CGST_SGST' || val === 'IGST' || val === 'NONE') return val;
  return 'CGST_SGST';
}

function safeQuoteStatus(val: string): QuoteStatus {
  if (val === 'Draft' || val === 'Sent' || val === 'Approved') return val;
  return 'Draft';
}

export function createDefaultStudioProfile(user: User): Omit<StudioProfile, 'createdAt' | 'updatedAt'> {
  return {
    uid: user.uid,
    studioName: user.displayName ? `${user.displayName}'s Lighting Studio` : 'Lumina Atelier',
    tagline: 'Architectural Luminaires & Bespoke Lighting Design',
    gstin: '',
    address: '',
    phone: '',
    email: clampText(user.email, FIELD_LIMITS.email),
    logoDataUrl: '',
    defaultGstPercent: 18,
    defaultGstMode: 'CGST_SGST',
    defaultTerms:
      '1. 50% advance with confirmed purchase order; balance 50% prior to dispatch.\n2. Standard manufacturing lead time is 2–3 weeks for custom brass finishes.\n3. All luminaires include a 2-year studio warranty against driver or manufacturing defects.',
    bankDetails: '',
  };
}

export async function ensureStudioProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const defaults = createDefaultStudioProfile(user);
      await setDoc(ref, {
        ...defaults,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeStudioProfile(
  uid: string,
  onData: (profile: StudioProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as StudioProfile);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveStudioProfile(
  uid: string,
  profile: Omit<StudioProfile, 'uid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      studioName: clampText(profile.studioName, FIELD_LIMITS.studioName) || 'Lumina Atelier',
      tagline: clampText(profile.tagline, FIELD_LIMITS.tagline),
      gstin: clampText(profile.gstin, FIELD_LIMITS.gstin).toUpperCase(),
      address: clampText(profile.address, FIELD_LIMITS.address),
      phone: clampText(profile.phone, FIELD_LIMITS.phone),
      email: clampText(profile.email, FIELD_LIMITS.email),
      logoDataUrl: clampImageUrl(profile.logoDataUrl),
      defaultGstPercent: clampNumber(profile.defaultGstPercent, 0, 28),
      defaultGstMode: safeGstMode(profile.defaultGstMode),
      defaultTerms: clampText(profile.defaultTerms, FIELD_LIMITS.terms),
      bankDetails: clampText(profile.bankDetails, FIELD_LIMITS.bankDetails),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function timestampMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribeProducts(
  uid: string,
  onData: (products: FixtureProduct[]) => void
): Unsubscribe {
  const path = `users/${uid}/products`;
  const q = query(
    collection(db, 'users', uid, 'products'),
    where('uid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: FixtureProduct[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<FixtureProduct, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => timestampMillis(b.updatedAt) - timestampMillis(a.updatedAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveProduct(
  uid: string,
  productId: string,
  product: Omit<FixtureProduct, 'id' | 'uid' | 'createdAt' | 'updatedAt' | 'isTemplate'>,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/products/${productId}`;
  const ref = doc(db, 'users', uid, 'products', productId);
  const sanitized = {
    name: clampText(product.name, FIELD_LIMITS.productName) || 'Untitled Fixture',
    sku: clampText(product.sku, FIELD_LIMITS.sku),
    category: safeCategory(product.category),
    finish: clampText(product.finish, FIELD_LIMITS.finish),
    dimensions: clampText(product.dimensions, FIELD_LIMITS.dimensions),
    wattage: clampText(product.wattage, FIELD_LIMITS.wattage),
    kelvin: clampText(product.kelvin, FIELD_LIMITS.kelvin),
    unitPriceInr: clampNumber(product.unitPriceInr, 0, 100000000),
    imageDataUrl: clampImageUrl(product.imageDataUrl),
    notes: clampText(product.notes, FIELD_LIMITS.productNotes),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProduct(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/products/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeQuotes(
  uid: string,
  onData: (quotes: Quotation[]) => void
): Unsubscribe {
  const path = `users/${uid}/quotes`;
  const q = query(
    collection(db, 'users', uid, 'quotes'),
    where('uid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Quotation[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<Quotation, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => timestampMillis(b.updatedAt) - timestampMillis(a.updatedAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function sanitizeLineItems(items: QuoteLineItem[]): QuoteLineItem[] {
  return items.slice(0, MAX_QUOTE_ITEMS).map((item, idx) => ({
    id: (item.id || `item_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `item_${idx + 1}`,
    name: clampText(item.name, FIELD_LIMITS.productName) || `Fixture ${idx + 1}`,
    sku: clampText(item.sku, FIELD_LIMITS.sku),
    category: safeCategory(item.category),
    specs: clampText(item.specs, FIELD_LIMITS.itemSpecs),
    imageDataUrl: clampImageUrl(item.imageDataUrl),
    quantity: Math.round(clampNumber(item.quantity, 1, 10000)),
    unitPriceInr: clampNumber(item.unitPriceInr, 0, 100000000),
    discountPercent: clampNumber(item.discountPercent, 0, 100),
  }));
}

export async function saveQuote(
  uid: string,
  quoteId: string,
  quote: Omit<Quotation, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/quotes/${quoteId}`;
  const ref = doc(db, 'users', uid, 'quotes', quoteId);

  const items = sanitizeLineItems(quote.items);
  const pricingConfig = {
    globalDiscountPercent: clampNumber(quote.pricingConfig.globalDiscountPercent, 0, 100),
    installationFeeInr: clampNumber(quote.pricingConfig.installationFeeInr, 0, 100000000),
    gstMode: safeGstMode(quote.pricingConfig.gstMode),
    gstPercent: clampNumber(quote.pricingConfig.gstPercent, 0, 28),
  };
  const computedTotals = computeQuotationTotals(items, pricingConfig);

  const sanitizedPayload = {
    quoteNumber: clampText(quote.quoteNumber, FIELD_LIMITS.quoteNumber) || 'LA-DRAFT',
    status: safeQuoteStatus(quote.status),
    issueDate: clampText(quote.issueDate, FIELD_LIMITS.date),
    validUntil: clampText(quote.validUntil, FIELD_LIMITS.date),
    clientName: clampText(quote.clientName, FIELD_LIMITS.clientName),
    clientCompany: clampText(quote.clientCompany, FIELD_LIMITS.clientCompany),
    clientPhone: clampText(quote.clientPhone, FIELD_LIMITS.phone),
    clientEmail: clampText(quote.clientEmail, FIELD_LIMITS.email),
    siteAddress: clampText(quote.siteAddress, FIELD_LIMITS.siteAddress),
    items,
    pricingConfig,
    computedTotals,
    notes: clampText(quote.notes, FIELD_LIMITS.quoteNotes),
  };

  // Guard against Firestore 1MB document limit when many high-res product images are attached
  const approxSize = JSON.stringify(sanitizedPayload).length;
  if (approxSize > 900000) {
    throw new Error(
      'This quotation has too many large product images for a single cloud record. Try reducing the number of items or re-uploading smaller images.'
    );
  }

  try {
    if (isNew) {
      await setDoc(ref, {
        uid,
        ...sanitizedPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...sanitizedPayload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function reopenApprovedQuote(uid: string, quoteId: string): Promise<void> {
  const path = `users/${uid}/quotes/${quoteId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'quotes', quoteId), {
      status: 'Draft',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuote(uid: string, quoteId: string): Promise<void> {
  const path = `users/${uid}/quotes/${quoteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'quotes', quoteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function createFirestoreDocId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${random}`;
}
