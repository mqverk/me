import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error handled gracefully by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-svh bg-[#0d0e0c] text-[#f3f1ea] flex items-center justify-center px-6">
          <div className="max-w-sm w-full rounded-[24px] bg-[#161715] border border-white/10 p-6 text-center space-y-4">
            <h1 className="font-serif text-3xl tracking-tight">Something paused.</h1>
            <p className="text-sm text-[#9b9a93]">
              A rendering error interrupted this view. Reload to continue cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-[#ebe8dd] text-[#111110] px-5 py-2.5 text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
