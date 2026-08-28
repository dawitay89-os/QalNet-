-- Migration 020: Audit logging table for compliance and dispute resolution
-- Created: 2026-08-28

CREATE TABLE IF NOT EXISTS audit_logs (
    id                      UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type              VARCHAR(50)     NOT NULL,
    user_id                 UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    equb_id                 UUID            REFERENCES equb_groups(id) ON DELETE CASCADE,
    metadata                JSONB           NOT NULL DEFAULT '{}',
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Index for quick lookups by equb (for audit trail viewing)
CREATE INDEX IF NOT EXISTS idx_audit_logs_equb_id_created
    ON audit_logs(equb_id, created_at DESC);

-- Index for quick lookups by user (for user activity history)
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id_created
    ON audit_logs(user_id, created_at DESC);

-- Index for quick lookups by event type (for analytics)
CREATE INDEX IF NOT EXISTS idx_audit_logs_event_type
    ON audit_logs(event_type);

-- COMMENT: Add RLS policy so users can only view audit logs for equbs they're part of
-- But for now, access control is at the service layer to keep this migration simple
