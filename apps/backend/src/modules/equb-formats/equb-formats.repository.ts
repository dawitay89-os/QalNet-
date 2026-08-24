/**
 * equb-formats.repository.ts
 *
 * Persistence for the curated public Equb format catalogue.
 *
 * A format is a pre-configured "money & time" option (My Ekub style). When a
 * member joins a format they are placed into a shared circle — an
 * equb_groups row whose format_id points back at the format. Joining reuses
 * an existing circle that still has seats, or spawns a fresh one (hosted by
 * the platform) when every circle is full. Membership in a public format
 * circle is approved instantly (no admin review).
 */

import { Injectable } from '@nestjs/common';
import { getPool, withAdminContext, inTransaction } from '../../config/database.config';

export type FormatCadence = 'daily' | 'weekly' | 'monthly';

/** cadence → cycle_days used when a new circle is spawned. */
export const CADENCE_DAYS: Record<FormatCadence, number> = {
    daily: 1,
    weekly: 7,
    monthly: 30,
};

export interface CreateFormatInput {
    name: string;
    description?: string;
    cadence: FormatCadence;
    contribution_amount: number;
    total_rounds: number;
    is_active?: boolean;
    sort_order?: number;
}

@Injectable()
export class EqubFormatsRepository {
    // ── Read ──────────────────────────────────────────────────────────────────

    /**
     * Public catalogue — active formats plus live aggregate stats across all
     * of the circles they have spawned. No RLS context required: none of the
     * tables involved are RLS-protected.
     */
    async listActiveFormats(): Promise<any[]> {
        const sql = getPool();
        return sql`
            WITH circle_stats AS (
                SELECT
                    g.format_id,
                    COUNT(*) FILTER (WHERE g.status IN ('open', 'active'))::int AS active_circles,
                    SUM(GREATEST(g.total_rounds - COALESCE(mc.member_count, 0), 0))::int AS open_seats,
                    SUM(COALESCE(mc.member_count, 0))::int AS members
                FROM equb_groups g
                LEFT JOIN LATERAL (
                    SELECT COUNT(*)::int AS member_count
                    FROM memberships m
                    WHERE m.equb_id = g.id AND m.status = 'approved'
                ) mc ON TRUE
                WHERE g.format_id IS NOT NULL
                GROUP BY g.format_id
            )
            SELECT
                f.id, f.slug, f.name, f.description, f.cadence,
                f.contribution_amount, f.total_rounds, f.payout_amount,
                f.is_active, f.sort_order, f.created_at, f.updated_at,
                COALESCE(cs.active_circles, 0)::int AS active_circles,
                COALESCE(cs.open_seats, 0)::int AS open_seats,
                COALESCE(cs.members, 0)::int AS members
            FROM equb_formats f
            LEFT JOIN circle_stats cs ON cs.format_id = f.id
            WHERE f.is_active = TRUE
            ORDER BY f.sort_order ASC, f.created_at ASC
        `;
    }

    /** Full catalogue for the admin console (includes inactive formats). */
    async listAllFormats(): Promise<any[]> {
        const sql = getPool();
        return sql`
            WITH circle_stats AS (
                SELECT
                    g.format_id,
                    COUNT(*) FILTER (WHERE g.status IN ('open', 'active'))::int AS active_circles,
                    SUM(GREATEST(g.total_rounds - COALESCE(mc.member_count, 0), 0))::int AS open_seats,
                    SUM(COALESCE(mc.member_count, 0))::int AS members
                FROM equb_groups g
                LEFT JOIN LATERAL (
                    SELECT COUNT(*)::int AS member_count
                    FROM memberships m
                    WHERE m.equb_id = g.id AND m.status = 'approved'
                ) mc ON TRUE
                WHERE g.format_id IS NOT NULL
                GROUP BY g.format_id
            )
            SELECT
                f.id, f.slug, f.name, f.description, f.cadence,
                f.contribution_amount, f.total_rounds, f.payout_amount,
                f.is_active, f.sort_order, f.created_at, f.updated_at,
                COALESCE(cs.active_circles, 0)::int AS active_circles,
                COALESCE(cs.open_seats, 0)::int AS open_seats,
                COALESCE(cs.members, 0)::int AS members
            FROM equb_formats f
            LEFT JOIN circle_stats cs ON cs.format_id = f.id
            ORDER BY f.sort_order ASC, f.created_at ASC
        `;
    }

    /**
     * Resolves a format by UUID or by its stable slug ("daily-300"). The
     * id::text comparison keeps non-UUID inputs (slugs) from raising a cast
     * error.
     */
    async findActiveFormat(formatId: string): Promise<any | null> {
        const sql = getPool();
        const rows = await sql`
            SELECT id, slug, name, description, cadence, contribution_amount, total_rounds,
                   payout_amount, is_active, sort_order, created_at, updated_at
            FROM equb_formats
            WHERE (id::text = ${formatId} OR slug = ${formatId}) AND is_active = TRUE
            LIMIT 1
        `;
        return rows[0] ?? null;
    }

    async findPlatformAdminId(): Promise<string | null> {
        const sql = getPool();
        const rows = await sql`
            SELECT platform_equb_host_id() AS id
        `;
        return rows[0]?.id ?? null;
    }

    // ── Admin CRUD ────────────────────────────────────────────────────────────

    /**
     * Deterministic slug (cadence-amount, e.g. "weekly-2000") with fallbacks
     * when the base slug is already taken by a different-rounds variant.
     */
    private buildSlugCandidates(cadence: string, amount: number, rounds: number): string[] {
        const base = `${cadence}-${Math.trunc(amount)}`;
        return [base, `${base}-r${rounds}`, `${base}-r${rounds}-${Date.now().toString(36)}`];
    }

    async createFormat(input: CreateFormatInput, adminId: string): Promise<any> {
        return withAdminContext(adminId, async (tx) => {
            const candidates = this.buildSlugCandidates(
                input.cadence,
                input.contribution_amount,
                input.total_rounds,
            );
            const taken = await tx`
                SELECT slug FROM equb_formats WHERE slug = ANY(${candidates})
            `;
            const takenSet = new Set(taken.map((r: any) => r.slug));
            const slug = candidates.find((c) => !takenSet.has(c)) ?? candidates[0];

            const [format] = await tx`
                INSERT INTO equb_formats
                    (name, description, cadence, contribution_amount, total_rounds, is_active, sort_order, slug)
                VALUES
                    (${input.name}, ${input.description ?? null}, ${input.cadence},
                     ${input.contribution_amount}, ${input.total_rounds},
                     ${input.is_active ?? true}, ${input.sort_order ?? 0}, ${slug})
                RETURNING
                    id, slug, name, description, cadence, contribution_amount,
                    total_rounds, payout_amount, is_active, sort_order, created_at, updated_at
            `;
            return { ...format, active_circles: 0, open_seats: 0, members: 0 };
        });
    }

    async updateFormat(formatId: string, input: CreateFormatInput, adminId: string): Promise<any | null> {
        return withAdminContext(adminId, async (tx) => {
            const rows = await tx`
                UPDATE equb_formats
                SET name = ${input.name},
                    description = ${input.description ?? null},
                    cadence = ${input.cadence},
                    contribution_amount = ${input.contribution_amount},
                    total_rounds = ${input.total_rounds},
                    is_active = ${input.is_active ?? true},
                    sort_order = ${input.sort_order ?? 0},
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ${formatId}
                RETURNING
                    id, slug, name, description, cadence, contribution_amount,
                    total_rounds, payout_amount, is_active, sort_order, created_at, updated_at
            `;
            return rows[0] ?? null;
        });
    }

    async deleteFormat(formatId: string, adminId: string): Promise<boolean> {
        return withAdminContext(adminId, async (tx) => {
            const rows = await tx`
                DELETE FROM equb_formats WHERE id = ${formatId} RETURNING id
            `;
            return rows.length > 0;
        });
    }

    // ── Join (find-or-spawn shared circle) ────────────────────────────────────

    /**
     * Joins a member into a shared circle for the given format, all inside a
     * single transaction serialised on the format row:
     *
     *  1. lock the format row (FOR UPDATE) so concurrent joins cannot race,
     *  2. if the member is already approved in any circle → idempotent return,
     *  3. reuse the most recent circle with open seats, or spawn a new one
     *     hosted by the platform admin (no admin auto-membership in public
     *     circles — members own all the seats),
     *  4. insert/approve the membership,
     *  5. auto-activate the circle when it reaches capacity.
     */
    async joinFormatCircle(formatId: string, userId: string): Promise<any> {
        const ctx = { userId, userRole: 'participant' as const };
        return inTransaction(ctx, async (tx) => {
            // Accept either the format UUID or its stable slug; lock the row
            // so concurrent joins cannot race.
            const [format] = await tx`
                SELECT id, slug, name, description, cadence, contribution_amount, total_rounds
                FROM equb_formats
                WHERE (id::text = ${formatId} OR slug = ${formatId}) AND is_active = TRUE
                FOR UPDATE
            `;
            if (!format) {
                return { success: false, error: 'FORMAT_NOT_FOUND', message: 'Equb format not found or inactive' };
            }
            const resolvedId: string = format.id;

            // Already a member of some circle spawned from this format?
            const existing = await tx`
                SELECT g.id AS equb_id, g.status
                FROM equb_groups g
                JOIN memberships m ON m.equb_id = g.id
                WHERE g.format_id = ${resolvedId}
                  AND m.user_id = ${userId}
                  AND m.status = 'approved'
                LIMIT 1
            `;
            if (existing.length > 0) {
                return { success: true, equb_id: existing[0].equb_id, alreadyMember: true };
            }

            // Reuse the newest circle that still has approved-member seats.
            const open = await tx`
                SELECT g.id AS equb_id, g.total_rounds, g.status, counts.member_count
                FROM equb_groups g
                JOIN LATERAL (
                    SELECT COUNT(*)::int AS member_count
                    FROM memberships m
                    WHERE m.equb_id = g.id AND m.status = 'approved'
                ) counts ON TRUE
                WHERE g.format_id = ${resolvedId}
                  AND g.status IN ('open', 'active')
                  AND g.total_rounds - counts.member_count > 0
                ORDER BY g.created_at DESC
                LIMIT 1
                FOR UPDATE OF g
            `;

            let circle = open[0];

            if (!circle) {
                const hostId = await tx`SELECT platform_equb_host_id() AS id`;
                if (!hostId[0]) {
                    return { success: false, error: 'NO_ADMIN', message: 'No platform host is available to start a new circle' };
                }
                const [spawned] = await tx`
                    INSERT INTO equb_groups
                        (host_id, name, description, total_amount, contribution_amount,
                         cycle_days, total_rounds, format_id)
                    VALUES
                        (${hostId[0].id}, ${format.name}, ${format.description},
                         ${format.contribution_amount * format.total_rounds}, ${format.contribution_amount},
                         ${CADENCE_DAYS[format.cadence as FormatCadence]}, ${format.total_rounds}, ${resolvedId})
                    RETURNING id AS equb_id, total_rounds, status
                `;
                circle = { ...spawned, member_count: 0 };
            }

            // Public format circles approve instantly.
            const [membership] = await tx`
                INSERT INTO memberships (user_id, equb_id, status)
                VALUES (${userId}, ${circle.equb_id}, 'approved')
                ON CONFLICT (user_id, equb_id) DO UPDATE SET status = 'approved', joined_at = CURRENT_TIMESTAMP
                RETURNING id, user_id, equb_id, status
            `;

            const nextCount = (circle.member_count ?? 0) + 1;

            // A full circle starts its first round automatically — no manual
            // admin activation needed for shared public circles.
            if (nextCount >= circle.total_rounds && circle.status === 'open') {
                await tx`
                    UPDATE equb_groups
                    SET status = 'active', current_round = 1, updated_at = CURRENT_TIMESTAMP
                    WHERE id = ${circle.equb_id}
                `;
            }

            return {
                success: true,
                equb_id: circle.equb_id,
                alreadyMember: false,
                membership,
                activated: nextCount >= circle.total_rounds && circle.status === 'open',
            };
        });
    }
}
