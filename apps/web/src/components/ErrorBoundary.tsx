/**
 * ErrorBoundary.tsx
 *
 * React Error Boundary component that catches rendering errors
 * in child components and displays a fallback UI instead of crashing.
 *
 * This prevents a single component bug from taking down the entire app.
 * Use it to wrap high-risk components (auth, payments, etc.)
 *
 * Usage:
 *   <ErrorBoundary fallback={<ErrorFallback />}>
 *     <PaymentForm />
 *   </ErrorBoundary>
 */

import React, { ReactNode, ReactElement } from 'react';

interface Props {
    children: ReactNode;
    fallback?: ReactElement;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface State {
    hasError: boolean;
    error?: Error;
}

/**
 * Default fallback UI shown when a component crashes.
 */
function DefaultErrorFallback() {
    return (
        <div
            style={{
                padding: '2rem',
                textAlign: 'center',
                border: '1px solid #ff6b6b',
                borderRadius: '8px',
                backgroundColor: '#ffe0e0',
            }}
        >
            <h2 style={{ color: '#c92a2a', margin: '0 0 1rem 0' }}>
                Something went wrong
            </h2>
            <p style={{ color: '#a61e4d', margin: 0 }}>
                We encountered an error. Please refresh the page and try again.
            </p>
            <button
                onClick={() => window.location.reload()}
                style={{
                    marginTop: '1rem',
                    padding: '0.5rem 1rem',
                    backgroundColor: '#c92a2a',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Refresh Page
            </button>
        </div>
    );
}

/**
 * Error Boundary class component.
 * Catches errors during rendering, in lifecycle methods, and in constructors
 * of the whole tree below them.
 *
 * Note: Error boundaries do NOT catch:
 * - Async code (callbacks, setTimeout, promises)
 * - Server-side rendering
 * - Errors in the error boundary itself
 *
 * For async errors, use try-catch in event handlers and useEffect.
 */
export class ErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        // Log to console in development
        console.error('ErrorBoundary caught error:', error, errorInfo);

        // Call optional error handler
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }

        // In production, you might send this to an error logging service
        if (process.env.NODE_ENV === 'production') {
            // Example: sentry.captureException(error);
        }
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback ?? <DefaultErrorFallback />;
        }

        return this.props.children;
    }
}

/**
 * Higher-order component that wraps a component in an error boundary.
 *
 * Usage:
 *   const SafePaymentForm = withErrorBoundary(PaymentForm);
 */
export function withErrorBoundary<P extends Record<string, any>>(
    Component: React.ComponentType<P>,
    fallback?: ReactElement,
): React.ComponentType<P> {
    return (props: P) => (
        <ErrorBoundary fallback={fallback}>
            <Component {...props} />
        </ErrorBoundary>
    );
}
