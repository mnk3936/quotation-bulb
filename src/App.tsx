/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { STARTER_FIXTURE_TEMPLATES } from './data/preloadedFixtures';
import {
  createDefaultStudioProfile,
  createFirestoreDocId,
  deleteProduct,
  deleteQuote,
  ensureStudioProfile,
  reopenApprovedQuote,
  saveProduct,
  saveQuote,
  saveStudioProfile,
  subscribeProducts,
  subscribeQuotes,
  subscribeStudioProfile,
} from './services/studioFirestore';
import {
  MAX_QUOTE_ITEMS,
  type FixtureProduct,
  type Quotation,
  type QuoteLineItem,
  type StudioProfile,
} from './types/studio';
import {
  computeQuotationTotals,
  generateQuoteNumber,
  getDefaultDates,
} from './utils/pricing';
import { exportProposalElementToPdf } from './utils/pdfExport';
import { AuthLanding } from './components/AuthLanding';
import { CatalogPickerModal } from './components/CatalogPickerModal';
import { CatalogView } from './components/CatalogView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProposalPreviewSheet } from './components/ProposalPreviewSheet';
import {
  QuoteBuilderView,
  type ActiveQuoteDraft,
} from './components/QuoteBuilderView';
import { SavedQuotesView } from './components/SavedQuotesView';
import { StudioProfileView } from './components/StudioProfileView';
import { TopBar, type AppView } from './components/TopBar';

function buildEmptyDraft(profile: StudioProfile): ActiveQuoteDraft {
  const { issueDate, validUntil } = getDefaultDates();
  return {
    id: null,
    persistedStatus: null,
    quoteNumber: generateQuoteNumber(),
    status: 'Draft',
    issueDate,
    validUntil,
    clientName: '',
    clientCompany: '',
    clientPhone: '',
    clientEmail: '',
    siteAddress: '',
    items: [],
    pricingConfig: {
      globalDiscountPercent: 0,
      installationFeeInr: 0,
      gstMode: profile.defaultGstMode,
      gstPercent: profile.defaultGstPercent,
    },
    notes: profile.defaultTerms,
  };
}

function StudioApp() {
  const [user, setUser] = React.useState<User | null>(null);
  const [authReady, setAuthReady] = React.useState(false);
  const [isSigningIn, setIsSigningIn] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  const [activeView, setActiveView] = React.useState<AppView>('builder');
  const [studioProfile, setStudioProfile] = React.useState<StudioProfile | null>(null);
  const [userProducts, setUserProducts] = React.useState<FixtureProduct[]>([]);
  const [savedQuotes, setSavedQuotes] = React.useState<Quotation[]>([]);
  const [quotesLoading, setQuotesLoading] = React.useState(true);

  const [draft, setDraft] = React.useState<ActiveQuoteDraft | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);
  const [isSavingQuote, setIsSavingQuote] = React.useState(false);
  const [isCatalogPickerOpen, setIsCatalogPickerOpen] = React.useState(false);

  const [pdfTarget, setPdfTarget] = React.useState<ActiveQuoteDraft | null>(null);
  const [isExportingPdf, setIsExportingPdf] = React.useState(false);
  const pdfCaptureRef = React.useRef<HTMLDivElement>(null);

  const [toast, setToast] = React.useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  const notify = React.useCallback((message: string, isError = false) => {
    setToast({ message, isError });
  }, []);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  // Listen to Firebase Auth state
  React.useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setStudioProfile(null);
        setUserProducts([]);
        setSavedQuotes([]);
        setDraft(null);
        setHasUnsavedChanges(false);
      }
    });
    return () => unsub();
  }, []);

  // Ensure StudioProfile exists and subscribe to user-scoped Firestore collections
  React.useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let unsubProfile: (() => void) | undefined;
    let unsubProducts: (() => void) | undefined;
    let unsubQuotes: (() => void) | undefined;

    setQuotesLoading(true);
    void ensureStudioProfile(user)
      .then(() => {
        if (cancelled) return;

        unsubProfile = subscribeStudioProfile(user.uid, (profile) => {
          const effectiveProfile = profile ?? createDefaultStudioProfile(user);
          setStudioProfile(effectiveProfile);
          setDraft((prev) => prev ?? buildEmptyDraft(effectiveProfile));
        });

        unsubProducts = subscribeProducts(user.uid, (products) => {
          setUserProducts(products);
        });

        unsubQuotes = subscribeQuotes(user.uid, (quotes) => {
          setSavedQuotes(quotes);
          setQuotesLoading(false);
        });
      })
      .catch((error) => {
        if (!cancelled) {
          setQuotesLoading(false);
          notify(
            error instanceof Error
              ? error.message
              : 'Could not sync studio workspace with Firestore.',
            true
          );
        }
      });

    return () => {
      cancelled = true;
      unsubProfile?.();
      unsubProducts?.();
      unsubQuotes?.();
    };
  }, [user]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Google sign-in was cancelled or blocked.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const activeProfile: StudioProfile = React.useMemo(() => {
    if (studioProfile) return studioProfile;
    if (user) return createDefaultStudioProfile(user);
    return {
      uid: '',
      studioName: 'Lumina Atelier',
      tagline: 'Architectural Luminaires & Bespoke Lighting Design',
      gstin: '',
      address: '',
      phone: '',
      email: '',
      logoDataUrl: '',
      defaultGstPercent: 18,
      defaultGstMode: 'CGST_SGST',
      defaultTerms: '',
      bankDetails: '',
    };
  }, [studioProfile, user]);

  const templateProducts: FixtureProduct[] = React.useMemo(
    () =>
      STARTER_FIXTURE_TEMPLATES.map((tpl) => ({
        ...tpl,
        uid: user?.uid ?? '',
      })),
    [user?.uid]
  );

  const updateDraft = React.useCallback(
    (updater: (prev: ActiveQuoteDraft) => ActiveQuoteDraft) => {
      setDraft((prev) => {
        if (!prev) return prev;
        return updater(prev);
      });
      setHasUnsavedChanges(true);
    },
    []
  );

  const handleSaveQuote = async () => {
    if (!user || !draft) return;
    if (!draft.quoteNumber.trim()) {
      notify('Please enter a quote number before saving.', true);
      return;
    }

    setIsSavingQuote(true);
    try {
      const isNew = !draft.id;
      const quoteId = draft.id ?? createFirestoreDocId('quote');
      const computedTotals = computeQuotationTotals(draft.items, draft.pricingConfig);

      await saveQuote(
        user.uid,
        quoteId,
        {
          quoteNumber: draft.quoteNumber.trim(),
          status: draft.status,
          issueDate: draft.issueDate,
          validUntil: draft.validUntil,
          clientName: draft.clientName,
          clientCompany: draft.clientCompany,
          clientPhone: draft.clientPhone,
          clientEmail: draft.clientEmail,
          siteAddress: draft.siteAddress,
          items: draft.items,
          pricingConfig: draft.pricingConfig,
          computedTotals,
          notes: draft.notes,
        },
        isNew
      );

      setDraft((prev) =>
        prev
          ? {
              ...prev,
              id: quoteId,
              persistedStatus: prev.status,
            }
          : prev
      );
      setHasUnsavedChanges(false);
      notify('Quotation saved to your cloud workspace.');
    } catch (error) {
      notify(
        error instanceof Error ? error.message : 'Failed to save quotation.',
        true
      );
    } finally {
      setIsSavingQuote(false);
    }
  };

  const handleReopenApproved = async () => {
    if (!user || !draft?.id) return;
    try {
      await reopenApprovedQuote(user.uid, draft.id);
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              status: 'Draft',
              persistedStatus: 'Draft',
            }
          : prev
      );
      setHasUnsavedChanges(false);
      notify('Quotation reopened as Draft for editing.');
    } catch (error) {
      notify(
        error instanceof Error ? error.message : 'Could not reopen quotation.',
        true
      );
    }
  };

  const handleNewQuote = () => {
    setDraft(buildEmptyDraft(activeProfile));
    setHasUnsavedChanges(false);
    setActiveView('builder');
  };

  const handleDuplicateDraft = () => {
    if (!draft) return;
    const { issueDate, validUntil } = getDefaultDates();
    setDraft({
      ...draft,
      id: null,
      persistedStatus: null,
      status: 'Draft',
      quoteNumber: generateQuoteNumber(),
      issueDate,
      validUntil,
    });
    setHasUnsavedChanges(true);
    setActiveView('builder');
    notify('Duplicated into a new Draft quotation.');
  };

  const handleAddFixtureToQuote = (product: FixtureProduct) => {
    if (!draft) return;
    if (draft.persistedStatus === 'Approved') {
      notify('Reopen or duplicate this Approved quotation before adding items.', true);
      return;
    }
    if (draft.items.length >= MAX_QUOTE_ITEMS) {
      notify(`Maximum of ${MAX_QUOTE_ITEMS} line items per quote.`, true);
      return;
    }

    const specs = [
      product.finish,
      product.dimensions,
      product.wattage,
      product.kelvin,
    ]
      .filter(Boolean)
      .join(' · ');

    const newItem: QuoteLineItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: product.name,
      sku: product.sku,
      category: product.category,
      specs,
      imageDataUrl: product.imageDataUrl,
      quantity: 1,
      unitPriceInr: product.unitPriceInr,
      discountPercent: 0,
    };

    updateDraft((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    setActiveView('builder');
    notify(`Added "${product.name}" to quotation.`);
  };

  const handleSaveItemToCatalog = async (item: QuoteLineItem) => {
    if (!user) return;
    const productId = createFirestoreDocId('prod');
    await saveProduct(
      user.uid,
      productId,
      {
        name: item.name,
        sku: item.sku,
        category: item.category,
        finish: item.specs,
        dimensions: '',
        wattage: '',
        kelvin: '',
        unitPriceInr: item.unitPriceInr,
        imageDataUrl: item.imageDataUrl,
        notes: '',
      },
      true
    );
    notify(`Saved "${item.name}" to your Studio Catalog.`);
  };

  const handleSaveProduct = async (
    productId: string | null,
    payload: Omit<
      FixtureProduct,
      'id' | 'uid' | 'createdAt' | 'updatedAt' | 'isTemplate'
    >
  ) => {
    if (!user) return;
    const isNew = !productId;
    const targetId = productId ?? createFirestoreDocId('prod');
    await saveProduct(user.uid, targetId, payload, isNew);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!user) return;
    await deleteProduct(user.uid, productId);
    notify('Fixture removed from your catalog.');
  };

  const handleOpenSavedQuote = (quote: Quotation) => {
    setDraft({
      id: quote.id,
      persistedStatus: quote.status,
      quoteNumber: quote.quoteNumber,
      status: quote.status,
      issueDate: quote.issueDate,
      validUntil: quote.validUntil,
      clientName: quote.clientName,
      clientCompany: quote.clientCompany,
      clientPhone: quote.clientPhone,
      clientEmail: quote.clientEmail,
      siteAddress: quote.siteAddress,
      items: quote.items,
      pricingConfig: quote.pricingConfig,
      notes: quote.notes,
    });
    setHasUnsavedChanges(false);
    setActiveView('builder');
  };

  const handleDuplicateSavedQuote = (quote: Quotation) => {
    const { issueDate, validUntil } = getDefaultDates();
    setDraft({
      id: null,
      persistedStatus: null,
      quoteNumber: generateQuoteNumber(),
      status: 'Draft',
      issueDate,
      validUntil,
      clientName: quote.clientName,
      clientCompany: quote.clientCompany,
      clientPhone: quote.clientPhone,
      clientEmail: quote.clientEmail,
      siteAddress: quote.siteAddress,
      items: quote.items,
      pricingConfig: quote.pricingConfig,
      notes: quote.notes,
    });
    setHasUnsavedChanges(true);
    setActiveView('builder');
    notify(`Duplicated ${quote.quoteNumber} into a new Draft.`);
  };

  const handleDeleteQuote = async (quoteId: string) => {
    if (!user) return;
    await deleteQuote(user.uid, quoteId);
    if (draft?.id === quoteId) {
      setDraft(buildEmptyDraft(activeProfile));
      setHasUnsavedChanges(false);
    }
    notify('Quotation deleted.');
  };

  const triggerPdfExport = (targetDraft: ActiveQuoteDraft) => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfTarget(targetDraft);
  };

  // Run actual off-screen capture once pdfTarget renders into pdfCaptureRef
  React.useEffect(() => {
    if (!pdfTarget || !isExportingPdf) return;
    let cancelled = false;

    const runExport = async () => {
      // Wait two animation frames so images & layout settle cleanly
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (cancelled || !pdfCaptureRef.current) return;

      try {
        const clientLabel =
          pdfTarget.clientCompany || pdfTarget.clientName || 'Client';
        const fileName = `${pdfTarget.quoteNumber || 'Quotation'}-${clientLabel}`;
        await exportProposalElementToPdf(pdfCaptureRef.current, fileName);
        if (!cancelled) {
          notify('Client PDF exported and downloaded.');
        }
      } catch (error) {
        if (!cancelled) {
          notify(
            error instanceof Error
              ? error.message
              : 'PDF export encountered an issue.',
            true
          );
        }
      } finally {
        if (!cancelled) {
          setIsExportingPdf(false);
          setPdfTarget(null);
        }
      }
    };

    void runExport();
    return () => {
      cancelled = true;
    };
  }, [pdfTarget, isExportingPdf, notify]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center">
        <div className="bg-white rounded-[32px] border border-[#1F1B16]/10 px-8 py-6 text-center">
          <p className="font-display text-2xl font-semibold text-[#1F1B16]">
            Lumina Atelier
          </p>
          <p className="text-xs text-[#6E6559] mt-1">Loading your studio workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthLanding
        onSignIn={handleSignIn}
        isSigningIn={isSigningIn}
        authError={authError}
      />
    );
  }

  const currentDraft = draft ?? buildEmptyDraft(activeProfile);

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1F1B16] flex flex-col">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onExportPdf={() => triggerPdfExport(currentDraft)}
        isExportingPdf={isExportingPdf}
        studioName={activeProfile.studioName}
      />

      <main className="flex-1">
        {activeView === 'builder' && (
          <QuoteBuilderView
            draft={currentDraft}
            onChangeDraft={updateDraft}
            studio={activeProfile}
            hasUnsavedChanges={hasUnsavedChanges}
            isSaving={isSavingQuote}
            isExportingPdf={isExportingPdf}
            onSaveQuote={handleSaveQuote}
            onNewQuote={handleNewQuote}
            onDuplicateDraft={handleDuplicateDraft}
            onReopenApproved={handleReopenApproved}
            onExportPdf={() => triggerPdfExport(currentDraft)}
            onOpenCatalogPicker={() => setIsCatalogPickerOpen(true)}
            onSaveItemToCatalog={handleSaveItemToCatalog}
            onNotify={notify}
          />
        )}

        {activeView === 'quotes' && (
          <SavedQuotesView
            quotes={savedQuotes}
            isLoading={quotesLoading}
            onOpenQuote={handleOpenSavedQuote}
            onDuplicateQuote={handleDuplicateSavedQuote}
            onExportQuotePdf={(q) =>
              triggerPdfExport({
                id: q.id,
                persistedStatus: q.status,
                quoteNumber: q.quoteNumber,
                status: q.status,
                issueDate: q.issueDate,
                validUntil: q.validUntil,
                clientName: q.clientName,
                clientCompany: q.clientCompany,
                clientPhone: q.clientPhone,
                clientEmail: q.clientEmail,
                siteAddress: q.siteAddress,
                items: q.items,
                pricingConfig: q.pricingConfig,
                notes: q.notes,
              })
            }
            onDeleteQuote={handleDeleteQuote}
            onCreateNewQuote={handleNewQuote}
          />
        )}

        {activeView === 'catalog' && (
          <CatalogView
            userProducts={userProducts}
            templateProducts={templateProducts}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onAddToQuote={handleAddFixtureToQuote}
            onNotify={notify}
          />
        )}

        {activeView === 'profile' && (
          <StudioProfileView
            profile={activeProfile}
            userEmail={user.email}
            userName={user.displayName}
            onSaveProfile={(payload) => saveStudioProfile(user.uid, payload)}
            onSignOut={handleSignOut}
            onNotify={notify}
          />
        )}
      </main>

      <CatalogPickerModal
        isOpen={isCatalogPickerOpen}
        onClose={() => setIsCatalogPickerOpen(false)}
        userProducts={userProducts}
        templateProducts={templateProducts}
        onSelectFixture={handleAddFixtureToQuote}
        onCreateCustomFixture={() => setActiveView('catalog')}
      />

      {/* Off-screen unscaled A4 container for pixel-accurate PDF generation */}
      {pdfTarget && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            pointerEvents: 'none',
          }}
        >
          <div ref={pdfCaptureRef}>
            <ProposalPreviewSheet
              studio={activeProfile}
              quoteNumber={pdfTarget.quoteNumber}
              status={pdfTarget.status}
              issueDate={pdfTarget.issueDate}
              validUntil={pdfTarget.validUntil}
              clientName={pdfTarget.clientName}
              clientCompany={pdfTarget.clientCompany}
              clientPhone={pdfTarget.clientPhone}
              clientEmail={pdfTarget.clientEmail}
              siteAddress={pdfTarget.siteAddress}
              items={pdfTarget.items}
              pricingConfig={pdfTarget.pricingConfig}
              notes={pdfTarget.notes}
              forPdfCapture
            />
          </div>
        </div>
      )}

      {/* Non-blocking curved toast feedback */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm">
          <div
            role="status"
            className={`rounded-full px-5 py-3 shadow-lg border flex items-center gap-2.5 text-xs font-semibold ${
              toast.isError
                ? 'bg-[#B33A3A] text-white border-[#B33A3A]'
                : 'bg-[#1F1B16] text-white border-[#1F1B16]'
            }`}
          >
            {toast.isError ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#EFE5D3] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
