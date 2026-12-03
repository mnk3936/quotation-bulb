import React from 'react';
import { Download, Loader2 } from 'lucide-react';

export type AppView = 'builder' | 'quotes' | 'catalog' | 'profile';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onExportPdf: () => void;
  isExportingPdf: boolean;
  studioName: string;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'builder', label: 'Quote Builder' },
  { id: 'quotes', label: 'Saved Quotes' },
  { id: 'catalog', label: 'Fixture Catalog' },
  { id: 'profile', label: 'Studio Profile' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onExportPdf,
  isExportingPdf,
  studioName,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#1F1B16]/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-18 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('builder')}
          className="font-display text-2xl font-semibold tracking-tight text-[#1F1B16] whitespace-nowrap shrink-0 text-left hover:text-[#9A6B2F] transition-colors truncate max-w-[240px]"
        >
          {studioName || 'Lumina Atelier'}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#1F1B16]'
                    : 'text-[#6E6559] hover:text-[#1F1B16]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-full bg-[#9A6B2F]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-2 rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-65 text-white px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isExportingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="md:hidden flex items-center gap-2 px-4 pb-3 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#1F1B16] text-white'
                  : 'bg-[#F3EFE6] text-[#6E6559] hover:text-[#1F1B16]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
