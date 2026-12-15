import React from 'react';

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
      message: error.message || 'May hindi inaasahang error sa app.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">May problema sa pag-load</h2>
            <p className="mt-2 text-sm text-slate-600">
              Naka-save pa rin ang data ng iyong tindahan sa offline storage. I-reload ang app para magpatuloy.
            </p>
            <p className="mt-3 rounded-lg bg-slate-100 p-2 font-mono text-xs text-slate-500 break-words">
              {this.state.message.slice(0, 180)}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              I-reload ang SariSnap
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
