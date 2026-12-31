import React from 'react';
import { RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Keep error reporting minimal & safe without external telemetry
    console.error('Game ErrorBoundary caught:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem('ragdoll_archers_3d_save_v2');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090D16] text-slate-100">
        <div className="game-panel clip-game-md w-full max-w-md p-6 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/15 border border-red-400/40 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7 text-red-400" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase text-white">
              Something Went Wrong
            </h1>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              The 3D arena encountered an unexpected issue. Tap below to restart safely.
            </p>
            <p className="text-[10px] font-mono-num text-slate-500 mt-2 break-words">
              {this.state.message}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-ember clip-game-sm flex-1 py-2.5 px-4 font-display font-bold text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="btn-steel rounded-xl py-2.5 px-4 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-red-400" /> Reset Save
            </button>
          </div>
        </div>
      </div>
    );
  }
}
