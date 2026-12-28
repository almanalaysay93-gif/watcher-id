import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { SKTI_LOGO_RELATIVE_PATH } from '../lib/qr';

interface AdminLoginPageProps {
  isDemoMode: boolean;
  isSubmitting: boolean;
  authError: string | null;
  expiredNotice: string | null;
  onLogin: (username: string, password: string) => Promise<void>;
  onEnterDemoAdmin: () => Promise<void>;
}

export function AdminLoginPage({
  isDemoMode,
  isSubmitting,
  authError,
  expiredNotice,
  onLogin,
  onEnterDemoAdmin,
}: AdminLoginPageProps) {
  const [username, setUsername] = useState('skti');
  const [password, setPassword] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onLogin(username.trim(), password);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4">
      <main className="w-full max-w-md">
        <section className="skti-card-surface overflow-hidden ring-1 ring-soft-sage/70">
          <div className="border-b border-soft-sage bg-teal-primary px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="rounded-full border border-soft-sage bg-surface p-0.5">
                <img
                  src={SKTI_LOGO_RELATIVE_PATH}
                  alt="SPMC SKTI seal"
                  className="h-12 w-12 rounded-full object-contain bg-surface"
                />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-teal-mist">
                  SPMC · Kidney &amp; Transplant Institute
                </p>
                <h1 className="text-lg font-bold leading-tight">SKTI Watcher ID Admin</h1>
              </div>
            </div>
          </div>

          <div className="p-6">
            {isDemoMode && (
              <div className="mb-5 rounded-xl border border-soft-sage bg-teal-mist p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-teal-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-deep-navy">Local Demo Mode</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-body">
                      No live Google Apps Script URL is configured. Changes are saved locally in
                      this browser using synthetic Demo Data.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onEnterDemoAdmin()}
                  className="skti-press mt-3.5 flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-teal-primary px-4 py-2 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Opening demo...' : 'Enter Local Demo Admin'}
                </button>
              </div>
            )}

            {expiredNotice && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#EBB4B6] bg-soft-crimson px-3.5 py-2.5 text-xs font-medium text-renal-crimson"
              >
                {expiredNotice}
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#EBB4B6] bg-soft-crimson px-3.5 py-2.5 text-xs font-medium text-renal-crimson"
              >
                {authError}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label htmlFor="admin-username" className="block text-[13px] font-semibold text-ink-body">
                  Admin Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  disabled={isSubmitting}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 font-mono text-sm text-deep-navy"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-[13px] font-semibold text-ink-body">
                  {isDemoMode ? 'Demo Passphrase (any non-empty text)' : 'Admin Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete={isDemoMode ? 'off' : 'current-password'}
                  required
                  value={password}
                  disabled={isSubmitting}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-[10px] border border-border-cool bg-surface px-3 text-sm text-deep-navy"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`skti-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60 ${
                  isDemoMode
                    ? 'border border-border-cool bg-surface text-deep-navy hover:bg-canvas'
                    : 'bg-teal-primary text-white hover:bg-teal-dark'
                }`}
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-5 border-t border-border-cool pt-4 text-center">
              <a
                href="#/c/skti-w-001"
                className="text-xs font-semibold text-teal-primary hover:underline"
              >
                Preview sample public NFC card (#/c/skti-w-001)
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
