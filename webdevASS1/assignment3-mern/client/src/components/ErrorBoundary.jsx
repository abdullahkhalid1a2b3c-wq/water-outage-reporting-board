import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="main-container">
          <div className="state-error" role="alert">
            <span>Something went wrong: {this.state.message}</span>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
