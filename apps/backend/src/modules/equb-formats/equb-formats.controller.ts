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

import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { EqubFormatsService } from './equb-formats.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/auth.service';

@Controller('api/v1')
export class EqubFormatsController {
    constructor(private readonly formatsService: EqubFormatsService) {}

    // ── Public catalogue ──────────────────────────────────────────────────────

    @Get('public/equb-formats')
    listPublic() {
        return this.formatsService.listPublic();
    }

    // ── Member: join a format ────────────────────────────────────────────────

    @Post('equb-formats/:id/join')
    @UseGuards(JwtAuthGuard)
    async joinFormat(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
        return this.formatsService.joinFormat(id, user.sub);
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
