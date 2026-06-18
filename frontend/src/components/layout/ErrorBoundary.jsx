import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 bg-surface-light/50 rounded-lg">
          <div className="text-slate-400 text-2xl mb-2">⚠</div>
          <p className="text-sm text-slate-400 text-center mb-3">
            {this.props.fallbackMessage || 'Something went wrong with this panel.'}
          </p>
          <button
            onClick={this.handleReset}
            className="px-3 py-1.5 bg-accent/20 hover:bg-accent/30 text-accent-light text-xs rounded transition-colors"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
