/**
 * input.validators.ts
 *
 * Reusable input validation functions for consistent validation across services.
 * Prevents code duplication and ensures business rules are enforced uniformly.
 */

import { BadRequestException } from '@nestjs/common';
import * as Constants from '../constants/business.constants';

/**
 * Validates a contribution amount.
 * @throws {BadRequestException} If amount is invalid
 */
export function validateContributionAmount(amount: number): void {
    if (!Number.isFinite(amount)) {
        throw new BadRequestException('Contribution amount must be a valid number');
    }
    if (amount < Constants.MIN_CONTRIBUTION_AMOUNT) {
        throw new BadRequestException(
            `Contribution amount must be at least ${Constants.MIN_CONTRIBUTION_AMOUNT}`
        );
    }
    if (amount > Constants.MAX_CONTRIBUTION_AMOUNT) {
        throw new BadRequestException(
            `Contribution amount cannot exceed ${Constants.MAX_CONTRIBUTION_AMOUNT}`
        );
    }
}

/**
 * Validates the number of rounds.
 * @throws {BadRequestException} If rounds is invalid
 */
export function validateTotalRounds(rounds: number): void {
    if (!Number.isFinite(rounds) || !Number.isInteger(rounds)) {
        throw new BadRequestException('Total rounds must be a valid integer');
    }
    if (rounds < Constants.MIN_TOTAL_ROUNDS) {
        throw new BadRequestException(
            `Total rounds must be at least ${Constants.MIN_TOTAL_ROUNDS}`
        );
    }
    if (rounds > Constants.MAX_TOTAL_ROUNDS) {
        throw new BadRequestException(
            `Total rounds cannot exceed ${Constants.MAX_TOTAL_ROUNDS}`
        );
    }
}

/**
 * Validates cycle duration in days.
 * @throws {BadRequestException} If cycle_days is invalid
 */
export function validateCycleDays(cycleDays: number): void {
    if (!Number.isFinite(cycleDays) || !Number.isInteger(cycleDays)) {
        throw new BadRequestException('Cycle days must be a valid integer');
    }
    if (cycleDays < Constants.MIN_CYCLE_DAYS) {
        throw new BadRequestException(
            `Cycle days must be at least ${Constants.MIN_CYCLE_DAYS}`
        );
    }
    if (cycleDays > Constants.MAX_CYCLE_DAYS) {
        throw new BadRequestException(
            `Cycle days cannot exceed ${Constants.MAX_CYCLE_DAYS}`
        );
    }
}

/**
 * Validates the overall equb duration.
 * @throws {BadRequestException} If total duration exceeds maximum
 */
export function validateEqubDuration(cycleDays: number, totalRounds: number): void {
    const totalDuration = cycleDays * totalRounds;
    if (totalDuration > Constants.MAX_EQUB_DURATION_DAYS) {
        throw new BadRequestException(
            `Equb duration (${totalDuration} days) cannot exceed ${Constants.MAX_EQUB_DURATION_DAYS} days`
        );
    }
}

/**
 * Validates a string name/field.
 * @throws {BadRequestException} If name is invalid
 */
export function validateName(name: string | null | undefined, fieldName = 'Name'): string {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    
    if (trimmed.length === 0) {
        throw new BadRequestException(`${fieldName} is required`);
    }
    
    if (trimmed.length > Constants.MAX_NAME_LENGTH) {
        throw new BadRequestException(
            `${fieldName} must be under ${Constants.MAX_NAME_LENGTH} characters`
        );
    }
    
    return trimmed;
}

/**
 * Validates a description text.
 * @throws {BadRequestException} If description is invalid
 */
export function validateDescription(
    desc: string | null | undefined,
    fieldName = 'Description',
): string {
    if (!desc) return '';
    
    const trimmed = typeof desc === 'string' ? desc.trim() : '';
    
    if (trimmed.length > Constants.MAX_DESCRIPTION_LENGTH) {
        throw new BadRequestException(
            `${fieldName} must be under ${Constants.MAX_DESCRIPTION_LENGTH} characters`
        );
    }
    
    return trimmed;
}

/**
 * Validates a phone number (Ethiopian format).
 * @throws {BadRequestException} If phone is invalid
 */
export function validatePhone(phone: string | null | undefined): string {
    if (!phone || typeof phone !== 'string') {
        throw new BadRequestException('Phone number is required');
    }
    
    const trimmed = phone.trim();
    if (!Constants.PHONE_REGEX.test(trimmed)) {
        throw new BadRequestException('Phone number must be in format +251912345678 or 0912345678');
    }
    
    return trimmed;
}

/**
 * Validates an email address.
 * @throws {BadRequestException} If email is invalid
 */
export function validateEmail(email: string | null | undefined): string {
    if (!email || typeof email !== 'string') {
        throw new BadRequestException('Email is required');
    }
    
    const trimmed = email.trim().toLowerCase();
    if (!Constants.EMAIL_REGEX.test(trimmed)) {
        throw new BadRequestException('Email address is invalid');
    }
    
    return trimmed;
}

/**
 * Validates a telegram handle.
 * @throws {BadRequestException} If telegram handle is invalid
 */
export function validateTelegramHandle(
    handle: string | null | undefined,
): string {
    if (!handle) return '';
    
    const trimmed = typeof handle === 'string' ? handle.trim() : '';
    
    if (trimmed.length > Constants.MAX_TELEGRAM_HANDLE_LENGTH) {
        throw new BadRequestException(
            `Telegram handle must be under ${Constants.MAX_TELEGRAM_HANDLE_LENGTH} characters`
        );
    }
    
    // Valid telegram handle: @username or username (alphanumeric and underscore)
    if (trimmed.length > 0 && !/^@?[a-zA-Z0-9_]+$/.test(trimmed)) {
        throw new BadRequestException(
            'Telegram handle must contain only letters, numbers, and underscores'
        );
    }
    
    return trimmed.startsWith('@') ? trimmed : (trimmed ? `@${trimmed}` : '');
}

/**
 * Validates pagination parameters.
 * @returns Validated [limit, offset]
 */
export function validatePagination(
    limit?: number,
    offset?: number,
): [number, number] {
    let validLimit = Number.isFinite(limit) ? Number.parseInt(String(limit), 10) : Constants.DEFAULT_PAGE_SIZE;
    let validOffset = Number.isFinite(offset) ? Number.parseInt(String(offset), 10) : 0;
    
    // Clamp limit to safe range
    validLimit = Math.min(Math.max(validLimit, 1), Constants.MAX_PAGE_SIZE);
    
    // Clamp offset to safe range
    validOffset = Math.max(validOffset, 0);
    
    return [validLimit, validOffset];
}

/**
 * Validates a withdrawal amount.
 * @throws {BadRequestException} If amount is invalid
 */
export function validateWithdrawalAmount(amount: number): void {
    if (!Number.isFinite(amount)) {
        throw new BadRequestException('Withdrawal amount must be a valid number');
    }
    if (amount < Constants.MIN_WITHDRAWAL_AMOUNT) {
        throw new BadRequestException(
            `Withdrawal amount must be at least ${Constants.MIN_WITHDRAWAL_AMOUNT}`
        );
    }
    if (amount > Constants.MAX_WITHDRAWAL_AMOUNT) {
        throw new BadRequestException(
            `Withdrawal amount cannot exceed ${Constants.MAX_WITHDRAWAL_AMOUNT}`
        );
    }
}
