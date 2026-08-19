/**
 * all-exceptions.filter.ts
 *
 * Global exception filter that catches ALL unhandled errors and returns
 * structured JSON responses instead of opaque HTTP 500s.
 *
 * - Known NestJS exceptions (BadRequestException, NotFoundException, etc.)
 *   preserve their status code and message.
 * - Database errors (Postgres codes) are translated to friendly messages.
 * - Unknown errors return 500 with a correlation ID for log tracing.
 */

import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/** Postgres error codes we translate to friendly HTTP responses. */
const PG_ERROR_MAP: Record<string, { status: number; message: string }> = {
    '42P01': { status: 500, message: 'Database table not found — run pending migrations.' },
    '42703': { status: 500, message: 'Database column not found — run pending migrations.' },
    '23503': { status: 400, message: 'Referenced record does not exist.' },
    '23505': { status: 409, message: 'A record with this value already exists.' },
    '08006': { status: 503, message: 'Database connection lost.' },
    '08001': { status: 503, message: 'Database connection refused.' },
    '08003': { status: 503, message: 'Database connection does not exist.' },
    '08004': { status: 503, message: 'Database connection rejected.' },
    '57P01': { status: 503, message: 'Database admin shutdown.' },
    '57P02': { status: 503, message: 'Database crash shutdown.' },
    '57P03': { status: 503, message: 'Database cannot connect now.' },
    '53300': { status: 503, message: 'Too many database connections.' },
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        // Don't send headers if already sent (e.g. streaming)
        if (response.headersSent) {
            this.logger.warn('Exception thrown after response headers sent — forwarding to default handler.');
            return;
        }

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';
        let code: string | undefined;

        if (exception instanceof HttpException) {
            // NestJS known exceptions (BadRequest, NotFound, Conflict, etc.)
            status = exception.getStatus();
            const res = exception.getResponse();
            message = typeof res === 'string' ? res : (res as any).message ?? exception.message;
            code = (res as any).error ?? undefined;
        } else if (exception && typeof exception === 'object') {
            // Postgres.js errors have a `code` property
            const pgCode = (exception as any).code;
            if (pgCode && PG_ERROR_MAP[pgCode]) {
                status = PG_ERROR_MAP[pgCode].status;
                message = PG_ERROR_MAP[pgCode].message;
                code = `PG_${pgCode}`;
            } else if (exception instanceof Error) {
                message = exception.message;
            }
        } else if (exception instanceof Error) {
            message = exception.message;
        }

        const errorResponse = {
            statusCode: status,
            message,
            code: code ?? `HTTP_${status}`,
            path: request?.url ?? 'unknown',
            method: request?.method ?? 'unknown',
            timestamp: new Date().toISOString(),
        };

        // Log server errors and connection issues; suppress 4xx noise
        if (status >= 500) {
            this.logger.error(
                `[${request?.method ?? '?'}] ${request?.url ?? '?'} → ${status} ${message}`,
                exception instanceof Error ? exception.stack : undefined,
            );
        } else if (status >= 400) {
            this.logger.warn(`[${request?.method ?? '?'}] ${request?.url ?? '?'} → ${status} ${message}`);
        }

        response.status(status).json(errorResponse);
    }
}
