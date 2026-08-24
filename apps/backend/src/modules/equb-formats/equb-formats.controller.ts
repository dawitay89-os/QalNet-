/**
 * equb-formats.controller.ts
 *
 * Curated public Equb format catalogue.
 *
 * Public routes:
 *   GET  /api/v1/public/equb-formats         browse active formats (no auth)
 *
 * Member routes (JwtAuthGuard):
 *   POST /api/v1/equb-formats/:id/join       join a format → placed in a shared circle
 *
 * Admin routes (JwtAuthGuard + RolesGuard + @Roles('admin')):
 *   GET    /api/v1/admin/equb-formats
 *   POST   /api/v1/admin/equb-formats
 *   PATCH  /api/v1/admin/equb-formats/:id
 *   DELETE /api/v1/admin/equb-formats/:id
 */

import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards, Logger } from '@nestjs/common';
import { EqubFormatsService } from './equb-formats.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/auth.service';

/** Allowed fields for the optional join request body. */
interface JoinBody {
    phoneNumber?: string;
    firstName?: string;
    lastName?: string;
}

function isJoinBody(value: unknown): value is JoinBody {
    if (!value || typeof value !== 'object') return false;
    const obj = value as Record<string, unknown>;
    if (obj.phoneNumber !== undefined && typeof obj.phoneNumber !== 'string') return false;
    if (obj.firstName !== undefined && typeof obj.firstName !== 'string') return false;
    if (obj.lastName !== undefined && typeof obj.lastName !== 'string') return false;
    return true;
}

@Controller('api/v1')
export class EqubFormatsController {
    private readonly logger = new Logger(EqubFormatsController.name);

    constructor(private readonly formatsService: EqubFormatsService) {}

    // ── Public catalogue ──────────────────────────────────────────────────────

    @Get('public/equb-formats')
    listPublic() {
        return this.formatsService.listPublic();
    }

    // ── Member: join a format ────────────────────────────────────────────────

    /**
     * `:id` accepts the format UUID or its stable slug (e.g. "daily-300") —
     * the web app deep-links by slug, so a strict UUID pipe would reject
     * every fallback-catalogue link with a confusing 400.
     *
     * Authentication is required: memberships reference real users, and the
     * web app already gates the join button behind sign-in.
     */
    @Post('equb-formats/:id/join')
    @UseGuards(JwtAuthGuard)
    async joinFormat(
        @CurrentUser() user: JwtPayload,
        @Param('id') id: string,
        @Body() body?: JoinBody,
    ) {
        const formatRef = (id ?? '').trim();
        if (!formatRef || formatRef.length > 120) {
            throw new BadRequestException('A valid equb format id or slug is required');
        }

        // Optional personalisation for the welcome notification.
        const guestData = isJoinBody(body) ? body : undefined;

        return this.formatsService.joinFormat(formatRef, user.sub, guestData);
    }

    // ── Admin CRUD ────────────────────────────────────────────────────────────

    @Get('admin/equb-formats')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listAll() {
        return this.formatsService.listAll();
    }

    @Post('admin/equb-formats')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    create(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
        return this.formatsService.create(user.sub, body);
    }

    @Patch('admin/equb-formats/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    update(
        @CurrentUser() user: JwtPayload,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: unknown,
    ) {
        return this.formatsService.update(user.sub, id, body);
    }

    @Delete('admin/equb-formats/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    remove(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
        return this.formatsService.remove(user.sub, id);
    }
}
