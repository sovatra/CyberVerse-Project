import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('CyberVerse runtime error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B1120] p-6 text-slate-100">
          <div className="max-w-md rounded-xl border border-red-800/60 bg-[#0E1626] p-6 text-center">
            <AlertTriangle className="mx-auto h-9 w-9 text-red-400" />
            <h1 className="mt-3 font-display text-lg font-semibold text-slate-50">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-xs leading-relaxed text-slate-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reload CyberVerse</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
