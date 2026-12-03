/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CheckCircle2, AlertCircle, Download, X } from 'lucide-react';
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
  FIXTURE_CATEGORIES,
  MAX_QUOTE_ITEMS,
  type FixtureProduct,
  type Quotation,
  type QuoteLineItem,
  type QuoteStatus,
  type StudioProfile,
} from './types/studio';
import {
  getStoredCustomCategories,
  mergeLightCategories,
  saveCustomLightCategory,
} from './utils/customCategories';
import {
  computeQuotationTotals,
  generateNextQuoteNumber,
  getDefaultDates,
} from './utils/pricing';
import {
  applyAccentColor,
  applyThemeMode,
  getStoredAccentHex,
  getStoredThemeMode,
  type ThemeMode,
} from './utils/accentTheme';
import { exportProposalElementToPdf } from './utils/pdfExport';
import { AiAgentWidget } from './components/AiAgentWidget';
import { AuthLanding } from './components/AuthLanding';
import { CatalogPickerModal } from './components/CatalogPickerModal';
import { CatalogView } from './components/CatalogView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { PageTransitionSkeleton } from './components/PageTransitionSkeleton';
import { ProposalPreviewSheet } from './components/ProposalPreviewSheet';
import {
  QuoteBuilderView,
  type ActiveQuoteDraft,
  type QuoteBuilderTab,
} from './components/QuoteBuilderView';
import { StudioProfileView } from './components/StudioProfileView';
import {
  DASHBOARD_MENU_POSITION,
  TopBar,
  type AppView,
} from './components/TopBar';

function buildEmptyDraft(
  profile: StudioProfile,
  existingQuoteNumbers: string[] = []
): ActiveQuoteDraft {
  const { issueDate, validUntil } = getDefaultDates();
  return {
    id: null,
    persistedStatus: null,
    quoteNumber: generateNextQuoteNumber(existingQuoteNumbers),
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

  const [activeView, setActiveView] = React.useState<AppView>('home');
  const [builderTab, setBuilderTab] = React.useState<QuoteBuilderTab>('editor');
  const [isViewTransitioning, setIsViewTransitioning] = React.useState(false);
  const viewTransitionTimerRef = React.useRef<number | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [isAiAgentOpen, setIsAiAgentOpen] = React.useState(false);
  const [studioProfile, setStudioProfile] = React.useState<StudioProfile | null>(null);
  const [userProducts, setUserProducts] = React.useState<FixtureProduct[]>([]);
  const [customCategories, setCustomCategories] = React.useState<string[]>(() =>
    getStoredCustomCategories()
  );
  const [savedQuotes, setSavedQuotes] = React.useState<Quotation[]>([]);
  const [quotesLoading, setQuotesLoading] = React.useState(true);

  const [draft, setDraft] = React.useState<ActiveQuoteDraft | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);
  const [isSavingQuote, setIsSavingQuote] = React.useState(false);
  const [isCatalogPickerOpen, setIsCatalogPickerOpen] = React.useState(false);

  const [pdfTarget, setPdfTarget] = React.useState<{
    draft: ActiveQuoteDraft;
    autoSaved: boolean;
  } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = React.useState(false);
  const [readyPdfDownload, setReadyPdfDownload] = React.useState<{
    url: string;
    filename: string;
    file?: File;
  } | null>(null);
  const pdfCaptureRef = React.useRef<HTMLDivElement>(null);
  const mainScrollRef = React.useRef<HTMLElement>(null);

  const dismissReadyPdf = React.useCallback(() => {
    setReadyPdfDownload((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  React.useEffect(() => {
    return () => {
      if (readyPdfDownload?.url) {
        URL.revokeObjectURL(readyPdfDownload.url);
      }
    };
  }, [readyPdfDownload]);

  const [themeMode, setThemeMode] = React.useState<ThemeMode>(() => getStoredThemeMode());
  const [accentHex, setAccentHex] = React.useState<string>(() =>
    getStoredAccentHex(getStoredThemeMode())
  );

  const navigateToView = React.useCallback(
    (nextView: AppView, nextBuilderTab?: QuoteBuilderTab) => {
      setIsSettingsOpen(false);
      setIsAiAgentOpen(false);
      if (nextView === 'builder' && nextBuilderTab) {
        setBuilderTab(nextBuilderTab);
      } else if (nextView === 'builder') {
        setBuilderTab('editor');
      }
      if (nextView === activeView) return;
      setActiveView(nextView);
      setIsViewTransitioning(true);
      if (viewTransitionTimerRef.current !== null) {
        window.clearTimeout(viewTransitionTimerRef.current);
      }
      viewTransitionTimerRef.current = window.setTimeout(() => {
        setIsViewTransitioning(false);
        viewTransitionTimerRef.current = null;
      }, 200);
    },
    [activeView]
  );

  React.useEffect(() => {
    return () => {
      if (viewTransitionTimerRef.current !== null) {
        window.clearTimeout(viewTransitionTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [activeView]);

  const handleChangeThemeMode = React.useCallback((nextMode: ThemeMode) => {
    const appliedMode = applyThemeMode(nextMode);
    setThemeMode(appliedMode);
    const nextAccent = applyAccentColor(getStoredAccentHex(appliedMode), appliedMode);
    setAccentHex(nextAccent);
  }, []);

  const handleChangeAccentHex = React.useCallback(
    (nextHex: string) => {
      const applied = applyAccentColor(nextHex, themeMode);
      setAccentHex(applied);
    },
    [themeMode]
  );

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
          const nextNum = generateNextQuoteNumber(quotes.map((q) => q.quoteNumber));
          setDraft((prev) => {
            if (!prev || prev.id !== null || prev.items.length > 0 || prev.clientName || prev.clientCompany) {
              return prev;
            }
            return { ...prev, quoteNumber: nextNum };
          });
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
      tagline: 'Custom Lighting & Design',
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

  const availableCategories = React.useMemo(
    () =>
      mergeLightCategories(
        FIXTURE_CATEGORIES,
        customCategories,
        userProducts.map((p) => p.category),
        (draft?.items ?? []).map((i) => i.category)
      ),
    [customCategories, userProducts, draft?.items]
  );

  const handleAddCategory = React.useCallback(
    (rawName: string): string | null => {
      const { category, isNew, categories } = saveCustomLightCategory(rawName);
      if (!category) {
        notify('Enter a category name first.', true);
        return null;
      }
      setCustomCategories(categories);
      notify(
        isNew
          ? `Added category "${category}".`
          : `Category "${category}" is already available.`
      );
      return category;
    },
    [notify]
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

  const persistQuoteToCloud = React.useCallback(
    async (targetDraft: ActiveQuoteDraft): Promise<ActiveQuoteDraft> => {
      if (!user) {
        throw new Error('Sign in required to save quotations.');
      }
      if (targetDraft.persistedStatus === 'Approved') {
        return targetDraft;
      }

      const normalizedQuoteNumber =
        targetDraft.quoteNumber.trim() ||
        generateNextQuoteNumber(savedQuotes.map((q) => q.quoteNumber));
      const isNew = !targetDraft.id;
      const quoteId = targetDraft.id ?? createFirestoreDocId('quote');
      const computedTotals = computeQuotationTotals(
        targetDraft.items,
        targetDraft.pricingConfig
      );

      await saveQuote(
        user.uid,
        quoteId,
        {
          quoteNumber: normalizedQuoteNumber,
          status: targetDraft.status,
          issueDate: targetDraft.issueDate,
          validUntil: targetDraft.validUntil,
          clientName: targetDraft.clientName,
          clientCompany: targetDraft.clientCompany,
          clientPhone: targetDraft.clientPhone,
          clientEmail: targetDraft.clientEmail,
          siteAddress: targetDraft.siteAddress,
          items: targetDraft.items,
          pricingConfig: targetDraft.pricingConfig,
          computedTotals,
          notes: targetDraft.notes,
        },
        isNew
      );

      const savedDraft: ActiveQuoteDraft = {
        ...targetDraft,
        id: quoteId,
        quoteNumber: normalizedQuoteNumber,
        persistedStatus: targetDraft.status,
      };
      setDraft(savedDraft);
      setHasUnsavedChanges(false);
      return savedDraft;
    },
    [savedQuotes, user]
  );

  const handleSaveQuote = async () => {
    if (!user || !draft) return;
    if (!draft.quoteNumber.trim()) {
      notify('Please enter a quote number before saving.', true);
      return;
    }

    setIsSavingQuote(true);
    try {
      await persistQuoteToCloud(draft);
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

  const handleSelectQuoteStatus = async (nextStatus: QuoteStatus) => {
    if (!draft) return;

    if (draft.persistedStatus === 'Approved') {
      if (nextStatus === 'Draft') {
        await handleReopenApproved();
      } else {
        notify('Reopen as Draft first before switching status.', true);
      }
      return;
    }

    if (draft.status === nextStatus && (!draft.id || !hasUnsavedChanges)) {
      return;
    }

    const updatedDraft: ActiveQuoteDraft = { ...draft, status: nextStatus };
    setDraft(updatedDraft);

    if (updatedDraft.id && user) {
      setIsSavingQuote(true);
      try {
        await persistQuoteToCloud(updatedDraft);
        notify(`Quotation marked as ${nextStatus}.`);
      } catch (error) {
        setHasUnsavedChanges(true);
        notify(
          error instanceof Error ? error.message : 'Could not update quote status.',
          true
        );
      } finally {
        setIsSavingQuote(false);
      }
    } else {
      setHasUnsavedChanges(true);
    }
  };

  const handleNewQuote = () => {
    setDraft(
      buildEmptyDraft(
        activeProfile,
        savedQuotes.map((q) => q.quoteNumber)
      )
    );
    setHasUnsavedChanges(false);
    navigateToView('builder');
  };

  const handleDuplicateDraft = () => {
    if (!draft) return;
    const { issueDate, validUntil } = getDefaultDates();
    const existingNumbers = [
      ...savedQuotes.map((q) => q.quoteNumber),
      draft.quoteNumber,
    ];
    setDraft({
      ...draft,
      id: null,
      persistedStatus: null,
      status: 'Draft',
      quoteNumber: generateNextQuoteNumber(existingNumbers),
      issueDate,
      validUntil,
    });
    setHasUnsavedChanges(true);
    navigateToView('builder');
    notify('Duplicated into a new Draft quotation.');
  };

  const buildQuoteLineItem = (product: FixtureProduct, idx: number): QuoteLineItem => {
    const specs = [
      product.finish,
      product.dimensions,
      product.wattage,
      product.kelvin,
    ]
      .filter(Boolean)
      .join(' · ');

    return {
      id: `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: product.name,
      sku: product.sku,
      category: product.category,
      specs,
      imageDataUrl: product.imageDataUrl,
      quantity: 1,
      unitPriceInr: product.unitPriceInr,
      discountPercent: 0,
    };
  };

  const handleAddFixturesToQuote = (products: FixtureProduct[]) => {
    if (!draft || products.length === 0) return;
    if (draft.persistedStatus === 'Approved') {
      notify('Reopen or duplicate this Approved quotation before adding items.', true);
      return;
    }
    const remainingSlots = MAX_QUOTE_ITEMS - draft.items.length;
    if (remainingSlots <= 0) {
      notify(`Maximum of ${MAX_QUOTE_ITEMS} line items per quote.`, true);
      return;
    }

    const toAdd = products.slice(0, remainingSlots);
    const skipped = products.length - toAdd.length;
    const newItems = toAdd.map((prod, idx) => buildQuoteLineItem(prod, idx));

    updateDraft((prev) => ({
      ...prev,
      items: [...prev.items, ...newItems],
    }));
    navigateToView('builder');

    if (skipped > 0) {
      notify(
        `Added ${toAdd.length} ${toAdd.length === 1 ? 'item' : 'items'} (${skipped} skipped at ${MAX_QUOTE_ITEMS}-item limit).`
      );
    } else if (toAdd.length === 1) {
      notify(`Added "${toAdd[0].name}" to quote.`);
    } else {
      notify(`Added ${toAdd.length} items to quote.`);
    }
  };

  const handleAddFixtureToQuote = (product: FixtureProduct) => {
    handleAddFixturesToQuote([product]);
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
    notify(`Saved "${item.name}" to your Catalog.`);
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
    notify('Product removed from your catalog.');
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
    navigateToView('builder');
  };

  const handleDuplicateSavedQuote = (quote: Quotation) => {
    const { issueDate, validUntil } = getDefaultDates();
    setDraft({
      id: null,
      persistedStatus: null,
      quoteNumber: generateNextQuoteNumber(savedQuotes.map((q) => q.quoteNumber)),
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
    navigateToView('builder');
    notify(`Duplicated ${quote.quoteNumber} into a new Draft.`);
  };

  const handleDeleteQuote = async (quoteId: string) => {
    if (!user) return;
    await deleteQuote(user.uid, quoteId);
    if (draft?.id === quoteId) {
      const remainingNumbers = savedQuotes
        .filter((q) => q.id !== quoteId)
        .map((q) => q.quoteNumber);
      setDraft(buildEmptyDraft(activeProfile, remainingNumbers));
      setHasUnsavedChanges(false);
    }
    notify('Quotation deleted.');
  };

  const triggerPdfExport = (targetDraft: ActiveQuoteDraft, autoSaved = false) => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfTarget({ draft: targetDraft, autoSaved });
  };

  const handleExportActiveQuotePdf = async () => {
    if (isExportingPdf || isSavingQuote) return;
    const baseDraft = draft ?? buildEmptyDraft(activeProfile);
    let resolvedDraft = baseDraft;
    let didAutoSave = false;

    if (user && baseDraft.persistedStatus !== 'Approved') {
      setIsSavingQuote(true);
      try {
        resolvedDraft = await persistQuoteToCloud(baseDraft);
        didAutoSave = true;
      } catch (error) {
        notify(
          error instanceof Error ? error.message : 'Failed to auto-save quotation before PDF export.',
          true
        );
        setIsSavingQuote(false);
        return;
      } finally {
        setIsSavingQuote(false);
      }
    }

    triggerPdfExport(resolvedDraft, didAutoSave);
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
          pdfTarget.draft.clientCompany || pdfTarget.draft.clientName || 'Client';
        const fileName = `${pdfTarget.draft.quoteNumber || 'Quotation'}-${clientLabel}`;
        const result = await exportProposalElementToPdf(pdfCaptureRef.current, fileName);
        if (!cancelled) {
          if (result.method === 'manual' && result.blobUrl) {
            setReadyPdfDownload((prev) => {
              if (prev?.url) URL.revokeObjectURL(prev.url);
              return { url: result.blobUrl!, filename: result.filename, file: result.file };
            });
            notify('PDF ready. Tap Open or Share to save on iOS.');
          } else {
            notify(
              pdfTarget.autoSaved
                ? 'Saved to cloud & PDF downloaded.'
                : 'Client PDF exported and downloaded.'
            );
          }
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
      <div className="h-screen overflow-hidden bg-page flex items-center justify-center">
        <div className="text-center">
          <p className="font-display text-lg font-medium text-primary">
            Lumina Atelier
          </p>
          <p className="text-xs text-muted mt-1">Loading workspace</p>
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

  const isLeftSidebar = DASHBOARD_MENU_POSITION === 'left';
  const isRightSidebar = DASHBOARD_MENU_POSITION === 'right';
  const isSidebar = isLeftSidebar || isRightSidebar;

  return (
    <div
      className={`h-[100dvh] overflow-hidden bg-page text-primary flex ${
        isSidebar ? 'flex-col md:flex-row' : 'flex-col'
      }`}
    >
      <TopBar
        activeView={activeView}
        onNavigate={navigateToView}
        onOpenSettings={() => {
          setIsAiAgentOpen(false);
          setIsSettingsOpen(true);
        }}
        isSettingsOpen={isSettingsOpen}
        isAiAgentOpen={isAiAgentOpen}
        onToggleAiAgent={() => {
          setIsSettingsOpen(false);
          setIsAiAgentOpen((prev) => !prev);
        }}
        onNewQuote={handleNewQuote}
        onExportPdf={() => void handleExportActiveQuotePdf()}
        isExportingPdf={isExportingPdf || isSavingQuote}
        studioName={activeProfile.studioName}
      />

      <main
        ref={mainScrollRef}
        className={`flex-1 min-w-0 min-h-0 overflow-y-auto pb-36 md:pb-0 [scrollbar-gutter:stable] ${
          isLeftSidebar ? 'md:order-2' : isRightSidebar ? 'md:order-1' : ''
        }`}
      >
        {isViewTransitioning ? (
          <PageTransitionSkeleton view={activeView} />
        ) : (
          <>
            {activeView === 'home' && (
              <HomeView
                userName={user.displayName}
                studio={activeProfile}
                savedQuotes={savedQuotes}
                userProducts={userProducts}
                templateProducts={templateProducts}
                quotesLoading={quotesLoading}
                activeDraft={currentDraft}
                onNavigate={navigateToView}
                onOpenSavedQuotes={() => navigateToView('builder', 'saved')}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onNewQuote={handleNewQuote}
                onOpenQuote={handleOpenSavedQuote}
                onAddFixtureToQuote={handleAddFixtureToQuote}
                onNotify={notify}
              />
            )}

            {activeView === 'builder' && (
              <QuoteBuilderView
                draft={currentDraft}
                categories={availableCategories}
                onAddCategory={handleAddCategory}
                builderTab={builderTab}
                onChangeBuilderTab={setBuilderTab}
                savedQuotes={savedQuotes}
                quotesLoading={quotesLoading}
                onOpenQuote={handleOpenSavedQuote}
                onDuplicateQuote={handleDuplicateSavedQuote}
                onExportQuotePdf={(q) =>
                  triggerPdfExport(
                    {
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
                    },
                    false
                  )
                }
                onDeleteQuote={handleDeleteQuote}
                onChangeDraft={updateDraft}
                onSelectStatus={handleSelectQuoteStatus}
                studio={activeProfile}
                hasUnsavedChanges={hasUnsavedChanges}
                isSaving={isSavingQuote}
                isExportingPdf={isExportingPdf}
                onSaveQuote={handleSaveQuote}
                onNewQuote={handleNewQuote}
                onDuplicateDraft={handleDuplicateDraft}
                onReopenApproved={handleReopenApproved}
                onExportPdf={() => void handleExportActiveQuotePdf()}
                onOpenCatalogPicker={() => setIsCatalogPickerOpen(true)}
                onSaveItemToCatalog={handleSaveItemToCatalog}
                onNotify={notify}
              />
            )}

            {activeView === 'catalog' && (
              <CatalogView
                userProducts={userProducts}
                categories={availableCategories}
                onAddCategory={handleAddCategory}
                onSaveProduct={handleSaveProduct}
                onDeleteProduct={handleDeleteProduct}
                onAddToQuote={handleAddFixtureToQuote}
                onAddMultipleToQuote={handleAddFixturesToQuote}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      <StudioProfileView
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        profile={activeProfile}
        userEmail={user.email}
        userName={user.displayName}
        themeMode={themeMode}
        onChangeThemeMode={handleChangeThemeMode}
        accentHex={accentHex}
        onChangeAccentHex={handleChangeAccentHex}
        onSaveProfile={(payload) => saveStudioProfile(user.uid, payload)}
        onSignOut={async () => {
          setIsSettingsOpen(false);
          await handleSignOut();
        }}
        onNotify={notify}
      />

      <CatalogPickerModal
        isOpen={isCatalogPickerOpen}
        onClose={() => setIsCatalogPickerOpen(false)}
        userProducts={userProducts}
        templateProducts={templateProducts}
        categories={availableCategories}
        onSelectFixture={handleAddFixtureToQuote}
        onSelectFixtures={handleAddFixturesToQuote}
        onCreateCustomFixture={() => navigateToView('catalog')}
      />

      {/* In-viewport hidden A4 container so WebKit paints all images cleanly */}
      {pdfTarget && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            width: '794px',
            opacity: 0,
            zIndex: -1,
            pointerEvents: 'none',
          }}
        >
          <div ref={pdfCaptureRef}>
            <ProposalPreviewSheet
              studio={activeProfile}
              quoteNumber={pdfTarget.draft.quoteNumber}
              status={pdfTarget.draft.status}
              issueDate={pdfTarget.draft.issueDate}
              validUntil={pdfTarget.draft.validUntil}
              clientName={pdfTarget.draft.clientName}
              clientCompany={pdfTarget.draft.clientCompany}
              clientPhone={pdfTarget.draft.clientPhone}
              clientEmail={pdfTarget.draft.clientEmail}
              siteAddress={pdfTarget.draft.siteAddress}
              items={pdfTarget.draft.items}
              pricingConfig={pdfTarget.draft.pricingConfig}
              notes={pdfTarget.draft.notes}
              forPdfCapture
            />
          </div>
        </div>
      )}

      {/* iOS manual PDF delivery bar when async capture outlives tap gesture */}
      {readyPdfDownload && (
        <div
          className={`fixed bottom-[calc(6.75rem+env(safe-area-inset-bottom))] md:bottom-20 left-4 right-4 sm:left-auto ${
            isRightSidebar ? 'sm:right-5 md:right-72' : 'sm:right-5'
          } z-50 sm:max-w-sm`}
        >
          <div className="rounded-xl p-4 border border-hairline-strong bg-card text-primary shadow-[var(--preview-shadow)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-primary truncate">
                {readyPdfDownload.filename}
              </p>
              <p className="text-xs text-muted mt-1">
                Tap to open or save on iOS
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {readyPdfDownload.file &&
                typeof navigator !== 'undefined' &&
                typeof navigator.share === 'function' &&
                navigator.canShare?.({ files: [readyPdfDownload.file] }) && (
                  <button
                    type="button"
                    onClick={() => {
                      const file = readyPdfDownload.file;
                      if (!file) return;
                      void navigator
                        .share({ files: [file], title: readyPdfDownload.filename })
                        .then(() => dismissReadyPdf())
                        .catch((err) => {
                          if (!(err instanceof DOMException && err.name === 'AbortError')) {
                            window.open(readyPdfDownload.url, '_blank', 'noopener,noreferrer');
                          }
                        });
                    }}
                    className="h-8 px-3.5 rounded-full bg-accent hover:bg-accent-hover border border-accent/60 hover:border-accent text-accent-fg text-xs font-medium inline-flex items-center gap-1 transition-colors duration-150"
                  >
                    <Download className="w-4 h-4" strokeWidth={1.5} />
                    <span>Save</span>
                  </button>
                )}
              <a
                href={readyPdfDownload.url}
                download={readyPdfDownload.filename}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3.5 rounded-full bg-card hover:bg-raised text-primary border border-hairline hover:border-hairline-strong text-xs font-medium inline-flex items-center transition-colors duration-150"
              >
                Open
              </a>
              <button
                type="button"
                onClick={dismissReadyPdf}
                aria-label="Dismiss PDF banner"
                className="w-8 h-8 rounded-full bg-card hover:bg-raised border border-hairline hover:border-hairline-strong text-secondary inline-flex items-center justify-center transition-colors duration-150"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking toast feedback */}
      {toast && (
        <div
          className={`fixed right-5 ${
            isRightSidebar ? 'md:right-72' : ''
          } z-50 max-w-sm ${
            readyPdfDownload
              ? 'bottom-[calc(11.75rem+env(safe-area-inset-bottom))] md:bottom-40'
              : 'bottom-[calc(6.75rem+env(safe-area-inset-bottom))] md:bottom-20'
          }`}
        >
          <div
            role="status"
            className={`rounded-xl px-4 py-3 border flex items-center gap-3 text-xs font-medium bg-card text-primary shadow-[var(--preview-shadow)] ${
              toast.isError
                ? 'border-negative-border'
                : 'border-hairline-strong'
            }`}
          >
            {toast.isError ? (
              <AlertCircle className="w-4 h-4 text-negative shrink-0" strokeWidth={1.5} />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-positive shrink-0" strokeWidth={1.5} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <AiAgentWidget
        isOpen={isAiAgentOpen}
        onClose={() => setIsAiAgentOpen(false)}
        onToggle={() => {
          setIsSettingsOpen(false);
          setIsAiAgentOpen((prev) => !prev);
        }}
        onNotify={notify}
        offsetRightSidebar={isRightSidebar}
      />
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
