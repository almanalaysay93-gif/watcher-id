import type { ReactNode } from 'react';
import { ClipboardList, CreditCard, LogOut, PlusCircle, WifiOff } from 'lucide-react';
import { SKTI_LOGO_RELATIVE_PATH } from '../lib/qr';
import { isDemoMode } from '../services/apiClient';

interface AdminShellProps {
  activeNav: 'directory' | 'new' | 'audit';
  isOnline: boolean;
  onSignOut: () => void;
  children: ReactNode;
}

export function AdminShell({
  activeNav,
  isOnline,
  onSignOut,
  children,
}: AdminShellProps) {
  const navItems: Array<{
    key: 'directory' | 'new' | 'audit';
    label: string;
    href: string;
    icon: typeof CreditCard;
  }> = [
    { key: 'directory', label: 'Cards', href: '#/admin', icon: CreditCard },
    { key: 'new', label: 'New Card', href: '#/admin/cards/new', icon: PlusCircle },
    { key: 'audit', label: 'Audit Log', href: '#/admin/audit', icon: ClipboardList },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {isDemoMode && (
        <div
          data-demo-banner
          className="no-print border-b border-soft-sage bg-teal-mist px-4 py-1.5 text-center text-xs font-medium text-teal-dark"
        >
          Local Demo Mode: data is stored in this browser with synthetic Demo Data. Set{' '}
          <span className="font-mono">VITE_GAS_WEB_APP_URL</span> for live Google Sheets.
        </div>
      )}

      {!isOnline && (
        <div
          role="alert"
          className="no-print flex items-center justify-center gap-2 border-b border-[#EBB4B6] bg-soft-crimson px-4 py-2 text-xs font-semibold text-renal-crimson"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Offline: reconnect to save admin changes.
        </div>
      )}

      <header
        data-admin-header
        className="no-print sticky top-0 z-30 border-b border-border-cool bg-surface"
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#/admin" className="flex items-center gap-2.5 min-w-0">
            <img
              src={SKTI_LOGO_RELATIVE_PATH}
              alt="SPMC SKTI seal"
              className="h-9 w-9 shrink-0 rounded-full border border-soft-sage bg-surface object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-deep-navy leading-tight">
                SKTI Watcher ID
              </p>
              <p className="truncate text-[11px] font-medium text-ink-muted">
                SPMC Admin Console
              </p>
            </div>
          </a>

          <nav aria-label="Admin navigation" className="flex items-center gap-1 sm:gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.key;
              return (
                <a
                  key={item.key}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`skti-press inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-mist text-teal-dark border border-[#B7D7DC]'
                      : 'text-ink-body border border-transparent hover:bg-canvas hover:text-deep-navy'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.key === 'new' ? 'New' : item.label}</span>
                </a>
              );
            })}

            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="skti-press ml-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-border-cool bg-surface px-3 py-1.5 text-sm font-semibold text-ink-body hover:bg-canvas cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="no-print border-t border-border-cool bg-surface/70 px-4 py-3 text-center text-[11px] text-ink-muted">
        Southern Philippines Medical Center · Kidney and Transplant Institute ·{' '}
        <span className="font-semibold text-ink-body">
          {isDemoMode ? 'Local Demo Mode' : 'Live Google Sheet'}
        </span>
      </footer>
    </div>
  );
}
