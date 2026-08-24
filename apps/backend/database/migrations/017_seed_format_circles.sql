-- 017_seed_format_circles.sql
-- Guarantees every active catalogue format has at least one OPEN circle so
-- discovery surfaces ("Available Equbs", public format cards) always show a
-- live, joinable circle for all nine plans. Without this, formats that nobody
-- has joined yet render with zero circles/members and appear "dead".
--
-- Idempotent: a format only gets a seeded circle when it has no open circle
-- with its own parameters yet. The host is the platform Equb host account
-- (see platform_equb_host_id()), matching what the join-spawn path does.
-- Cycle days mirror CADENCE_DAYS in equb-formats.repository.ts.

INSERT INTO equb_groups
    (host_id, name, description, total_amount, contribution_amount,
     cycle_days, total_rounds, format_id)
SELECT
    platform_equb_host_id(),
    f.name,
    f.description,
    f.contribution_amount * f.total_rounds,
    f.contribution_amount,
    CASE f.cadence WHEN 'daily' THEN 1 WHEN 'weekly' THEN 7 ELSE 30 END,
    f.total_rounds,
    f.id
FROM equb_formats f
WHERE f.is_active = TRUE
  AND NOT EXISTS (
      SELECT 1
      FROM equb_groups g
      WHERE g.format_id = f.id
        AND g.status = 'open'
        AND g.contribution_amount = f.contribution_amount
        AND g.total_rounds = f.total_rounds
  );
