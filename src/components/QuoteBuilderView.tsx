import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FolderKanban,
  ImagePlus,
  Loader2,
  LockOpen,
  MessageSquareText,
  Minus,
  PenLine,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  GST_RATE_PRESETS,
  MAX_QUOTE_ITEMS,
  type FixtureCategory,
  type GstMode,
  type PricingConfig,
  type Quotation,
  type QuoteLineItem,
  type QuoteStatus,
  type StudioProfile,
} from '../types/studio';
import { compressImageFile } from '../utils/imageCompression';
import { parseQuoteMessage } from '../utils/messageParser';
import {
  amountInIndianWords,
  clampNumber,
  computeLineItemAmounts,
  computeQuotationTotals,
  formatInr,
} from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';
import { Button } from './Button';
import { ProposalPreviewSheet } from './ProposalPreviewSheet';
import { SavedQuotesView } from './SavedQuotesView';

export type QuoteBuilderTab = 'editor' | 'saved';

export interface ActiveQuoteDraft {
  id: string | null;
  persistedStatus: QuoteStatus | null;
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
  notes: string;
}

interface QuoteBuilderViewProps {
  draft: ActiveQuoteDraft;
  categories: FixtureCategory[];
  onAddCategory: (rawName: string) => string | null;
  builderTab: QuoteBuilderTab;
  onChangeBuilderTab: (tab: QuoteBuilderTab) => void;
  savedQuotes: Quotation[];
  quotesLoading: boolean;
  onOpenQuote: (quote: Quotation) => void;
  onDuplicateQuote: (quote: Quotation) => void;
  onExportQuotePdf: (quote: Quotation) => void;
  onDeleteQuote: (quoteId: string) => Promise<void>;
  onChangeDraft: (updater: (prev: ActiveQuoteDraft) => ActiveQuoteDraft) => void;
  onSelectStatus: (status: QuoteStatus) => Promise<void>;
  studio: StudioProfile;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  isExportingPdf: boolean;
  onSaveQuote: () => Promise<void>;
  onNewQuote: () => void;
  onDuplicateDraft: () => void;
  onReopenApproved: () => Promise<void>;
  onExportPdf: () => void;
  onOpenCatalogPicker: () => void;
  onSaveItemToCatalog: (item: QuoteLineItem) => Promise<void>;
  onNotify: (message: string, isError?: boolean) => void;
}

const QUOTE_STAGES: {
  id: QuoteStatus;
  label: string;
  subtitle: string;
  icon: typeof PenLine;
  progressPercent: number;
}[] = [
  {
    id: 'Draft',
    label: 'Draft',
    subtitle: 'Edit items and prices',
    icon: PenLine,
    progressPercent: 34,
  },
  {
    id: 'Sent',
    label: 'Sent',
    subtitle: 'Sent to client for review',
    icon: Send,
    progressPercent: 67,
  },
  {
    id: 'Approved',
    label: 'Approved',
    subtitle: 'Final quote locked',
    icon: ShieldCheck,
    progressPercent: 100,
  },
];

export const QuoteBuilderView: React.FC<QuoteBuilderViewProps> = ({
  draft,
  categories,
  onAddCategory,
  builderTab,
  onChangeBuilderTab,
  savedQuotes,
  quotesLoading,
  onOpenQuote,
  onDuplicateQuote,
  onExportQuotePdf,
  onDeleteQuote,
  onChangeDraft,
  onSelectStatus,
  studio,
  hasUnsavedChanges,
  isSaving,
  isExportingPdf,
  onSaveQuote,
  onNewQuote,
  onDuplicateDraft,
  onReopenApproved,
  onExportPdf,
  onOpenCatalogPicker,
  onSaveItemToCatalog,
  onNotify,
}) => {
  const [mobilePane, setMobilePane] = React.useState<'editor' | 'preview'>('editor');
  const [isMobileClientOpen, setIsMobileClientOpen] = React.useState(false);
  const [addingCatItemId, setAddingCatItemId] = React.useState<string | null>(null);
  const [newItemCatText, setNewItemCatText] = React.useState('');
  const [uploadingItemId, setUploadingItemId] = React.useState<string | null>(null);
  const [savedItemId, setSavedItemId] = React.useState<string | null>(null);
  const [isDraggingBulk, setIsDraggingBulk] = React.useState(false);
  const [showExtractor, setShowExtractor] = React.useState(false);
  const [rawMessageText, setRawMessageText] = React.useState('');
  const [applyQuoteMetaFromMsg, setApplyQuoteMetaFromMsg] = React.useState(true);
  const [pendingStatusVerify, setPendingStatusVerify] = React.useState<QuoteStatus | null>(
    null
  );
  const [verifyConfirmed, setVerifyConfirmed] = React.useState(false);
  const bulkInputRef = React.useRef<HTMLInputElement>(null);
  const itemFileInputsRef = React.useRef<Record<string, HTMLInputElement | null>>({});
  const previewWrapRef = React.useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = React.useState(0.65);

  const isLocked = draft.persistedStatus === 'Approved';
  const totals = computeQuotationTotals(draft.items, draft.pricingConfig);
  const parsedMessage = React.useMemo(
    () => parseQuoteMessage(rawMessageText),
    [rawMessageText]
  );
  const activeStageIndex = Math.max(
    0,
    QUOTE_STAGES.findIndex((s) => s.id === draft.status)
  );

  React.useEffect(() => {
    setPendingStatusVerify(null);
    setVerifyConfirmed(false);
  }, [draft.id, draft.status]);

  React.useEffect(() => {
    if (!pendingStatusVerify) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        setPendingStatusVerify(null);
        setVerifyConfirmed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingStatusVerify, isSaving]);

  const handleStageButtonClick = (stageId: QuoteStatus) => {
    if (isSaving) return;
    if (isLocked) {
      if (stageId === 'Draft') {
        setPendingStatusVerify('Draft');
        setVerifyConfirmed(false);
      }
      return;
    }
    if (stageId === draft.status) {
      if (draft.id && hasUnsavedChanges) {
        void onSelectStatus(stageId);
      }
      return;
    }
    if (stageId === 'Draft') {
      void onSelectStatus('Draft');
      return;
    }
    setPendingStatusVerify(stageId);
    setVerifyConfirmed(false);
  };

  const handleConfirmStatusVerify = async () => {
    if (!pendingStatusVerify) return;
    const target = pendingStatusVerify;
    await onSelectStatus(target);
    setPendingStatusVerify(null);
    setVerifyConfirmed(false);
  };

  React.useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth - 24;
      const next = Math.min(0.86, Math.max(0.36, available / 794));
      setPreviewScale(next);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobilePane]);

  const updateItem = (itemId: string, patch: Partial<QuoteLineItem>) => {
    if (isLocked) return;
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    }));
  };

  const removeItem = (itemId: string) => {
    if (isLocked) return;
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== itemId),
    }));
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    if (isLocked) return;
    const target = index + direction;
    if (target < 0 || target >= draft.items.length) return;
    onChangeDraft((prev) => {
      const next = [...prev.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  };

  const addBlankCustomItem = () => {
    if (isLocked) return;
    if (draft.items.length >= MAX_QUOTE_ITEMS) {
      onNotify(`A single quotation supports up to ${MAX_QUOTE_ITEMS} line items.`, true);
      return;
    }
    const newItem: QuoteLineItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: 'Custom Item',
      sku: '',
      category: 'Pendant',
      specs: '',
      imageDataUrl: '',
      quantity: 1,
      unitPriceInr: 15000,
      discountPercent: 0,
    };
    onChangeDraft((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const handleUploadItemImage = async (itemId: string, file: File) => {
    if (isLocked) return;
    setUploadingItemId(itemId);
    try {
      const dataUrl = await compressImageFile(file);
      updateItem(itemId, { imageDataUrl: dataUrl });
      onNotify('Product image added to line item.');
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Failed to process product image.',
        true
      );
    } finally {
      setUploadingItemId(null);
    }
  };

  const handleBulkPhotoUpload = async (files: FileList | File[]) => {
    if (isLocked) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      onNotify('Please drop image files (JPG, PNG, or WebP).', true);
      return;
    }

    const availableSlots = MAX_QUOTE_ITEMS - draft.items.length;
    if (availableSlots <= 0) {
      onNotify(`Maximum of ${MAX_QUOTE_ITEMS} line items reached.`, true);
      return;
    }

    const filesToProcess = imageFiles.slice(0, availableSlots);
    const created: QuoteLineItem[] = [];

    for (let i = 0; i < filesToProcess.length; i++) {
      const file = filesToProcess[i];
      try {
        const dataUrl = await compressImageFile(file);
        const rawName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        const cleanName = (rawName || `Custom Item ${draft.items.length + i + 1}`).slice(
          0,
          FIELD_LIMITS.productName
        );
        created.push({
          id: `item_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
          name: cleanName,
          sku: '',
          category: 'Pendant',
          specs: '',
          imageDataUrl: dataUrl,
          quantity: 1,
          unitPriceInr: 0,
          discountPercent: 0,
        });
      } catch {
        // Skip invalid individual file
      }
    }

    if (created.length > 0) {
      onChangeDraft((prev) => ({
        ...prev,
        items: [...prev.items, ...created].slice(0, MAX_QUOTE_ITEMS),
      }));
      onNotify(
        `Added ${created.length} ${created.length === 1 ? 'fixture' : 'fixtures'} from uploaded photos.`
      );
    }
  };

  const hasDetectedMeta =
    parsedMessage.clientPhone !== undefined ||
    parsedMessage.clientEmail !== undefined ||
    parsedMessage.installationFeeInr !== undefined ||
    parsedMessage.globalDiscountPercent !== undefined ||
    parsedMessage.gstPercent !== undefined ||
    parsedMessage.gstMode !== undefined;

  const handleApplyExtractedMessage = () => {
    if (isLocked) return;
    const availableSlots = MAX_QUOTE_ITEMS - draft.items.length;
    const itemsToAdd = parsedMessage.items.slice(0, Math.max(0, availableSlots));

    if (itemsToAdd.length === 0 && !(applyQuoteMetaFromMsg && hasDetectedMeta)) {
      if (parsedMessage.items.length > 0 && availableSlots <= 0) {
        onNotify(`Maximum of ${MAX_QUOTE_ITEMS} line items reached.`, true);
      } else {
        onNotify('No numbers or line items could be extracted from the text.', true);
      }
      return;
    }

    onChangeDraft((prev) => {
      const nextPricing = { ...prev.pricingConfig };
      if (applyQuoteMetaFromMsg) {
        if (parsedMessage.installationFeeInr !== undefined) {
          nextPricing.installationFeeInr = parsedMessage.installationFeeInr;
        }
        if (parsedMessage.globalDiscountPercent !== undefined) {
          nextPricing.globalDiscountPercent = parsedMessage.globalDiscountPercent;
        }
        if (parsedMessage.gstMode !== undefined) {
          nextPricing.gstMode = parsedMessage.gstMode;
        }
        if (parsedMessage.gstPercent !== undefined) {
          nextPricing.gstPercent = parsedMessage.gstPercent;
        }
      }

      return {
        ...prev,
        clientPhone:
          applyQuoteMetaFromMsg && parsedMessage.clientPhone && !prev.clientPhone.trim()
            ? parsedMessage.clientPhone
            : prev.clientPhone,
        clientEmail:
          applyQuoteMetaFromMsg && parsedMessage.clientEmail && !prev.clientEmail.trim()
            ? parsedMessage.clientEmail
            : prev.clientEmail,
        items: [...prev.items, ...itemsToAdd].slice(0, MAX_QUOTE_ITEMS),
        pricingConfig: nextPricing,
      };
    });

    const skippedCount = parsedMessage.items.length - itemsToAdd.length;
    setRawMessageText('');
    setShowExtractor(false);

    if (itemsToAdd.length > 0) {
      onNotify(
        skippedCount > 0
          ? `Added ${itemsToAdd.length} items (${skippedCount} skipped at ${MAX_QUOTE_ITEMS}-item cap).`
          : `Extracted and added ${itemsToAdd.length} ${itemsToAdd.length === 1 ? 'item' : 'items'} to quote.`
      );
    } else {
      onNotify('Applied extracted pricing and contact details.');
    }
  };

  const fieldInputClass =
    'w-full rounded-lg bg-input border border-hairline-strong px-3 py-2 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent disabled:opacity-60';

  const itemInputClass =
    'rounded-lg bg-input border border-hairline-strong px-3 py-2 text-xs text-primary placeholder:text-muted focus:outline-none focus:border-accent disabled:opacity-65';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
      {/* Open Workspace Header */}
      <div className="pb-5 mb-6 border-b border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-primary tracking-[-0.02em] truncate">
            {builderTab === 'saved'
              ? 'Saved Quotes'
              : draft.quoteNumber || 'New Quote'}
          </h1>
          <p className="text-xs text-muted mt-1 truncate">
            {builderTab === 'saved'
              ? 'Saved across all your devices'
              : `${draft.status}${
                  hasUnsavedChanges
                    ? ' · Unsaved edits'
                    : draft.id
                      ? ' · Saved'
                      : ''
                }`}
          </p>
        </div>

        {/* Pinned Right-Side Controls */}
        <div className="shrink-0 lg:ml-auto flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div
            className="flex items-center gap-2"
            role="tablist"
            aria-label="Quote builder sections"
          >
            <Button
              variant={builderTab === 'editor' ? 'primary' : 'secondary'}
              size="sm"
              role="tab"
              aria-selected={builderTab === 'editor'}
              onClick={() => onChangeBuilderTab('editor')}
            >
              <PenLine className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Builder</span>
            </Button>
            <Button
              variant={builderTab === 'saved' ? 'primary' : 'secondary'}
              size="sm"
              role="tab"
              aria-selected={builderTab === 'saved'}
              onClick={() => onChangeBuilderTab('saved')}
              className={
                builderTab === 'saved'
                  ? ''
                  : 'border-accent/55 hover:border-accent text-primary'
              }
            >
              <FolderKanban
                className={`w-3.5 h-3.5 ${
                  builderTab === 'saved' ? 'text-accent-fg' : 'text-accent-ink'
                }`}
                strokeWidth={1.75}
              />
              <span>Saved Quotes</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono-tabular leading-none ${
                  builderTab === 'saved'
                    ? 'bg-white/20 text-accent-fg'
                    : 'bg-accent text-accent-fg'
                }`}
              >
                {savedQuotes.length}
              </span>
            </Button>
          </div>

          <span aria-hidden="true" className="h-5 w-px bg-hairline mx-0.5 hidden sm:inline-block" />

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="icon"
              onClick={onNewQuote}
              aria-label="New Quote"
              title="New Quote"
            >
              <FilePlus2 className="w-4 h-4 text-secondary" strokeWidth={1.5} />
            </Button>

            {builderTab === 'editor' && draft.id && (
              <Button
                variant="secondary"
                size="icon"
                onClick={onDuplicateDraft}
                aria-label="Duplicate Quote"
                title="Duplicate Quote"
              >
                <Copy className="w-4 h-4 text-secondary" strokeWidth={1.5} />
              </Button>
            )}

            {builderTab === 'editor' && !isLocked && (
              <Button
                variant="primary"
                size="icon"
                onClick={() => void onSaveQuote()}
                disabled={isSaving}
                aria-label={isSaving ? 'Saving to Cloud' : 'Save to Cloud'}
                title={isSaving ? 'Saving to Cloud' : 'Save to Cloud'}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                ) : (
                  <Save className="w-4 h-4" strokeWidth={1.5} />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Pane Switcher + Live Quote Strip */}
      {builderTab === 'editor' && (
        <div className="xl:hidden mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[200px] bg-card border border-hairline rounded-full p-1">
            <div className="relative grid grid-cols-2 gap-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-full bg-accent shadow-sm ease-fluid-pill will-change-transform"
                style={{
                  width: 'calc((100% - 4px) / 2)',
                  transform: `translate3d(${mobilePane === 'preview' ? 'calc(100% + 4px)' : '0'}, 0, 0)`,
                }}
              />
              <button
                type="button"
                onClick={() => setMobilePane('editor')}
                className={`relative z-10 h-9 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                  mobilePane === 'editor'
                    ? 'text-accent-fg'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <PenLine className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Editor</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`relative z-10 h-9 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                  mobilePane === 'preview'
                    ? 'text-accent-fg'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>PDF Sheet</span>
              </button>
            </div>
          </div>

          <div className="rounded-full bg-card border border-hairline px-3.5 py-2 flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-muted font-mono-tabular">
              {draft.items.length} {draft.items.length === 1 ? 'item' : 'items'}
            </span>
            <span aria-hidden="true" className="text-hairline-strong">·</span>
            <span className="font-mono-tabular text-xs font-medium text-accent-ink">
              {formatInr(totals.grandTotal)}
            </span>
          </div>
        </div>
      )}

      {builderTab === 'saved' ? (
        <SavedQuotesView
          embedded
          quotes={savedQuotes}
          isLoading={quotesLoading}
          onOpenQuote={onOpenQuote}
          onDuplicateQuote={onDuplicateQuote}
          onExportQuotePdf={onExportQuotePdf}
          onDeleteQuote={onDeleteQuote}
          onCreateNewQuote={onNewQuote}
        />
      ) : (
        <>

      {isLocked && (
        <div className="bg-card rounded-xl border border-accent/40 px-5 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-primary">
              This quote is Approved and locked
            </p>
            <p className="text-xs text-secondary mt-1">
              Reopen as Draft to make changes, or duplicate to start a new copy
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="md" onClick={onDuplicateDraft}>
              <span>Duplicate Copy</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => void onReopenApproved()}
            >
              <LockOpen className="w-4 h-4" strokeWidth={1.5} />
              <span>Reopen as Draft</span>
            </Button>
          </div>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Quotation Builder */}
        <div
          className={`xl:col-span-7 space-y-8 ${
            mobilePane === 'preview' ? 'hidden xl:block' : 'block'
          }`}
        >
          {/* 1. Quote Status Pipeline & Client Details */}
          <section>
            <div className="mb-6 rounded-2xl bg-card border border-hairline p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      draft.status === 'Approved'
                        ? 'bg-positive'
                        : draft.status === 'Sent'
                          ? 'bg-accent'
                          : 'bg-muted'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-primary">
                      Status · {draft.status}
                    </p>
                    <p className="text-[11px] text-muted truncate">
                      {QUOTE_STAGES[activeStageIndex]?.subtitle}
                    </p>
                  </div>
                </div>

                <div
                  className="rounded-full bg-input border border-hairline p-1 w-full sm:w-auto sm:min-w-[300px]"
                  role="group"
                  aria-label="Quote status selector"
                >
                  <div className="relative grid grid-cols-3 gap-1">
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 bottom-0 left-0 rounded-full ease-fluid-pill will-change-transform ${
                        draft.status === 'Approved' ? 'bg-positive' : 'bg-accent'
                      }`}
                      style={{
                        width: 'calc((100% - 8px) / 3)',
                        transform: `translate3d(calc(${activeStageIndex} * (100% + 4px)), 0, 0)`,
                      }}
                    />
                    {QUOTE_STAGES.map((stage) => {
                      const StageIcon = stage.icon;
                      const isCurrent = draft.status === stage.id;
                      const isPending = pendingStatusVerify === stage.id;
                      const canClick =
                        !isSaving && (!isLocked || stage.id === 'Draft');

                      return (
                        <button
                          key={stage.id}
                          type="button"
                          disabled={!canClick}
                          onClick={() => handleStageButtonClick(stage.id)}
                          title={
                            isLocked && stage.id === 'Draft'
                              ? 'Click to verify and reopen as Draft'
                              : `Set status to ${stage.label}`
                          }
                          className={`relative z-10 h-8 px-3 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-200 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isCurrent || isPending
                              ? 'text-accent-fg'
                              : 'text-secondary hover:text-primary'
                          }`}
                        >
                          <StageIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                          <span>{stage.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Slim Stage Progress Bar */}
              <div className="h-1 w-full rounded-full bg-raised overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    draft.status === 'Approved' ? 'bg-positive' : 'bg-accent'
                  }`}
                  style={{
                    width: `${QUOTE_STAGES[activeStageIndex]?.progressPercent ?? 34}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-card border border-hairline p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg sm:text-2xl font-medium text-primary">
                    Client & Quote Info
                  </h2>
                  <p className="sm:hidden text-xs text-muted truncate mt-0.5">
                    {draft.clientCompany || draft.clientName || 'Tap Edit to add client details'}
                    {draft.issueDate ? ` · ${draft.issueDate}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileClientOpen((prev) => !prev)}
                  aria-expanded={isMobileClientOpen}
                  className="sm:hidden h-8 px-3 rounded-full bg-raised border border-hairline text-xs font-medium text-primary inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>{isMobileClientOpen ? 'Hide' : 'Edit'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isMobileClientOpen ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.75}
                  />
                </button>
              </div>

            {pendingStatusVerify && (
              <div
                className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Confirm status change"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget && !isSaving) {
                    setPendingStatusVerify(null);
                    setVerifyConfirmed(false);
                  }
                }}
              >
                <div className="bg-card rounded-2xl border border-hairline-strong w-full max-w-lg overflow-hidden shadow-[var(--preview-shadow)]">
                  <div className="px-6 py-4 border-b border-hairline flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-medium text-primary">
                        {pendingStatusVerify === 'Approved'
                          ? 'Confirm & Approve Quote'
                          : pendingStatusVerify === 'Sent'
                            ? 'Mark Quote as Sent'
                            : 'Reopen Quote for Editing'}
                      </h3>
                      <p className="text-xs text-muted mt-1">
                        {pendingStatusVerify === 'Approved'
                          ? 'Approving locks the items and prices so they cannot be edited by mistake'
                          : pendingStatusVerify === 'Sent'
                            ? 'Check the client and quote summary before marking as Sent'
                            : 'Reopening changes the quote back to Draft so you can edit it'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setPendingStatusVerify(null);
                        setVerifyConfirmed(false);
                      }}
                      aria-label="Cancel confirmation"
                      className="w-8 h-8 rounded-full bg-card hover:bg-raised border border-hairline hover:border-hairline-strong flex items-center justify-center text-secondary hover:text-primary transition-colors duration-150 shrink-0"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="p-6 space-y-4">
                    {pendingStatusVerify !== 'Draft' && (
                      <>
                        <div className="grid grid-cols-2 gap-3 rounded-xl bg-input border border-hairline p-4">
                          <div>
                            <p className="text-[11px] text-muted">Quote Number</p>
                            <p className="font-mono-tabular text-xs font-medium text-primary mt-1 truncate">
                              {draft.quoteNumber.trim() || 'Missing'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted">Client</p>
                            <p className="text-xs font-medium text-primary mt-1 truncate">
                              {draft.clientCompany || draft.clientName || 'Not entered'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted">Items</p>
                            <p className="font-mono-tabular text-xs font-medium text-primary mt-1">
                              {draft.items.length} {draft.items.length === 1 ? 'item' : 'items'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted">Grand Total</p>
                            <p className="font-mono-tabular text-xs font-medium text-accent-ink mt-1">
                              {formatInr(totals.grandTotal)}
                            </p>
                          </div>
                        </div>

                        {(!draft.quoteNumber.trim() || draft.items.length === 0) && (
                          <p className="text-xs text-negative bg-negative-soft border border-negative-border rounded-lg px-3 py-2">
                            {!draft.quoteNumber.trim()
                              ? 'Enter a quote number before changing status'
                              : 'No products added yet'}
                          </p>
                        )}

                        <label className="flex items-start gap-2.5 text-xs text-primary cursor-pointer rounded-xl bg-raised/50 border border-hairline p-3">
                          <input
                            type="checkbox"
                            checked={verifyConfirmed}
                            onChange={(e) => setVerifyConfirmed(e.target.checked)}
                            className="accent-accent rounded mt-0.5 shrink-0"
                          />
                          <span>
                            {pendingStatusVerify === 'Approved'
                              ? 'I checked the client details, items, and total price'
                              : 'I checked that this quote is ready to send'}
                          </span>
                        </label>
                      </>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        variant="secondary"
                        size="md"
                        disabled={isSaving}
                        onClick={() => {
                          setPendingStatusVerify(null);
                          setVerifyConfirmed(false);
                        }}
                      >
                        <span>Cancel</span>
                      </Button>
                      <Button
                        variant="primary"
                        size="md"
                        disabled={
                          isSaving ||
                          (pendingStatusVerify !== 'Draft' &&
                            (!verifyConfirmed || !draft.quoteNumber.trim()))
                        }
                        onClick={() => void handleConfirmStatusVerify()}
                      >
                        <Check className="w-4 h-4" strokeWidth={1.5} />
                        <span>
                          {pendingStatusVerify === 'Approved'
                            ? 'Confirm & Approve'
                            : pendingStatusVerify === 'Sent'
                              ? 'Confirm Sent'
                              : 'Reopen as Draft'}
                        </span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className={`${isMobileClientOpen ? 'block' : 'hidden sm:block'} space-y-4 pt-1`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Quote Number
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.quoteNumber}
                  value={draft.quoteNumber}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, quoteNumber: e.target.value }))
                  }
                  className={`${fieldInputClass} font-mono-tabular`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Issue Date
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={draft.issueDate}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, issueDate: e.target.value }))
                  }
                  className={`${fieldInputClass} font-mono-tabular`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Valid Until
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={draft.validUntil}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, validUntil: e.target.value }))
                  }
                  className={`${fieldInputClass} font-mono-tabular`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Client Name
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.clientName}
                  value={draft.clientName}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, clientName: e.target.value }))
                  }
                  placeholder="Aarav Mehta"
                  className={fieldInputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Company or Project
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.clientCompany}
                  value={draft.clientCompany}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, clientCompany: e.target.value }))
                  }
                  placeholder="Home, Office, or Project Name"
                  className={fieldInputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Client Phone
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.phone}
                  value={draft.clientPhone}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, clientPhone: e.target.value }))
                  }
                  placeholder="+91 98200 00000"
                  className={fieldInputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Client Email
                </label>
                <input
                  type="email"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.email}
                  value={draft.clientEmail}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, clientEmail: e.target.value }))
                  }
                  placeholder="client@studio.in"
                  className={fieldInputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-secondary mb-2">
                  Site / Delivery Address
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.siteAddress}
                  value={draft.siteAddress}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, siteAddress: e.target.value }))
                  }
                  placeholder="Street, neighborhood, city, PIN"
                  className={fieldInputClass}
                />
              </div>
            </div>
            </div>
            </div>
          </section>

          {/* 2. Quote Items & Product Photos */}
          <section className="pt-6 border-t border-hairline">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-2xl font-medium text-primary">
                  Products & Photos
                </h2>
                <p className="text-xs text-muted mt-1">
                  <span className="font-mono-tabular">{draft.items.length}</span> of{' '}
                  <span className="font-mono-tabular">{MAX_QUOTE_ITEMS}</span> items · Click or drop photos onto an item
                </p>
              </div>
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                <Button
                  variant={showExtractor ? 'primary' : 'secondary'}
                  size="sm"
                  disabled={isLocked}
                  onClick={() => setShowExtractor((v) => !v)}
                  className="w-full sm:w-auto px-2 sm:px-3.5"
                >
                  <MessageSquareText className="w-4 h-4 text-secondary shrink-0" strokeWidth={1.5} />
                  <span className="truncate">
                    <span className="sm:hidden">Paste</span>
                    <span className="hidden sm:inline">Paste from Chat</span>
                  </span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLocked}
                  onClick={onOpenCatalogPicker}
                  className="w-full sm:w-auto px-2 sm:px-3.5"
                >
                  <BookOpen className="w-4 h-4 text-secondary shrink-0" strokeWidth={1.5} />
                  <span className="truncate">
                    <span className="sm:hidden">Catalog</span>
                    <span className="hidden sm:inline">From Catalog</span>
                  </span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={isLocked}
                  onClick={addBlankCustomItem}
                  className="w-full sm:w-auto px-2 sm:px-3.5"
                >
                  <Plus className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">
                    <span className="sm:hidden">Add</span>
                    <span className="hidden sm:inline">Add Custom Item</span>
                  </span>
                </Button>
              </div>
            </div>

            {/* Paste Message & Numbers */}
            {!isLocked && showExtractor && (
              <div className="mb-5 rounded-xl bg-card border border-accent/40 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-medium text-primary">
                      Paste Products & Prices
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      Paste a WhatsApp, SMS, or email list (e.g. &ldquo;4x Brass Hanging Light 18W 3000K @ 14,500&rdquo;)
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowExtractor(false)}
                    aria-label="Close message extractor"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </Button>
                </div>

                <textarea
                  rows={4}
                  value={rawMessageText}
                  onChange={(e) => setRawMessageText(e.target.value)}
                  placeholder={'4x Brass Pendant 18W 3000K @ 14,500\n2 Chandeliers ₹65,000 10% off\nInstallation 5000\n18% GST'}
                  className="w-full rounded-lg bg-input border border-hairline-strong px-3 py-3 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent resize-y"
                />

                {(parsedMessage.items.length > 0 || hasDetectedMeta) && (
                  <div className="rounded-lg bg-input border border-hairline p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-accent-ink">
                        Detected {parsedMessage.items.length}{' '}
                        {parsedMessage.items.length === 1 ? 'item' : 'items'}
                        {hasDetectedMeta ? ' + quote settings' : ''}
                      </span>
                      {hasDetectedMeta && (
                        <label className="inline-flex items-center gap-2 text-xs text-primary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={applyQuoteMetaFromMsg}
                            onChange={(e) => setApplyQuoteMetaFromMsg(e.target.checked)}
                            className="accent-accent rounded"
                          />
                          <span>Apply detected fees, GST & contact</span>
                        </label>
                      )}
                    </div>

                    {parsedMessage.items.length > 0 && (
                      <div className="divide-y divide-hairline max-h-40 overflow-y-auto">
                        {parsedMessage.items.map((item, idx) => (
                          <div
                            key={`${item.id}_${idx}`}
                            className="py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-mono-tabular font-medium text-accent-ink mr-2">
                                {item.quantity}×
                              </span>
                              <span className="font-medium text-primary">
                                {item.name}
                              </span>
                              {item.specs && (
                                <span className="text-muted ml-2">
                                  ({item.specs})
                                </span>
                              )}
                            </div>
                            <span className="font-mono-tabular font-medium text-primary shrink-0">
                              {formatInr(item.unitPriceInr)}
                              {item.discountPercent > 0 ? ` (-${item.discountPercent}%)` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {hasDetectedMeta && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted pt-2 border-t border-hairline">
                        {parsedMessage.installationFeeInr !== undefined && (
                          <span>
                            Install:{' '}
                            <strong className="font-mono-tabular font-medium text-primary">
                              {formatInr(parsedMessage.installationFeeInr)}
                            </strong>
                          </span>
                        )}
                        {parsedMessage.globalDiscountPercent !== undefined && (
                          <span>
                            Overall Disc:{' '}
                            <strong className="font-mono-tabular font-medium text-primary">
                              {parsedMessage.globalDiscountPercent}%
                            </strong>
                          </span>
                        )}
                        {(parsedMessage.gstMode !== undefined ||
                          parsedMessage.gstPercent !== undefined) && (
                          <span>
                            GST:{' '}
                            <strong className="font-mono-tabular font-medium text-primary">
                              {parsedMessage.gstMode === 'NONE'
                                ? 'No GST'
                                : `${parsedMessage.gstPercent ?? draft.pricingConfig.gstPercent}%${
                                    parsedMessage.gstMode ? ` (${parsedMessage.gstMode})` : ''
                                  }`}
                            </strong>
                          </span>
                        )}
                        {parsedMessage.clientPhone && (
                          <span>
                            Phone:{' '}
                            <strong className="font-mono-tabular font-medium text-primary">
                              {parsedMessage.clientPhone}
                            </strong>
                          </span>
                        )}
                        {parsedMessage.clientEmail && (
                          <span>
                            Email:{' '}
                            <strong className="font-medium text-primary">
                              {parsedMessage.clientEmail}
                            </strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {rawMessageText && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRawMessageText('')}
                    >
                      <span>Clear</span>
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={
                      parsedMessage.items.length === 0 &&
                      !(applyQuoteMetaFromMsg && hasDetectedMeta)
                    }
                    onClick={handleApplyExtractedMessage}
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                    <span>Add Extracted to Quote</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Quick Multi-Photo Dropzone */}
            {!isLocked && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingBulk(true);
                }}
                onDragLeave={() => setIsDraggingBulk(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingBulk(false);
                  if (e.dataTransfer.files?.length) {
                    void handleBulkPhotoUpload(e.dataTransfer.files);
                  }
                }}
                onClick={() => bulkInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    bulkInputRef.current?.click();
                  }
                }}
                className={`mb-5 cursor-pointer rounded-xl border border-dashed px-5 py-4 flex items-center justify-between gap-4 transition-colors duration-150 ${
                  isDraggingBulk
                    ? 'border-accent bg-accent/10'
                    : 'border-hairline-strong bg-card hover:border-accent/60'
                }`}
              >
                <input
                  ref={bulkInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleBulkPhotoUpload(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-raised border border-hairline flex items-center justify-center shrink-0 text-secondary">
                    <Upload className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-primary truncate">
                      Drop product photos to add items
                    </p>
                    <p className="text-xs text-muted mt-1 truncate">
                      Each photo becomes a quote item automatically
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-raised border border-hairline px-3 py-2 text-xs font-medium text-primary whitespace-nowrap shrink-0">
                  Browse Photos
                </span>
              </div>
            )}

            {/* Line Item Cards */}
            {draft.items.length === 0 ? (
              <div className="rounded-xl bg-card border border-hairline py-10 px-6 text-center">
                <ImagePlus className="w-6 h-6 text-muted mx-auto mb-2" strokeWidth={1.5} />
                <p className="text-sm font-medium text-primary">
                  No products added yet
                </p>
                <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
                  Drop photos above, pick from the catalog, or add a custom item
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {draft.items.map((item, idx) => {
                  const { net } = computeLineItemAmounts(item);
                  const isItemUploading = uploadingItemId === item.id;
                  const isJustSaved = savedItemId === item.id;

                  return (
                    <div
                      key={item.id}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) void handleUploadItemImage(item.id, file);
                      }}
                      className="rounded-2xl bg-card border border-hairline p-3.5 sm:p-4 space-y-3"
                    >
                      <input
                        ref={(el) => {
                          itemFileInputsRef.current[item.id] = el;
                        }}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadItemImage(item.id, file);
                          e.target.value = '';
                        }}
                      />
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3 sm:gap-4">
                        {/* Desktop Left Photo Column */}
                        <div className="hidden sm:flex flex-col items-center gap-2 shrink-0">
                          <FixtureThumb
                            imageDataUrl={item.imageDataUrl}
                            name={item.name}
                            category={item.category}
                            sizeClass="w-20 h-20"
                            roundedClass="rounded-xl"
                            uploadLabel={
                              isItemUploading ? '...' : item.imageDataUrl ? 'Replace' : 'Photo'
                            }
                            onUploadClick={
                              isLocked
                                ? undefined
                                : () => itemFileInputsRef.current[item.id]?.click()
                            }
                          />
                          {!isLocked && item.imageDataUrl && (
                            <button
                              type="button"
                              onClick={() => updateItem(item.id, { imageDataUrl: '' })}
                              className="text-xs text-muted hover:text-negative transition-colors duration-150"
                            >
                              Clear photo
                            </button>
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="flex-1 min-w-0 w-full space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="sm:hidden shrink-0">
                                <FixtureThumb
                                  imageDataUrl={item.imageDataUrl}
                                  name={item.name}
                                  category={item.category}
                                  sizeClass="w-12 h-12"
                                  roundedClass="rounded-xl"
                                  uploadLabel={isItemUploading ? '...' : 'Photo'}
                                  onUploadClick={
                                    isLocked
                                      ? undefined
                                      : () => itemFileInputsRef.current[item.id]?.click()
                                  }
                                />
                              </div>
                              <span className="font-mono-tabular text-xs font-medium text-accent-ink">
                                Item {String(idx + 1).padStart(2, '0')}
                              </span>
                            </div>
                            {!isLocked && (
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="secondary"
                                  size="xs"
                                  onClick={() => {
                                    void onSaveItemToCatalog(item).then(() => {
                                      setSavedItemId(item.id);
                                      setTimeout(() => setSavedItemId(null), 2000);
                                    });
                                  }}
                                  title="Save product and photo to Catalog"
                                  aria-label="Save to Catalog"
                                >
                                  {isJustSaved ? (
                                    <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.5} />
                                  ) : (
                                    <BookmarkPlus className="w-3.5 h-3.5 text-secondary" strokeWidth={1.5} />
                                  )}
                                  <span className="hidden sm:inline">
                                    {isJustSaved ? 'Saved' : 'Save to Catalog'}
                                  </span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => moveItem(idx, -1)}
                                  disabled={idx === 0}
                                  aria-label="Move item up"
                                >
                                  <ArrowUp className="w-4 h-4" strokeWidth={1.5} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => moveItem(idx, 1)}
                                  disabled={idx === draft.items.length - 1}
                                  aria-label="Move item down"
                                >
                                  <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeItem(item.id)}
                                  aria-label="Remove item"
                                  contentClassName="text-negative"
                                >
                                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                </Button>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              disabled={isLocked}
                              maxLength={FIELD_LIMITS.productName}
                              value={item.name}
                              onChange={(e) => updateItem(item.id, { name: e.target.value })}
                              placeholder="Product name"
                              className={`sm:col-span-6 ${itemInputClass} text-sm font-medium`}
                            />
                            <select
                              disabled={isLocked}
                              value={item.category}
                              onChange={(e) => {
                                if (e.target.value === '__add_new__') {
                                  setAddingCatItemId(item.id);
                                  setNewItemCatText('');
                                  return;
                                }
                                setAddingCatItemId((cur) => (cur === item.id ? null : cur));
                                updateItem(item.id, {
                                  category: e.target.value as FixtureCategory,
                                });
                              }}
                              className={`sm:col-span-3 ${itemInputClass}`}
                            >
                              {categories.map((cat) => (
                                <option key={cat} value={cat} className="bg-card text-primary">
                                  {cat}
                                </option>
                              ))}
                              <option value="__add_new__" className="bg-card text-accent-ink">
                                + New category...
                              </option>
                            </select>
                            <input
                              type="text"
                              disabled={isLocked}
                              maxLength={FIELD_LIMITS.sku}
                              value={item.sku}
                              onChange={(e) => updateItem(item.id, { sku: e.target.value })}
                              placeholder="Code"
                              className={`sm:col-span-3 ${itemInputClass} font-mono-tabular`}
                            />
                          </div>

                          {!isLocked && addingCatItemId === item.id && (
                            <div className="flex items-center gap-2 rounded-xl bg-raised/60 border border-hairline px-3 py-2">
                              <input
                                type="text"
                                maxLength={FIELD_LIMITS.category}
                                value={newItemCatText}
                                onChange={(e) => setNewItemCatText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const created = onAddCategory(newItemCatText);
                                    if (created) {
                                      updateItem(item.id, { category: created });
                                      setAddingCatItemId(null);
                                      setNewItemCatText('');
                                    }
                                  } else if (e.key === 'Escape') {
                                    setAddingCatItemId(null);
                                    setNewItemCatText('');
                                  }
                                }}
                                placeholder="New light category (e.g. Outdoor Light)"
                                className="flex-1 min-w-0 rounded-lg bg-input border border-hairline-strong px-2.5 py-1.5 text-xs text-primary placeholder:text-muted focus:outline-none focus:border-accent"
                              />
                              <Button
                                variant="primary"
                                size="xs"
                                onClick={() => {
                                  const created = onAddCategory(newItemCatText);
                                  if (created) {
                                    updateItem(item.id, { category: created });
                                    setAddingCatItemId(null);
                                    setNewItemCatText('');
                                  }
                                }}
                              >
                                <span>Add</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => {
                                  setAddingCatItemId(null);
                                  setNewItemCatText('');
                                }}
                              >
                                <span>Cancel</span>
                              </Button>
                            </div>
                          )}

                          <input
                            type="text"
                            disabled={isLocked}
                            maxLength={FIELD_LIMITS.itemSpecs}
                            value={item.specs}
                            onChange={(e) => updateItem(item.id, { specs: e.target.value })}
                            placeholder="Finish, size, wattage, light color (Brushed Brass · 18W · Warm)"
                            className={`w-full ${itemInputClass} text-secondary`}
                          />

                          {/* Automated Pricing Controls Row */}
                          <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end pt-1">
                            <div className="sm:col-span-3">
                              <label className="block text-xs text-muted mb-1">
                                Qty
                              </label>
                              <div className="flex items-center rounded-lg bg-input border border-hairline-strong px-1 py-1 gap-1">
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  disabled={isLocked || item.quantity <= 1}
                                  onClick={() =>
                                    updateItem(item.id, {
                                      quantity: Math.max(1, item.quantity - 1),
                                    })
                                  }
                                  aria-label="Decrease quantity"
                                  contentClassName="px-1.5"
                                >
                                  <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </Button>
                                <input
                                  type="number"
                                  disabled={isLocked}
                                  min={1}
                                  max={10000}
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      quantity: Math.round(
                                        clampNumber(Number(e.target.value) || 1, 1, 10000)
                                      ),
                                    })
                                  }
                                  className="w-full text-center text-xs font-mono-tabular font-medium text-primary bg-transparent focus:outline-none"
                                />
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  disabled={isLocked}
                                  onClick={() =>
                                    updateItem(item.id, {
                                      quantity: Math.min(10000, item.quantity + 1),
                                    })
                                  }
                                  aria-label="Increase quantity"
                                  contentClassName="px-1.5"
                                >
                                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </Button>
                              </div>
                            </div>

                            <div className="sm:col-span-4">
                              <label className="block text-xs text-muted mb-1">
                                Unit Rate (₹)
                              </label>
                              <input
                                type="number"
                                disabled={isLocked}
                                min={0}
                                step="0.01"
                                value={item.unitPriceInr}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    unitPriceInr: clampNumber(
                                      Number(e.target.value) || 0,
                                      0,
                                      100000000
                                    ),
                                  })
                                }
                                className="w-full rounded-lg bg-input border border-hairline-strong px-3 py-2 text-xs font-mono-tabular text-primary focus:outline-none focus:border-accent disabled:opacity-65"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-xs text-muted mb-1">
                                Disc %
                              </label>
                              <input
                                type="number"
                                disabled={isLocked}
                                min={0}
                                max={100}
                                step="0.5"
                                value={item.discountPercent}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    discountPercent: clampNumber(
                                      Number(e.target.value) || 0,
                                      0,
                                      100
                                    ),
                                  })
                                }
                                className="w-full rounded-lg bg-input border border-hairline-strong px-3 py-2 text-xs font-mono-tabular text-primary focus:outline-none focus:border-accent disabled:opacity-65"
                              />
                            </div>

                            <div className="sm:col-span-3 text-right">
                              <p className="text-xs text-muted">Line Total</p>
                              <p className="font-mono-tabular text-sm font-medium text-primary mt-1">
                                {formatInr(net)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Add Custom Item (+) Action */}
            {!isLocked && (
              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onClick={addBlankCustomItem}
                  aria-label="Add custom item at bottom"
                >
                  <Plus className="w-4 h-4 text-secondary" strokeWidth={1.5} />
                  <span>Add Custom Item</span>
                </Button>
              </div>
            )}
          </section>

          {/* 3. Automated Pricing, GST & Notes */}
          <section className="pt-6 border-t border-hairline space-y-5">
            <h2 className="font-display text-2xl font-medium text-primary">
              Totals & GST
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Extra Discount (%)
                </label>
                <input
                  type="number"
                  disabled={isLocked}
                  min={0}
                  max={100}
                  step="0.5"
                  value={draft.pricingConfig.globalDiscountPercent}
                  onChange={(e) =>
                    onChangeDraft((p) => ({
                      ...p,
                      pricingConfig: {
                        ...p.pricingConfig,
                        globalDiscountPercent: clampNumber(
                          Number(e.target.value) || 0,
                          0,
                          100
                        ),
                      },
                    }))
                  }
                  className={`${fieldInputClass} font-mono-tabular`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Installation Charge (₹)
                </label>
                <input
                  type="number"
                  disabled={isLocked}
                  min={0}
                  step="0.01"
                  value={draft.pricingConfig.installationFeeInr}
                  onChange={(e) =>
                    onChangeDraft((p) => ({
                      ...p,
                      pricingConfig: {
                        ...p.pricingConfig,
                        installationFeeInr: clampNumber(
                          Number(e.target.value) || 0,
                          0,
                          100000000
                        ),
                      },
                    }))
                  }
                  className={`${fieldInputClass} font-mono-tabular`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  GST Structure
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'CGST_SGST', label: 'CGST + SGST' },
                      { id: 'IGST', label: 'IGST' },
                      { id: 'NONE', label: 'No GST' },
                    ] as { id: GstMode; label: string }[]
                  ).map((mode) => (
                    <Button
                      key={mode.id}
                      variant={draft.pricingConfig.gstMode === mode.id ? 'primary' : 'secondary'}
                      size="md"
                      fullWidth
                      disabled={isLocked}
                      onClick={() =>
                        onChangeDraft((p) => ({
                          ...p,
                          pricingConfig: { ...p.pricingConfig, gstMode: mode.id },
                        }))
                      }
                      contentClassName="px-2"
                    >
                      <span>{mode.label}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  GST Slab (%)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {GST_RATE_PRESETS.map((rate) => {
                    const isSelected =
                      draft.pricingConfig.gstPercent === rate &&
                      draft.pricingConfig.gstMode !== 'NONE';
                    return (
                      <Button
                        key={rate}
                        variant={isSelected ? 'primary' : 'secondary'}
                        size="md"
                        fullWidth
                        disabled={isLocked || draft.pricingConfig.gstMode === 'NONE'}
                        onClick={() =>
                          onChangeDraft((p) => ({
                            ...p,
                            pricingConfig: { ...p.pricingConfig, gstPercent: rate },
                          }))
                        }
                        contentClassName="font-mono-tabular px-2"
                      >
                        <span>{rate}%</span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Notes & Terms
              </label>
              <textarea
                rows={3}
                disabled={isLocked}
                maxLength={FIELD_LIMITS.quoteNotes}
                value={draft.notes}
                onChange={(e) =>
                  onChangeDraft((p) => ({ ...p, notes: e.target.value }))
                }
                className={`${fieldInputClass} py-3 resize-none`}
              />
            </div>

            {/* Live Pricing Summary */}
            <div className="bg-card rounded-xl border border-hairline p-5 space-y-2 text-sm">
              <div className="flex justify-between text-secondary">
                <span>Gross Subtotal</span>
                <span className="font-mono-tabular text-primary">
                  {formatInr(totals.subtotal)}
                </span>
              </div>
              {(totals.itemDiscountTotal > 0 || totals.globalDiscountAmount > 0) && (
                <div className="flex justify-between text-positive">
                  <span>Total Discounts</span>
                  <span className="font-mono-tabular">
                    -{formatInr(totals.itemDiscountTotal + totals.globalDiscountAmount)}
                  </span>
                </div>
              )}
              {totals.installationFeeInr > 0 && (
                <div className="flex justify-between text-secondary">
                  <span>Installation Charge</span>
                  <span className="font-mono-tabular text-primary">
                    {formatInr(totals.installationFeeInr)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-secondary">
                <span>Taxable Value</span>
                <span className="font-mono-tabular text-primary">
                  {formatInr(totals.taxableValue)}
                </span>
              </div>
              {draft.pricingConfig.gstMode === 'CGST_SGST' && (
                <div className="flex justify-between text-secondary">
                  <span>
                    CGST ({draft.pricingConfig.gstPercent / 2}%) + SGST (
                    {draft.pricingConfig.gstPercent / 2}%)
                  </span>
                  <span className="font-mono-tabular text-primary">
                    {formatInr(totals.cgst + totals.sgst)}
                  </span>
                </div>
              )}
              {draft.pricingConfig.gstMode === 'IGST' && (
                <div className="flex justify-between text-secondary">
                  <span>IGST ({draft.pricingConfig.gstPercent}%)</span>
                  <span className="font-mono-tabular text-primary">
                    {formatInr(totals.igst)}
                  </span>
                </div>
              )}
              <div className="pt-3 mt-2 border-t border-hairline flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-sm font-medium text-primary">
                    Grand Total (INR)
                  </span>
                  <p className="text-xs text-muted mt-1">
                    {amountInIndianWords(totals.grandTotal)}
                  </p>
                </div>
                <span className="font-mono-tabular text-2xl font-medium text-accent-ink whitespace-nowrap">
                  {formatInr(totals.grandTotal)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Live White A4 Proposal Sheet */}
        <div
          ref={previewWrapRef}
          className={`xl:col-span-5 xl:sticky xl:top-6 ${
            mobilePane === 'editor' ? 'hidden xl:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-xl font-medium text-primary">
                PDF Preview
              </h2>
              <p className="text-xs text-muted">
                A4 sheet · Live preview
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={onExportPdf}
              disabled={isExportingPdf}
            >
              <Download className="w-4 h-4" strokeWidth={1.5} />
              <span>{isExportingPdf ? 'Exporting' : 'Export PDF'}</span>
            </Button>
          </div>

          <div className="overflow-y-auto max-h-[calc(100vh-170px)] flex justify-center pb-4">
            <div
              style={{
                width: `${Math.round(794 * previewScale)}px`,
              }}
              className="origin-top"
            >
              <div
                style={{
                  width: '794px',
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <ProposalPreviewSheet
                  studio={studio}
                  quoteNumber={draft.quoteNumber}
                  status={draft.status}
                  issueDate={draft.issueDate}
                  validUntil={draft.validUntil}
                  clientName={draft.clientName}
                  clientCompany={draft.clientCompany}
                  clientPhone={draft.clientPhone}
                  clientEmail={draft.clientEmail}
                  siteAddress={draft.siteAddress}
                  items={draft.items}
                  pricingConfig={draft.pricingConfig}
                  notes={draft.notes}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
