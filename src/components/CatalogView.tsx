import React from 'react';
import {
  Check,
  CheckSquare,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  type FixtureCategory,
  type FixtureProduct,
} from '../types/studio';
import { compressImageFile } from '../utils/imageCompression';
import { formatInr } from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';
import { Button } from './Button';

interface CatalogViewProps {
  userProducts: FixtureProduct[];
  categories: FixtureCategory[];
  onAddCategory: (rawName: string) => string | null;
  onSaveProduct: (
    productId: string | null,
    payload: Omit<FixtureProduct, 'id' | 'uid' | 'createdAt' | 'updatedAt' | 'isTemplate'>
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onAddToQuote: (product: FixtureProduct) => void;
  onAddMultipleToQuote: (products: FixtureProduct[]) => void;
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
  categories,
  onAddCategory,
  onSaveProduct,
  onDeleteProduct,
  onAddToQuote,
  onAddMultipleToQuote,
  onNotify,
}) => {
  const [form, setForm] = React.useState<ProductFormState>(EMPTY_FORM);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isCompressing, setIsCompressing] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<'All' | FixtureCategory>('All');
  const [isAddingFilterCategory, setIsAddingFilterCategory] = React.useState(false);
  const [filterCategoryInput, setFilterCategoryInput] = React.useState('');
  const [isAddingModalCategory, setIsAddingModalCategory] = React.useState(false);
  const [modalCategoryInput, setModalCategoryInput] = React.useState('');
  const [isMultiSelect, setIsMultiSelect] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const closeModal = React.useCallback(() => {
    if (isSaving) return;
    setIsFormOpen(false);
    setIsAddingModalCategory(false);
    setModalCategoryInput('');
    setForm(EMPTY_FORM);
  }, [isSaving]);

  const handleCreateFilterCategory = () => {
    const added = onAddCategory(filterCategoryInput);
    if (!added) return;
    setCategoryFilter(added);
    setFilterCategoryInput('');
    setIsAddingFilterCategory(false);
  };

  const handleCreateModalCategory = () => {
    const added = onAddCategory(modalCategoryInput);
    if (!added) return;
    setForm((p) => ({ ...p, category: added }));
    setModalCategoryInput('');
    setIsAddingModalCategory(false);
  };

  React.useEffect(() => {
    if (!isFormOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormOpen, closeModal]);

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
      onNotify('Please enter a product name before saving.', true);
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
      onNotify(
        form.editingId
          ? 'Product updated in your catalog.'
          : 'Product added to your catalog.'
      );
      setForm(EMPTY_FORM);
      setIsFormOpen(false);
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Failed to save product.',
        true
      );
    } finally {
      setIsSaving(false);
    }
  };

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setIsFormOpen(true);
  };

  const openEditModal = (item: FixtureProduct) => {
    setForm({
      editingId: item.id,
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
    setIsFormOpen(true);
  };

  const q = search.trim().toLowerCase();
  const filteredSaved = userProducts.filter((item) => {
    const matchCat = categoryFilter === 'All' || item.category === categoryFilter;
    const matchQ =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.finish.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleMultiSelect = () => {
    setIsMultiSelect((prev) => {
      if (prev) setSelectedIds([]);
      return !prev;
    });
  };

  const selectAllVisible = () => {
    const visibleIds = filteredSaved.map((item) => item.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const handleAddSelectedToQuote = () => {
    const byId = new Map(userProducts.map((item) => [item.id, item]));
    const selectedProducts = selectedIds
      .map((id) => byId.get(id))
      .filter((item): item is FixtureProduct => Boolean(item));
    if (selectedProducts.length === 0) return;
    onAddMultipleToQuote(selectedProducts);
    setSelectedIds([]);
    setIsMultiSelect(false);
  };

  const inputClass =
    'w-full rounded-lg bg-input border border-hairline-strong px-3 py-2 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent';
  const compactInputClass =
    'w-full rounded-lg bg-input border border-hairline-strong px-3 py-2 text-xs text-primary placeholder:text-muted focus:outline-none focus:border-accent';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="pb-5 border-b border-hairline flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-3xl font-medium text-primary tracking-[-0.02em]">
              Product Catalog
            </h1>
            <span className="text-xs text-muted font-mono-tabular">
              {filteredSaved.length} {filteredSaved.length === 1 ? 'product' : 'products'}
            </span>
          </div>
          <p className="text-xs text-muted mt-1">
            Add product photos, details, and prices to use in quotes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isMultiSelect ? 'primary' : 'secondary'}
            size="md"
            onClick={toggleMultiSelect}
          >
            <CheckSquare className="w-4 h-4" strokeWidth={1.5} />
            <span>{isMultiSelect ? 'Done Selecting' : 'Select Multiple'}</span>
          </Button>
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>Add Product</span>
          </Button>
        </div>
      </div>

      {/* Search & Inline Category Tabs */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products"
            className="w-full rounded-lg bg-input border border-hairline-strong pl-9 pr-4 py-2 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center gap-5 overflow-x-auto border-b border-hairline">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`pb-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors duration-150 ${
              categoryFilter === 'All'
                ? 'border-accent text-primary'
                : 'border-transparent text-secondary hover:text-primary'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`pb-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors duration-150 ${
                categoryFilter === cat
                  ? 'border-accent text-primary'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsAddingFilterCategory((v) => !v)}
            className="pb-2 text-xs font-medium whitespace-nowrap border-b-2 border-transparent text-accent-ink hover:text-primary inline-flex items-center gap-1 transition-colors duration-150"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>New Category</span>
          </button>
        </div>

        {isAddingFilterCategory && (
          <div className="max-w-md rounded-xl bg-card border border-hairline-strong p-3 flex items-center gap-2">
            <input
              type="text"
              maxLength={FIELD_LIMITS.category}
              value={filterCategoryInput}
              onChange={(e) => setFilterCategoryInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateFilterCategory();
                } else if (e.key === 'Escape') {
                  setIsAddingFilterCategory(false);
                  setFilterCategoryInput('');
                }
              }}
              placeholder="New light category (e.g. Outdoor Light)"
              className="flex-1 min-w-0 rounded-lg bg-input border border-hairline-strong px-3 py-1.5 text-xs text-primary placeholder:text-muted focus:outline-none focus:border-accent"
            />
            <Button variant="primary" size="xs" onClick={handleCreateFilterCategory}>
              <span>Add</span>
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setIsAddingFilterCategory(false);
                setFilterCategoryInput('');
              }}
            >
              <span>Cancel</span>
            </Button>
          </div>
        )}

        {isMultiSelect && (
          <div className="rounded-xl bg-card border border-hairline-strong p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-xs font-medium text-primary">
                {selectedIds.length} selected
              </span>
              {filteredSaved.length > 0 && (
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="text-xs font-medium text-secondary hover:text-primary"
                >
                  Select visible ({filteredSaved.length})
                </button>
              )}
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-medium text-muted hover:text-primary"
                >
                  Clear
                </button>
              )}
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={selectedIds.length === 0}
              onClick={handleAddSelectedToQuote}
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Add Selected ({selectedIds.length})</span>
            </Button>
          </div>
        )}
      </div>

      {/* Product Library Grid */}
      {filteredSaved.length === 0 ? (
        <div className="rounded-xl bg-card border border-hairline p-10 text-center space-y-3">
          <ImagePlus className="w-6 h-6 text-muted mx-auto" strokeWidth={1.5} />
          <p className="text-sm font-medium text-primary">
            {userProducts.length === 0
              ? 'No products in your catalog yet'
              : 'No matching products'}
          </p>
          <p className="text-xs text-muted max-w-md mx-auto">
            {userProducts.length === 0
              ? 'Add product photos, details, and prices to insert them directly into quotes'
              : 'Clear your search or category filter to see saved products'}
          </p>
          {userProducts.length === 0 && (
            <div className="pt-1 flex justify-center">
              <Button variant="primary" size="md" onClick={openCreateModal}>
                <Plus className="w-4 h-4" strokeWidth={1.5} />
                <span>Add Product</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSaved.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const specsText = [item.finish, item.dimensions, item.wattage, item.kelvin]
              .filter(Boolean)
              .join(' · ');

            return (
              <article
                key={item.id}
                onClick={isMultiSelect ? () => toggleSelection(item.id) : undefined}
                role={isMultiSelect ? 'button' : undefined}
                tabIndex={isMultiSelect ? 0 : undefined}
                aria-pressed={isMultiSelect ? isSelected : undefined}
                onKeyDown={
                  isMultiSelect
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleSelection(item.id);
                        }
                      }
                    : undefined
                }
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors duration-150 ${
                  isMultiSelect ? 'cursor-pointer' : ''
                } ${
                  isMultiSelect && isSelected
                    ? 'bg-raised border-accent'
                    : 'bg-card border-hairline'
                }`}
              >
                <div className="flex items-start gap-4">
                  {isMultiSelect && (
                    <span
                      aria-hidden="true"
                      className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                        isSelected
                          ? 'bg-accent border-accent text-accent-fg'
                          : 'bg-input border-hairline-strong'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                    </span>
                  )}
                  <FixtureThumb
                    imageDataUrl={item.imageDataUrl}
                    name={item.name}
                    category={item.category}
                    sizeClass="w-20 h-20"
                    roundedClass="rounded-lg"
                    onUploadClick={
                      isMultiSelect ? undefined : () => openEditModal(item)
                    }
                    uploadLabel="Edit"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-medium text-primary truncate leading-snug">
                      {item.name}
                    </h3>
                    <p className="font-mono-tabular text-sm font-medium text-accent-ink mt-1">
                      {formatInr(item.unitPriceInr)}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-muted truncate mt-1.5">
                      {item.category}
                      {item.sku ? ` · ${item.sku}` : ''}
                    </p>
                    {specsText && (
                      <p className="text-[11px] text-muted/85 truncate mt-0.5">
                        {specsText}
                      </p>
                    )}
                  </div>
                </div>

                {!isMultiSelect && (
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="icon"
                        onClick={() => openEditModal(item)}
                        aria-label={`Edit ${item.name}`}
                        title={`Edit ${item.name}`}
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                      <Button
                        variant="danger"
                        size="icon"
                        onClick={() => void onDeleteProduct(item.id)}
                        aria-label={`Delete ${item.name}`}
                        title={`Delete ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                    </div>
                    <Button
                      variant="primary"
                      size="icon"
                      onClick={() => onAddToQuote(item)}
                      aria-label={`Add ${item.name} to quote`}
                      title={`Add ${item.name} to quote`}
                    >
                      <Plus className="w-4 h-4" strokeWidth={1.75} />
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Popup Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={form.editingId ? 'Edit product' : 'Add product'}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="bg-card rounded-2xl border border-hairline-strong w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-[var(--preview-shadow)]">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2 className="font-display text-2xl font-medium text-primary">
                  {form.editingId ? 'Edit Product' : 'Add Product'}
                </h2>
                <p className="text-xs text-muted mt-1">
                  Photo, details, and unit price
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close product form"
                className="w-9 h-9 rounded-full bg-card hover:bg-raised border border-hairline hover:border-hairline-strong flex items-center justify-center text-secondary hover:text-primary transition-colors duration-150"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4 bg-page/40"
            >
              {/* Drag-and-Drop Image Dropzone */}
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
                className={`cursor-pointer rounded-xl border border-dashed p-4 transition-colors duration-150 flex items-center gap-4 ${
                  isDragging
                    ? 'border-accent bg-accent/10'
                    : 'border-hairline-strong bg-card hover:border-accent/60'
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
                  name={form.name || 'Product photo'}
                  category={form.category}
                  sizeClass="w-20 h-20"
                  roundedClass="rounded-lg"
                />

                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-2 text-sm font-medium text-primary">
                    <Upload className="w-4 h-4 text-secondary" strokeWidth={1.5} />
                    <span>
                      {isCompressing
                        ? 'Optimizing photo'
                        : form.imageDataUrl
                          ? 'Replace product photo'
                          : 'Drop product photo or browse'}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    JPG, PNG, or WebP, auto-sized for PDF quotes
                  </p>
                  {form.imageDataUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setForm((prev) => ({ ...prev, imageDataUrl: '' }));
                      }}
                      className="mt-2 text-xs font-medium text-negative hover:underline"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.productName}
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Brass Hanging Light"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-medium text-secondary">
                      Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAddingModalCategory((v) => !v)}
                      className="text-xs font-medium text-accent-ink hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" strokeWidth={1.75} />
                      <span>New</span>
                    </button>
                  </div>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      if (e.target.value === '__add_new__') {
                        setIsAddingModalCategory(true);
                        return;
                      }
                      setForm((p) => ({ ...p, category: e.target.value as FixtureCategory }));
                    }}
                    className={inputClass}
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
                  {isAddingModalCategory && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.category}
                        value={modalCategoryInput}
                        onChange={(e) => setModalCategoryInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateModalCategory();
                          }
                        }}
                        placeholder="Category name"
                        className="flex-1 min-w-0 rounded-lg bg-input border border-hairline-strong px-2.5 py-1.5 text-xs text-primary placeholder:text-muted focus:outline-none focus:border-accent"
                      />
                      <Button variant="primary" size="xs" onClick={handleCreateModalCategory}>
                        <span>Add</span>
                      </Button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-2">
                    Product Code
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.sku}
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="LGT-101"
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-2">
                    Unit Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.unitPriceInr}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, unitPriceInr: e.target.value }))
                    }
                    placeholder="24500"
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-2">
                    Finish / Material
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.finish}
                    value={form.finish}
                    onChange={(e) => setForm((p) => ({ ...p, finish: e.target.value }))}
                    placeholder="Brushed Brass"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-2">
                    Size
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.dimensions}
                    value={form.dimensions}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, dimensions: e.target.value }))
                    }
                    placeholder="450 mm"
                    className={compactInputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-2">
                    Wattage
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.wattage}
                    value={form.wattage}
                    onChange={(e) => setForm((p) => ({ ...p, wattage: e.target.value }))}
                    placeholder="18W LED"
                    className={compactInputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-2">
                    Light Color
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.kelvin}
                    value={form.kelvin}
                    onChange={(e) => setForm((p) => ({ ...p, kelvin: e.target.value }))}
                    placeholder="2700K Warm"
                    className={compactInputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-2">
                  Extra Notes
                </label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.productNotes}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Wire length, driver type, or mounting notes"
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button variant="secondary" size="md" onClick={closeModal}>
                  <span>Cancel</span>
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isSaving || isCompressing}
                >
                  <span>
                    {isSaving
                      ? 'Saving'
                      : form.editingId
                        ? 'Update Product'
                        : 'Save Product'}
                  </span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
