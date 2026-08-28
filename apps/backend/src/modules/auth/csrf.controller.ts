/**
 * csrf.controller.ts
 *
 * CSRF token generation endpoint.
 * The frontend calls GET /auth/csrf-token to get a fresh CSRF token
 * on page load, then includes this token in all state-changing requests.
 */

import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { generateCsrfToken, storeCsrfToken } from '../../common/guards/csrf.guard';

@Controller('auth')
export class CsrfController {
    /**
     * Generates and returns a fresh CSRF token.
     * The token is valid for 1 hour and tied to the user's session.
     *
     * Usage from frontend:
     *   const res = await fetch('/auth/csrf-token');
     *   const { token } = await res.json();
     *   // Include token in subsequent requests:
     *   fetch('/equbs', {
     *     method: 'POST',
     *     headers: { 'X-CSRF-Token': token },
     *     body: JSON.stringify({ ... })
     *   });
     */
    @Get('csrf-token')
    getCsrfToken(@Req() request: Request): { token: string; expiresIn: number } {
        const sessionId = (request.user as any)?.sub || (request as any).sessionID || 'anonymous';
        const token = generateCsrfToken();
        const expiresIn = 60 * 60 * 1000; // 1 hour in milliseconds

        storeCsrfToken(sessionId, token);

        return {
            token,
            expiresIn,
        };
    }
}
