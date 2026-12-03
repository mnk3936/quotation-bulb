import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  BookOpen,
  Check,
  Copy,
  Download,
  Eye,
  FilePlus2,
  ImagePlus,
  LockOpen,
  Minus,
  PenLine,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  FIXTURE_CATEGORIES,
  GST_RATE_PRESETS,
  MAX_QUOTE_ITEMS,
  type FixtureCategory,
  type FixtureProduct,
  type GstMode,
  type PricingConfig,
  type QuoteLineItem,
  type QuoteStatus,
  type StudioProfile,
} from '../types/studio';
import { compressImageFile } from '../utils/imageCompression';
import {
  amountInIndianWords,
  clampNumber,
  computeLineItemAmounts,
  computeQuotationTotals,
  formatInr,
} from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';
import { ProposalPreviewSheet } from './ProposalPreviewSheet';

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
  onChangeDraft: (updater: (prev: ActiveQuoteDraft) => ActiveQuoteDraft) => void;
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

export const QuoteBuilderView: React.FC<QuoteBuilderViewProps> = ({
  draft,
  onChangeDraft,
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
  const [uploadingItemId, setUploadingItemId] = React.useState<string | null>(null);
  const [savedItemId, setSavedItemId] = React.useState<string | null>(null);
  const [isDraggingBulk, setIsDraggingBulk] = React.useState(false);
  const bulkInputRef = React.useRef<HTMLInputElement>(null);
  const itemFileInputsRef = React.useRef<Record<string, HTMLInputElement | null>>({});
  const previewWrapRef = React.useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = React.useState(0.65);

  const isLocked = draft.persistedStatus === 'Approved';
  const totals = computeQuotationTotals(draft.items, draft.pricingConfig);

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
      name: 'Custom Architectural Luminaire',
      sku: '',
      category: 'Pendant',
      specs: 'Brushed Brass · 2700K LED',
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
        const cleanName = (rawName || `Custom Fixture ${draft.items.length + i + 1}`).slice(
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

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
      {/* Curved Workspace Action Bar */}
      <div className="bg-white rounded-[28px] border border-[#1F1B16]/10 px-5 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1B16] whitespace-nowrap">
            {draft.quoteNumber || 'New Quotation'}
          </h1>
          <span className="text-xs text-[#6E6559] whitespace-nowrap">
            {draft.status}
            {hasUnsavedChanges ? ' · Unsaved edits' : draft.id ? ' · Synced to cloud' : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mobile Pane Switcher */}
          <div className="xl:hidden flex items-center bg-[#F3EFE6] rounded-full p-1">
            <button
              type="button"
              onClick={() => setMobilePane('editor')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mobilePane === 'editor'
                  ? 'bg-[#1F1B16] text-white'
                  : 'text-[#6E6559] hover:text-[#1F1B16]'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>Editor</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mobilePane === 'preview'
                  ? 'bg-[#1F1B16] text-white'
                  : 'text-[#6E6559] hover:text-[#1F1B16]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>PDF Sheet</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNewQuote}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] text-[#1F1B16] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Quote</span>
          </button>

          {draft.id && (
            <button
              type="button"
              onClick={onDuplicateDraft}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] text-[#1F1B16] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>
          )}

          {!isLocked && (
            <button
              type="button"
              onClick={() => void onSaveQuote()}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1B16] hover:bg-[#352F27] disabled:opacity-60 text-white px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save to Cloud'}</span>
            </button>
          )}
        </div>
      </div>

      {isLocked && (
        <div className="bg-[#EFE5D3] rounded-[26px] border border-[#9A6B2F]/30 px-6 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#1F1B16]">
              This quotation is Approved and locked
            </p>
            <p className="text-xs text-[#6E6559] mt-0.5">
              Reopen it as a Draft to adjust line items or pricing, or duplicate it for a new revision.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onDuplicateDraft}
              className="rounded-full bg-white hover:bg-[#FBF9F5] text-[#1F1B16] px-4 py-2 text-xs font-semibold border border-[#1F1B16]/10 transition-colors whitespace-nowrap"
            >
              Duplicate as Revision
            </button>
            <button
              type="button"
              onClick={() => void onReopenApproved()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#9A6B2F] hover:bg-[#825823] text-white px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>Reopen as Draft</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* Left: Curved Quotation Builder Form */}
        <div
          className={`xl:col-span-7 space-y-6 ${
            mobilePane === 'preview' ? 'hidden xl:block' : 'block'
          }`}
        >
          {/* 1. Quote & Client Details Card */}
          <section className="bg-white rounded-[30px] border border-[#1F1B16]/10 p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
                Client & Project Details
              </h2>
              <div className="flex items-center gap-1.5 bg-[#F3EFE6] rounded-full p-1">
                {(['Draft', 'Sent', 'Approved'] as QuoteStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, status: st }))
                    }
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                      draft.status === st
                        ? st === 'Approved'
                          ? 'bg-[#2F6F4E] text-white'
                          : st === 'Sent'
                            ? 'bg-[#9A6B2F] text-white'
                            : 'bg-[#1F1B16] text-white'
                        : 'text-[#6E6559] hover:text-[#1F1B16]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-4">
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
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
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  Issue Date
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={draft.issueDate}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, issueDate: e.target.value }))
                  }
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  Valid Until
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={draft.validUntil}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, validUntil: e.target.value }))
                  }
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  Client / Architect Name
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.clientName}
                  value={draft.clientName}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, clientName: e.target.value }))
                  }
                  placeholder="e.g., Aarav Mehta"
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  Residence / Project / Firm
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  maxLength={FIELD_LIMITS.clientCompany}
                  value={draft.clientCompany}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, clientCompany: e.target.value }))
                  }
                  placeholder="e.g., Villa Banyan, Bandra"
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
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
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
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
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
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
                  placeholder="Street, neighborhood, city, PIN code"
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
            </div>
          </section>

          {/* 2. Quoted Fixtures & Product Images */}
          <section className="bg-white rounded-[30px] border border-[#1F1B16]/10 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
                  Lighting Fixtures & Images
                </h2>
                <p className="text-xs text-[#6E6559] mt-0.5">
                  {draft.items.length} of {MAX_QUOTE_ITEMS} items · Click or drop photos onto any item
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={onOpenCatalogPicker}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] disabled:opacity-50 text-[#1F1B16] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#9A6B2F]" />
                  <span>From Catalog</span>
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={addBlankCustomItem}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Fixture</span>
                </button>
              </div>
            </div>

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
                className={`mb-5 cursor-pointer rounded-[24px] border-2 border-dashed px-5 py-4 flex items-center justify-between gap-4 transition-colors ${
                  isDraggingBulk
                    ? 'border-[#9A6B2F] bg-[#EFE5D3]/50'
                    : 'border-[#1F1B16]/14 bg-[#FBF9F5] hover:border-[#9A6B2F]/60'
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
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[#EFE5D3] flex items-center justify-center shrink-0 text-[#9A6B2F]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1F1B16] truncate">
                      Drop one or more product images here to create quote items
                    </p>
                    <p className="text-xs text-[#6E6559] mt-0.5 truncate">
                      Automatically creates curved line items with your uploaded product photos.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-white border border-[#1F1B16]/12 px-4 py-1.5 text-xs font-semibold text-[#1F1B16] whitespace-nowrap shrink-0">
                  Browse Photos
                </span>
              </div>
            )}

            {/* Line Item Cards */}
            {draft.items.length === 0 ? (
              <div className="rounded-[24px] bg-[#FBF9F5] border border-[#1F1B16]/8 py-10 px-6 text-center">
                <ImagePlus className="w-8 h-8 text-[#9A6B2F] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#1F1B16]">
                  No luminaires added yet
                </p>
                <p className="text-xs text-[#6E6559] mt-1 max-w-sm mx-auto">
                  Drop product photos above, pick from your studio catalog, or add a custom fixture.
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
                      className="rounded-[24px] bg-[#FBF9F5] border border-[#1F1B16]/10 p-4 space-y-3.5"
                    >
                      <div className="flex flex-col sm:flex-row items-start gap-4">
                        {/* Curved Product Image Slot */}
                        <div className="flex flex-col items-center gap-1.5 shrink-0">
                          <input
                            ref={(el) => {
                              itemFileInputsRef.current[item.id] = el;
                            }}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void handleUploadItemImage(item.id, file);
                              e.target.value = '';
                            }}
                          />
                          <FixtureThumb
                            imageDataUrl={item.imageDataUrl}
                            name={item.name}
                            category={item.category}
                            sizeClass="w-22 h-22"
                            roundedClass="rounded-[20px]"
                            uploadLabel={isItemUploading ? '...' : item.imageDataUrl ? 'Replace' : 'Photo'}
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
                              className="text-[11px] text-[#6E6559] hover:text-[#B33A3A] transition-colors"
                            >
                              Clear photo
                            </button>
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="flex-1 min-w-0 w-full space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#9A6B2F]">
                              Item {String(idx + 1).padStart(2, '0')}
                            </span>
                            {!isLocked && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onSaveItemToCatalog(item).then(() => {
                                      setSavedItemId(item.id);
                                      setTimeout(() => setSavedItemId(null), 2000);
                                    });
                                  }}
                                  title="Save this fixture & photo to your reusable Studio Catalog"
                                  className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-[#EFE5D3] border border-[#1F1B16]/10 px-2.5 py-1 text-[11px] font-medium text-[#1F1B16] transition-colors"
                                >
                                  {isJustSaved ? (
                                    <Check className="w-3 h-3 text-[#2F6F4E]" />
                                  ) : (
                                    <BookmarkPlus className="w-3 h-3 text-[#9A6B2F]" />
                                  )}
                                  <span>{isJustSaved ? 'Saved' : 'Save to Catalog'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveItem(idx, -1)}
                                  disabled={idx === 0}
                                  aria-label="Move item up"
                                  className="w-7 h-7 rounded-full bg-white hover:bg-[#F3EFE6] disabled:opacity-35 flex items-center justify-center text-[#6E6559] border border-[#1F1B16]/10"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveItem(idx, 1)}
                                  disabled={idx === draft.items.length - 1}
                                  aria-label="Move item down"
                                  className="w-7 h-7 rounded-full bg-white hover:bg-[#F3EFE6] disabled:opacity-35 flex items-center justify-center text-[#6E6559] border border-[#1F1B16]/10"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.id)}
                                  aria-label="Remove item"
                                  className="w-7 h-7 rounded-full bg-white hover:bg-[#B33A3A]/10 flex items-center justify-center text-[#B33A3A] border border-[#1F1B16]/10"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <input
                              type="text"
                              disabled={isLocked}
                              maxLength={FIELD_LIMITS.productName}
                              value={item.name}
                              onChange={(e) => updateItem(item.id, { name: e.target.value })}
                              placeholder="Fixture title"
                              className="sm:col-span-6 rounded-2xl bg-white border border-[#1F1B16]/12 px-3.5 py-2 text-sm font-medium text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-65"
                            />
                            <select
                              disabled={isLocked}
                              value={item.category}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  category: e.target.value as FixtureCategory,
                                })
                              }
                              className="sm:col-span-3 rounded-2xl bg-white border border-[#1F1B16]/12 px-3 py-2 text-xs text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-65"
                            >
                              {FIXTURE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              disabled={isLocked}
                              maxLength={FIELD_LIMITS.sku}
                              value={item.sku}
                              onChange={(e) => updateItem(item.id, { sku: e.target.value })}
                              placeholder="SKU"
                              className="sm:col-span-3 rounded-2xl bg-white border border-[#1F1B16]/12 px-3 py-2 text-xs font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-65"
                            />
                          </div>

                          <input
                            type="text"
                            disabled={isLocked}
                            maxLength={FIELD_LIMITS.itemSpecs}
                            value={item.specs}
                            onChange={(e) => updateItem(item.id, { specs: e.target.value })}
                            placeholder="Finish, dimensions, wattage, color temperature (e.g., Brushed Brass · 18W · 2700K)"
                            className="w-full rounded-2xl bg-white border border-[#1F1B16]/12 px-3.5 py-2 text-xs text-[#6E6559] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-65"
                          />

                          {/* Automated Pricing Controls Row */}
                          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end pt-1">
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] text-[#6E6559] mb-1">
                                Qty
                              </label>
                              <div className="flex items-center rounded-full bg-white border border-[#1F1B16]/12 px-1.5 py-1">
                                <button
                                  type="button"
                                  disabled={isLocked || item.quantity <= 1}
                                  onClick={() =>
                                    updateItem(item.id, {
                                      quantity: Math.max(1, item.quantity - 1),
                                    })
                                  }
                                  aria-label="Decrease quantity"
                                  className="w-6 h-6 rounded-full hover:bg-[#F3EFE6] flex items-center justify-center text-[#1F1B16] disabled:opacity-35"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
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
                                  className="w-full text-center text-xs font-mono-tabular font-semibold text-[#1F1B16] bg-transparent focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() =>
                                    updateItem(item.id, {
                                      quantity: Math.min(10000, item.quantity + 1),
                                    })
                                  }
                                  aria-label="Increase quantity"
                                  className="w-6 h-6 rounded-full hover:bg-[#F3EFE6] flex items-center justify-center text-[#1F1B16] disabled:opacity-35"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="sm:col-span-4">
                              <label className="block text-[11px] text-[#6E6559] mb-1">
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
                                className="w-full rounded-2xl bg-white border border-[#1F1B16]/12 px-3 py-1.5 text-xs font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-65"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[11px] text-[#6E6559] mb-1">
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
                                className="w-full rounded-2xl bg-white border border-[#1F1B16]/12 px-3 py-1.5 text-xs font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-65"
                              />
                            </div>

                            <div className="sm:col-span-3 text-right">
                              <p className="text-[11px] text-[#6E6559]">Line Total</p>
                              <p className="font-mono-tabular text-sm font-semibold text-[#1F1B16] mt-0.5">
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
          </section>

          {/* 3. Automated Pricing, GST & Notes */}
          <section className="bg-white rounded-[30px] border border-[#1F1B16]/10 p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
              Automated INR & GST Calculation
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  Additional Studio Discount (%)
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
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  Installation & Commissioning Fee (₹)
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
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  GST Structure
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-[#F3EFE6] rounded-full p-1">
                  {(
                    [
                      { id: 'CGST_SGST', label: 'CGST + SGST' },
                      { id: 'IGST', label: 'IGST' },
                      { id: 'NONE', label: 'No GST' },
                    ] as { id: GstMode; label: string }[]
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        onChangeDraft((p) => ({
                          ...p,
                          pricingConfig: { ...p.pricingConfig, gstMode: mode.id },
                        }))
                      }
                      className={`py-2 px-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                        draft.pricingConfig.gstMode === mode.id
                          ? 'bg-[#1F1B16] text-white'
                          : 'text-[#6E6559] hover:text-[#1F1B16]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                  GST Slab (%)
                </label>
                <div className="flex items-center gap-1.5">
                  {GST_RATE_PRESETS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      disabled={isLocked || draft.pricingConfig.gstMode === 'NONE'}
                      onClick={() =>
                        onChangeDraft((p) => ({
                          ...p,
                          pricingConfig: { ...p.pricingConfig, gstPercent: rate },
                        }))
                      }
                      className={`flex-1 py-2 rounded-full text-xs font-mono-tabular font-semibold transition-colors disabled:opacity-40 ${
                        draft.pricingConfig.gstPercent === rate &&
                        draft.pricingConfig.gstMode !== 'NONE'
                          ? 'bg-[#9A6B2F] text-white'
                          : 'bg-[#F3EFE6] text-[#1F1B16] hover:bg-[#EFE5D3]'
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                Proposal Notes & Terms
              </label>
              <textarea
                rows={3}
                disabled={isLocked}
                maxLength={FIELD_LIMITS.quoteNotes}
                value={draft.notes}
                onChange={(e) =>
                  onChangeDraft((p) => ({ ...p, notes: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-3 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] disabled:opacity-60 resize-none"
              />
            </div>

            {/* Live Pricing Summary Strip */}
            <div className="bg-[#F3EFE6] rounded-[26px] p-5 space-y-2 text-sm">
              <div className="flex justify-between text-[#6E6559]">
                <span>Gross Subtotal</span>
                <span className="font-mono-tabular text-[#1F1B16]">
                  {formatInr(totals.subtotal)}
                </span>
              </div>
              {(totals.itemDiscountTotal > 0 || totals.globalDiscountAmount > 0) && (
                <div className="flex justify-between text-[#2F6F4E]">
                  <span>Total Discounts</span>
                  <span className="font-mono-tabular">
                    -{formatInr(totals.itemDiscountTotal + totals.globalDiscountAmount)}
                  </span>
                </div>
              )}
              {totals.installationFeeInr > 0 && (
                <div className="flex justify-between text-[#6E6559]">
                  <span>Installation & Commissioning</span>
                  <span className="font-mono-tabular text-[#1F1B16]">
                    {formatInr(totals.installationFeeInr)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#6E6559]">
                <span>Taxable Value</span>
                <span className="font-mono-tabular text-[#1F1B16]">
                  {formatInr(totals.taxableValue)}
                </span>
              </div>
              {draft.pricingConfig.gstMode === 'CGST_SGST' && (
                <div className="flex justify-between text-[#6E6559]">
                  <span>
                    CGST ({draft.pricingConfig.gstPercent / 2}%) + SGST (
                    {draft.pricingConfig.gstPercent / 2}%)
                  </span>
                  <span className="font-mono-tabular text-[#1F1B16]">
                    {formatInr(totals.cgst + totals.sgst)}
                  </span>
                </div>
              )}
              {draft.pricingConfig.gstMode === 'IGST' && (
                <div className="flex justify-between text-[#6E6559]">
                  <span>IGST ({draft.pricingConfig.gstPercent}%)</span>
                  <span className="font-mono-tabular text-[#1F1B16]">
                    {formatInr(totals.igst)}
                  </span>
                </div>
              )}
              <div className="pt-3 mt-1 border-t border-[#1F1B16]/12 flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-sm font-semibold text-[#1F1B16]">
                    Grand Total (INR)
                  </span>
                  <p className="text-xs text-[#6E6559] mt-0.5">
                    {amountInIndianWords(totals.grandTotal)}
                  </p>
                </div>
                <span className="font-mono-tabular text-2xl font-semibold text-[#9A6B2F] whitespace-nowrap">
                  {formatInr(totals.grandTotal)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Live Curved A4 Proposal Sheet Preview */}
        <div
          ref={previewWrapRef}
          className={`xl:col-span-5 xl:sticky xl:top-24 ${
            mobilePane === 'editor' ? 'hidden xl:block' : 'block'
          }`}
        >
          <div className="bg-[#F3EFE6] rounded-[32px] border border-[#1F1B16]/10 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-4 px-1">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1B16]">
                  Client PDF Preview
                </h2>
                <p className="text-xs text-[#6E6559]">
                  Curved A4 layout · Updates live as you type
                </p>
              </div>
              <button
                type="button"
                onClick={onExportPdf}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExportingPdf ? 'Exporting...' : 'Export PDF'}</span>
              </button>
            </div>

            <div className="overflow-y-auto max-h-[calc(100vh-195px)] rounded-[24px] flex justify-center pb-2">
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
      </div>
    </div>
  );
};
