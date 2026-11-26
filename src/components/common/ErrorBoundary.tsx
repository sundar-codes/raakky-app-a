import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Raakky Ops:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface-bg flex flex-col items-center justify-center p-6 text-center text-ink-primary">
          <BrandLogo size="lg" className="mb-4" />
          <h1 className="text-2xl font-bold font-heading uppercase tracking-wide mb-2">
            Something Went Wrong
          </h1>
          <p className="text-ink-secondary max-w-md mb-6 text-sm">
            The screen encountered an unexpected error. Your orders in Cloudflare D1 remain untouched.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] inline-flex items-center gap-2 bg-raakky-red hover:bg-raakky-red-dark text-white px-5 py-2.5 rounded-xl text-sm font-bold transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reload Application</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
