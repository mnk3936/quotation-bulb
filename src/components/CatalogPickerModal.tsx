import React from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  FIXTURE_CATEGORIES,
  type FixtureCategory,
  type FixtureProduct,
} from '../types/studio';
import { formatInr } from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';

interface CatalogPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProducts: FixtureProduct[];
  templateProducts: FixtureProduct[];
  onSelectFixture: (product: FixtureProduct) => void;
  onCreateCustomFixture: () => void;
}

export const CatalogPickerModal: React.FC<CatalogPickerModalProps> = ({
  isOpen,
  onClose,
  userProducts,
  templateProducts,
  onSelectFixture,
  onCreateCustomFixture,
}) => {
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState<'All' | FixtureCategory>('All');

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

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1B16]/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select lighting fixture from catalog"
    >
      <div className="bg-[#FBF9F5] rounded-[34px] border border-[#1F1B16]/12 w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-7 py-5 border-b border-[#1F1B16]/10 flex items-center justify-between gap-4 bg-white">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
              Studio Fixture Catalog
            </h2>
            <p className="text-xs text-[#6E6559] mt-0.5">
              Choose a saved luminaire or starter template, then upload or customize its photo on your quote.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateCustomFixture();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#9A6B2F] hover:bg-[#825823] text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Custom Fixture</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close catalog picker"
              className="w-9 h-9 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] flex items-center justify-center text-[#1F1B16] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-7 py-4 border-b border-[#1F1B16]/8 flex flex-wrap items-center gap-3 bg-[#FBF9F5]">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#6E6559] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by fixture name, SKU, or finish..."
              className="w-full rounded-full bg-white border border-[#1F1B16]/12 pl-10 pr-4 py-2 text-sm text-[#1F1B16] placeholder:text-[#6E6559]/70 focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setCategory('All')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                category === 'All'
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
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  category === cat
                    ? 'bg-[#1F1B16] text-white'
                    : 'bg-[#F3EFE6] text-[#6E6559] hover:text-[#1F1B16]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectFixture(item);
                onClose();
              }}
              className="text-left bg-white hover:bg-[#F3EFE6]/60 rounded-[24px] p-4 border border-[#1F1B16]/10 hover:border-[#9A6B2F]/40 transition-all flex items-center gap-4 group"
            >
              <FixtureThumb
                imageDataUrl={item.imageDataUrl}
                name={item.name}
                category={item.category}
                sizeClass="w-20 h-20"
                roundedClass="rounded-[18px]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#6E6559] truncate">
                  {item.category}
                  {item.sku ? ` · ${item.sku}` : ''}
                  {item.isTemplate ? ' · Starter Spec' : ' · Saved'}
                </p>
                <p className="text-sm font-semibold text-[#1F1B16] truncate mt-0.5 group-hover:text-[#9A6B2F] transition-colors">
                  {item.name}
                </p>
                <p className="text-xs text-[#6E6559] truncate mt-0.5">
                  {[item.finish, item.wattage, item.kelvin].filter(Boolean).join(' · ')}
                </p>
                <p className="font-mono-tabular text-sm font-semibold text-[#1F1B16] mt-2">
                  {formatInr(item.unitPriceInr)}
                </p>
              </div>
            </button>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center bg-white rounded-[24px] border border-[#1F1B16]/8">
              <p className="text-sm font-medium text-[#1F1B16]">No matching fixtures found</p>
              <p className="text-xs text-[#6E6559] mt-1">
                Try clearing your filter or create a new custom fixture with your own photo.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
