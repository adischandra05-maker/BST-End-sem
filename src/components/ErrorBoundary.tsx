import React from 'react';
import { Tactile3DButton } from './Tactile3DButton';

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
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'We hit an unexpected issue while loading your observatory session.';
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          friendly = `Database access issue (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#101024] px-6 text-[#F5F0E8]">
          <div className="max-w-md rounded-3xl border border-[#FF806E]/35 bg-[#14132D] p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF806E]">
              Session Recovery
            </p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#F5F0E8]">
              Observatory Interrupted
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#D8C9FF]/75">{friendly}</p>
            <div className="mt-6 flex justify-center">
              <Tactile3DButton
                variant="primary"
                size="md"
                onClick={() => window.location.reload()}
              >
                Reload Workspace
              </Tactile3DButton>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
