import React from 'react';
import { ArrowRight, FileText, ImagePlus, ShieldCheck } from 'lucide-react';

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
    <div className="min-h-screen bg-[#FBF9F5] text-[#1F1B16] flex flex-col justify-between px-6 py-8 md:px-12">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <span className="font-display text-2xl font-semibold tracking-tight text-[#1F1B16] whitespace-nowrap">
          Lumina Atelier
        </span>
        <button
          type="button"
          onClick={() => void onSignIn()}
          disabled={isSigningIn}
          className="rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-60 text-white px-6 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main className="max-w-6xl w-full mx-auto my-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-wide text-[#9A6B2F] mb-4">
            Architectural Lighting Studio · Quotation Suite
          </p>
          <h1
            className="font-display text-4xl md:text-6xl font-semibold text-[#1F1B16] leading-[1.06] mb-6"
            style={{ textWrap: 'balance' }}
          >
            Sculptural lighting proposals, priced and exported in minutes.
          </h1>
          <p className="text-base text-[#6E6559] leading-relaxed max-w-xl mb-8">
            Upload your luminaire photography, calculate INR and GST totals automatically, and send curved architectural PDF proposals synced securely to your cloud studio library.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={isSigningIn}
              className="inline-flex items-center gap-3 rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-60 text-white px-8 py-4 text-sm font-semibold transition-colors shadow-sm whitespace-nowrap"
            >
              <span>{isSigningIn ? 'Connecting your studio...' : 'Sign in with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {authError && (
            <p className="mt-4 text-sm text-[#B33A3A] bg-[#B33A3A]/10 rounded-2xl px-4 py-3 max-w-md">
              {authError}
            </p>
          )}

          <div className="mt-10 pt-8 border-t border-[#1F1B16]/10 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1B16] mb-1">
                <ImagePlus className="w-4 h-4 text-[#9A6B2F]" />
                <span>Product Photo Upload</span>
              </div>
              <p className="text-xs text-[#6E6559] leading-relaxed">
                Drop fixture photos directly into quotes or your reusable studio catalog.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1B16] mb-1">
                <FileText className="w-4 h-4 text-[#9A6B2F]" />
                <span>Curved A4 PDFs</span>
              </div>
              <p className="text-xs text-[#6E6559] leading-relaxed">
                Export warm cream-and-brass client proposals with automated CGST, SGST, and IGST.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1B16] mb-1">
                <ShieldCheck className="w-4 h-4 text-[#9A6B2F]" />
                <span>Multi-Device Sync</span>
              </div>
              <p className="text-xs text-[#6E6559] leading-relaxed">
                Every draft, saved fixture, and studio profile syncs across your devices.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex items-center">
          <div className="w-full bg-[#F3EFE6] rounded-[40px] p-6 md:p-8 border border-[#1F1B16]/10">
            <div className="bg-white rounded-[32px] p-6 border border-[#1F1B16]/8 shadow-sm">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1F1B16]/8">
                <div>
                  <p className="font-display text-2xl font-semibold text-[#1F1B16]">
                    Lumina Atelier
                  </p>
                  <p className="text-xs text-[#6E6559] mt-0.5">
                    Quotation Proposal · LA-2026-104
                  </p>
                </div>
                <span className="text-xs font-medium text-[#9A6B2F] bg-[#EFE5D3] rounded-full px-3.5 py-1.5 whitespace-nowrap">
                  INR · GST 18%
                </span>
              </div>

              <div className="py-5 space-y-3">
                <div className="flex items-center gap-4 bg-[#FBF9F5] rounded-[22px] p-3.5 border border-[#1F1B16]/6">
                  <div className="w-14 h-14 rounded-t-full rounded-b-[14px] bg-[#EFE5D3] border border-[#9A6B2F]/25 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" aria-hidden="true">
                      <path d="M24 6V16" stroke="#1F1B16" strokeWidth="1.6" strokeLinecap="round" />
                      <path d="M11 30C11 20 17 15 24 15C31 15 37 20 37 30H11Z" fill="#FFFFFF" stroke="#9A6B2F" strokeWidth="1.6" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1F1B16] truncate">
                      Aurelia Spun Brass Pendant
                    </p>
                    <p className="text-xs text-[#6E6559] mt-0.5">
                      Qty 4 · 2700K · Brushed Brass
                    </p>
                  </div>
                  <p className="font-mono-tabular text-sm font-semibold text-[#1F1B16] whitespace-nowrap">
                    ₹98,000.00
                  </p>
                </div>

                <div className="flex items-center gap-4 bg-[#FBF9F5] rounded-[22px] p-3.5 border border-[#1F1B16]/6">
                  <div className="w-14 h-14 rounded-t-full rounded-b-[14px] bg-[#EFE5D3] border border-[#9A6B2F]/25 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" aria-hidden="true">
                      <path d="M15 10V38" stroke="#1F1B16" strokeWidth="1.7" strokeLinecap="round" />
                      <path d="M22 30C22 20 26 14 32 14C37 14 38 21 38 30H22Z" fill="#FFFFFF" stroke="#9A6B2F" strokeWidth="1.6" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1F1B16] truncate">
                      Vespera Alabaster Sconce
                    </p>
                    <p className="text-xs text-[#6E6559] mt-0.5">
                      Qty 6 · Spanish Alabaster
                    </p>
                  </div>
                  <p className="font-mono-tabular text-sm font-semibold text-[#1F1B16] whitespace-nowrap">
                    ₹1,00,800.00
                  </p>
                </div>
              </div>

              <div className="bg-[#F3EFE6] rounded-[24px] p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#6E6559]">Grand Total (Incl. 18% GST)</p>
                  <p className="text-[11px] text-[#6E6559] mt-0.5">CGST 9% + SGST 9%</p>
                </div>
                <p className="font-mono-tabular text-xl font-semibold text-[#1F1B16]">
                  ₹2,34,584.00
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-xs text-[#6E6559] flex items-center justify-between pt-4 border-t border-[#1F1B16]/8">
        <span>Lumina Atelier Quotation Workspace</span>
        <span>Cloud-synced with Google Sign-In</span>
      </footer>
    </div>
  );
};
