import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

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
    console.error('Uncaught error in App A:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-raakky-cream flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-raakky-red mb-4">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-heading uppercase tracking-wide text-neutral-900 mb-2">
            An Unexpected System Error Occurred
          </h1>
          <p className="text-neutral-600 max-w-md mb-6 font-sans text-sm">
            The application encountered a runtime issue. Your order and financial records in Cloudflare D1 remain secure.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 bg-raakky-red hover:bg-raakky-red-dark text-white px-5 py-2.5 rounded-lg font-medium transition shadow-sm active:scale-95"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Operations Dashboard
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
