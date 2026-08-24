import { UnprocessableEntityException } from '@nestjs/common';

import { LotteryTask } from './lottery.task';
import { PaymentsRepository, DueEqubRecord } from '../payments.repository';
import { PaymentsService } from '../payments.service';
import { RlsContext } from '../../../config/database.config';

jest.mock('../../../config/database.config', () => ({
    getPool: jest.fn(() => () => Promise.resolve({ rowCount: 1 })),
    inTransaction: jest.fn(
        async (_ctx: unknown, fn: (tx: unknown) => Promise<unknown>) => fn({ tx: true }),
    ),
}));

const CONTEXT: RlsContext = { userId: 'system', userRole: 'admin' };

function makeDueEqub(overrides: Partial<DueEqubRecord> = {}): DueEqubRecord {
    return {
        id: 'equb-1',
        name: 'Daily Circle',
        cycle_days: 1,
        current_round: 3,
        ...overrides,
    };
}

function makeServiceMock() {
    return {
        runLotteryDraw: jest.fn(),
    };
}

function makeRepoMock(due: DueEqubRecord[]) {
    return {
        findDueEqubs: jest.fn().mockResolvedValue(due),
    };
}

function makeTask(repo: unknown, service: unknown): LotteryTask {
    return new LotteryTask(
        repo as unknown as PaymentsRepository,
        service as unknown as PaymentsService,
    );
}

describe('LotteryTask.runScheduledDraws', () => {
    it('runs a draw for every due equb with the system context', async () => {
        const due = [
            makeDueEqub({ id: 'equb-1', cycle_days: 1 }),
            makeDueEqub({ id: 'equb-2', name: 'Weekly Circle', cycle_days: 7 }),
            makeDueEqub({ id: 'equb-3', name: 'Monthly Circle', cycle_days: 30 }),
        ];
        const repo = makeRepoMock(due);
        const service = makeServiceMock();
        service.runLotteryDraw.mockImplementation(async (equbId: string) => ({
            draw: { round_number: 3, equb_id: equbId },
            winner: { first_name: 'Abebe', last_name: 'Kebede' },
            candidates: [{ id: 'u1' }, { id: 'u2' }],
        }));

        const task = makeTask(repo, service);
        await task.runScheduledDraws();

        expect(repo.findDueEqubs).toHaveBeenCalledTimes(1);
        expect(service.runLotteryDraw).toHaveBeenCalledTimes(3);
        for (const equb of due) {
            expect(service.runLotteryDraw).toHaveBeenCalledWith(equb.id, CONTEXT);
        }
    });

    it('does nothing when no equb is due', async () => {
        const repo = makeRepoMock([]);
        const service = makeServiceMock();

        const task = makeTask(repo, service);
        await task.runScheduledDraws();

        expect(service.runLotteryDraw).not.toHaveBeenCalled();
    });

    it('defers the draw when nobody has paid and still draws the other equbs', async () => {
        const due = [
            makeDueEqub({ id: 'equb-unpaid', name: 'Empty Circle' }),
            makeDueEqub({ id: 'equb-paid', name: 'Funded Circle' }),
        ];
        const repo = makeRepoMock(due);
        const service = makeServiceMock();
        service.runLotteryDraw.mockImplementation(async (equbId: string) => {
            if (equbId === 'equb-unpaid') {
                throw new UnprocessableEntityException('No eligible members.');
            }
            return {
                draw: { round_number: 3 },
                winner: { first_name: 'Abebe', last_name: 'Kebede' },
                candidates: [{ id: 'u1' }],
            };
        });

        const task = makeTask(repo, service);
        await task.runScheduledDraws();

        expect(service.runLotteryDraw).toHaveBeenCalledTimes(2);
    });

    it('continues the batch when an unexpected error occurs on one equb', async () => {
        const due = [
            makeDueEqub({ id: 'equb-boom' }),
            makeDueEqub({ id: 'equb-ok' }),
        ];
        const repo = makeRepoMock(due);
        const service = makeServiceMock();
        service.runLotteryDraw.mockImplementation(async (equbId: string) => {
            if (equbId === 'equb-boom') throw new Error('db connection lost');
            return {
                draw: { round_number: 1 },
                winner: { first_name: 'Abebe', last_name: 'Kebede' },
                candidates: [],
            };
        });

        const task = makeTask(repo, service);
        await expect(task.runScheduledDraws()).resolves.toBeUndefined();

        expect(service.runLotteryDraw).toHaveBeenCalledTimes(2);
    });
});
