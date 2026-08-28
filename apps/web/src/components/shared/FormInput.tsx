/**
 * FormInput.tsx
 *
 * Reusable form input component with proper accessibility, validation, and styling.
 * Supports text, email, password, tel, and number input types.
 */

import React, { InputHTMLAttributes, forwardRef } from 'react';
import styles from './FormInput.module.css';

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
    /**
     * Label for the input
     */
    label?: string;

    /**
     * Help text shown below the input
     */
    helperText?: string;

    /**
     * Error message (shows input in error state)
     */
    error?: string;

    /**
     * Whether the input is required
     */
    required?: boolean;

    /**
     * Container class name
     */
    containerClassName?: string;
}

/**
 * Professional form input component with validation and accessibility.
 * 
 * Usage:
 *   <FormInput
 *     label="Email"
 *     type="email"
 *     placeholder="user@example.com"
 *     error={errors.email}
 *     required
 *   />
 */
export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
    function FormInput(
        {
            label,
            helperText,
            error,
            required,
            containerClassName,
            className,
            type = 'text',
            id,
            disabled,
            ...props
        },
        ref,
    ) {
        const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;
        const errorId = error ? `${inputId}-error` : undefined;
        const helperId = helperText ? `${inputId}-helper` : undefined;

        return (
            <div className={`${styles.container} ${containerClassName || ''}`.trim()}>
                {label && (
                    <label htmlFor={inputId} className={styles.label}>
                        {label}
                        {required && <span className={styles.required}>*</span>}
                    </label>
                )}

                <input
                    ref={ref}
                    id={inputId}
                    type={type}
                    disabled={disabled}
                    className={`${styles.input} ${error ? styles.hasError : ''} ${className || ''}`.trim()}
                    aria-invalid={!!error}
                    aria-describedby={[errorId, helperId].filter(Boolean).join(' ') || undefined}
                    {...props}
                />

                {error && (
                    <div id={errorId} className={styles.error} role="alert">
                        {error}
                    </div>
                )}

                {helperText && !error && (
                    <div id={helperId} className={styles.helper}>
                        {helperText}
                    </div>
                )}
            </div>
        );
    },
);

FormInput.displayName = 'FormInput';
