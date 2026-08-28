/**
 * business.constants.ts
 *
 * Centralized business rule constants to avoid magic numbers scattered in code.
 * All business-critical thresholds, timeouts, and limits are defined here.
 *
 * When changing a constant, verify:
 * 1. All tests pass
 * 2. No database constraints conflict
 * 3. UI/UX impact (e.g., timeout affects user experience)
 */

// ─────────────────────────────────────────────────────────────────────────────
// Authentication & Security
// ─────────────────────────────────────────────────────────────────────────────

/** Maximum failed login attempts before account lockout */
export const MAX_FAILED_LOGIN_ATTEMPTS = 3;

/** Duration of account lockout after max failed attempts (milliseconds) */
export const LOGIN_LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

/** Maximum time for user to enter OTP before expiration (seconds) */
export const OTP_EXPIRATION_SECONDS = 10 * 60; // 10 minutes

/** Maximum OTP verification attempts before code expires */
export const MAX_OTP_ATTEMPTS = 5;

/** CSRF token time-to-live (milliseconds) */
export const CSRF_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/** JWT access token expiration */
export const JWT_ACCESS_TOKEN_EXPIRES = '24h';

/** JWT refresh token expiration */
export const JWT_REFRESH_TOKEN_EXPIRES = '30d';

// ─────────────────────────────────────────────────────────────────────────────
// Equb Business Rules
// ─────────────────────────────────────────────────────────────────────────────

/** Minimum contribution amount in Birr */
export const MIN_CONTRIBUTION_AMOUNT = 1;

/** Maximum contribution amount in Birr (prevents overflow) */
export const MAX_CONTRIBUTION_AMOUNT = 999_999.99;

/** Minimum number of rounds for an equb */
export const MIN_TOTAL_ROUNDS = 1;

/** Maximum number of rounds (equbs complete within 1 year) */
export const MAX_TOTAL_ROUNDS = 365;

/** Minimum cycle duration in days (daily equbs) */
export const MIN_CYCLE_DAYS = 1;

/** Maximum cycle duration in days (monthly equbs are 30 days) */
export const MAX_CYCLE_DAYS = 365;

/** Maximum total duration of an equb in days */
export const MAX_EQUB_DURATION_DAYS = MAX_CYCLE_DAYS * MAX_TOTAL_ROUNDS;

/** Minimum members required before equb can start */
export const MIN_EQUB_MEMBERS = 2;

/** Maximum members allowed in a single equb */
export const MAX_EQUB_MEMBERS = 100;

// ─────────────────────────────────────────────────────────────────────────────
// Payment & Financial
// ─────────────────────────────────────────────────────────────────────────────

/** Distributed lock timeout for payment processing (milliseconds) */
export const PAYMENT_LOCK_TTL_MS = 30 * 1000; // 30 seconds

/** Maximum time to wait for payment provider response (milliseconds) */
export const PAYMENT_PROVIDER_TIMEOUT_MS = 30 * 1000; // 30 seconds

/** Platform fee percentage (e.g., 2 = 2%) */
export const PLATFORM_FEE_PERCENTAGE = 2;

/** Host commission percentage for each round */
export const HOST_COMMISSION_PERCENTAGE = 5;

/** Minimum wallet balance required to process withdrawal */
export const MIN_WITHDRAWAL_AMOUNT = 1;

/** Maximum withdrawal amount per transaction */
export const MAX_WITHDRAWAL_AMOUNT = 999_999.99;

/** Number of rounds to wait before first payout (safety buffer) */
export const PAYOUT_START_ROUND = 1;

// ─────────────────────────────────────────────────────────────────────────────
// Pagination & Database
// ─────────────────────────────────────────────────────────────────────────────

/** Default page size for list endpoints */
export const DEFAULT_PAGE_SIZE = 100;

/** Maximum page size allowed per request */
export const MAX_PAGE_SIZE = 200;

/** Maximum page size for large downloads */
export const MAX_EXPORT_SIZE = 10_000;

// ─────────────────────────────────────────────────────────────────────────────
// Rate Limiting
// ─────────────────────────────────────────────────────────────────────────────

/** General rate limit: requests per 15 minutes per IP */
export const RATE_LIMIT_REQUESTS = 100;

/** Rate limit window in milliseconds */
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/** Auth endpoint rate limit: attempts per hour per IP */
export const AUTH_RATE_LIMIT_REQUESTS = 10;
export const AUTH_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

/** Payment endpoint rate limit: transactions per hour per user */
export const PAYMENT_RATE_LIMIT_REQUESTS = 50;
export const PAYMENT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// ─────────────────────────────────────────────────────────────────────────────
// Background Jobs & Scheduling
// ─────────────────────────────────────────────────────────────────────────────

/** How often to check for equbs needing lottery draw (milliseconds) */
export const LOTTERY_CHECK_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

/** How often to check for payouts due (milliseconds) */
export const PAYOUT_CHECK_INTERVAL_MS = 60 * 1000; // 1 minute

/** How often to clean up expired OTP codes (milliseconds) */
export const OTP_CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

/** How many days to retain audit logs before archival */
export const AUDIT_LOG_RETENTION_DAYS = 365; // 1 year

// ─────────────────────────────────────────────────────────────────────────────
// Webhook & Retries
// ─────────────────────────────────────────────────────────────────────────────

/** Maximum number of webhook retry attempts */
export const WEBHOOK_MAX_RETRIES = 5;

/** Initial delay before first webhook retry (milliseconds) */
export const WEBHOOK_RETRY_DELAY_MS = 1 * 1000; // 1 second

/** Maximum delay between retry attempts (milliseconds) */
export const WEBHOOK_RETRY_MAX_DELAY_MS = 5 * 60 * 1000; // 5 minutes

/** Webhook signature verification timeout (milliseconds) */
export const WEBHOOK_SIGNATURE_TIMEOUT_MS = 5 * 1000; // 5 seconds

// ─────────────────────────────────────────────────────────────────────────────
// SMS & Notifications
// ─────────────────────────────────────────────────────────────────────────────

/** SMS message maximum length (AfricasTalking limit) */
export const SMS_MAX_LENGTH = 160;

/** Notification delivery timeout (milliseconds) */
export const NOTIFICATION_TIMEOUT_MS = 5 * 1000; // 5 seconds

// ─────────────────────────────────────────────────────────────────────────────
// String Limits & Validation
// ─────────────────────────────────────────────────────────────────────────────

/** Maximum length for user names */
export const MAX_NAME_LENGTH = 100;

/** Maximum length for equb descriptions */
export const MAX_DESCRIPTION_LENGTH = 1000;

/** Maximum length for telegram handles */
export const MAX_TELEGRAM_HANDLE_LENGTH = 32;

/** Regex for valid phone numbers (Ethiopian format) */
export const PHONE_REGEX = /^\+?251[0-9]{9}$/;

/** Regex for valid email addresses */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
