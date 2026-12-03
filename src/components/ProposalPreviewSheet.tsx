import React from 'react';
import type {
  PricingConfig,
  QuoteLineItem,
  QuoteStatus,
  StudioProfile,
} from '../types/studio';
import {
  amountInIndianWords,
  computeLineItemAmounts,
  computeQuotationTotals,
  formatInr,
} from '../utils/pricing';
import { FixtureThumb } from './FixtureThumb';

export interface ProposalSheetProps {
  studio: StudioProfile;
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
  forPdfCapture?: boolean;
}

interface PageSlice {
  pageIndex: number;
  items: QuoteLineItem[];
  startIndex: number;
  showHeaderFull: boolean;
  showClientBlock: boolean;
  showSummaryBlock: boolean;
}

function estimateLineCount(text: string, charsPerLine: number, maxLines: number): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const paragraphs = trimmed.split(/\r?\n/);
  let total = 0;
  for (const p of paragraphs) {
    total += Math.max(1, Math.ceil(p.trim().length / charsPerLine));
  }
  return Math.min(maxLines, Math.max(1, total));
}

function estimateItemHeight(item: QuoteLineItem): number {
  // Base row: 48px thumb + py-2 (16px) + border (2px) + 8px vertical gap = 74px
  const specs = item.specs.trim();
  if (!specs) return 74;
  // Row text column is ~285px wide (~42 chars/line at 12px); line-clamp-2 caps at 2 lines
  const wrapsTwoLines = specs.length > 42 || specs.includes('\n');
  return wrapsTwoLines ? 92 : 74;
}

function estimateSummaryBlockHeight(
  studio: StudioProfile,
  pricingConfig: PricingConfig,
  notes: string,
  hasItemDiscounts: boolean,
  hasGlobalDiscount: boolean,
  hasInstallFee: boolean,
  grandTotal: number
): number {
  // Right column pricing card (p-4 = 32px + border 2px)
  let rightHeight = 34 + 16 + 24 + 62; // padding + subtotal + taxable + grand total block
  if (hasItemDiscounts) rightHeight += 22;
  if (hasGlobalDiscount) rightHeight += 22;
  if (hasInstallFee) rightHeight += 22;
  if (pricingConfig.gstMode === 'CGST_SGST') rightHeight += 44;
  else if (pricingConfig.gstMode === 'IGST') rightHeight += 22;
  if (amountInIndianWords(grandTotal).length > 44) rightHeight += 15;

  // Left column terms + bank details
  const effectiveNotes = notes.trim() || studio.defaultTerms.trim() || 'Standard studio terms apply.';
  const noteLines = estimateLineCount(effectiveNotes, 54, 6);
  let leftHeight = 28 + noteLines * 18;
  if (studio.bankDetails.trim()) {
    const bankLines = estimateLineCount(studio.bankDetails, 52, 3);
    leftHeight += 12 + 34 + bankLines * 14;
  }

  // + 16px section gap (gap-4) + 8px pt-1 buffer
  return Math.max(rightHeight, leftHeight) + 24;
}

function paginateItems(
  items: QuoteLineItem[],
  studio: StudioProfile,
  siteAddress: string,
  pricingConfig: PricingConfig,
  notes: string,
  hasItemDiscounts: boolean,
  hasGlobalDiscount: boolean,
  hasInstallFee: boolean,
  grandTotal: number
): PageSlice[] {
  // A4: 1122px height - 48px (py-6) - 46px (footer) - 36px (safety buffer) = 992px
  const AVAILABLE_BODY_HEIGHT = 992;
  const TABLE_HEADER_HEIGHT = 33;

  // Estimate Page 1 header & client block heights (including gap-4 = 16px after each)
  let headerFullHeight = 122;
  if (studio.tagline.trim()) headerFullHeight += 18;
  if (studio.address.trim()) {
    headerFullHeight += studio.address.trim().length > 52 ? 32 : 18;
  }

  let clientBlockHeight = 76;
  if (siteAddress.trim()) {
    clientBlockHeight += siteAddress.trim().length > 52 ? 28 : 16;
  }

  const pageOneBudget = AVAILABLE_BODY_HEIGHT - headerFullHeight - 16 - clientBlockHeight - 16;
  const continuationBudget = AVAILABLE_BODY_HEIGHT - 50 - 16; // compact header (~50px) + gap-4 (16px)

  const summaryTotalHeight = estimateSummaryBlockHeight(
    studio,
    pricingConfig,
    notes,
    hasItemDiscounts,
    hasGlobalDiscount,
    hasInstallFee,
    grandTotal
  );

  if (items.length === 0) {
    return [
      {
        pageIndex: 0,
        items: [],
        startIndex: 0,
        showHeaderFull: true,
        showClientBlock: true,
        showSummaryBlock: true,
      },
    ];
  }

  const slices: PageSlice[] = [];
  let cursor = 0;
  let pageIdx = 0;

  while (cursor < items.length) {
    const isFirstPage = pageIdx === 0;
    const budget = isFirstPage ? pageOneBudget : continuationBudget;

    // Calculate total height if all remaining items were placed on this page
    let remainingItemsHeight = TABLE_HEADER_HEIGHT;
    for (let i = cursor; i < items.length; i++) {
      remainingItemsHeight += estimateItemHeight(items[i]);
    }

    // If all remaining items + summary block fit comfortably on this page, finish here
    if (remainingItemsHeight + summaryTotalHeight <= budget) {
      slices.push({
        pageIndex: pageIdx,
        items: items.slice(cursor),
        startIndex: cursor,
        showHeaderFull: isFirstPage,
        showClientBlock: isFirstPage,
        showSummaryBlock: true,
      });
      cursor = items.length;
      break;
    }

    // Otherwise pack as many items as fit inside this page's full budget (no wasted gap)
    let usedHeight = TABLE_HEADER_HEIGHT;
    let take = 0;
    while (cursor + take < items.length) {
      const nextH = estimateItemHeight(items[cursor + take]);
      if (take > 0 && usedHeight + nextH > budget) {
        break;
      }
      usedHeight += nextH;
      take += 1;
    }

    slices.push({
      pageIndex: pageIdx,
      items: items.slice(cursor, cursor + take),
      startIndex: cursor,
      showHeaderFull: isFirstPage,
      showClientBlock: isFirstPage,
      showSummaryBlock: false,
    });

    cursor += take;
    pageIdx += 1;
  }

  // If the last page was filled with items leaving no room for summary, append a clean summary page
  if (slices.length > 0 && !slices[slices.length - 1].showSummaryBlock) {
    slices.push({
      pageIndex: slices.length,
      items: [],
      startIndex: items.length,
      showHeaderFull: false,
      showClientBlock: false,
      showSummaryBlock: true,
    });
  }

  return slices;
}

export const ProposalPreviewSheet: React.FC<ProposalSheetProps> = ({
  studio,
  quoteNumber,
  status,
  issueDate,
  validUntil,
  clientName,
  clientCompany,
  clientPhone,
  clientEmail,
  siteAddress,
  items,
  pricingConfig,
  notes,
  forPdfCapture = false,
}) => {
  const totals = computeQuotationTotals(items, pricingConfig);
  const pages = paginateItems(
    items,
    studio,
    siteAddress,
    pricingConfig,
    notes,
    totals.itemDiscountTotal > 0,
    totals.globalDiscountAmount > 0,
    totals.installationFeeInr > 0,
    totals.grandTotal
  );
  const totalPages = pages.length;

  return (
    <div className="flex flex-col gap-6">
      {pages.map((slice) => (
        <article
          key={slice.pageIndex}
          data-pdf-page={forPdfCapture ? 'true' : undefined}
          style={{
            width: '794px',
            height: '1122px',
            backgroundColor: '#FFFFFF',
            color: '#0b1026',
            colorScheme: 'light',
          }}
          className="rounded-2xl border border-[#0b1026]/10 px-8 py-6 flex flex-col justify-between shadow-sm overflow-hidden shrink-0"
        >
          <div className="flex flex-col gap-4">
            {slice.showHeaderFull ? (
              <header className="bg-[#f2f5fb] rounded-xl px-6 py-4 border border-[#0b1026]/8">
                <div className="h-[2px] w-12 bg-accent mb-3" />
                <div className="flex items-start justify-between gap-6">
                  <div className="flex items-center gap-4 min-w-0">
                    {studio.logoDataUrl ? (
                      <div className="w-14 h-14 rounded-lg bg-white border border-[#0b1026]/10 overflow-hidden shrink-0 flex items-center justify-center p-2">
                        <img
                          src={studio.logoDataUrl}
                          alt={studio.studioName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain rounded-md"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-[#e8eef9] border border-[#0b1026]/10 shrink-0 flex items-center justify-center">
                        <span className="font-display text-2xl font-medium text-accent">
                          {(studio.studioName || 'L').slice(0, 1).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <h1 className="font-display text-2xl leading-tight font-medium text-[#0b1026] truncate">
                        {studio.studioName || 'Lumina Atelier'}
                      </h1>
                      {studio.tagline && (
                        <p className="text-xs text-[#384364] mt-1 truncate">
                          {studio.tagline}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#384364] mt-1">
                        {studio.gstin && (
                          <span className="font-mono-tabular text-[#0b1026]">
                            GSTIN: {studio.gstin}
                          </span>
                        )}
                        {studio.gstin && studio.phone && <span aria-hidden="true">·</span>}
                        {studio.phone && <span>{studio.phone}</span>}
                        {(studio.gstin || studio.phone) && studio.email && (
                          <span aria-hidden="true">·</span>
                        )}
                        {studio.email && <span>{studio.email}</span>}
                      </div>
                      {studio.address && (
                        <p className="text-xs text-[#384364] mt-1 line-clamp-2">
                          {studio.address}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-block text-xs font-medium text-accent">
                      Quotation
                    </span>
                    <p className="font-mono-tabular text-base font-medium text-[#0b1026] mt-1">
                      {quoteNumber || 'LA-DRAFT'}
                    </p>
                    <p className="font-mono-tabular text-xs text-[#384364] mt-1">
                      Issued {issueDate || '—'} · Valid {validUntil || '—'}
                    </p>
                    <p className="text-xs text-accent font-medium mt-1">
                      Status: {status}
                    </p>
                  </div>
                </div>
              </header>
            ) : (
              <header className="bg-[#f2f5fb] rounded-xl px-5 py-3 border border-[#0b1026]/8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-medium text-[#0b1026]">
                    {studio.studioName || 'Lumina Studio'}
                  </span>
                  <span className="text-xs text-[#647194]">·</span>
                  <span className="text-xs text-[#384364]">
                    {clientCompany || clientName || 'Client Quote'}
                  </span>
                </div>
                <span className="font-mono-tabular text-xs font-medium text-accent">
                  {quoteNumber} · More Items
                </span>
              </header>
            )}

            {slice.showClientBlock && (
              <section className="px-2 pb-3 border-b border-[#0b1026]/10 grid grid-cols-12 gap-4 items-center">
                <div className="col-span-7">
                  <p className="text-xs font-medium text-accent mb-1">
                    Prepared For
                  </p>
                  <p className="text-sm font-medium text-[#0b1026]">
                    {clientName || 'Client Name'}
                    {clientCompany ? ` · ${clientCompany}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#384364] mt-1">
                    {clientPhone && <span>{clientPhone}</span>}
                    {clientPhone && clientEmail && <span aria-hidden="true">·</span>}
                    {clientEmail && <span>{clientEmail}</span>}
                  </div>
                  {siteAddress && (
                    <p className="text-xs text-[#384364] mt-1 line-clamp-2">
                      Site: {siteAddress}
                    </p>
                  )}
                </div>
                <div className="col-span-5 bg-[#f2f5fb] rounded-xl px-4 py-3 border border-[#0b1026]/8 flex flex-col justify-center">
                  <p className="text-xs text-[#384364]">Total Quote Amount</p>
                  <p className="font-mono-tabular text-xl font-medium text-[#0b1026] mt-1">
                    {formatInr(totals.grandTotal)}
                  </p>
                  <p className="text-xs text-[#647194] mt-1">
                    <span className="font-mono-tabular">{items.length}</span>{' '}
                    {items.length === 1 ? 'Item' : 'Items'} ·{' '}
                    {pricingConfig.gstMode === 'NONE'
                      ? 'Excluding GST'
                      : `Incl. ${pricingConfig.gstPercent}% GST`}
                  </p>
                </div>
              </section>
            )}

            {slice.items.length > 0 && (
              <section>
                <div className="grid grid-cols-12 gap-3 px-3 pb-2 text-xs font-medium text-[#384364] border-b border-[#0b1026]/10">
                  <div className="col-span-6">Product & Details</div>
                  <div className="col-span-1 text-center">Qty</div>
                  <div className="col-span-2 text-right">Rate (₹)</div>
                  <div className="col-span-1 text-right">Disc</div>
                  <div className="col-span-2 text-right">Amount (₹)</div>
                </div>

                <div className="mt-2 space-y-2">
                  {slice.items.map((item, idx) => {
                    const { net } = computeLineItemAmounts(item);
                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-12 gap-3 items-center bg-[#f2f5fb] rounded-lg px-3 py-2 border border-[#0b1026]/8"
                      >
                        <div className="col-span-6 flex items-center gap-3 min-w-0">
                          <FixtureThumb
                            imageDataUrl={item.imageDataUrl}
                            name={item.name}
                            category={item.category}
                            sizeClass="w-12 h-12"
                            roundedClass="rounded-md"
                            tone="paper"
                          />
                          <div className="min-w-0">
                            <p className="font-mono-tabular text-xs leading-4 text-accent font-medium truncate">
                              {String(slice.startIndex + idx + 1).padStart(2, '0')} · {item.category}
                              {item.sku ? ` · ${item.sku}` : ''}
                            </p>
                            <p className="text-xs leading-4 font-medium text-[#0b1026] truncate">
                              {item.name}
                            </p>
                            {item.specs && (
                              <p className="text-xs leading-4 text-[#384364] line-clamp-2">
                                {item.specs}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="col-span-1 text-center font-mono-tabular text-xs font-medium text-[#0b1026]">
                          {item.quantity}
                        </div>
                        <div className="col-span-2 text-right font-mono-tabular text-xs text-[#0b1026]">
                          {formatInr(item.unitPriceInr)}
                        </div>
                        <div className="col-span-1 text-right font-mono-tabular text-xs text-[#647194]">
                          {item.discountPercent > 0 ? `${item.discountPercent}%` : '—'}
                        </div>
                        <div className="col-span-2 text-right font-mono-tabular text-xs font-medium text-[#0b1026]">
                          {formatInr(net)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {slice.items.length === 0 && slice.showHeaderFull && (
              <div className="bg-[#f2f5fb] rounded-xl p-10 border border-dashed border-[#0b1026]/15 text-center">
                <p className="font-display text-xl font-medium text-[#0b1026]">
                  Quote list ready
                </p>
                <p className="text-xs text-[#384364] mt-1">
                  Add products or upload photos in the editor to fill this page
                </p>
              </div>
            )}

            {slice.showSummaryBlock && (
              <section className="grid grid-cols-12 gap-5 pt-1">
                <div className="col-span-7 py-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-accent mb-1">
                      Terms & Payment Notes
                    </p>
                    <p className="text-xs text-[#384364] whitespace-pre-line leading-relaxed line-clamp-6">
                      {notes || studio.defaultTerms || 'Standard studio terms apply.'}
                    </p>
                  </div>
                  {studio.bankDetails && (
                    <div className="bg-[#f2f5fb] rounded-xl px-4 py-2 border border-[#0b1026]/8">
                      <p className="text-xs font-medium text-[#0b1026] mb-1">
                        Studio Bank & UPI Details
                      </p>
                      <p className="text-xs text-[#384364] whitespace-pre-line leading-snug line-clamp-3">
                        {studio.bankDetails}
                      </p>
                    </div>
                  )}
                </div>

                <div className="col-span-5 bg-[#f2f5fb] rounded-xl p-4 border border-[#0b1026]/10 flex flex-col justify-between">
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[#384364]">
                      <span>Gross Subtotal</span>
                      <span className="font-mono-tabular text-[#0b1026]">
                        {formatInr(totals.subtotal)}
                      </span>
                    </div>
                    {totals.itemDiscountTotal > 0 && (
                      <div className="flex justify-between text-[#0d8a5e]">
                        <span>Line Item Discounts</span>
                        <span className="font-mono-tabular">
                          -{formatInr(totals.itemDiscountTotal)}
                        </span>
                      </div>
                    )}
                    {totals.globalDiscountAmount > 0 && (
                      <div className="flex justify-between text-[#0d8a5e]">
                        <span>
                          Studio Discount ({pricingConfig.globalDiscountPercent}%)
                        </span>
                        <span className="font-mono-tabular">
                          -{formatInr(totals.globalDiscountAmount)}
                        </span>
                      </div>
                    )}
                    {totals.installationFeeInr > 0 && (
                      <div className="flex justify-between text-[#384364]">
                        <span>Installation Charge</span>
                        <span className="font-mono-tabular text-[#0b1026]">
                          {formatInr(totals.installationFeeInr)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-[#0b1026]/10 text-[#0b1026] font-medium">
                      <span>Taxable Value</span>
                      <span className="font-mono-tabular">
                        {formatInr(totals.taxableValue)}
                      </span>
                    </div>
                    {pricingConfig.gstMode === 'CGST_SGST' && (
                      <>
                        <div className="flex justify-between text-[#384364]">
                          <span>CGST ({pricingConfig.gstPercent / 2}%)</span>
                          <span className="font-mono-tabular text-[#0b1026]">
                            {formatInr(totals.cgst)}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#384364]">
                          <span>SGST ({pricingConfig.gstPercent / 2}%)</span>
                          <span className="font-mono-tabular text-[#0b1026]">
                            {formatInr(totals.sgst)}
                          </span>
                        </div>
                      </>
                    )}
                    {pricingConfig.gstMode === 'IGST' && (
                      <div className="flex justify-between text-[#384364]">
                        <span>IGST ({pricingConfig.gstPercent}%)</span>
                        <span className="font-mono-tabular text-[#0b1026]">
                          {formatInr(totals.igst)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#0b1026]/15">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#0b1026]">
                        Grand Total
                      </span>
                      <span className="font-mono-tabular text-lg font-medium text-accent">
                        {formatInr(totals.grandTotal)}
                      </span>
                    </div>
                    <p className="text-xs text-[#384364] mt-1 leading-snug">
                      {amountInIndianWords(totals.grandTotal)}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>

          <footer className="pt-3 border-t border-[#0b1026]/8 flex items-end justify-between text-xs text-[#384364]">
            <div>
              {slice.showSummaryBlock ? (
                <div className="flex items-center gap-8">
                  <div>
                    <div className="w-36 border-b border-[#0b1026]/20 mb-1" />
                    <span>Authorized Studio Signatory</span>
                  </div>
                  <div>
                    <div className="w-36 border-b border-[#0b1026]/20 mb-1" />
                    <span>Client Acceptance</span>
                  </div>
                </div>
              ) : (
                <span>{studio.studioName || 'Lumina Studio'} · Price Quote</span>
              )}
            </div>
            <span className="font-mono-tabular">
              Page {slice.pageIndex + 1} of {totalPages}
            </span>
          </footer>
        </article>
      ))}
    </div>
  );
};
