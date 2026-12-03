import React from 'react';
import {
  BookOpen,
  Download,
  FileText,
  Home,
  Loader2,
  Plus,
  Settings,
} from 'lucide-react';
import { Button } from './Button';
import { GeminiLogo } from './GeminiLogo';

export type AppView = 'home' | 'builder' | 'catalog';

export type DashboardMenuPosition = 'top' | 'left' | 'right';

// Flip between 'top', 'left', or 'right' to reposition the dashboard menu.
export const DASHBOARD_MENU_POSITION = 'left' as DashboardMenuPosition;

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenSettings: () => void;
  isSettingsOpen: boolean;
  isAiAgentOpen: boolean;
  onToggleAiAgent: () => void;
  onNewQuote: () => void;
  onExportPdf: () => void;
  isExportingPdf: boolean;
  studioName: string;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'builder', label: 'Quote Builder', icon: FileText },
  { id: 'catalog', label: 'Catalog', icon: BookOpen },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onOpenSettings,
  isSettingsOpen,
  isAiAgentOpen,
  onToggleAiAgent,
  onNewQuote,
  onExportPdf,
  isExportingPdf,
  studioName,
}) => {
  const showPdfCta = activeView === 'builder';
  const isLeftSidebar = DASHBOARD_MENU_POSITION === 'left';
  const isRightSidebar = DASHBOARD_MENU_POSITION === 'right';
  const isSidebar = isLeftSidebar || isRightSidebar;
  const activeNavIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeView)
  );
  const activeMobileSlot = isAiAgentOpen ? NAV_ITEMS.length : activeNavIndex;

  const topHeader = (
    <header
      className={`shrink-0 z-30 bg-topbar border-b border-hairline ${
        isSidebar ? 'md:hidden' : ''
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-base sm:text-lg font-medium text-primary whitespace-nowrap shrink-0 text-left hover:opacity-80 transition-opacity duration-150 truncate max-w-[200px] sm:max-w-[240px]"
        >
          {studioName || 'Lumina Studio'}
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-primary'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenSettings}
            aria-label="Open studio settings"
            aria-expanded={isSettingsOpen}
            className={isSettingsOpen ? 'border-accent bg-raised text-primary' : ''}
          >
            <Settings className="w-4 h-4 text-secondary" strokeWidth={1.5} />
            <span className="hidden sm:inline">Settings</span>
          </Button>
          {showPdfCta ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onExportPdf}
              disabled={isExportingPdf}
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Download className="w-4 h-4" strokeWidth={1.5} />
              )}
              <span>{isExportingPdf ? 'Generating PDF' : 'Download PDF'}</span>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={onNewQuote}
              className="hidden md:inline-flex"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>New Quote</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );

  const mobileBottomNav = (
    <>
      <div
        aria-hidden="true"
        className="md:hidden fixed bottom-0 inset-x-0 h-32 z-30 pointer-events-none mobile-bottom-fade"
      />
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-[calc(1.75rem+env(safe-area-inset-bottom))] inset-x-4 z-40 flex items-center justify-center gap-3 pointer-events-none"
      >
        {/* Main menu items + AI Agent inside one wide curved pill card (icons only + fluid slider) */}
        <div className="pointer-events-auto flex-1 max-w-[300px] bg-card/95 backdrop-blur-md border border-hairline-strong shadow-[var(--preview-shadow)] rounded-full p-1.5">
          <div className="relative grid grid-cols-4 gap-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-full bg-accent shadow-sm ease-fluid-pill will-change-transform"
              style={{
                width: 'calc((100% - 12px) / 4)',
                transform: `translate3d(calc(${activeMobileSlot} * (100% + 4px)), 0, 0)`,
              }}
            />
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id && !isAiAgentOpen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  title={item.label}
                  className={`relative z-10 w-full h-12 rounded-full flex items-center justify-center transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? 'text-accent-fg'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </button>
              );
            })}
            <button
              type="button"
              onClick={onToggleAiAgent}
              aria-label="AI Agent (Paid Plan)"
              aria-expanded={isAiAgentOpen}
              title="AI Agent (Paid Plan)"
              className={`relative z-10 w-full h-12 rounded-full flex items-center justify-center transition-colors duration-200 cursor-pointer ${
                isAiAgentOpen
                  ? 'text-accent-fg'
                  : 'text-accent-ink hover:text-primary'
              }`}
            >
              <GeminiLogo className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Last card: big curved Plus button for New Quote */}
        <button
          type="button"
          onClick={onNewQuote}
          aria-label="New Quote"
          title="New Quote"
          className="pointer-events-auto w-[60px] h-[60px] rounded-full bg-accent hover:bg-accent-hover text-accent-fg border border-accent/60 shadow-[var(--preview-shadow)] flex items-center justify-center transition-colors duration-150 active:scale-[0.97] cursor-pointer shrink-0"
        >
          <Plus className="w-6 h-6" strokeWidth={2} />
        </button>
      </nav>
    </>
  );

  if (!isSidebar) {
    return (
      <>
        {topHeader}
        {mobileBottomNav}
      </>
    );
  }

  return (
    <>
      {topHeader}
      {mobileBottomNav}

      {/* Vertical Dashboard Menu (Desktop Left or Right) */}
      <aside
        aria-label="Workspace menu"
        className={`hidden md:flex md:flex-col md:justify-between md:w-64 shrink-0 z-30 bg-topbar border-hairline p-5 gap-6 ${
          isLeftSidebar ? 'md:order-1 border-r' : 'md:order-2 border-l'
        }`}
      >
        <div className="space-y-6">
          <div className="pb-4 border-b border-hairline">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-lg font-medium text-primary text-left hover:opacity-80 transition-opacity duration-150 truncate block w-full"
            >
              {studioName || 'Lumina Studio'}
            </button>
            <p className="text-[11px] text-muted mt-1">Dashboard Menu</p>
          </div>

          {showPdfCta ? (
            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={onExportPdf}
              disabled={isExportingPdf}
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Download className="w-4 h-4" strokeWidth={1.5} />
              )}
              <span>{isExportingPdf ? 'Generating PDF' : 'Download PDF'}</span>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={onNewQuote}
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>New Quote</span>
            </Button>
          )}

          <nav className="relative flex flex-col gap-2" aria-label="Sidebar navigation">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 top-0 h-10 rounded-full bg-raised border border-accent/55 ease-fluid-pill will-change-transform"
              style={{
                transform: `translate3d(0, ${activeNavIndex * 48}px, 0)`,
              }}
            />
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative z-10 w-full h-10 px-4 rounded-full border text-sm font-medium flex items-center justify-between gap-3 transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? 'border-transparent text-primary'
                      : 'bg-card/60 hover:bg-raised/60 border-hairline hover:border-hairline-strong text-secondary hover:text-primary'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                        isActive ? 'text-accent-ink' : 'text-muted'
                      }`}
                      strokeWidth={1.6}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-accent shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-hairline">
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={onOpenSettings}
            aria-label="Open studio settings"
            aria-expanded={isSettingsOpen}
            className={
              isSettingsOpen
                ? 'border-accent bg-raised text-primary justify-start'
                : 'justify-start'
            }
          >
            <Settings className="w-4 h-4 text-secondary" strokeWidth={1.5} />
            <span>Settings</span>
          </Button>
        </div>
      </aside>
    </>
  );
};
