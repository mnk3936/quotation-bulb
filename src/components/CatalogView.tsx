import React from 'react';
import { ImagePlus, Plus, Search, Trash2, Upload } from 'lucide-react';
import {
  FIELD_LIMITS,
  FIXTURE_CATEGORIES,
  type FixtureCategory,
  type FixtureProduct,
} from '../types/studio';
import { compressImageFile } from '../utils/imageCompression';
import { formatInr } from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';

interface CatalogViewProps {
  userProducts: FixtureProduct[];
  templateProducts: FixtureProduct[];
  onSaveProduct: (
    productId: string | null,
    payload: Omit<FixtureProduct, 'id' | 'uid' | 'createdAt' | 'updatedAt' | 'isTemplate'>
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onAddToQuote: (product: FixtureProduct) => void;
  onNotify: (message: string, isError?: boolean) => void;
}

interface ProductFormState {
  editingId: string | null;
  name: string;
  sku: string;
  category: FixtureCategory;
  finish: string;
  dimensions: string;
  wattage: string;
  kelvin: string;
  unitPriceInr: string;
  imageDataUrl: string;
  notes: string;
}

const EMPTY_FORM: ProductFormState = {
  editingId: null,
  name: '',
  sku: '',
  category: 'Pendant',
  finish: '',
  dimensions: '',
  wattage: '',
  kelvin: '',
  unitPriceInr: '',
  imageDataUrl: '',
  notes: '',
};

export const CatalogView: React.FC<CatalogViewProps> = ({
  userProducts,
  templateProducts,
  onSaveProduct,
  onDeleteProduct,
  onAddToQuote,
  onNotify,
}) => {
  const [form, setForm] = React.useState<ProductFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isCompressing, setIsCompressing] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<'All' | FixtureCategory>('All');
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleImageFile = async (file: File) => {
    setIsCompressing(true);
    try {
      const dataUrl = await compressImageFile(file);
      setForm((prev) => ({ ...prev, imageDataUrl: dataUrl }));
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Could not process that image.',
        true
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onNotify('Please enter a fixture name before saving.', true);
      return;
    }

    setIsSaving(true);
    try {
      await onSaveProduct(form.editingId, {
        name: form.name.trim(),
        sku: form.sku.trim(),
        category: form.category,
        finish: form.finish.trim(),
        dimensions: form.dimensions.trim(),
        wattage: form.wattage.trim(),
        kelvin: form.kelvin.trim(),
        unitPriceInr: Number(form.unitPriceInr) || 0,
        imageDataUrl: form.imageDataUrl,
        notes: form.notes.trim(),
      });
      onNotify(form.editingId ? 'Fixture updated in your studio catalog.' : 'Fixture added to your studio catalog.');
      setForm(EMPTY_FORM);
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Failed to save fixture.',
        true
      );
    } finally {
      setIsSaving(false);
    }
  };

  const loadForEdit = (item: FixtureProduct, asNew = false) => {
    setForm({
      editingId: asNew ? null : item.id,
      name: item.name,
      sku: item.sku,
      category: item.category,
      finish: item.finish,
      dimensions: item.dimensions,
      wattage: item.wattage,
      kelvin: item.kelvin,
      unitPriceInr: String(item.unitPriceInr),
      imageDataUrl: item.imageDataUrl,
      notes: item.notes,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const q = search.trim().toLowerCase();
  const filterItem = (item: FixtureProduct) => {
    const matchCat = categoryFilter === 'All' || item.category === categoryFilter;
    const matchQ =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.finish.toLowerCase().includes(q);
    return matchCat && matchQ;
  };

  const filteredSaved = userProducts.filter(filterItem);
  const filteredTemplates = templateProducts.filter(filterItem);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Curved Product Upload & Editor Card */}
      <section className="lg:col-span-5 bg-white rounded-[32px] border border-[#1F1B16]/10 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1F1B16]">
              {form.editingId ? 'Edit Fixture' : 'Upload Lighting Fixture'}
            </h1>
            <p className="text-xs text-[#6E6559] mt-1">
              Add your own product photos and INR rates to reuse across client proposals.
            </p>
          </div>
          {form.editingId && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_FORM)}
              className="rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] px-4 py-2 text-xs font-medium text-[#1F1B16] transition-colors whitespace-nowrap"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* Drag-and-Drop Curved Image Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleImageFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer rounded-[26px] border-2 border-dashed p-5 transition-colors flex items-center gap-4 ${
              isDragging
                ? 'border-[#9A6B2F] bg-[#EFE5D3]/50'
                : 'border-[#1F1B16]/15 bg-[#FBF9F5] hover:border-[#9A6B2F]/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageFile(file);
                e.target.value = '';
              }}
            />

            <FixtureThumb
              imageDataUrl={form.imageDataUrl}
              name={form.name || 'Fixture photo'}
              category={form.category}
              sizeClass="w-24 h-24"
              roundedClass="rounded-[20px]"
            />

            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F1B16]">
                <Upload className="w-4 h-4 text-[#9A6B2F]" />
                <span>
                  {isCompressing
                    ? 'Optimizing product photo...'
                    : form.imageDataUrl
                      ? 'Replace product photograph'
                      : 'Drop product photo or browse'}
                </span>
              </div>
              <p className="text-xs text-[#6E6559] mt-1 leading-relaxed">
                Supports JPG, PNG, and WebP. Automatically sized for crisp PDF proposals and cloud sync.
              </p>
              {form.imageDataUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((prev) => ({ ...prev, imageDataUrl: '' }));
                  }}
                  className="mt-2 text-xs font-medium text-[#B33A3A] hover:underline"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Fixture Name
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.productName}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g., Aurelia Spun Brass Pendant"
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as FixtureCategory }))
                }
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              >
                {FIXTURE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                SKU / Code
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.sku}
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                placeholder="LUM-PND-101"
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                Unit Price (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.unitPriceInr}
                onChange={(e) => setForm((p) => ({ ...p, unitPriceInr: e.target.value }))}
                placeholder="24500"
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                Finish / Material
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.finish}
                value={form.finish}
                onChange={(e) => setForm((p) => ({ ...p, finish: e.target.value }))}
                placeholder="Brushed Brass"
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                Dimensions
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.dimensions}
                value={form.dimensions}
                onChange={(e) => setForm((p) => ({ ...p, dimensions: e.target.value }))}
                placeholder="Dia 450mm"
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-3.5 py-2.5 text-xs text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                Wattage
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.wattage}
                value={form.wattage}
                onChange={(e) => setForm((p) => ({ ...p, wattage: e.target.value }))}
                placeholder="18W LED"
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-3.5 py-2.5 text-xs text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
                CCT / CRI
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.kelvin}
                value={form.kelvin}
                onChange={(e) => setForm((p) => ({ ...p, kelvin: e.target.value }))}
                placeholder="2700K · 95+"
                className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-3.5 py-2.5 text-xs text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Specification Notes
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.productNotes}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Driver specs, canopy finish, suspension drop..."
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving || isCompressing}
            className="w-full rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-60 text-white py-3 text-sm font-semibold transition-colors"
          >
            {isSaving
              ? 'Saving to Cloud Library...'
              : form.editingId
                ? 'Update Fixture in Library'
                : 'Save Fixture to Library'}
          </button>
        </form>
      </section>

      {/* Right: Saved Library & Starter Templates */}
      <section className="lg:col-span-7 space-y-6">
        <div className="bg-white rounded-[28px] border border-[#1F1B16]/10 p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#6E6559] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter your lighting catalog..."
              className="w-full rounded-full bg-[#FBF9F5] border border-[#1F1B16]/10 pl-10 pr-4 py-2 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryFilter('All')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                categoryFilter === 'All'
                  ? 'bg-[#1F1B16] text-white'
                  : 'bg-[#F3EFE6] text-[#6E6559] hover:text-[#1F1B16]'
              }`}
            >
              All
            </button>
            {FIXTURE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#1F1B16] text-white'
                    : 'bg-[#F3EFE6] text-[#6E6559] hover:text-[#1F1B16]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* User's Saved Cloud Fixtures */}
        <div>
          <div className="flex items-baseline justify-between mb-3 px-1">
            <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
              Your Studio Catalog
            </h2>
            <span className="text-xs text-[#6E6559] font-mono-tabular">
              {filteredSaved.length} {filteredSaved.length === 1 ? 'fixture' : 'fixtures'}
            </span>
          </div>

          {filteredSaved.length === 0 ? (
            <div className="bg-white rounded-[28px] border border-[#1F1B16]/10 p-8 text-center">
              <ImagePlus className="w-8 h-8 text-[#9A6B2F] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#1F1B16]">
                No custom fixtures saved yet
              </p>
              <p className="text-xs text-[#6E6559] mt-1 max-w-md mx-auto">
                Upload your first product photograph on the left, or click “Customize & Upload Photo” on any starter spec below.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredSaved.map((item) => (
                <article
                  key={item.id}
                  className="bg-white rounded-[26px] border border-[#1F1B16]/10 p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <FixtureThumb
                      imageDataUrl={item.imageDataUrl}
                      name={item.name}
                      category={item.category}
                      sizeClass="w-22 h-22"
                      roundedClass="rounded-[18px]"
                      onUploadClick={() => loadForEdit(item, false)}
                      uploadLabel="Edit"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-[#6E6559] truncate">
                        {item.category}
                        {item.sku ? ` · ${item.sku}` : ''}
                      </p>
                      <h3 className="text-sm font-semibold text-[#1F1B16] truncate mt-0.5">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#6E6559] line-clamp-2 mt-1">
                        {[item.finish, item.dimensions, item.wattage, item.kelvin]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <p className="font-mono-tabular text-sm font-semibold text-[#9A6B2F] mt-2">
                        {formatInr(item.unitPriceInr)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1F1B16]/8">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadForEdit(item, false)}
                        className="rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] px-3.5 py-1.5 text-xs font-medium text-[#1F1B16] transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteProduct(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="rounded-full bg-[#FBF9F5] hover:bg-[#B33A3A]/10 px-2.5 py-1.5 text-xs text-[#B33A3A] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToQuote(item)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1B16] hover:bg-[#9A6B2F] text-white px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Quote</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Starter Architectural Spec Templates */}
        <div>
          <div className="flex items-baseline justify-between mb-3 px-1">
            <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
              Starter Specification Templates
            </h2>
            <span className="text-xs text-[#6E6559]">
              Attach your own photos anytime
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredTemplates.map((item) => (
              <article
                key={item.id}
                className="bg-[#F3EFE6]/70 rounded-[26px] border border-[#1F1B16]/10 p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <FixtureThumb
                    imageDataUrl={item.imageDataUrl}
                    name={item.name}
                    category={item.category}
                    sizeClass="w-20 h-20"
                    roundedClass="rounded-[18px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-[#6E6559] truncate">
                      {item.category} · {item.sku}
                    </p>
                    <h3 className="text-sm font-semibold text-[#1F1B16] truncate mt-0.5">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#6E6559] line-clamp-2 mt-1">
                      {[item.finish, item.wattage, item.kelvin].filter(Boolean).join(' · ')}
                    </p>
                    <p className="font-mono-tabular text-sm font-semibold text-[#1F1B16] mt-2">
                      {formatInr(item.unitPriceInr)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1F1B16]/8">
                  <button
                    type="button"
                    onClick={() => loadForEdit(item, true)}
                    className="rounded-full bg-white hover:bg-[#EFE5D3] px-3.5 py-1.5 text-xs font-medium text-[#1F1B16] border border-[#1F1B16]/10 transition-colors whitespace-nowrap"
                  >
                    Customize & Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToQuote(item)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#9A6B2F] hover:bg-[#825823] text-white px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add to Quote</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
