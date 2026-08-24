/**
 * lottery.task.ts
 *
 * Scheduled cron — automatically runs the lottery spin for every Equb
 * whose contribution cycle has elapsed.
 *
 * Default scan: every hour on the hour (UTC). Override with
 * LOTTERY_SCAN_CRON (cron expression) in .env. The scan only decides WHEN
 * an Equb is due; each Equb still spins exactly once per cycle because a
 * draw is committed once per (equb, round) — UNIQUE constraint + replay.
 *
 * Frequency logic (equb_groups.cycle_days):
 *   Daily   (1)  → window ends 1 day  after activation / previous draw
 *   Weekly  (7)  → window ends 7 days after activation / previous draw
 *   Monthly (30) → window ends 30 days after activation / previous draw
 *
 * Per-equb pipeline:
 *   Find due equbs (window elapsed, current round not drawn yet)
 *        ↓
 *   runLotteryDraw (CSPRNG winner among APPROVED members who PAID the
 *   current round of THAT equb — members never win in another circle)
 *        ↓
 *   Draw row + payout recorded, equb advances to the next round
 *        ↓
 *   Nobody paid this cycle? → skipped, retried on the next scan until
 *   at least one member has contributed (a draw needs ≥ 1 payer).
 */

import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { PaymentsRepository, DueEqubRecord } from '../payments.repository';
import { PaymentsService } from '../payments.service';
import { RlsContext } from '../../../config/database.config';

/** System context for automated draws — same shape as the payouts cron. */
const DRAW_CONTEXT: RlsContext = { userId: 'system', userRole: 'admin' };

function cycleLabel(cycleDays: number): string {
    if (cycleDays === 1) return 'daily';
    if (cycleDays === 7) return 'weekly';
    if (cycleDays === 30) return 'monthly';
    return `${cycleDays}-day`;
}

@Injectable()
export class LotteryTask {
    private readonly logger = new Logger(LotteryTask.name);

    /** Re-entrancy guard — a scan never overlaps itself. */
    private running = false;

    constructor(
        private readonly repo: PaymentsRepository,
        private readonly paymentsService: PaymentsService,
    ) { }

    @Cron(process.env.LOTTERY_SCAN_CRON ?? '0 * * * *', {
        name: 'lottery-task',
        timeZone: 'UTC',
    })
    async runScheduledDraws(): Promise<void> {
        if (this.running) {
            this.logger.warn('[Lottery] Previous scan still running — skipping this tick.');
            return;
        }
        this.running = true;

        try {
            const due = await this.repo.findDueEqubs();
            if (due.length === 0) return;

            this.logger.log(
                `[Lottery] ${due.length} Equb(s) due for their scheduled draw.`,
            );

            for (const equb of due) {
                await this.drawOne(equb);
            }
        } catch (err: unknown) {
            this.logger.error(`[Lottery] Scan failed: ${(err as Error).message}`);
        } finally {
            this.running = false;
        }
    }

    /** Draws one Equb; failures are logged and never abort the remaining equbs. */
    private async drawOne(equb: DueEqubRecord): Promise<void> {
        try {
            const result = await this.paymentsService.runLotteryDraw(
                equb.id,
                DRAW_CONTEXT,
            );
            this.logger.log(
                `[Lottery] ${cycleLabel(equb.cycle_days)} equb "${equb.name}" ` +
                `(${equb.id}) — Round ${result.draw.round_number} drawn from ` +
                `${result.candidates.length} contributor(s). Winner: ` +
                `${result.winner.first_name} ${result.winner.last_name}.`,
            );
        } catch (err: unknown) {
            if (err instanceof UnprocessableEntityException) {
                // Window elapsed but nobody has paid the current round yet.
                // The draw stays pending and is retried on the next scan —
                // only contributing members may win.
                this.logger.log(
                    `[Lottery] ${cycleLabel(equb.cycle_days)} equb "${equb.name}" ` +
                    `(${equb.id}) round ${equb.current_round}: no contributions ` +
                    'yet — draw deferred.',
                );
                return;
            }
            this.logger.error(
                `[Lottery] Draw failed for equb ${equb.id} ` +
                `round ${equb.current_round}: ${(err as Error).message}`,
            );
        }
    }
}
