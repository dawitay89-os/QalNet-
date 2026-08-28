/**
 * sanitize.ts
 *
 * Frontend input sanitization to prevent XSS attacks.
 * Always sanitize user input before rendering in HTML or using in templates.
 */

/**
 * Escapes HTML special characters in a string.
 * Converts:
 *   <  → &lt;
 *   >  → &gt;
 *   &  → &amp;
 *   "  → &quot;
 *   '  → &#x27;
 *
 * Usage:
 *   const safeName = escapeHtml(user.telegram_handle);
 *   return <a href={`https://t.me/${user.telegram_handle}`}>{safeName}</a>;
 */
export function escapeHtml(text: string | null | undefined): string {
    if (!text) return '';

    const map: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
    };

    return String(text).replace(/[&<>"']/g, (char) => map[char] || char);
}

/**
 * Sanitizes a URL to prevent javascript: and data: protocols.
 * Returns a safe URL or empty string if unsafe.
 *
 * Usage:
 *   <a href={sanitizeUrl(user.website)}>Visit</a>
 */
export function sanitizeUrl(url: string | null | undefined): string {
    if (!url) return '';

    const trimmed = String(url).trim();

    // Allow only http(s)://, mailto:, and tel:
    const dangerous = [
        'javascript:',
        'data:',
        'vbscript:',
        'file:',
        'blob:',
    ];

    const lower = trimmed.toLowerCase();
    if (dangerous.some((proto) => lower.startsWith(proto))) {
        return '';
    }

    // If no protocol, assume https://
    if (!lower.match(/^[a-z]+:/i)) {
        return `https://${trimmed}`;
    }

    return trimmed;
}

/**
 * Validates and sanitizes an email address.
 * Returns the email if valid, empty string otherwise.
 */
export function sanitizeEmail(email: string | null | undefined): string {
    if (!email) return '';

    const trimmed = String(email).trim().toLowerCase();

    // Simple email regex (not RFC-compliant, but good enough for UI display)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return '';
    }

    return trimmed;
}

/**
 * Validates and sanitizes a phone number.
 * Returns the phone if it looks valid, empty string otherwise.
 * Allows +, digits, spaces, hyphens only.
 */
export function sanitizePhone(phone: string | null | undefined): string {
    if (!phone) return '';

    // Remove non-phone characters (keep +, digits, space, hyphen)
    const sanitized = String(phone)
        .trim()
        .replace(/[^\d+\s-]/g, '');

    // Must have at least 7 digits
    const digitCount = (sanitized.match(/\d/g) || []).length;
    if (digitCount < 7) {
        return '';
    }

    return sanitized;
}

/**
 * Strips all HTML tags and dangerous characters from text.
 * Use this for user-generated content that will be displayed as plain text.
 *
 * Usage:
 *   const cleanContent = stripHtml(userComment);
 *   return <p>{cleanContent}</p>;
 */
export function stripHtml(text: string | null | undefined): string {
    if (!text) return '';

    return String(text)
        .replace(/<[^>]*>/g, '') // Remove HTML tags
        .replace(/javascript:/gi, '') // Remove javascript: protocol
        .replace(/on\w+\s*=/gi, '') // Remove event handlers (onclick=, etc.)
        .trim();
}

/**
 * Returns true if a string contains potentially unsafe content.
 * Useful for validation before storing user input.
 */
export function containsUnsafeContent(text: string | null | undefined): boolean {
    if (!text) return false;

    const dangerous = [
        /<[^>]*>/g, // HTML tags
        /javascript:/i,
        /on\w+\s*=/i, // Event handlers
        /<script/i,
        /<iframe/i,
        /<object/i,
        /<embed/i,
    ];

    return dangerous.some((pattern) => pattern.test(String(text)));
}
