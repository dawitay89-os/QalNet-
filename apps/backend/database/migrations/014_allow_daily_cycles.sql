-- =========================================================================
-- QALNET MIGRATION 014 — ALLOW DAILY (1-DAY) EQUB CYCLES
-- Relaxes the equb_groups.cycle_days floor from 3 days to 1 day so the
-- platform supports true Daily (1), Weekly (7) and Monthly (30) Equbs.
-- Idempotent: guarded so it is safe to re-run.
-- =========================================================================

-- The inline CHECK constraint created by schema.sql is auto-named
-- equb_groups_cycle_days_check. Drop it if present, then re-add with a
-- floor of 1 day.
ALTER TABLE equb_groups DROP CONSTRAINT IF EXISTS equb_groups_cycle_days_check;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'equb_groups_cycle_days_check'
          AND conrelid = 'equb_groups'::regclass
    ) THEN
        ALTER TABLE equb_groups
            ADD CONSTRAINT equb_groups_cycle_days_check
            CHECK (cycle_days >= 1);
    END IF;
END $$;
