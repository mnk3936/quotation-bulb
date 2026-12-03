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

function paginateItems(items: QuoteLineItem[]): PageSlice[] {
  if (items.length <= 3) {
    return [
      {
        pageIndex: 0,
        items,
        startIndex: 0,
        showHeaderFull: true,
        showClientBlock: true,
        showSummaryBlock: true,
      },
    ];
  }

  const slices: PageSlice[] = [];
  const firstPageCount = 4;
  slices.push({
    pageIndex: 0,
    items: items.slice(0, firstPageCount),
    startIndex: 0,
    showHeaderFull: true,
    showClientBlock: true,
    showSummaryBlock: false,
  });

  let cursor = firstPageCount;
  let pageIdx = 1;
  const itemsPerMiddlePage = 6;

  while (cursor < items.length) {
    const remaining = items.length - cursor;
    // Leave comfortable room for the summary + terms + signature block on the final page
    if (remaining <= 3) {
      slices.push({
        pageIndex: pageIdx,
        items: items.slice(cursor),
        startIndex: cursor,
        showHeaderFull: false,
        showClientBlock: false,
        showSummaryBlock: true,
      });
      cursor = items.length;
    } else {
      const take = Math.min(itemsPerMiddlePage, remaining);
      slices.push({
        pageIndex: pageIdx,
        items: items.slice(cursor, cursor + take),
        startIndex: cursor,
        showHeaderFull: false,
        showClientBlock: false,
        showSummaryBlock: false,
      });
      cursor += take;
      pageIdx += 1;
    }
  }

  // If the last page only carried items (4+ items on last page), append a clean summary page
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
  const pages = paginateItems(items);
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
            backgroundColor: '#FBF9F5',
            color: '#1F1B16',
          }}
          className="rounded-[34px] border border-[#1F1B16]/10 p-8 flex flex-col justify-between shadow-sm overflow-hidden shrink-0"
        >
          <div className="flex flex-col gap-5">
            {slice.showHeaderFull ? (
              <header className="bg-[#F3EFE6] rounded-[28px] px-7 py-6 border border-[#1F1B16]/8 flex items-start justify-between gap-6">
                <div className="flex items-center gap-4 min-w-0">
                  {studio.logoDataUrl ? (
                    <div className="w-16 h-16 rounded-[20px] bg-white border border-[#1F1B16]/10 overflow-hidden shrink-0 flex items-center justify-center p-1.5">
                      <img
                        src={studio.logoDataUrl}
                        alt={studio.studioName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain rounded-[14px]"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-t-full rounded-b-[18px] bg-[#EFE5D3] border border-[#9A6B2F]/35 shrink-0 flex items-center justify-center">
                      <span className="font-display text-2xl font-semibold text-[#9A6B2F]">
                        {(studio.studioName || 'L').slice(0, 1).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <h1 className="font-display text-[28px] leading-tight font-semibold text-[#1F1B16] truncate">
                      {studio.studioName || 'Lumina Atelier'}
                    </h1>
                    {studio.tagline && (
                      <p className="text-xs text-[#6E6559] mt-0.5 truncate">
                        {studio.tagline}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6E6559] mt-2">
                      {studio.gstin && (
                        <span className="font-mono-tabular text-[#1F1B16]">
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
                      <p className="text-[11px] text-[#6E6559] mt-1 line-clamp-2">
                        {studio.address}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="inline-block rounded-full bg-[#9A6B2F] text-white text-[11px] font-semibold px-4 py-1.5 tracking-wide">
                    Quotation
                  </span>
                  <p className="font-mono-tabular text-base font-semibold text-[#1F1B16] mt-2.5">
                    {quoteNumber || 'LA-DRAFT'}
                  </p>
                  <p className="text-[11px] text-[#6E6559] mt-1">
                    Issued {issueDate || '—'} · Valid {validUntil || '—'}
                  </p>
                  <p className="text-[11px] text-[#9A6B2F] font-medium mt-0.5">
                    Status: {status}
                  </p>
                </div>
              </header>
            ) : (
              <header className="bg-[#F3EFE6] rounded-[22px] px-6 py-3.5 border border-[#1F1B16]/8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-display text-xl font-semibold text-[#1F1B16]">
                    {studio.studioName || 'Lumina Atelier'}
                  </span>
                  <span className="text-xs text-[#6E6559]">·</span>
                  <span className="text-xs text-[#6E6559]">
                    {clientCompany || clientName || 'Client Proposal'}
                  </span>
                </div>
                <span className="font-mono-tabular text-xs font-medium text-[#9A6B2F]">
                  {quoteNumber} · Schedule Continuation
                </span>
              </header>
            )}

            {slice.showClientBlock && (
              <section className="bg-white rounded-[24px] px-6 py-4 border border-[#1F1B16]/8 grid grid-cols-12 gap-4">
                <div className="col-span-7">
                  <p className="text-[11px] font-semibold text-[#9A6B2F] mb-1">
                    Prepared For
                  </p>
                  <p className="text-sm font-semibold text-[#1F1B16]">
                    {clientName || 'Client Name'}
                    {clientCompany ? ` · ${clientCompany}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6E6559] mt-1">
                    {clientPhone && <span>{clientPhone}</span>}
                    {clientPhone && clientEmail && <span aria-hidden="true">·</span>}
                    {clientEmail && <span>{clientEmail}</span>}
                  </div>
                  {siteAddress && (
                    <p className="text-xs text-[#6E6559] mt-1 line-clamp-2">
                      Site: {siteAddress}
                    </p>
                  )}
                </div>
                <div className="col-span-5 bg-[#FBF9F5] rounded-[18px] px-4 py-3 border border-[#1F1B16]/6 flex flex-col justify-center">
                  <p className="text-[11px] text-[#6E6559]">Total Proposal Value</p>
                  <p className="font-mono-tabular text-xl font-semibold text-[#1F1B16] mt-0.5">
                    {formatInr(totals.grandTotal)}
                  </p>
                  <p className="text-[11px] text-[#6E6559] mt-0.5">
                    {items.length} {items.length === 1 ? 'Fixture' : 'Fixtures'} ·{' '}
                    {pricingConfig.gstMode === 'NONE'
                      ? 'Excluding GST'
                      : `Incl. ${pricingConfig.gstPercent}% GST`}
                  </p>
                </div>
              </section>
            )}

            {slice.items.length > 0 && (
              <section className="bg-white rounded-[26px] p-4 border border-[#1F1B16]/8">
                <div className="grid grid-cols-12 gap-3 px-3 pb-2.5 text-[11px] font-semibold text-[#6E6559] border-b border-[#1F1B16]/8">
                  <div className="col-span-6">Luminaire & Specifications</div>
                  <div className="col-span-1 text-center">Qty</div>
                  <div className="col-span-2 text-right">Rate (₹)</div>
                  <div className="col-span-1 text-right">Disc</div>
                  <div className="col-span-2 text-right">Amount (₹)</div>
                </div>

                <div className="mt-2.5 space-y-2.5">
                  {slice.items.map((item, idx) => {
                    const { net } = computeLineItemAmounts(item);
                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-12 gap-3 items-center bg-[#FBF9F5] rounded-[20px] px-3 py-2.5 border border-[#1F1B16]/6"
                      >
                        <div className="col-span-6 flex items-center gap-3 min-w-0">
                          <FixtureThumb
                            imageDataUrl={item.imageDataUrl}
                            name={item.name}
                            category={item.category}
                            sizeClass="w-14 h-14"
                            roundedClass="rounded-[15px]"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] text-[#9A6B2F] font-medium truncate">
                              {String(slice.startIndex + idx + 1).padStart(2, '0')} · {item.category}
                              {item.sku ? ` · ${item.sku}` : ''}
                            </p>
                            <p className="text-xs font-semibold text-[#1F1B16] truncate mt-0.5">
                              {item.name}
                            </p>
                            {item.specs && (
                              <p className="text-[11px] text-[#6E6559] line-clamp-2 leading-snug mt-0.5">
                                {item.specs}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="col-span-1 text-center font-mono-tabular text-xs font-medium text-[#1F1B16]">
                          {item.quantity}
                        </div>
                        <div className="col-span-2 text-right font-mono-tabular text-xs text-[#1F1B16]">
                          {formatInr(item.unitPriceInr)}
                        </div>
                        <div className="col-span-1 text-right font-mono-tabular text-xs text-[#6E6559]">
                          {item.discountPercent > 0 ? `${item.discountPercent}%` : '—'}
                        </div>
                        <div className="col-span-2 text-right font-mono-tabular text-xs font-semibold text-[#1F1B16]">
                          {formatInr(net)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {slice.items.length === 0 && slice.showHeaderFull && (
              <div className="bg-white rounded-[26px] p-10 border border-dashed border-[#1F1B16]/15 text-center">
                <p className="font-display text-xl font-semibold text-[#1F1B16]">
                  Your fixture schedule is ready
                </p>
                <p className="text-xs text-[#6E6559] mt-1">
                  Add luminaires or upload product images in the editor to populate this proposal sheet.
                </p>
              </div>
            )}

            {slice.showSummaryBlock && (
              <section className="grid grid-cols-12 gap-4">
                <div className="col-span-7 bg-white rounded-[24px] p-5 border border-[#1F1B16]/8 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#9A6B2F] mb-1">
                      Terms & Payment Notes
                    </p>
                    <p className="text-[11px] text-[#6E6559] whitespace-pre-line leading-relaxed line-clamp-6">
                      {notes || studio.defaultTerms || 'Standard studio terms apply.'}
                    </p>
                  </div>
                  {studio.bankDetails && (
                    <div className="bg-[#FBF9F5] rounded-[16px] px-3.5 py-2.5 border border-[#1F1B16]/6">
                      <p className="text-[10px] font-semibold text-[#1F1B16] mb-0.5">
                        Studio Bank & UPI Details
                      </p>
                      <p className="text-[10px] text-[#6E6559] whitespace-pre-line leading-snug line-clamp-3">
                        {studio.bankDetails}
                      </p>
                    </div>
                  )}
                </div>

                <div className="col-span-5 bg-[#F3EFE6] rounded-[24px] p-5 border border-[#1F1B16]/8 flex flex-col justify-between">
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[#6E6559]">
                      <span>Gross Subtotal</span>
                      <span className="font-mono-tabular text-[#1F1B16]">
                        {formatInr(totals.subtotal)}
                      </span>
                    </div>
                    {totals.itemDiscountTotal > 0 && (
                      <div className="flex justify-between text-[#2F6F4E]">
                        <span>Line Item Discounts</span>
                        <span className="font-mono-tabular">
                          -{formatInr(totals.itemDiscountTotal)}
                        </span>
                      </div>
                    )}
                    {totals.globalDiscountAmount > 0 && (
                      <div className="flex justify-between text-[#2F6F4E]">
                        <span>
                          Studio Discount ({pricingConfig.globalDiscountPercent}%)
                        </span>
                        <span className="font-mono-tabular">
                          -{formatInr(totals.globalDiscountAmount)}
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
                    <div className="flex justify-between pt-2 border-t border-[#1F1B16]/10 text-[#1F1B16] font-medium">
                      <span>Taxable Value</span>
                      <span className="font-mono-tabular">
                        {formatInr(totals.taxableValue)}
                      </span>
                    </div>
                    {pricingConfig.gstMode === 'CGST_SGST' && (
                      <>
                        <div className="flex justify-between text-[#6E6559]">
                          <span>CGST ({pricingConfig.gstPercent / 2}%)</span>
                          <span className="font-mono-tabular text-[#1F1B16]">
                            {formatInr(totals.cgst)}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#6E6559]">
                          <span>SGST ({pricingConfig.gstPercent / 2}%)</span>
                          <span className="font-mono-tabular text-[#1F1B16]">
                            {formatInr(totals.sgst)}
                          </span>
                        </div>
                      </>
                    )}
                    {pricingConfig.gstMode === 'IGST' && (
                      <div className="flex justify-between text-[#6E6559]">
                        <span>IGST ({pricingConfig.gstPercent}%)</span>
                        <span className="font-mono-tabular text-[#1F1B16]">
                          {formatInr(totals.igst)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#1F1B16]/15">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F1B16]">
                        Grand Total
                      </span>
                      <span className="font-mono-tabular text-lg font-semibold text-[#9A6B2F]">
                        {formatInr(totals.grandTotal)}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#6E6559] mt-1 leading-snug">
                      {amountInIndianWords(totals.grandTotal)}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>

          <footer className="pt-4 border-t border-[#1F1B16]/8 flex items-end justify-between text-[11px] text-[#6E6559]">
            <div>
              {slice.showSummaryBlock ? (
                <div className="flex items-center gap-8">
                  <div>
                    <div className="w-36 border-b border-[#1F1B16]/20 mb-1" />
                    <span>Authorized Studio Signatory</span>
                  </div>
                  <div>
                    <div className="w-36 border-b border-[#1F1B16]/20 mb-1" />
                    <span>Client Acceptance</span>
                  </div>
                </div>
              ) : (
                <span>{studio.studioName || 'Lumina Atelier'} · Lighting Schedule</span>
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
