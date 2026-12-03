import React from 'react';
import { ArrowRight, FileText, ImagePlus, Layers } from 'lucide-react';
import { Button } from './Button';

interface AuthLandingProps {
  onSignIn: () => Promise<void>;
  isSigningIn: boolean;
  authError: string | null;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  onSignIn,
  isSigningIn,
  authError,
}) => {
  return (
    <div className="h-screen overflow-y-auto bg-page text-primary flex flex-col justify-between px-6 py-6 md:px-12">
      <header className="max-w-6xl w-full mx-auto h-12 flex items-center justify-between gap-6">
        <span className="font-display text-lg font-medium text-primary whitespace-nowrap shrink-0">
          Lumina Atelier
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void onSignIn()}
          disabled={isSigningIn}
        >
          <span>{isSigningIn ? 'Signing in' : 'Sign in'}</span>
        </Button>
      </header>

      <main className="max-w-6xl w-full mx-auto my-8 lg:my-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium text-secondary mb-3">
            Lighting Business · Quote Maker
          </p>
          <h1
            className="font-display text-4xl md:text-5xl font-medium text-primary leading-[1.06] tracking-[-0.02em] mb-4"
            style={{ textWrap: 'balance' }}
          >
            Simple quotes and product catalogs for lighting stores
          </h1>
          <p className="text-base text-secondary leading-relaxed max-w-lg mb-6">
            Add product photos, calculate GST totals, save your product list, and download clean A4 PDF quotes for your clients.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="primary"
              size="lg"
              onClick={() => void onSignIn()}
              disabled={isSigningIn}
            >
              <span>{isSigningIn ? 'Connecting studio' : 'Sign in with Google'}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Button>
          </div>

          {authError && (
            <p className="mt-4 text-sm text-negative bg-negative-soft border border-negative-border rounded-lg px-4 py-3 max-w-md">
              {authError}
            </p>
          )}

          <div className="mt-10 pt-6 border-t border-hairline grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-primary mb-1">
                <FileText className="w-4 h-4 text-muted shrink-0" strokeWidth={1.5} />
                <span>Quote Builder</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Make quotes with GST totals, paste items from chat, and download PDFs
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-primary mb-1">
                <ImagePlus className="w-4 h-4 text-muted shrink-0" strokeWidth={1.5} />
                <span>Product Catalog</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Save product photos, codes, finishes, and prices across devices
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-primary mb-1">
                <Layers className="w-4 h-4 text-muted shrink-0" strokeWidth={1.5} />
                <span>Saved Quotes</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Keep drafts, sent quotes, and approved orders organized in one place
              </p>
            </div>
          </div>
        </div>

        {/* Crisp white-paper specification sheet preview */}
        <div className="lg:col-span-6 flex items-center">
          <div className="w-full bg-[#ffffff] text-[#0b1026] rounded-2xl border border-hairline-strong p-6 shadow-[var(--preview-shadow)]">
            <div className="h-[2px] w-12 bg-accent mb-4" />
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#0b1026]/12">
              <div>
                <p className="font-display text-lg font-medium text-[#0b1026]">
                  Lumina Studio
                </p>
                <p className="font-mono-tabular text-xs text-[#384364] mt-1">
                  LA-2026-001 · Client Quote
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-[#0057ff] whitespace-nowrap pt-1">
                INR · GST 18%
              </span>
            </div>

            <div className="py-4 space-y-3">
              <div className="flex items-center gap-4 bg-[#f2f5fb] rounded-xl p-3 border border-[#0b1026]/10">
                <div className="w-12 h-12 rounded-lg bg-[#e8eef9] border border-[#0b1026]/12 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" aria-hidden="true">
                    <path d="M24 6V16" stroke="#0b1026" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M11 30C11 20 17 15 24 15C31 15 37 20 37 30H11Z" fill="#ffffff" stroke="var(--accent, #0057ff)" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#0b1026] truncate">
                    Brass Hanging Light
                  </p>
                  <p className="font-mono-tabular text-xs text-[#647194] mt-1">
                    Qty 4 · Warm Light · Brushed Brass
                  </p>
                </div>
                <p className="font-mono-tabular text-sm font-medium text-[#0b1026] whitespace-nowrap">
                  ₹98,000.00
                </p>
              </div>

              <div className="flex items-center gap-4 bg-[#f2f5fb] rounded-xl p-3 border border-[#0b1026]/10">
                <div className="w-12 h-12 rounded-lg bg-[#e8eef9] border border-[#0b1026]/12 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" aria-hidden="true">
                    <path d="M15 10V38" stroke="#0b1026" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M22 30C22 20 26 14 32 14C37 14 38 21 38 30H22Z" fill="#ffffff" stroke="var(--accent, #0057ff)" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#0b1026] truncate">
                    Stone Wall Light
                  </p>
                  <p className="font-mono-tabular text-xs text-[#647194] mt-1">
                    Qty 6 · Warm Light · Natural Stone
                  </p>
                </div>
                <p className="font-mono-tabular text-sm font-medium text-[#0b1026] whitespace-nowrap">
                  ₹1,00,800.00
                </p>
              </div>
            </div>

            <div className="bg-[#f2f5fb] rounded-xl p-4 border border-[#0057ff]/25 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#0b1026]">Grand Total (Incl. 18% GST)</p>
                <p className="font-mono-tabular text-xs text-[#384364] mt-1">CGST 9% + SGST 9%</p>
              </div>
              <p className="font-mono-tabular text-xl font-medium text-[#0057ff]">
                ₹2,34,584.00
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-xs text-muted flex items-center justify-between pt-4 border-t border-hairline">
        <span>Lumina Atelier Quotation Workspace</span>
        <span>Cloud-synced with Google Sign-In</span>
      </footer>
    </div>
  );
};
