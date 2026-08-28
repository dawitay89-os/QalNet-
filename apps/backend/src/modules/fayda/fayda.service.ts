/**
 * fayda.service.ts
 *
 * Ethiopian National ID (Fayda) verification service.
 * Integrates with the Ethiopian government's Fayda system to verify identities.
 *
 * Mock implementation provided for development/testing.
 * Production: Replace with actual Fayda OIDC/API integration.
 */

import { Injectable, Logger, BadRequestException } from '@nestjs/common';

export interface FaydaVerificationResult {
    verified: boolean;
    name?: string;
    error?: string;
}

/**
 * Mock Fayda database for development/testing.
 * In production, this would connect to the actual Fayda system via:
 * - OIDC provider (recommended)
 * - Direct API calls to Fayda verification endpoint
 */
const MOCK_FAYDA_DATABASE: Record<string, { name: string; dateOfBirth: string }> = {
    '2343234345656789': {
        name: 'John Doe',
        dateOfBirth: '1990-01-15',
    },
    '1234567890123456': {
        name: 'Jane Smith',
        dateOfBirth: '1985-05-20',
    },
    '9876543210987654': {
        name: 'Ahmed Hassan',
        dateOfBirth: '1992-08-10',
    },
    '5555666677778888': {
        name: 'Fatima Mohamed',
        dateOfBirth: '1995-03-25',
    },
};

@Injectable()
export class FaydaService {
    private readonly logger = new Logger(FaydaService.name);
    private faydaEnabled = process.env.FAYDA_VERIFICATION_ENABLED !== 'false';
    private useMockData = process.env.NODE_ENV !== 'production' || process.env.FAYDA_USE_MOCK === 'true';

    /**
     * Verify a Fayda ID number against the Fayda system.
     *
     * @param faydaId - 16-digit Fayda national ID number
     * @returns Verification result with name if verified
     * @throws BadRequestException if Fayda ID format is invalid
     */
    async verifyFaydaId(faydaId: string): Promise<FaydaVerificationResult> {
        // Validate format
        const validation = this.validateFaydaFormat(faydaId);
        if (!validation.valid) {
            throw new BadRequestException(validation.error);
        }

        if (!this.faydaEnabled) {
            this.logger.warn('Fayda verification disabled - accepting all IDs');
            return { verified: true, name: 'Test User' };
        }

        if (this.useMockData) {
            return this.verifyWithMockData(faydaId);
        }

        // In production, integrate with actual Fayda system here
        return this.verifyWithFaydaAPI(faydaId);
    }

    /**
     * Validates Fayda ID format.
     * Fayda IDs are exactly 16 digits, no exceptions.
     */
    private validateFaydaFormat(
        faydaId: string
    ): { valid: boolean; error?: string } {
        if (!faydaId || typeof faydaId !== 'string') {
            return { valid: false, error: 'Fayda ID is required' };
        }

        const trimmed = faydaId.trim();

        // Must be exactly 16 digits - NO exceptions
        if (!/^\d{16}$/.test(trimmed)) {
            if (trimmed.length === 0) {
                return { valid: false, error: 'Fayda ID is required' };
            }
            if (trimmed.length < 16) {
                return {
                    valid: false,
                    error: `Fayda ID must be exactly 16 digits (you entered ${trimmed.length} digits)`,
                };
            }
            if (trimmed.length > 16) {
                return {
                    valid: false,
                    error: `Fayda ID must be exactly 16 digits (you entered ${trimmed.length} digits)`,
                };
            }
            if (!/^\d+$/.test(trimmed)) {
                return {
                    valid: false,
                    error: 'Fayda ID must contain only numbers (0-9)',
                };
            }
            return { valid: false, error: 'Fayda ID format is invalid' };
        }

        return { valid: true };
    }

    /**
     * Mock verification using in-memory test data.
     * Used for development and testing.
     */
    private verifyWithMockData(faydaId: string): FaydaVerificationResult {
        const entry = MOCK_FAYDA_DATABASE[faydaId];

        // In development mode, accept ANY 16-digit Fayda ID, not just ones in the mock database
        // This allows testing with arbitrary IDs without adding them all to MOCK_FAYDA_DATABASE
        if (this.useMockData && process.env.NODE_ENV === 'development') {
            this.logger.debug(`Fayda ID accepted in development mode: ${faydaId}`);
            return {
                verified: true,
                name: entry?.name || 'Test User',
            };
        }

        // In production or test, only accept IDs in the database
        if (!entry) {
            this.logger.debug(`Fayda ID not found in mock data: ${faydaId}`);
            return {
                verified: false,
                error: 'Fayda ID not found or invalid',
            };
        }

        this.logger.log(`Mock Fayda verification successful for ${faydaId}`);
        return {
            verified: true,
            name: entry.name,
        };
    }

    /**
     * Real Fayda API verification (production only).
     * TODO: Implement actual integration with Fayda OIDC provider or API.
     *
     * Options:
     * 1. Use Fayda OIDC provider (recommended)
     * 2. Call Fayda REST API directly
     * 3. Use Fayda webhook callbacks
     *
     * See: https://fayda.gov.et/developer
     */
    private async verifyWithFaydaAPI(faydaId: string): Promise<FaydaVerificationResult> {
        try {
            // TODO: Replace with actual API call
            // Example:
            // const response = await fetch('https://api.fayda.gov.et/verify', {
            //   method: 'POST',
            //   headers: {
            //     'Authorization': `Bearer ${process.env.FAYDA_API_KEY}`,
            //     'Content-Type': 'application/json',
            //   },
            //   body: JSON.stringify({ fayda_id: faydaId }),
            // });
            //
            // if (!response.ok) {
            //   return { verified: false, error: 'Fayda verification failed' };
            // }
            //
            // const data = await response.json();
            // return {
            //   verified: data.verified,
            //   name: data.full_name,
            // };

            this.logger.warn('Fayda API not implemented - using mock data');
            return this.verifyWithMockData(faydaId);
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            this.logger.error(`Fayda API verification error: ${message}`);
            throw new BadRequestException(
                'Fayda verification service temporarily unavailable'
            );
        }
    }

    /**
     * Get mock Fayda IDs for testing (development only).
     */
    getMockFaydaIds(): Array<{ id: string; name: string }> {
        return Object.entries(MOCK_FAYDA_DATABASE).map(([id, data]) => ({
            id,
            name: data.name,
        }));
    }
}
