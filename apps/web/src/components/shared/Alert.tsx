/**
 * Alert.tsx
 *
 * Alert component for displaying success, error, warning, and info messages.
 * Used for form validation feedback, action results, and user notifications.
 */

import React, { ReactNode } from 'react';
import styles from './Alert.module.css';

interface AlertProps {
    /**
     * Alert type: success (green), error (red), warning (yellow), info (blue)
     */
    type: 'success' | 'error' | 'warning' | 'info';

    /**
     * Alert title/heading
     */
    title?: string;

    /**
     * Alert message
     */
    message?: ReactNode;

    /**
     * Show close button
     */
    closeable?: boolean;

    /**
     * Callback when alert is closed
     */
    onClose?: () => void;

    /**
     * Additional CSS classes
     */
    className?: string;
}

const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ⓘ',
};

/**
 * Alert component for displaying messages to the user.
 * 
 * Usage:
 *   <Alert type="success" title="Payment received" message="Your payment was processed successfully" />
 *   <Alert type="error" message="Failed to join equb" closeable onClose={() => setError(null)} />
 */
export const Alert: React.FC<AlertProps> = ({
    type,
    title,
    message,
    closeable = false,
    onClose,
    className,
}) => {
    return (
        <div
            className={`${styles.alert} ${styles[`alert-${type}`]} ${className || ''}`.trim()}
            role="alert"
        >
            <div className={styles.alertIcon}>{icons[type]}</div>
            <div className={styles.alertContent}>
                {title && <div className={styles.alertTitle}>{title}</div>}
                {message && <div className={styles.alertMessage}>{message}</div>}
            </div>
            {closeable && (
                <button
                    className={styles.alertClose}
                    onClick={onClose}
                    aria-label="Close alert"
                    type="button"
                >
                    ✕
                </button>
            )}
        </div>
    );
};

Alert.displayName = 'Alert';
