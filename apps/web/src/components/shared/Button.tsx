/**
 * Button.tsx
 *
 * Reusable button component with consistent styling, loading states, and accessibility.
 * Used throughout the app for primary actions, secondary actions, and danger actions.
 */

import React, { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /**
     * Button variant: primary (blue), secondary (gray), danger (red), or ghost (no background)
     */
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';

    /**
     * Button size: sm (small), md (medium, default), lg (large)
     */
    size?: 'sm' | 'md' | 'lg';

    /**
     * Show loading state with spinner
     */
    isLoading?: boolean;

    /**
     * Disable button (grayed out, not clickable)
     */
    isDisabled?: boolean;

    /**
     * Full width button
     */
    fullWidth?: boolean;

    /**
     * Button content
     */
    children: ReactNode;
}

/**
 * Professional button component with consistent styling across the app.
 * 
 * Usage:
 *   <Button variant="primary" onClick={handleJoin}>
 *     Join Equb
 *   </Button>
 *   
 *   <Button variant="danger" isLoading={isSubmitting}>
 *     Delete
 *   </Button>
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    function Button(
        {
            variant = 'primary',
            size = 'md',
            isLoading = false,
            isDisabled = false,
            fullWidth = false,
            className,
            children,
            ...props
        },
        ref,
    ) {
        const classes = [
            styles.button,
            styles[`variant-${variant}`],
            styles[`size-${size}`],
            fullWidth && styles.fullWidth,
            (isLoading || isDisabled) && styles.disabled,
        ]
            .filter(Boolean)
            .join(' ');

        return (
            <button
                ref={ref}
                className={`${classes} ${className || ''}`.trim()}
                disabled={isLoading || isDisabled}
                aria-busy={isLoading}
                aria-disabled={isDisabled}
                {...props}
            >
                {isLoading ? (
                    <>
                        <span className={styles.spinner} aria-hidden="true" />
                        {children}
                    </>
                ) : (
                    children
                )}
            </button>
        );
    },
);

Button.displayName = 'Button';
