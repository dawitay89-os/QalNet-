/**
 * equb-formats.service.ts
 *
 * Business logic for the curated public Equb format catalogue.
 */

import {
    BadRequestException,
    ConflictException,
    HttpException,
    Injectable,
    Logger,
    NotFoundException,
    ServiceUnavailableException,
} from '@nestjs/common';
import {
    EqubFormatsRepository,
    CreateFormatInput,
    FormatCadence,
} from './equb-formats.repository';
import { NotificationsRepository } from '../notifications/notifications.repository';

const CADENCES: FormatCadence[] = ['daily', 'weekly', 'monthly'];

@Injectable()
export class EqubFormatsService {
    private readonly logger = new Logger(EqubFormatsService.name);

    constructor(
        private readonly repo: EqubFormatsRepository,
        private readonly notifications: NotificationsRepository,
    ) {}

    /** Public catalogue — active formats with live circle stats. */
    async listPublic() {
        try {
            return await this.repo.listActiveFormats();
        } catch (err) {
            this.logger.error(`listPublic failed: ${err instanceof Error ? err.message : 'unknown'}`, err instanceof Error ? err.stack : undefined);
            if (err instanceof HttpException) throw err;
            throw new ServiceUnavailableException('Equb catalogue temporarily unavailable — please try again.');
        }
    }

    /** Full catalogue for the admin console. */
    async listAll() {
        try {
            return await this.repo.listAllFormats();
        } catch (err) {
            this.logger.error(`listAll failed: ${err instanceof Error ? err.message : 'unknown'}`, err instanceof Error ? err.stack : undefined);
            if (err instanceof HttpException) throw err;
            throw new ServiceUnavailableException('Equb catalogue temporarily unavailable.');
        }
    }

    validatePayload(data: unknown): CreateFormatInput {
        if (!data || typeof data !== 'object') {
            throw new BadRequestException('Invalid payload');
        }

        const payload = data as Record<string, unknown>;
        const name = typeof payload.name === 'string' ? payload.name.trim() : '';
        if (name.length === 0) {
            throw new BadRequestException('Format name is required');
        }
        if (name.length > 100) {
            throw new BadRequestException('Format name must be 100 characters or fewer');
        }

        const cadence = String(payload.cadence ?? '').toLowerCase() as FormatCadence;
        if (!CADENCES.includes(cadence)) {
            throw new BadRequestException('cadence must be one of: daily, weekly, monthly');
        }

        const contribution = Number(payload.contribution_amount ?? payload.contributionAmount);
        const totalRounds = Number(payload.total_rounds ?? payload.totalRounds);

        if (!Number.isFinite(contribution) || contribution <= 0 || contribution > 9_999_999_999_999.99) {
            throw new BadRequestException('contribution_amount must be a valid positive ETB amount');
        }
        if (!Number.isSafeInteger(totalRounds) || totalRounds <= 0) {
            throw new BadRequestException('total_rounds must be a positive integer');
        }
        if (totalRounds > 100_000) {
            throw new BadRequestException('total_rounds must be 100,000 or fewer');
        }

        let isActive: boolean | undefined;
        if (payload.is_active !== undefined && payload.is_active !== null && payload.is_active !== '') {
            if (![true, false, 'true', 'false', 1, 0].includes(payload.is_active as boolean | string | number)) {
                throw new BadRequestException('is_active must be a boolean');
            }
            isActive = payload.is_active === true || payload.is_active === 'true' || payload.is_active === 1;
        }

        let sortOrder: number | undefined;
        if (payload.sort_order !== undefined && payload.sort_order !== null && payload.sort_order !== '') {
            sortOrder = Number(payload.sort_order);
            if (!Number.isSafeInteger(sortOrder) || sortOrder < 0 || sortOrder > 1_000_000) {
                throw new BadRequestException('sort_order must be a non-negative integer');
            }
        }

        const description = typeof payload.description === 'string' ? payload.description.trim() : '';
        if (description.length > 1_000) {
            throw new BadRequestException('description must be 1,000 characters or fewer');
        }

        return {
            name,
            description: description || undefined,
            cadence,
            contribution_amount: contribution,
            total_rounds: totalRounds,
            is_active: isActive,
            sort_order: sortOrder,
        };
    }

    /** Create a new curated format. Admin only (guard in the controller). */
    async create(adminId: string, data: unknown) {
        const input = this.validatePayload(data);
        try {
            return await this.repo.createFormat(input, adminId);
        } catch (err) {
            this.rethrowKnownDatabaseError(err);
        }
    }

    /** Update an existing format. Admin only. */
    async update(adminId: string, formatId: string, data: unknown) {
        const input = this.validatePayload(data);
        let updated;
        try {
            updated = await this.repo.updateFormat(formatId, input, adminId);
        } catch (err) {
            this.rethrowKnownDatabaseError(err);
        }
        if (!updated) throw new NotFoundException('Equb format not found');
        return updated;
    }

    /** Remove a format from the catalogue. Existing circles keep running. */
    async remove(adminId: string, formatId: string) {
        const removed = await this.repo.deleteFormat(formatId, adminId);
        if (!removed) throw new NotFoundException('Equb format not found');
        return { success: true };
    }

    /**
     * Member joins a curated format. The member is placed into a shared
     * circle for that format (reusing one with open seats, or starting a new
     * one hosted by the platform). Membership is approved instantly.
     *
     * Authentication is enforced by the controller; `userId` is always a
     * real user id.
     */
    async joinFormat(
        formatId: string,
        userId: string,
        guestData?: { phoneNumber?: string; firstName?: string; lastName?: string },
    ) {
        this.logger.log(`Join attempt: user=${userId} format=${formatId}`);

        const result = await this.repo.joinFormatCircle(formatId, userId);

        if (result && !result.success) {
            if (result.error === 'FORMAT_NOT_FOUND') throw new NotFoundException(result.message);
            throw new BadRequestException(result.message);
        }

        // Best-effort welcome notification (skip when already a member —
        // re-joining an existing circle should not spam the inbox).
        if (!result.alreadyMember) {
            const format = await this.repo.findActiveFormat(formatId);
            if (format) {
                const memberName = guestData?.firstName
                    ? ` ${guestData.firstName}`
                    : '';

                this.notifyUser(
                    userId,
                    `Welcome to ${format.name}`,
                    `You joined "${format.name}" — a ${format.cadence} circle of ETB ${format.contribution_amount.toLocaleString()} for ${format.total_rounds} rounds.${memberName ? ` Hi${memberName}!` : ''} Your first contribution is due when the circle starts.`,
                );
            }
        }

        return {
            equbId: result.equb_id,
            alreadyMember: !!result.alreadyMember,
        };
    }

    private async notifyUser(userId: string, title: string, body: string): Promise<void> {
        try {
            await this.notifications.dispatch({ user_id: userId, category: 'operational', title, body });
        } catch (err) {
            this.logger.warn(`Failed to notify user ${userId}: ${err instanceof Error ? err.message : 'unknown'}`);
        }
    }

    private rethrowKnownDatabaseError(err: unknown): never {
        if (typeof err === 'object' && err !== null && 'code' in err && err.code === '23505') {
            throw new ConflictException('A format with the same cadence, contribution and rounds already exists');
        }
        throw err;
    }
}
