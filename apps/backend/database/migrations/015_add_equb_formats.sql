-- 015_add_equb_formats.sql
-- Curated public Equb formats — My Ekub-style "money & time options" that
-- the platform prepares in advance. Members pick a format and are placed
-- into a shared circle that shares the format's terms.

CREATE TABLE IF NOT EXISTS equb_formats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    cadence VARCHAR(20) NOT NULL CHECK (cadence IN ('daily', 'weekly', 'monthly')),
    contribution_amount NUMERIC(15,2) NOT NULL CHECK (contribution_amount > 0),
    total_rounds INTEGER NOT NULL CHECK (total_rounds > 0),
    payout_amount NUMERIC(15,2) GENERATED ALWAYS AS (contribution_amount * total_rounds) STORED,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT equb_formats_unique_terms UNIQUE (cadence, contribution_amount, total_rounds)
);

-- Link every spawned circle back to the format it was created from.
ALTER TABLE equb_groups ADD COLUMN IF NOT EXISTS format_id UUID REFERENCES equb_formats(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_equb_groups_format_id ON equb_groups (format_id);

-- A participant can join a public format without being allowed to read the
-- users table (which is RLS-protected). This function exposes only the ID of
-- the platform administrator used as the circle host; it never exposes user
-- profile data. `SECURITY DEFINER` keeps the public join transaction inside
-- its participant RLS context while allowing this narrow lookup.
CREATE OR REPLACE FUNCTION platform_equb_host_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT id FROM users WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1
$$;

-- Seed the starter catalogue (idempotent — re-running is a no-op thanks to
-- the unique (cadence, contribution_amount, total_rounds) constraint).
INSERT INTO equb_formats (name, description, cadence, contribution_amount, total_rounds, sort_order)
VALUES
    ('Daily 300',
     'Daily 300 Birr for 103 days — a small daily contribution that builds a steady payout pot.',
     'daily', 300, 103, 10),
    ('Daily 1,500',
     'Daily 1,500 Birr for 103 days — bigger daily saving, bigger payout.',
     'daily', 1500, 103, 20),
    ('Weekly 2,000',
     'Weekly 2,000 Birr for 12 weeks — balanced weekly saving with a dependable payout.',
     'weekly', 2000, 12, 30),
    ('Monthly 10,000',
     'Monthly 10,000 Birr for 6 months — one contribution a month toward a large payout.',
     'monthly', 10000, 6, 40)
ON CONFLICT (cadence, contribution_amount, total_rounds) DO NOTHING;
