import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from './components/AdminShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastRegion, type ToastMessage, type ToastTone } from './components/Toast';
import { useAuth } from './hooks/useAuth';
import { useCards } from './hooks/useCards';
import { useHashRoute } from './hooks/useHashRoute';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { AdminAuditPage } from './pages/AdminAuditPage';
import { AdminBadgePage } from './pages/AdminBadgePage';
import { AdminCardEditorPage } from './pages/AdminCardEditorPage';
import { AdminDirectoryPage } from './pages/AdminDirectoryPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { PublicCardPage } from './pages/PublicCardPage';

function AppRoutes() {
  const { route, hash, navigate } = useHashRoute();
  const isOnline = useOnlineStatus();
  const auth = useAuth();
  const { expireSession } = auth;

  const handleAuthExpired = useCallback(
    (msg?: string) => {
      expireSession(msg);
      const currentPath = (hash || '').replace(/^#/, '').split('?')[0];
      const nextParam =
        currentPath.startsWith('/admin') && currentPath !== '/admin/login'
          ? `?next=${encodeURIComponent(currentPath)}`
          : '';
      navigate(`/admin/login${nextParam}`, true);
    },
    [expireSession, hash, navigate]
  );

  const cardsApi = useCards({
    token: auth.token,
    onAuthExpired: handleAuthExpired,
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, tone, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const isAdminRoute =
    route.name === 'admin-directory' ||
    route.name === 'admin-card-new' ||
    route.name === 'admin-card-edit' ||
    route.name === 'admin-badge' ||
    route.name === 'admin-audit';

  useEffect(() => {
    if (isAdminRoute && !auth.isAuthenticated) {
      const currentPath = (hash || '').replace(/^#/, '').split('?')[0];
      const nextParam =
        currentPath.startsWith('/admin') && currentPath !== '/admin/login'
          ? `?next=${encodeURIComponent(currentPath)}`
          : '';
      navigate(`/admin/login${nextParam}`, true);
    } else if (route.name === 'admin-login' && auth.isAuthenticated) {
      const safeNext =
        route.next && route.next.startsWith('/admin') && route.next !== '/admin/login'
          ? route.next
          : '/admin';
      navigate(safeNext, true);
    }
  }, [isAdminRoute, route, hash, auth.isAuthenticated, navigate]);

  const getLoginDestination = useCallback(() => {
    if (
      route.name === 'admin-login' &&
      route.next &&
      route.next.startsWith('/admin') &&
      route.next !== '/admin/login'
    ) {
      return route.next;
    }
    return '/admin';
  }, [route]);

  const handleLogin = useCallback(
    async (username: string, password: string) => {
      const res = await auth.login(username, password);
      if (res.ok) {
        notify('Signed in to SKTI Watcher ID Admin.', 'success');
        navigate(getLoginDestination(), true);
      }
    },
    [auth, navigate, notify, getLoginDestination]
  );

  const handleEnterDemo = useCallback(async () => {
    const res = await auth.enterDemoAdmin();
    if (res.ok) {
      notify('Entered Local Demo Mode.', 'info');
      navigate(getLoginDestination(), true);
    }
  }, [auth, navigate, notify, getLoginDestination]);

  const handleSignOut = useCallback(async () => {
    await auth.logout();
    notify('Signed out.', 'info');
    navigate('/admin/login', true);
  }, [auth, navigate, notify]);

  let view: React.ReactNode;

  if (route.name === 'public-card') {
    view = <PublicCardPage slug={route.slug} />;
  } else if (route.name === 'unknown') {
    view = (
      <main className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <section className="skti-card-surface w-full max-w-md p-6 text-center">
          <h1 className="text-lg font-bold text-deep-navy">Page Not Found</h1>
          <p className="mt-2 text-sm text-ink-body">
            The requested route does not exist. Check the NFC card URL or sign in to Admin.
          </p>
          <p className="mt-2 font-mono text-xs text-ink-muted tabular-nums">#{route.rawPath}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <a
              href="#/admin/login"
              className="skti-press inline-flex min-h-[44px] items-center rounded-[10px] bg-teal-primary px-4 text-sm font-semibold text-white hover:bg-teal-dark"
            >
              Admin Sign In
            </a>
            <a
              href="#/c/skti-w-001"
              className="skti-press inline-flex min-h-[44px] items-center rounded-[10px] border border-border-cool bg-surface px-4 text-sm font-semibold text-deep-navy hover:bg-canvas"
            >
              Sample Card
            </a>
          </div>
        </section>
      </main>
    );
  } else if (route.name === 'admin-login' || !auth.isAuthenticated) {
    view = (
      <AdminLoginPage
        isDemoMode={auth.isDemoMode}
        isSubmitting={auth.isSubmitting}
        authError={auth.authError}
        expiredNotice={auth.expiredNotice}
        onLogin={handleLogin}
        onEnterDemoAdmin={handleEnterDemo}
      />
    );
  } else if (route.name === 'admin-card-new') {
    view = (
      <AdminShell activeNav="new" isOnline={isOnline} onSignOut={() => void handleSignOut()}>
        <AdminCardEditorPage
          cardId={null}
          isOnline={isOnline}
          isMutating={cardsApi.isMutating}
          onFetchCard={cardsApi.fetchCard}
          onCreateCard={cardsApi.createCard}
          onUpdateCard={cardsApi.updateCard}
          onSaveLinks={cardsApi.saveLinks}
          onReassignCard={(id, clearLinks) => cardsApi.reassignCard(id, { clearLinks })}
          onDeleteCard={cardsApi.deleteCard}
          onNavigate={navigate}
          onNotify={notify}
        />
      </AdminShell>
    );
  } else if (route.name === 'admin-card-edit') {
    view = (
      <AdminShell activeNav="directory" isOnline={isOnline} onSignOut={() => void handleSignOut()}>
        <AdminCardEditorPage
          cardId={route.id}
          isOnline={isOnline}
          isMutating={cardsApi.isMutating}
          onFetchCard={cardsApi.fetchCard}
          onCreateCard={cardsApi.createCard}
          onUpdateCard={cardsApi.updateCard}
          onSaveLinks={cardsApi.saveLinks}
          onReassignCard={(id, clearLinks) => cardsApi.reassignCard(id, { clearLinks })}
          onDeleteCard={cardsApi.deleteCard}
          onNavigate={navigate}
          onNotify={notify}
        />
      </AdminShell>
    );
  } else if (route.name === 'admin-badge') {
    view = (
      <AdminShell activeNav="directory" isOnline={isOnline} onSignOut={() => void handleSignOut()}>
        <AdminBadgePage cardId={route.id} onFetchCard={cardsApi.fetchCard} />
      </AdminShell>
    );
  } else if (route.name === 'admin-audit') {
    view = (
      <AdminShell activeNav="audit" isOnline={isOnline} onSignOut={() => void handleSignOut()}>
        <AdminAuditPage
          entries={cardsApi.auditLog}
          status={cardsApi.auditStatus}
          error={cardsApi.auditError}
          onRefresh={cardsApi.fetchAuditLog}
        />
      </AdminShell>
    );
  } else {
    view = (
      <AdminShell activeNav="directory" isOnline={isOnline} onSignOut={() => void handleSignOut()}>
        <AdminDirectoryPage
          cards={cardsApi.cards}
          status={cardsApi.cardsStatus}
          error={cardsApi.cardsError}
          isMutating={cardsApi.isMutating}
          onRefresh={cardsApi.fetchCards}
          onReassign={async (id, clearLinks) => {
            const res = await cardsApi.reassignCard(id, { clearLinks });
            if (!res.ok) {
              notify(res.error.message, 'error');
              return false;
            }
            notify(`${res.data.card.card_code} cleared and marked Available.`, 'success');
            return true;
          }}
          onDelete={async (id) => {
            const res = await cardsApi.deleteCard(id);
            if (!res.ok) {
              notify(res.error.message, 'error');
              return false;
            }
            notify('Card deleted.', 'success');
            return true;
          }}
          onNotify={notify}
        />
      </AdminShell>
    );
  }

  return (
    <>
      {view}
      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}

export default App;
