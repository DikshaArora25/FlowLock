import React from 'react';

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('FlowLock render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-flow-primary text-flow-main flex items-center justify-center p-6">
          <section className="w-full max-w-lg bg-flow-secondary border border-flow-border rounded-2xl p-8 text-center shadow-flow-lg">
            <div className="text-4xl mb-4">⚠️</div>
            <h1 className="text-xl font-bold mb-2">FlowLock could not render</h1>
            <p className="text-sm text-flow-muted mb-6">
              A frontend error interrupted the workspace. Reload the page to try again.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload FlowLock
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
