import React from 'react';
import { Check, CheckSquare, Plus, Search, X } from 'lucide-react';
import {
  type FixtureCategory,
  type FixtureProduct,
} from '../types/studio';
import { formatInr } from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';
import { Button } from './Button';

interface CatalogPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProducts: FixtureProduct[];
  templateProducts: FixtureProduct[];
  categories: FixtureCategory[];
  onSelectFixture: (product: FixtureProduct) => void;
  onSelectFixtures: (products: FixtureProduct[]) => void;
  onCreateCustomFixture: () => void;
}

export const CatalogPickerModal: React.FC<CatalogPickerModalProps> = ({
  isOpen,
  onClose,
  userProducts,
  templateProducts,
  categories,
  onSelectFixture,
  onSelectFixtures,
  onCreateCustomFixture,
}) => {
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState<'All' | FixtureCategory>('All');
  const [isMultiSelect, setIsMultiSelect] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (!isOpen) {
      setIsMultiSelect(false);
      setSelectedIds([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const allItems = [...userProducts, ...templateProducts];
  const q = search.trim().toLowerCase();
  const filtered = allItems.filter((item) => {
    const matchesCat = category === 'All' || item.category === category;
    const matchesText =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.finish.toLowerCase().includes(q);
    return matchesCat && matchesText;
  });

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleMultiMode = () => {
    setIsMultiSelect((prev) => {
      if (prev) setSelectedIds([]);
      return !prev;
    });
  };

  const selectAllVisible = () => {
    const visibleIds = filtered.map((item) => item.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const handleAddSelected = () => {
    const byId = new Map(allItems.map((item) => [item.id, item]));
    const selectedProducts = selectedIds
      .map((id) => byId.get(id))
      .filter((item): item is FixtureProduct => Boolean(item));
    if (selectedProducts.length === 0) return;
    onSelectFixtures(selectedProducts);
    setSelectedIds([]);
    setIsMultiSelect(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select product from catalog"
    >
      <div className="bg-card rounded-2xl border border-hairline-strong w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="px-6 pt-6 pb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-medium text-primary">
              Product Catalog
            </h2>
            <p className="text-xs text-muted mt-1">
              {isMultiSelect
                ? 'Pick multiple products to add to your quote'
                : 'Pick a product to add to your quote'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={isMultiSelect ? 'primary' : 'secondary'}
              size="sm"
              onClick={toggleMultiMode}
            >
              <CheckSquare className="w-4 h-4" strokeWidth={1.5} />
              <span>{isMultiSelect ? 'Done Selecting' : 'Select Multiple'}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onCreateCustomFixture();
              }}
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Add Product</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close catalog picker"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </Button>
          </div>
        </div>

        <div className="px-6 pb-0 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, or finish"
              className="w-full rounded-lg bg-input border border-hairline-strong pl-9 pr-4 py-2 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="flex items-center gap-5 overflow-x-auto border-b border-hairline">
            <button
              type="button"
              onClick={() => setCategory('All')}
              className={`pb-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors duration-150 ${
                category === 'All'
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
                onClick={() => setCategory(cat)}
                className={`pb-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors duration-150 ${
                  category === cat
                    ? 'border-accent text-primary'
                    : 'border-transparent text-secondary hover:text-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
          {filtered.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isMultiSelect ? isSelected : undefined}
                onClick={() => {
                  if (isMultiSelect) {
                    toggleItem(item.id);
                  } else {
                    onSelectFixture(item);
                    onClose();
                  }
                }}
                className={`text-left rounded-xl p-4 border transition-colors duration-150 flex items-center gap-4 group ${
                  isMultiSelect && isSelected
                    ? 'bg-raised border-accent'
                    : 'bg-raised/70 hover:bg-raised border-hairline hover:border-accent/50'
                }`}
              >
                {isMultiSelect && (
                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-150 ${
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
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono-tabular text-xs text-muted truncate">
                    {item.category}
                    {item.sku ? ` · ${item.sku}` : ''}
                    {item.isTemplate ? ' · Sample' : ' · Saved'}
                  </p>
                  <p className="text-sm font-medium text-primary truncate mt-1">
                    {item.name}
                  </p>
                  <p className="text-xs text-secondary truncate mt-1">
                    {[item.finish, item.wattage, item.kelvin].filter(Boolean).join(' · ')}
                  </p>
                  <p className="font-mono-tabular text-sm font-medium text-primary mt-2">
                    {formatInr(item.unitPriceInr)}
                  </p>
                </div>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center">
              <p className="text-sm font-medium text-primary">No matching products</p>
              <p className="text-xs text-muted mt-1">
                Clear the search or add a new product
              </p>
            </div>
          )}
        </div>

        {isMultiSelect && (
          <div className="px-6 py-4 border-t border-hairline bg-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-xs font-medium text-primary">
                {selectedIds.length} selected
              </span>
              {filtered.length > 0 && (
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="text-xs font-medium text-secondary hover:text-primary"
                >
                  Select visible ({filtered.length})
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
              size="md"
              disabled={selectedIds.length === 0}
              onClick={handleAddSelected}
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>
                Add Selected ({selectedIds.length})
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
