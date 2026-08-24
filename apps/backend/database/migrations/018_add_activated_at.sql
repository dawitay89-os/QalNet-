-- =========================================================================
-- QALNET MIGRATION 018 — ADD ACTIVATED_AT TO EQUB_GROUPS
-- Records when an Equb was activated (open → active). This is the anchor
-- for the FIRST contribution window of each Equb, which the scheduled
-- lottery task uses to decide when the first draw is due:
--
--   window_start(round 1)   = activated_at
--   window_start(round N>1) = draw_timestamp of round N-1
--   draw due at             = window_start + cycle_days
--
-- Daily (cycle_days=1), weekly (7) and monthly (30) Equbs therefore all
-- spin automatically exactly one cycle after their previous draw.
-- Idempotent: guarded so it is safe to re-run.
-- =========================================================================

ALTER TABLE equb_groups
    ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ;

-- Backfill already-running Equbs: their activation time is best approximated
-- by the last update that flipped them active (activateEqub touches
-- updated_at). Never overwrite a value that is already set.
UPDATE equb_groups
SET activated_at = updated_at
WHERE activated_at IS NULL
  AND status IN ('active', 'completed');
