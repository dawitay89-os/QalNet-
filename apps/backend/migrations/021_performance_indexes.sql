-- Migration 021: Performance optimization indexes
-- Created: 2026-08-28
-- Purpose: Add strategic indexes to speed up common queries

-- ─────────────────────────────────────────────────────────────────────────────
-- Equb-related queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Find active/open equbs (common on discovery page)
CREATE INDEX IF NOT EXISTS idx_equb_groups_status_created
    ON equb_groups (status, created_at DESC)
    WHERE status IN ('active', 'open');

-- Speed up: Find equbs by host (admin dashboard)
CREATE INDEX IF NOT EXISTS idx_equb_groups_host_id_created
    ON equb_groups (host_id, created_at DESC);

-- Speed up: Find equbs by format (equb catalogue)
CREATE INDEX IF NOT EXISTS idx_equb_groups_format_id
    ON equb_groups (format_id)
    WHERE status IN ('active', 'open');

-- ─────────────────────────────────────────────────────────────────────────────
-- Membership queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Find user's memberships
CREATE INDEX IF NOT EXISTS idx_memberships_user_id_status
    ON memberships (user_id, status)
    WHERE status = 'approved';

-- Speed up: Find equb members
CREATE INDEX IF NOT EXISTS idx_memberships_equb_id_status
    ON equb_groups (id)
    WHERE status = 'approved';

-- Speed up: Check membership status quickly
CREATE INDEX IF NOT EXISTS idx_memberships_user_equb
    ON memberships (user_id, equb_id)
    WHERE status = 'approved';

-- ─────────────────────────────────────────────────────────────────────────────
-- Payment queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Find user's payment history
CREATE INDEX IF NOT EXISTS idx_payments_user_id_created
    ON payments (user_id, created_at DESC);

-- Speed up: Find payments by equb round
CREATE INDEX IF NOT EXISTS idx_payments_equb_id_round
    ON payments (equb_id, round_number);

-- Speed up: Find pending payments (for retry logic)
CREATE INDEX IF NOT EXISTS idx_payments_status
    ON payments (payment_status)
    WHERE payment_status IN ('pending', 'failed');

-- Speed up: Find payment by reference (webhook processing)
CREATE INDEX IF NOT EXISTS idx_payments_transaction_reference
    ON payments (transaction_reference)
    WHERE transaction_reference IS NOT NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- Wallet queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Find user wallet
CREATE INDEX IF NOT EXISTS idx_wallets_user_id
    ON wallets (user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- User queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Login by phone/email
CREATE INDEX IF NOT EXISTS idx_users_phone_unique
    ON users (phone);

CREATE INDEX IF NOT EXISTS idx_users_email_unique
    ON users (email);

-- Speed up: Find by Fayda ID (Ethiopian ID)
CREATE INDEX IF NOT EXISTS idx_users_fayda_id_hash
    ON users (fayda_id_hash)
    WHERE fayda_id_hash IS NOT NULL;

-- Speed up: Find locked accounts
CREATE INDEX IF NOT EXISTS idx_users_locked_until
    ON users (locked_until)
    WHERE locked_until IS NOT NULL
      AND locked_until > NOW();

-- ─────────────────────────────────────────────────────────────────────────────
-- Audit log queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Find audit trail for equb (dispute resolution)
CREATE INDEX IF NOT EXISTS idx_audit_logs_equb_created
    ON audit_logs (equb_id, created_at DESC)
    WHERE equb_id IS NOT NULL;

-- Speed up: Find user's actions
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_created
    ON audit_logs (user_id, created_at DESC);

-- Speed up: Find actions by type (analytics)
CREATE INDEX IF NOT EXISTS idx_audit_logs_event_type
    ON audit_logs (event_type);

-- ─────────────────────────────────────────────────────────────────────────────
-- Notification queries
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: Find unread notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_read
    ON notifications (user_id, read_at DESC)
    WHERE read_at IS NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- Composite indexes for common WHERE + JOIN patterns
-- ─────────────────────────────────────────────────────────────────────────────

-- Speed up: "Get active equbs with member count"
CREATE INDEX IF NOT EXISTS idx_equb_formats_active_cadence
    ON equb_formats (cadence, is_active)
    WHERE is_active = TRUE;

-- Speed up: "Get user's pending memberships"
CREATE INDEX IF NOT EXISTS idx_memberships_pending_created
    ON memberships (user_id, created_at DESC)
    WHERE status = 'pending';

-- ─────────────────────────────────────────────────────────────────────────────
-- Index statistics (for query planner)
-- ─────────────────────────────────────────────────────────────────────────────

-- Analyze index effectiveness (run after creating indexes)
-- SELECT schemaname, tablename, indexname
-- FROM pg_indexes
-- WHERE schemaname = 'public'
-- ORDER BY tablename, indexname;

-- COMMENT: Remember to:
-- 1. Monitor query plans with EXPLAIN ANALYZE
-- 2. Drop unused indexes after 30 days
-- 3. Update statistics with ANALYZE equb_groups; if queries become slow
-- 4. Review index size: SELECT pg_size_pretty(pg_relation_size('indexname'));
