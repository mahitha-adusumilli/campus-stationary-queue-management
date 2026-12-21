import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-container">
          <div className="card empty-state">
            <h1>Something went wrong</h1>
            <p>
              An unexpected error occurred while rendering this page. Please
              reload the page or return to the dashboard.
            </p>
            <a href="/" className="button-link btn-primary">
              Back to Dashboard
            </a>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
