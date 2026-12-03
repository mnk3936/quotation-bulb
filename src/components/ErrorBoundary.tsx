import React from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from './Button';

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
        <div className="min-h-screen bg-page flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-card rounded-2xl border border-hairline p-8">
            <h1 className="font-display text-2xl font-medium text-primary mb-3">
              Something interrupted your workspace
            </h1>
            <p className="text-sm text-secondary leading-relaxed mb-4">
              {this.state.message}
            </p>
            {this.state.detail && (
              <p className="font-mono-tabular text-xs text-primary bg-raised border border-hairline rounded-lg px-4 py-2 mb-6">
                {this.state.detail}
              </p>
            )}
            <Button variant="primary" size="lg" onClick={this.handleReset}>
              <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
              <span>Return to Studio</span>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
