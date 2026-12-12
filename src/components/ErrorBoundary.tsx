import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] text-[#232023] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-8 space-y-4">
            <h1 className="text-2xl font-display font-semibold">Something went wrong</h1>
            <p className="text-sm text-[#6E6566] break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#383338] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
