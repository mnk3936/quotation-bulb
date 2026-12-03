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

interface SavedQuotesViewProps {
  quotes: Quotation[];
  isLoading: boolean;
  onOpenQuote: (quote: Quotation) => void;
  onDuplicateQuote: (quote: Quotation) => void;
  onExportQuotePdf: (quote: Quotation) => void;
  onDeleteQuote: (quoteId: string) => Promise<void>;
  onCreateNewQuote: () => void;
}

export const SavedQuotesView: React.FC<SavedQuotesViewProps> = ({
  quotes,
  isLoading,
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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="bg-white rounded-[32px] border border-[#1F1B16]/10 p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1B16]">
            Saved Quotations
          </h1>
          <p className="text-xs text-[#6E6559] mt-1">
            Cloud-synced proposals across your studio devices.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNewQuote}
          className="inline-flex items-center gap-2 rounded-full bg-[#9A6B2F] hover:bg-[#825823] text-white px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Create New Quote</span>
        </button>
      </div>

      <div className="bg-white rounded-[28px] border border-[#1F1B16]/10 p-4 sm:p-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#6E6559] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by quote number, client, or project..."
            className="w-full rounded-full bg-[#FBF9F5] border border-[#1F1B16]/10 pl-10 pr-4 py-2 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[#F3EFE6] rounded-full p-1">
          {(['All', 'Draft', 'Sent', 'Approved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-[#1F1B16] text-white'
                  : 'text-[#6E6559] hover:text-[#1F1B16]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 rounded-[28px] bg-white border border-[#1F1B16]/8 animate-pulse p-6"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-[32px] border border-[#1F1B16]/10 p-12 text-center">
          <p className="font-display text-2xl font-semibold text-[#1F1B16]">
            {quotes.length === 0 ? 'No quotations saved yet' : 'No matching quotations'}
          </p>
          <p className="text-sm text-[#6E6559] mt-2 max-w-md mx-auto">
            {quotes.length === 0
              ? 'Assemble your first lighting quotation with product photos and click Save to Cloud.'
              : 'Adjust your search query or status filter to view other proposals.'}
          </p>
          {quotes.length === 0 && (
            <button
              type="button"
              onClick={onCreateNewQuote}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#9A6B2F] hover:bg-[#825823] text-white px-6 py-2.5 text-sm font-semibold transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Start First Quotation</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((quote) => {
            const previewItems = quote.items.slice(0, 3);
            const isDeleting = confirmDeleteId === quote.id;

            return (
              <article
                key={quote.id}
                className="bg-white rounded-[28px] border border-[#1F1B16]/10 p-5 flex flex-col justify-between gap-4 hover:border-[#9A6B2F]/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono-tabular text-xs font-semibold text-[#9A6B2F]">
                        {quote.quoteNumber}
                      </p>
                      <h2 className="text-base font-semibold text-[#1F1B16] truncate mt-0.5">
                        {quote.clientCompany || quote.clientName || 'Untitled Client'}
                      </h2>
                      <p className="text-xs text-[#6E6559] truncate mt-0.5">
                        {quote.clientName ? `${quote.clientName} · ` : ''}
                        Issued {quote.issueDate || '—'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold rounded-full px-3 py-1 whitespace-nowrap shrink-0 ${
                        quote.status === 'Approved'
                          ? 'bg-[#2F6F4E]/12 text-[#2F6F4E]'
                          : quote.status === 'Sent'
                            ? 'bg-[#9A6B2F]/14 text-[#9A6B2F]'
                            : 'bg-[#F3EFE6] text-[#6E6559]'
                      }`}
                    >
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
                          roundedClass="rounded-[15px]"
                        />
                      ))
                    ) : (
                      <div className="h-14 flex items-center text-xs text-[#6E6559]">
                        No items attached yet
                      </div>
                    )}
                    {quote.items.length > 3 && (
                      <span className="text-xs font-mono-tabular text-[#6E6559] pl-1">
                        +{quote.items.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1F1B16]/8 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#6E6559]">
                      {quote.items.length}{' '}
                      {quote.items.length === 1 ? 'fixture' : 'fixtures'}
                    </span>
                    <span className="font-mono-tabular text-lg font-semibold text-[#1F1B16]">
                      {formatInr(quote.computedTotals?.grandTotal ?? 0)}
                    </span>
                  </div>

                  {isDeleting ? (
                    <div className="bg-[#B33A3A]/10 rounded-full px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#B33A3A] pl-1">
                        Delete permanently?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#1F1B16]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void onDeleteQuote(quote.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-full bg-[#B33A3A] text-white px-3 py-1 text-xs font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenQuote(quote)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1B16] hover:bg-[#9A6B2F] text-white px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportQuotePdf(quote)}
                          title="Export PDF"
                          className="w-8 h-8 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] flex items-center justify-center text-[#1F1B16] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateQuote(quote)}
                          title="Duplicate quotation"
                          className="w-8 h-8 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] flex items-center justify-center text-[#1F1B16] transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(quote.id)}
                        title="Delete quotation"
                        className="w-8 h-8 rounded-full bg-[#FBF9F5] hover:bg-[#B33A3A]/10 flex items-center justify-center text-[#B33A3A] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
