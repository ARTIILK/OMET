import React from 'react';
import { logger } from '../core/logger';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    logger.error('Unhandled error in component tree', { error, info });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6">
          <h3 className="text-xl font-bold">Something went wrong</h3>
          <p className="text-subtle mt-2">An unexpected error occurred. Try refreshing the page.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
