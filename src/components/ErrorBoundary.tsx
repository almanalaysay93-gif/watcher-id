import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { logger } from '../lib/logger';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('ErrorBoundary', 'Unhandled UI render error', {
      message: error.message,
      componentStack: info.componentStack?.slice(0, 400),
    });
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <section className="skti-card-surface w-full max-w-md p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-soft-crimson text-renal-crimson">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold text-deep-navy">Something went wrong</h1>
            <p className="mt-2 text-sm text-ink-body">
              SKTI Watcher ID encountered an unexpected display error. Reload to recover cleanly.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="skti-press mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-teal-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload Application
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
