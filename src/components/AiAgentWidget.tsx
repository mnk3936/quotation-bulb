import React from 'react';
import { Lock, Send, X } from 'lucide-react';
import { Button } from './Button';
import { GeminiLogo } from './GeminiLogo';

interface AiAgentWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
  onNotify: (message: string, isError?: boolean) => void;
  offsetRightSidebar?: boolean;
}

const PAID_CAPABILITIES = [
  'Create full quotes automatically from client messages',
  'Match product prices and details from your Catalog',
  'Write short quote summaries to send to clients',
];

/**
 * AI Agent launcher and paid-plan gated preview popup.
 */
export const AiAgentWidget: React.FC<AiAgentWidgetProps> = ({
  isOpen,
  onClose,
  onToggle,
  onNotify,
  offsetRightSidebar = false,
}) => {
  const rightPosClass = offsetRightSidebar ? 'right-4 md:right-72' : 'right-4 md:right-5';

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          className={`fixed bottom-[calc(6.75rem+env(safe-area-inset-bottom))] md:bottom-20 ${rightPosClass} z-50 w-[calc(100vw-2rem)] sm:w-96 rounded-2xl bg-card border border-hairline-strong shadow-[var(--preview-shadow)] overflow-hidden`}
          role="dialog"
          aria-modal="false"
          aria-label="AI Agent paid feature preview"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-accent text-accent-fg flex items-center justify-center shrink-0">
                <GeminiLogo className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm font-medium text-primary truncate">
                    AI Agent
                  </p>
                  <span className="rounded-full bg-accent-soft text-accent-ink border border-accent-soft-strong px-2 py-0.5 text-[10px] font-medium whitespace-nowrap">
                    Paid Plan
                  </span>
                </div>
                <p className="text-[11px] text-muted truncate">
                  Smart Quote Helper
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Agent"
              className="w-8 h-8 rounded-full bg-card hover:bg-raised border border-hairline hover:border-hairline-strong flex items-center justify-center text-secondary hover:text-primary transition-colors duration-150 shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Paid Feature Lock Notice */}
          <div className="p-5 space-y-4 bg-page/40">
            <div className="rounded-xl bg-card border border-hairline p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-primary">
                <Lock className="w-4 h-4 text-accent-ink shrink-0" strokeWidth={1.6} />
                <span>Only available on a Paid Plan</span>
              </div>
              <p className="text-xs text-secondary leading-relaxed">
                AI Agent is a paid feature and will only turn on when you have an active paid plan.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium text-muted">
                Included when activated
              </p>
              <ul className="space-y-1.5">
                {PAID_CAPABILITIES.map((cap) => (
                  <li
                    key={cap}
                    className="rounded-xl bg-raised/50 border border-hairline px-3 py-2 text-xs text-secondary flex items-center gap-2 opacity-80"
                  >
                    <Lock className="w-3 h-3 text-muted shrink-0" strokeWidth={1.5} />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Locked Dummy Prompt Box */}
            <div className="flex items-center gap-2 rounded-full bg-input border border-hairline px-3 py-1.5 opacity-60">
              <input
                type="text"
                disabled
                value=""
                readOnly
                placeholder="Upgrade to Paid Plan to ask AI Agent..."
                aria-label="AI Agent prompt (locked)"
                className="flex-1 min-w-0 bg-transparent text-xs text-muted placeholder:text-muted focus:outline-none cursor-not-allowed"
              />
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-full bg-raised border border-hairline flex items-center justify-center text-muted shrink-0"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
              </span>
            </div>

            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() =>
                onNotify('AI Agent is a paid feature and will only activate in the Paid Plan.')
              }
            >
              <Lock className="w-4 h-4" strokeWidth={1.5} />
              <span>Upgrade to Paid Plan</span>
            </Button>
          </div>
        </div>
      )}

      {/* Floating Bottom-Right Corner Button (Desktop only; lives in mobile menu bar on < md) */}
      <div className={`hidden md:block fixed bottom-5 ${rightPosClass} z-40`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-label="Open AI Agent (Paid Plan feature)"
          className="rounded-full bg-card hover:bg-raised text-primary border border-hairline-strong hover:border-accent shadow-[var(--preview-shadow)] pl-2 pr-4 py-2 inline-flex items-center gap-2.5 transition-colors duration-150 cursor-pointer"
        >
          <span className="w-8 h-8 rounded-full bg-accent text-accent-fg flex items-center justify-center shrink-0">
            <GeminiLogo className="w-4 h-4" />
          </span>
          <span className="font-display text-sm font-medium whitespace-nowrap">
            AI Agent
          </span>
          <span className="rounded-full bg-raised border border-hairline px-2 py-0.5 text-[10px] font-medium text-accent-ink inline-flex items-center gap-1 whitespace-nowrap">
            <Lock className="w-2.5 h-2.5" strokeWidth={1.6} />
            <span>Pro</span>
          </span>
        </button>
      </div>
    </>
  );
};
