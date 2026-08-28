/**
 * public-equbs.controller.ts
 *
 * Public (unauthenticated) Equb discovery used by the landing page.
 * Deliberately a separate controller: the main EqubsController is guarded
 * by JwtAuthGuard at the class level, but visitors must be able to browse
 * available Equbs before signing in. Only read-only listing is exposed —
 * joining still requires an authenticated member.
 *
 * Route: GET /api/v1/public/equbs
 * (The /public namespace avoids colliding with the guarded
 *  GET /api/v1/equbs/:id route in EqubsController.)
 */

import { Controller, Get, Query } from '@nestjs/common';
import { EqubsService } from './equbs.service';

@Controller('api/v1/public/equbs')
export class PublicEqubsController {
    constructor(private readonly equbsService: EqubsService) {}

    @Get()
    async listAvailable(
        @Query('limit') limit?: string,
        @Query('offset') offset?: string,
    ) {
        const parsedLimit = parseInt(limit ?? '', 10);
        const parsedOffset = parseInt(offset ?? '', 10);
        return this.equbsService.findAvailable(
            Number.isFinite(parsedLimit) ? parsedLimit : undefined,
            Number.isFinite(parsedOffset) ? parsedOffset : undefined,
        );
    }
}
