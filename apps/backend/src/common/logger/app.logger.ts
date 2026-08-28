/**
 * app.logger.ts
 *
 * Structured logging utility for consistent log formatting across the application.
 * Uses JSON format in production for easy parsing by log aggregation tools.
 * Uses human-readable format in development.
 */

import { Logger as NestLogger } from '@nestjs/common';

export enum LogLevel {
    DEBUG = 'debug',
    INFO = 'info',
    WARN = 'warn',
    ERROR = 'error',
}

export interface LogContext {
    userId?: string;
    equbId?: string;
    paymentId?: string;
    requestId?: string;
    [key: string]: any;
}

/**
 * Application-wide logger wrapper.
 * Extends NestJS Logger with structured logging capabilities.
 */
export class AppLogger extends NestLogger {
    private isDev = process.env.NODE_ENV === 'development';
    private isProduction = process.env.NODE_ENV === 'production';

    /**
     * Log an informational message.
     */
    log(message: string, context?: string | LogContext) {
        const ctx = typeof context === 'string' ? undefined : context;
        this.logStructured(LogLevel.INFO, message, ctx);
    }

    /**
     * Log a warning message. Signature matches NestJS Logger.
     */
    warn(message: string, context?: string | LogContext) {
        const ctx = typeof context === 'string' ? undefined : context;
        this.logStructured(LogLevel.WARN, message, ctx);
    }

    /**
     * Log an error with optional stack trace. Signature matches NestJS Logger.
     */
    error(message: string, trace?: string | Error | LogContext, context?: string | LogContext) {
        let ctx: LogContext | undefined;
        let error: Error | string | undefined;

        if (typeof trace === 'string') {
            error = trace;
            ctx = typeof context === 'string' ? undefined : context;
        } else if (trace instanceof Error) {
            error = trace;
            ctx = typeof context === 'string' ? undefined : context;
        } else if (trace && typeof trace === 'object') {
            ctx = trace as LogContext;
        }

        const errorInfo = this.extractError(error);
        this.logStructured(LogLevel.ERROR, message, ctx, { error: errorInfo });
    }

    /**
     * Log a debug message (development only).
     */
    debug(message: string, context?: string | LogContext) {
        if (this.isDev) {
            const ctx = typeof context === 'string' ? undefined : context;
            this.logStructured(LogLevel.DEBUG, message, ctx);
        }
    }

    /**
     * Internal method: formats and outputs log.
     */
    private logStructured(
        level: LogLevel,
        message: string,
        context?: LogContext,
        meta?: Record<string, any>,
    ) {
        const timestamp = new Date().toISOString();

        if (this.isProduction) {
            // JSON format for production (log aggregation)
            const logEntry = {
                timestamp,
                level,
                message,
                context: context ?? {},
                meta: meta ?? {},
            };
            process.stdout.write(JSON.stringify(logEntry) + '\n');
        } else {
            // Human-readable format for development
            let logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;

            if (context && Object.keys(context).length > 0) {
                logMessage += ` | Context: ${JSON.stringify(context)}`;
            }

            if (meta && Object.keys(meta).length > 0) {
                logMessage += ` | Meta: ${JSON.stringify(meta)}`;
            }

            if (level === LogLevel.ERROR) {
                console.error(logMessage);
            } else if (level === LogLevel.WARN) {
                console.warn(logMessage);
            } else if (level === LogLevel.DEBUG) {
                console.debug(logMessage);
            } else {
                console.log(logMessage);
            }
        }
    }

    /**
     * Extracts error information for logging.
     */
    private extractError(error?: Error | string): Record<string, any> | string {
        if (!error) return '';

        if (typeof error === 'string') {
            return error;
        }

        return {
            message: error.message,
            name: error.name,
            stack: this.isDev ? error.stack : undefined,
        };
    }
}
