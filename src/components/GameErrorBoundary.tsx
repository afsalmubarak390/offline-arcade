import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';

interface GameErrorBoundaryProps {
  slug: string;
  resetKey: string | number;
  onRestart: () => void;
  onBack: () => void;
  children: ReactNode;
}

interface GameErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class GameErrorBoundary extends Component<GameErrorBoundaryProps, GameErrorBoundaryState> {
  state: GameErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): GameErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while running this game.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[GameErrorBoundary:${this.props.slug}]`, error, info.componentStack);
  }

  componentDidUpdate(prevProps: GameErrorBoundaryProps): void {
    if (
      this.state.hasError &&
      (prevProps.slug !== this.props.slug || prevProps.resetKey !== this.props.resetKey)
    ) {
      this.setState({ hasError: false, message: '' });
    }
  }

  private handleRestart = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onRestart();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-sm rounded-3xl border border-danger/30 bg-card p-6 oa-card-shadow">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/15 text-danger">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-ink">Oops, the game hit a snag</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{this.state.message}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={this.handleRestart}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={this.props.onBack}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
