/**
 * audit.service.ts
 *
 * Audit logging service for compliance and dispute resolution.
 * Records all critical user actions (membership approvals, payments, payouts, etc.)
 * so they can be reviewed later for fairness and compliance purposes.
 */

import { Injectable, Logger } from '@nestjs/common';
import { getPool } from '../../config/database.config';

export enum AuditEventType {
    MEMBERSHIP_REQUESTED = 'MEMBERSHIP_REQUESTED',
    MEMBERSHIP_APPROVED = 'MEMBERSHIP_APPROVED',
    MEMBERSHIP_REJECTED = 'MEMBERSHIP_REJECTED',
    PAYMENT_INITIATED = 'PAYMENT_INITIATED',
    PAYMENT_CONFIRMED = 'PAYMENT_CONFIRMED',
    PAYMENT_FAILED = 'PAYMENT_FAILED',
    PAYOUT_SCHEDULED = 'PAYOUT_SCHEDULED',
    PAYOUT_COMPLETED = 'PAYOUT_COMPLETED',
    EQUB_CREATED = 'EQUB_CREATED',
    EQUB_ACTIVATED = 'EQUB_ACTIVATED',
    EQUB_COMPLETED = 'EQUB_COMPLETED',
    LOTTERY_DRAW = 'LOTTERY_DRAW',
    ADMIN_ACTION = 'ADMIN_ACTION',
}

@Injectable()
export class AuditService {
    private readonly logger = new Logger(AuditService.name);

    /**
     * Records a critical user action for audit purposes.
     * 
     * @param eventType - The type of event
     * @param userId - The user who initiated the action
     * @param equbId - The equb involved (if applicable)
     * @param metadata - Additional context (JSON object)
     * 
     * Examples:
     *   - User approves membership:
     *     log(MEMBERSHIP_APPROVED, adminId, equbId, { member_id: userId, reason: 'verified' })
     *   - User pays contribution:
     *     log(PAYMENT_CONFIRMED, userId, equbId, { payment_id, amount, method: 'wallet' })
     *   - Lottery draw happens:
     *     log(LOTTERY_DRAW, adminId, equbId, { winner_id, round, random_seed })
     */
    async log(
        eventType: AuditEventType,
        userId: string,
        equbId?: string,
        metadata?: Record<string, any>,
    ): Promise<void> {
        try {
            const sql = getPool();
            await sql`
                INSERT INTO audit_logs (
                    event_type,
                    user_id,
                    equb_id,
                    metadata,
                    created_at
                )
                VALUES (
                    ${eventType},
                    ${userId},
                    ${equbId ?? null},
                    ${JSON.stringify(metadata ?? {})},
                    NOW()
                )
            `;

            this.logger.debug(
                `[Audit] ${eventType} by ${userId}` +
                (equbId ? ` on equb ${equbId}` : '') +
                (metadata ? ` with metadata: ${JSON.stringify(metadata)}` : ''),
            );
        } catch (err) {
            // Audit logging should never crash the app — log and continue
            this.logger.error(`[Audit] Failed to log event ${eventType}:`, err);
        }
    }

    /**
     * Retrieves audit log entries for a specific equb (for dispute resolution).
     * Only admins and the equb host can view audit logs.
     */
    async getEqubAuditLog(
        equbId: string,
        limit = 100,
        offset = 0,
    ): Promise<
        Array<{
            id: string;
            event_type: string;
            user_id: string;
            metadata: Record<string, any>;
            created_at: string;
        }>
    > {
        try {
            const sql = getPool();
            return await sql`
                SELECT 
                    id,
                    event_type,
                    user_id,
                    metadata,
                    created_at
                FROM audit_logs
                WHERE equb_id = ${equbId}
                ORDER BY created_at DESC
                LIMIT ${Math.min(limit, 500)}
                OFFSET ${offset}
            `;
        } catch (err) {
            this.logger.error('Failed to fetch audit log:', err);
            return [];
        }
    }
}
