import { BadRequestException, NotFoundException } from '@nestjs/common';

import { EqubFormatsService } from './equb-formats.service';
import { EqubFormatsRepository } from './equb-formats.repository';
import { NotificationsRepository } from '../notifications/notifications.repository';

function makeRepoMock() {
    return {
        listActiveFormats: jest.fn(),
        listAllFormats: jest.fn(),
        findActiveFormat: jest.fn(),
        findPlatformAdminId: jest.fn(),
        createFormat: jest.fn(),
        updateFormat: jest.fn(),
        deleteFormat: jest.fn(),
        joinFormatCircle: jest.fn(),
    };
}

function makeNotificationsMock() {
    return {
        dispatch: jest.fn(),
        dispatchToAdmins: jest.fn(),
    };
}

describe('EqubFormatsService payload validation', () => {
    let service: EqubFormatsService;

    beforeEach(() => {
        service = new EqubFormatsService(
            makeRepoMock() as unknown as EqubFormatsRepository,
            makeNotificationsMock() as unknown as NotificationsRepository,
        );
    });

    it('normalizes a valid format payload', () => {
        const input = service.validatePayload({
            name: '  Daily 300  ',
            cadence: 'DAILY',
            contribution_amount: 300,
            total_rounds: 103,
        });
        expect(input).toEqual({
            name: 'Daily 300',
            description: undefined,
            cadence: 'daily',
            contribution_amount: 300,
            total_rounds: 103,
            is_active: undefined,
            sort_order: undefined,
        });
    });

    it('accepts a weekly format and optional fields', () => {
        const input = service.validatePayload({
            name: 'Weekly 2,000',
            cadence: 'weekly',
            contribution_amount: 2000,
            total_rounds: 12,
            description: 'Balanced weekly saving',
            is_active: false,
            sort_order: 5,
        });
        expect(input).toEqual({
            name: 'Weekly 2,000',
            description: 'Balanced weekly saving',
            cadence: 'weekly',
            contribution_amount: 2000,
            total_rounds: 12,
            is_active: false,
            sort_order: 5,
        });
    });

    it('rejects a missing name', () => {
        expect(() =>
            service.validatePayload({ cadence: 'daily', contribution_amount: 100, total_rounds: 10 }),
        ).toThrow(BadRequestException);
    });

    it('rejects an unknown cadence', () => {
        expect(() =>
            service.validatePayload({ name: 'X', cadence: 'yearly', contribution_amount: 100, total_rounds: 10 }),
        ).toThrow(BadRequestException);
    });

    it('rejects non-positive contribution amounts', () => {
        expect(() =>
            service.validatePayload({ name: 'X', cadence: 'daily', contribution_amount: 0, total_rounds: 10 }),
        ).toThrow(BadRequestException);
    });

    it('rejects non-positive round counts', () => {
        expect(() =>
            service.validatePayload({ name: 'X', cadence: 'daily', contribution_amount: 100, total_rounds: 0 }),
        ).toThrow(BadRequestException);
    });

    it('rejects fractional round counts instead of silently changing the plan', () => {
        expect(() =>
            service.validatePayload({
                name: 'X',
                cadence: 'daily',
                contribution_amount: 100,
                total_rounds: 12.9,
            }),
        ).toThrow(BadRequestException);
    });

    it('rejects an oversized description', () => {
        expect(() =>
            service.validatePayload({
                name: 'X',
                cadence: 'daily',
                contribution_amount: 100,
                total_rounds: 10,
                description: 'a'.repeat(1001),
            }),
        ).toThrow(BadRequestException);
    });

    it('rejects a null payload', () => {
        expect(() => service.validatePayload(null)).toThrow(BadRequestException);
    });
});

describe('EqubFormatsService.joinFormat', () => {
    let service: EqubFormatsService;
    let repo: ReturnType<typeof makeRepoMock>;
    let notifications: ReturnType<typeof makeNotificationsMock>;

    beforeEach(() => {
        jest.clearAllMocks();
        repo = makeRepoMock();
        notifications = makeNotificationsMock();
        service = new EqubFormatsService(
            repo as unknown as EqubFormatsRepository,
            notifications as unknown as NotificationsRepository,
        );
    });

    it('throws NotFoundException when the format is missing or inactive', async () => {
        repo.joinFormatCircle.mockResolvedValue({
            success: false,
            error: 'FORMAT_NOT_FOUND',
            message: 'Equb format not found or inactive',
        });
        await expect(service.joinFormat('f-1', 'user-1')).rejects.toBeInstanceOf(
            NotFoundException,
        );
    });

    it('throws BadRequestException when no platform host is available', async () => {
        repo.joinFormatCircle.mockResolvedValue({
            success: false,
            error: 'NO_ADMIN',
            message: 'No platform host is available to start a new circle',
        });
        await expect(service.joinFormat('f-1', 'user-1')).rejects.toBeInstanceOf(
            BadRequestException,
        );
    });

    it('returns the joined circle and notifies the member', async () => {
        repo.joinFormatCircle.mockResolvedValue({
            success: true,
            equb_id: 'circle-1',
            alreadyMember: false,
        });
        repo.findActiveFormat.mockResolvedValue({
            name: 'Daily 300',
            cadence: 'daily',
            contribution_amount: 300,
            total_rounds: 103,
        });

        const result = await service.joinFormat('f-1', 'user-1');

        expect(result).toEqual({ equbId: 'circle-1', alreadyMember: false });
        expect(notifications.dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                user_id: 'user-1',
                category: 'operational',
                title: 'Welcome to Daily 300',
                body: expect.stringContaining('Daily 300'),
            }),
        );
    });

    it('reports an idempotent join when the member is already in a circle', async () => {
        repo.joinFormatCircle.mockResolvedValue({
            success: true,
            equb_id: 'circle-1',
            alreadyMember: true,
        });
        repo.findActiveFormat.mockResolvedValue({ name: 'Daily 300' });

        const result = await service.joinFormat('f-1', 'user-1');
        expect(result).toEqual({ equbId: 'circle-1', alreadyMember: true });
    });
});

describe('EqubFormatsService admin operations', () => {
    let service: EqubFormatsService;
    let repo: ReturnType<typeof makeRepoMock>;

    beforeEach(() => {
        jest.clearAllMocks();
        repo = makeRepoMock();
        service = new EqubFormatsService(
            repo as unknown as EqubFormatsRepository,
            makeNotificationsMock() as unknown as NotificationsRepository,
        );
    });

    it('creates a format with normalized input', async () => {
        repo.createFormat.mockResolvedValue({ id: 'f-1', name: 'Daily 300' });
        const result = await service.create('admin-1', {
            name: 'Daily 300',
            cadence: 'daily',
            contribution_amount: 300,
            total_rounds: 103,
        });
        expect(repo.createFormat).toHaveBeenCalledWith(
            expect.objectContaining({ name: 'Daily 300', cadence: 'daily' }),
            'admin-1',
        );
        expect(result).toEqual({ id: 'f-1', name: 'Daily 300' });
    });

    it('throws NotFoundException when updating a missing format', async () => {
        repo.updateFormat.mockResolvedValue(null);
        await expect(
            service.update('admin-1', 'f-1', {
                name: 'X',
                cadence: 'daily',
                contribution_amount: 100,
                total_rounds: 10,
            }),
        ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns the updated format when found', async () => {
        repo.updateFormat.mockResolvedValue({ id: 'f-1', name: 'Updated' });
        const result = await service.update('admin-1', 'f-1', {
            name: 'Updated',
            cadence: 'monthly',
            contribution_amount: 10000,
            total_rounds: 6,
        });
        expect(result).toEqual({ id: 'f-1', name: 'Updated' });
    });

    it('throws NotFoundException when deleting a missing format', async () => {
        repo.deleteFormat.mockResolvedValue(false);
        await expect(service.remove('admin-1', 'f-1')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns success when deleting an existing format', async () => {
        repo.deleteFormat.mockResolvedValue(true);
        await expect(service.remove('admin-1', 'f-1')).resolves.toEqual({ success: true });
    });
});
