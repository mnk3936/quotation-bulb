import React from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Search,
  Trash2,
} from 'lucide-react';
import type { Quotation, QuoteStatus } from '../types/studio';
import { formatInr } from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';
import { Button } from './Button';

interface SavedQuotesViewProps {
  quotes: Quotation[];
  isLoading: boolean;
  embedded?: boolean;
  onOpenQuote: (quote: Quotation) => void;
  onDuplicateQuote: (quote: Quotation) => void;
  onExportQuotePdf: (quote: Quotation) => void;
  onDeleteQuote: (quoteId: string) => Promise<void>;
  onCreateNewQuote: () => void;
}

export const SavedQuotesView: React.FC<SavedQuotesViewProps> = ({
  quotes,
  isLoading,
  embedded = false,
  onOpenQuote,
  onDuplicateQuote,
  onExportQuotePdf,
  onDeleteQuote,
  onCreateNewQuote,
}) => {
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'All' | QuoteStatus>('All');
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const q = search.trim().toLowerCase();
  const filtered = quotes.filter((quote) => {
    const matchStatus = statusFilter === 'All' || quote.status === statusFilter;
    const matchSearch =
      !q ||
      quote.quoteNumber.toLowerCase().includes(q) ||
      quote.clientName.toLowerCase().includes(q) ||
      quote.clientCompany.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div
      className={
        embedded
          ? 'space-y-6'
          : 'max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6'
      }
    >
      {!embedded && (
        <div className="pb-5 border-b border-hairline flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-medium text-primary tracking-[-0.02em]">
              Saved Quotes
            </h1>
            <p className="text-xs text-muted mt-1">
              Saved across all your devices
            </p>
          </div>

          <Button variant="primary" size="md" onClick={onCreateNewQuote}>
            <FilePlus2 className="w-4 h-4" strokeWidth={1.5} />
            <span>New Quote</span>
          </Button>
        </div>
      )}

      {/* Search & Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quote number or client"
            className="w-full rounded-lg bg-input border border-hairline-strong pl-9 pr-4 py-2 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center gap-5 border-b border-hairline">
          {(['All', 'Draft', 'Sent', 'Approved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`pb-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors duration-150 ${
                statusFilter === st
                  ? 'border-accent text-primary'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 rounded-xl bg-card border border-hairline p-5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="font-display text-2xl font-medium text-primary">
            {quotes.length === 0 ? 'No quotes saved yet' : 'No matching quotes'}
          </p>
          <p className="text-sm text-muted mt-2 max-w-md mx-auto">
            {quotes.length === 0
              ? 'Create a quote with product photos and save it to your account'
              : 'Try a different search or filter'}
          </p>
          {quotes.length === 0 && (
            <div className="mt-5 flex justify-center">
              <Button variant="primary" size="lg" onClick={onCreateNewQuote}>
                <FilePlus2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Create First Quote</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((quote) => {
            const previewItems = quote.items.slice(0, 3);
            const isDeleting = confirmDeleteId === quote.id;

            return (
              <article
                key={quote.id}
                className="bg-card rounded-xl border border-hairline p-5 flex flex-col justify-between gap-4 hover:border-hairline-strong transition-colors duration-150"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono-tabular text-xs font-medium text-accent-ink">
                        {quote.quoteNumber}
                      </p>
                      <h2 className="text-base font-medium text-primary truncate mt-1">
                        {quote.clientCompany || quote.clientName || 'Untitled Client'}
                      </h2>
                      <p className="text-xs text-muted truncate mt-1">
                        {quote.clientName ? `${quote.clientName} · ` : ''}
                        Issued {quote.issueDate || '—'}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 ${
                        quote.status === 'Approved'
                          ? 'text-positive'
                          : quote.status === 'Sent'
                            ? 'text-accent-ink'
                            : 'text-muted'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full ${
                          quote.status === 'Approved'
                            ? 'bg-positive'
                            : quote.status === 'Sent'
                              ? 'bg-accent'
                              : 'bg-muted'
                        }`}
                      />
                      {quote.status}
                    </span>
                  </div>

                  {/* Thumbnail Strip */}
                  <div className="mt-4 flex items-center gap-2">
                    {previewItems.length > 0 ? (
                      previewItems.map((it) => (
                        <FixtureThumb
                          key={it.id}
                          imageDataUrl={it.imageDataUrl}
                          name={it.name}
                          category={it.category}
                          sizeClass="w-14 h-14"
                          roundedClass="rounded-lg"
                        />
                      ))
                    ) : (
                      <div className="h-14 flex items-center text-xs text-muted">
                        No items attached
                      </div>
                    )}
                    {quote.items.length > 3 && (
                      <span className="text-xs font-mono-tabular text-muted pl-1">
                        +{quote.items.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-hairline space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted">
                      {quote.items.length}{' '}
                      {quote.items.length === 1 ? 'item' : 'items'}
                    </span>
                    <span className="font-mono-tabular text-lg font-medium text-primary">
                      {formatInr(quote.computedTotals?.grandTotal ?? 0)}
                    </span>
                  </div>

                  {isDeleting ? (
                    <div className="bg-negative-soft border border-negative-border rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-negative">
                        Delete permanently
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          <span>Cancel</span>
                        </Button>
                        <Button
                          variant="danger"
                          size="xs"
                          onClick={() => {
                            void onDeleteQuote(quote.id);
                            setConfirmDeleteId(null);
                          }}
                        >
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => onOpenQuote(quote)}
                        >
                          <FolderOpen className="w-4 h-4" strokeWidth={1.5} />
                          <span>Open</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="icon"
                          onClick={() => onExportQuotePdf(quote)}
                          title="Export PDF"
                          aria-label="Export PDF"
                        >
                          <Download className="w-4 h-4" strokeWidth={1.5} />
                        </Button>
                        <Button
                          variant="secondary"
                          size="icon"
                          onClick={() => onDuplicateQuote(quote)}
                          title="Duplicate quotation"
                          aria-label="Duplicate quotation"
                        >
                          <Copy className="w-4 h-4" strokeWidth={1.5} />
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDeleteId(quote.id)}
                        title="Delete quotation"
                        aria-label="Delete quotation"
                        contentClassName="text-negative"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
