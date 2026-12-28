import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import { PublicCardSurface } from '../components/PublicCardSurface';
import { usePublicCard } from '../hooks/useCards';
import { SKTI_LOGO_RELATIVE_PATH } from '../lib/qr';
import { isDemoMode } from '../services/apiClient';

interface PublicCardPageProps {
  slug: string;
}

export function PublicCardPage({ slug }: PublicCardPageProps) {
  const { status, card, error, errorCode, cachedAt, isOfflineCached, retry } = usePublicCard(slug);
  const isNetworkFailure = status === 'offline' || errorCode === 'NETWORK_ERROR';

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6 sm:py-10">
      <main className="mx-auto w-full max-w-[440px]">
        {isDemoMode && (
          <div className="mb-3 rounded-xl border border-soft-sage bg-teal-mist px-3 py-2 text-center text-[11px] font-medium text-teal-dark">
            Local Demo Mode: synthetic Demo Data
          </div>
        )}

        {isOfflineCached && cachedAt && (
          <div
            role="status"
            className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-soft-sage bg-surface px-3.5 py-2.5 text-xs text-deep-navy shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="h-4 w-4 shrink-0 text-teal-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">Offline cached view</p>
                <p className="text-[11px] text-ink-muted tabular-nums">
                  Saved {cachedAt.replace('T', ' ').slice(0, 16)} UTC
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={retry}
              className="skti-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-border-cool bg-canvas px-3 text-xs font-semibold text-teal-dark cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {status === 'loading' && (
          <div
            className="skti-card-surface overflow-hidden p-5"
            aria-label="Loading watcher card"
            aria-busy="true"
          >
            <div className="h-14 animate-pulse rounded-xl bg-teal-mist" />
            <div className="mt-4 flex justify-between">
              <div className="h-6 w-28 animate-pulse rounded-md bg-canvas" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-canvas" />
            </div>
            <div className="mt-3 h-7 w-3/4 animate-pulse rounded-md bg-canvas" />
            <div className="mt-5 space-y-2.5">
              <div className="h-12 animate-pulse rounded-[10px] bg-canvas" />
              <div className="h-12 animate-pulse rounded-[10px] bg-canvas" />
              <div className="h-12 animate-pulse rounded-[10px] bg-canvas" />
            </div>
          </div>
        )}

        {(status === 'success' || isOfflineCached) && card && (
          <PublicCardSurface card={card} animateMount />
        )}

        {(status === 'error' || (status === 'offline' && !card)) && (
          <section className="skti-card-surface p-6 text-center">
            <img
              src={SKTI_LOGO_RELATIVE_PATH}
              alt="SPMC SKTI seal"
              className="mx-auto mb-4 h-12 w-12 rounded-full border border-soft-sage bg-surface object-contain"
            />
            <div
              className={`mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full ${
                isNetworkFailure
                  ? 'bg-teal-mist text-teal-primary'
                  : 'bg-soft-crimson text-renal-crimson'
              }`}
            >
              {isNetworkFailure ? (
                <WifiOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <h1 className="text-lg font-bold text-deep-navy">
              {isNetworkFailure ? 'Connection Unavailable' : 'Pass Not Found'}
            </h1>
            <p className="mt-1.5 text-sm text-ink-body">
              {isNetworkFailure
                ? 'Could not reach the SKTI server and no cached copy is saved on this device. Reconnect and tap Retry.'
                : error ?? 'This watcher card link could not be loaded.'}
            </p>
            <p className="mt-2 font-mono text-xs text-ink-muted tabular-nums">#/c/{slug}</p>
            <button
              type="button"
              onClick={retry}
              className="skti-press mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-teal-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try Again
            </button>
          </section>
        )}

        <footer className="mt-6 text-center text-[11px] leading-relaxed text-ink-muted">
          <p className="font-semibold text-ink-body">
            Southern Philippines Medical Center · SKTI
          </p>
          <p className="mt-0.5">
            Reusable digital watcher pass. No personal photos stored on this card.
          </p>
          <a
            href="#/admin/login"
            className="mt-2 inline-block font-medium text-teal-primary hover:underline"
          >
            Staff Admin Sign In
          </a>
        </footer>
      </main>
    </div>
  );
}
