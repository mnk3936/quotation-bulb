import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  FileText,
  FolderKanban,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type {
  FixtureProduct,
  Quotation,
  StudioProfile,
} from '../types/studio';
import { formatInr } from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';
import { Button } from './Button';
import type { ActiveQuoteDraft } from './QuoteBuilderView';
import type { AppView } from './TopBar';

interface HomeViewProps {
  userName?: string | null;
  studio: StudioProfile;
  savedQuotes: Quotation[];
  userProducts: FixtureProduct[];
  templateProducts: FixtureProduct[];
  quotesLoading: boolean;
  activeDraft: ActiveQuoteDraft;
  onNavigate: (view: AppView) => void;
  onOpenSavedQuotes: () => void;
  onOpenSettings: () => void;
  onNewQuote: () => void;
  onOpenQuote: (quote: Quotation) => void;
  onAddFixtureToQuote: (product: FixtureProduct) => void;
  onNotify?: (message: string, isError?: boolean) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  studio,
  savedQuotes,
  userProducts,
  templateProducts,
  quotesLoading,
  activeDraft,
  onNavigate,
  onOpenSavedQuotes,
  onOpenSettings,
  onNewQuote,
  onOpenQuote,
  onAddFixtureToQuote,
}) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = React.useState(false);
  const mobileSearchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  const studioMetrics = React.useMemo(() => {
    const approvedQuotes = savedQuotes.filter((q) => q.status === 'Approved');
    const approvedValue = approvedQuotes.reduce(
      (sum, q) => sum + (q.computedTotals?.grandTotal ?? 0),
      0
    );
    const activePipelineCount = savedQuotes.filter(
      (q) => q.status === 'Draft' || q.status === 'Sent'
    ).length;

    return {
      totalQuotes: savedQuotes.length,
      approvedCount: approvedQuotes.length,
      approvedValue,
      activePipelineCount,
      catalogCount: userProducts.length + templateProducts.length,
    };
  }, [savedQuotes, userProducts.length, templateProducts.length]);

  const recentQuotes = React.useMemo(() => savedQuotes.slice(0, 5), [savedQuotes]);

  const q = searchQuery.trim().toLowerCase();

  const matchingQuotes = React.useMemo(() => {
    if (!q) return [];
    return savedQuotes
      .filter(
        (quote) =>
          quote.quoteNumber.toLowerCase().includes(q) ||
          quote.clientName.toLowerCase().includes(q) ||
          quote.clientCompany.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [q, savedQuotes]);

  const matchingProducts = React.useMemo(() => {
    if (!q) return [];
    return [...userProducts, ...templateProducts]
      .filter(
        (prod) =>
          prod.name.toLowerCase().includes(q) ||
          prod.sku.toLowerCase().includes(q) ||
          prod.category.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [q, userProducts, templateProducts]);

  const liveTools = React.useMemo(
    () => [
      {
        id: 'quotation-builder',
        title: 'Quote Builder',
        onOpen: () => onNavigate('builder'),
        icon: FileText,
        featured: true,
      },
      {
        id: 'saved-quotes',
        title: 'Saved Quotes',
        onOpen: onOpenSavedQuotes,
        icon: FolderKanban,
        featured: false,
      },
      {
        id: 'luminaire-catalog',
        title: 'Product Catalog',
        onOpen: () => onNavigate('catalog'),
        icon: BookOpen,
        featured: false,
      },
      {
        id: 'studio-settings',
        title: 'Settings & Theme',
        onOpen: onOpenSettings,
        icon: Settings,
        featured: false,
      },
    ],
    [onNavigate, onOpenSavedQuotes, onOpenSettings]
  );

  const filteredLiveTools = React.useMemo(() => {
    if (!q) return liveTools;
    return liveTools.filter((tool) => tool.title.toLowerCase().includes(q));
  }, [liveTools, q]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Workspace Header & Search */}
      <section className="space-y-5 pb-6 border-b border-hairline">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted mb-2">
              {studio.studioName || 'Lumina Studio'} · Home
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-primary tracking-[-0.03em] leading-[1.08]">
              Workspace
            </h1>
            <p className="text-xs text-muted mt-1.5">
              Create client quotes, manage products, and download PDFs
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileSearchOpen((prev) => !prev)}
            aria-label={isMobileSearchOpen ? 'Close search' : 'Open search'}
            aria-expanded={isMobileSearchOpen}
            className={`sm:hidden w-10 h-10 rounded-full border flex items-center justify-center transition-colors duration-150 shrink-0 mt-1 ${
              isMobileSearchOpen || searchQuery
                ? 'bg-accent border-accent text-accent-fg'
                : 'bg-card hover:bg-raised border-hairline-strong text-secondary hover:text-primary'
            }`}
          >
            {isMobileSearchOpen ? (
              <X className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Search className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Workspace Search Bar (always visible sm+, icon-toggled on mobile) */}
        <div
          className={`max-w-xl relative ${
            isMobileSearchOpen || searchQuery ? 'block' : 'hidden sm:block'
          }`}
        >
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
          <input
            ref={mobileSearchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search quotes, clients, or product codes"
            aria-label="Search workspace"
            className="w-full rounded-full bg-input border border-hairline-strong pl-9 pr-9 py-2.5 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear workspace search"
              className="w-7 h-7 rounded-full hover:bg-raised border border-transparent hover:border-hairline flex items-center justify-center text-muted hover:text-primary absolute right-2 top-1/2 -translate-y-1/2 transition-colors duration-150"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* Live Search Matches Panel (when searching) */}
        {q && (matchingQuotes.length > 0 || matchingProducts.length > 0) && (
          <div className="max-w-xl bg-card rounded-xl border border-hairline-strong p-4 text-left space-y-4">
            {matchingQuotes.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted mb-2">
                  Matching Quotes
                </p>
                <div className="divide-y divide-hairline">
                  {matchingQuotes.map((quote) => (
                    <button
                      key={quote.id}
                      type="button"
                      onClick={() => onOpenQuote(quote)}
                      className="w-full py-2.5 px-2 rounded-lg hover:bg-raised flex items-center justify-between gap-4 text-left transition-colors duration-150"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-primary truncate">
                          <span className="font-mono-tabular mr-2 text-accent-ink">
                            {quote.quoteNumber}
                          </span>
                          {quote.clientCompany || quote.clientName || 'Untitled Client'}
                        </p>
                        <p className="text-xs text-muted mt-1">
                          {quote.status} · {quote.items.length} items
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-medium text-accent-ink whitespace-nowrap">
                        {formatInr(quote.computedTotals?.grandTotal ?? 0)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matchingProducts.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted mb-2">
                  Matching Products
                </p>
                <div className="divide-y divide-hairline">
                  {matchingProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="py-2 px-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FixtureThumb
                          imageDataUrl={prod.imageDataUrl}
                          name={prod.name}
                          category={prod.category}
                          sizeClass="w-10 h-10"
                          roundedClass="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-primary truncate">
                            {prod.name}
                          </p>
                          <p className="font-mono-tabular text-xs text-muted truncate">
                            {prod.category}
                            {prod.sku ? ` · ${prod.sku}` : ''}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onAddFixtureToQuote(prod)}
                      >
                        <span>Add to Quote</span>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Summary Row */}
      <section aria-label="Workspace summary">
        <div className="bg-card rounded-xl border border-hairline grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          <div className="p-5">
            <p className="text-xs text-muted">Saved Quotes</p>
            <p className="font-mono-tabular text-[28px] leading-none font-medium text-primary mt-2">
              {quotesLoading ? '—' : studioMetrics.totalQuotes}
            </p>
            <p className="text-xs text-secondary mt-2">
              <span className="font-mono-tabular">{studioMetrics.activePipelineCount}</span>{' '}
              in Draft or Sent
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-muted">Approved Value</p>
            <p className="font-mono-tabular text-[28px] leading-none font-medium text-accent-ink mt-2 truncate">
              {quotesLoading ? '—' : formatInr(studioMetrics.approvedValue)}
            </p>
            <p className="text-xs text-secondary mt-2">
              <span className="font-mono-tabular">{studioMetrics.approvedCount}</span>{' '}
              approved {studioMetrics.approvedCount === 1 ? 'quote' : 'quotes'}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-muted">Catalog Products</p>
            <p className="font-mono-tabular text-[28px] leading-none font-medium text-primary mt-2">
              {userProducts.length}
            </p>
            <p className="text-xs text-secondary mt-2">
              Saved products in your catalog
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-muted">Current Draft</p>
            <p className="font-mono-tabular text-[28px] leading-none font-medium text-primary mt-2 truncate">
              {activeDraft.quoteNumber}
            </p>
            <p className="text-xs text-secondary mt-2">
              {activeDraft.status} ·{' '}
              <span className="font-mono-tabular">{activeDraft.items.length}</span>{' '}
              {activeDraft.items.length === 1 ? 'item' : 'items'}
            </p>
          </div>
        </div>
      </section>

      {/* Available in Workspace */}
      {filteredLiveTools.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-medium text-primary pb-3 border-b border-hairline">
            Available in Workspace
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {filteredLiveTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={tool.onOpen}
                  className={`w-full text-left bg-card hover:bg-raised rounded-full border pl-3.5 pr-5 py-3.5 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer ${
                    tool.featured
                      ? 'border-accent/50 hover:border-accent'
                      : 'border-hairline hover:border-hairline-strong'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-raised border border-hairline flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-secondary" strokeWidth={1.5} />
                    </div>
                    <span className="font-display text-base font-medium text-primary truncate">
                      {tool.title}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted shrink-0" strokeWidth={1.5} />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Quotes Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-hairline">
          <h2 className="font-display text-2xl font-medium text-primary">
            Recent Quotes
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenSavedQuotes}
          >
            <span>View All</span>
          </Button>
        </div>

        {quotesLoading ? (
          <div className="bg-card rounded-xl border border-hairline divide-y divide-hairline">
            {[0, 1, 2].map((row) => (
              <div key={row} className="p-4 flex items-center justify-between gap-4">
                <div className="h-4 w-48 bg-raised rounded-md" />
                <div className="h-4 w-24 bg-raised rounded-md" />
              </div>
            ))}
          </div>
        ) : recentQuotes.length === 0 ? (
          <div className="bg-card rounded-xl border border-hairline p-8 text-center">
            <Calculator className="w-6 h-6 text-muted mx-auto mb-3" strokeWidth={1.5} />
            <h3 className="text-sm font-medium text-primary">
              No saved quotes yet
            </h3>
            <p className="text-xs text-muted mt-1 max-w-md mx-auto">
              Start in Quote Builder to add products, calculate GST, and download a PDF
            </p>
            <div className="mt-4 flex justify-center">
              <Button variant="primary" size="md" onClick={onNewQuote}>
                <Plus className="w-4 h-4" strokeWidth={1.5} />
                <span>Create First Quote</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-hairline divide-y divide-hairline overflow-hidden">
            {recentQuotes.map((quote) => (
              <button
                key={quote.id}
                type="button"
                onClick={() => onOpenQuote(quote)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-raised text-left transition-colors duration-150"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1 text-sm font-medium text-primary">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      quote.status === 'Approved'
                        ? 'bg-positive'
                        : quote.status === 'Sent'
                          ? 'bg-accent'
                          : 'bg-muted'
                    }`}
                  />
                  <span className="font-mono-tabular text-accent-ink shrink-0">
                    {quote.quoteNumber}
                  </span>
                  <span className="truncate text-primary">
                    {quote.clientCompany || quote.clientName || 'Untitled Client'}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-tabular text-sm font-medium text-primary">
                    {formatInr(quote.computedTotals?.grandTotal ?? 0)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted" strokeWidth={1.5} />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
