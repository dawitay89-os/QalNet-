/**
 * Skeleton.tsx
 *
 * Skeleton loading component for showing placeholder content while data loads.
 * Improves perceived performance and provides visual feedback to users.
 */

import React from 'react';
import styles from './Skeleton.module.css';

interface SkeletonProps {
    /**
     * Width of the skeleton (css value)
     */
    width?: string;

    /**
     * Height of the skeleton (css value)
     */
    height?: string;

    /**
     * Number of lines (for multi-line skeletons)
     */
    lines?: number;

    /**
     * Whether this is a circular skeleton (for avatars)
     */
    circle?: boolean;

    /**
     * Additional CSS classes
     */
    className?: string;
}

/**
 * Skeleton loader component.
 * 
 * Usage:
 *   <Skeleton width="200px" height="100px" />
 *   <Skeleton width="100%" height="20px" lines={3} />
 *   <Skeleton width="40px" height="40px" circle />
 */
export const Skeleton: React.FC<SkeletonProps> = ({
    width = '100%',
    height = '20px',
    lines = 1,
    circle = false,
    className,
}) => {
    if (lines > 1) {
        return (
            <div className={`${styles.skeletonGroup} ${className || ''}`.trim()}>
                {Array.from({ length: lines }).map((_, i) => (
                    <div
                        key={i}
                        className={styles.skeleton}
                        style={{
                            width: i === lines - 1 ? '70%' : width,
                            height,
                        }}
                        aria-hidden="true"
                    />
                ))}
            </div>
        );
    }

    return (
        <div
            className={`${styles.skeleton} ${circle ? styles.circle : ''} ${className || ''}`.trim()}
            style={{
                width,
                height,
                borderRadius: circle ? '50%' : undefined,
            }}
            aria-hidden="true"
        />
    );
};

Skeleton.displayName = 'Skeleton';
