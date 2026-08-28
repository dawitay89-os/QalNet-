/**
 * csrf.guard.ts
 *
 * CSRF Token Guard: Validates that state-changing requests (POST, PUT, DELETE, PATCH)
 * include a valid CSRF token. This protects against Cross-Site Request Forgery attacks
 * where a malicious site tricks a logged-in user's browser into making requests.
 *
 * How it works:
 *   1. On every page load, the frontend fetches a CSRF token from GET /auth/csrf-token
 *   2. The token is stored in memory (NOT in localStorage to prevent XSS)
 *   3. On every state-changing request, the token is included in:
 *      - X-CSRF-Token header (preferred for AJAX), OR
 *      - _csrf form field (for traditional form submissions)
 *   4. This guard validates the token before allowing the request to proceed
 *
 * Guards are applied to:
 *   - POST /equbs (create equb)
 *   - POST /equbs/:id/join (join equb)
 *   - POST /payments/checkout (initiate payment)
 *   - All other state-changing endpoints
 */

import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import crypto from 'crypto';

/** Simple in-memory CSRF token store (single-process) */
const csrfTokens = new Map<string, { token: string; expiresAt: number }>();
const CSRF_TOKEN_TTL_MS = 1000 * 60 * 60; // 1 hour

/**
 * Generates a new CSRF token.
 * Uses crypto.randomBytes for cryptographic randomness.
 */
export function generateCsrfToken(): string {
    return crypto.randomBytes(32).toString('hex');
}

/**
 * Validates a CSRF token against a session/request identifier.
 * Returns true if valid, false otherwise.
 */
export function validateCsrfToken(sessionId: string, token: string): boolean {
    const stored = csrfTokens.get(sessionId);
    if (!stored) {
        return false;
    }

    // Check expiration
    if (Date.now() > stored.expiresAt) {
        csrfTokens.delete(sessionId);
        return false;
    }

    // Compare tokens (constant-time comparison to prevent timing attacks)
    const match = crypto.timingSafeEqual(
        Buffer.from(stored.token),
        Buffer.from(token),
    );

    return match;
}

/**
 * Stores a generated CSRF token for a session.
 */
export function storeCsrfToken(sessionId: string, token: string): void {
    csrfTokens.set(sessionId, {
        token,
        expiresAt: Date.now() + CSRF_TOKEN_TTL_MS,
    });
}

/**
 * Clears a CSRF token from store (after validation).
 */
export function clearCsrfToken(sessionId: string): void {
    csrfTokens.delete(sessionId);
}

@Injectable()
export class CsrfGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();

        // Skip CSRF check for safe methods
        if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
            return true;
        }

        // Extract session ID (typically from JWT claims, but falling back to cookie for session-based auth)
        const sessionId = (request.user as any)?.sub || (request as any).sessionID || 'anonymous';

        // Extract CSRF token from request
        const tokenFromHeader = request.headers['x-csrf-token'] as string;
        const tokenFromBody = (request.body as any)?._csrf as string;
        const token = tokenFromHeader || tokenFromBody;

        if (!token) {
            throw new ForbiddenException(
                'CSRF token is missing. Include X-CSRF-Token header or _csrf field in request body.',
            );
        }

        // Validate token
        const isValid = validateCsrfToken(sessionId, token);
        if (!isValid) {
            throw new ForbiddenException('CSRF token validation failed. Request rejected.');
        }

        return true;
    }
}
