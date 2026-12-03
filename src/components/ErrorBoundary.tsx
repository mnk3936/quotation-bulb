import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      detail: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected error occurred.';
    let detail = '';

    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        message = parsed.error;
        detail = [parsed.operationType, parsed.path].filter(Boolean).join(' · ');
      }
    } catch {
      // Plain error message
    }

    return {
      hasError: true,
      message,
      detail,
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, message: '', detail: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-[32px] border border-[#1F1B16]/10 p-8 shadow-sm">
            <h1 className="font-display text-3xl font-semibold text-[#1F1B16] mb-3">
              Something interrupted your workspace
            </h1>
            <p className="text-sm text-[#6E6559] leading-relaxed mb-4">
              {this.state.message}
            </p>
            {this.state.detail && (
              <p className="font-mono-tabular text-xs text-[#9A6B2F] bg-[#F3EFE6] rounded-2xl px-4 py-2.5 mb-6">
                {this.state.detail}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 rounded-full bg-[#9A6B2F] hover:bg-[#825823] text-white px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Return to Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
