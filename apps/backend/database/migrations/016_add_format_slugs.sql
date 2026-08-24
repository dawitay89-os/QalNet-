-- 016_add_format_slugs.sql
-- Formats are addressable by stable human-readable slugs (e.g. "daily-300")
-- so deep links like /equb-formats/daily-300 survive UUID rotation and work
-- against demo/fallback catalogues in the web app. The join endpoint accepts
-- either the UUID or the slug.

-- Round out the starter catalogue before deriving slugs so every row gets one.
ALTER TABLE equb_formats ADD COLUMN IF NOT EXISTS slug VARCHAR(120);

INSERT INTO equb_formats (name, description, cadence, contribution_amount, total_rounds, sort_order)
VALUES
    ('Daily 500',
     'Daily 500 Birr for 103 days — save small every day toward a solid payout.',
     'daily', 500, 103, 15),
    ('Weekly 1,000',
     'Weekly 1,000 Birr for 12 weeks — an easy weekly saving with a dependable payout.',
     'weekly', 1000, 12, 25),
    ('Weekly 5,000',
     'Weekly 5,000 Birr for 12 weeks — high weekly saving for a large payout.',
     'weekly', 5000, 12, 35),
    ('Monthly 5,000',
     'Monthly 5,000 Birr for 6 months — one affordable contribution a month.',
     'monthly', 5000, 6, 38),
    ('Monthly 20,000',
     'Monthly 20,000 Birr for 6 months — maximum monthly saving for the largest payout.',
     'monthly', 20000, 6, 45)
ON CONFLICT (cadence, contribution_amount, total_rounds) DO NOTHING;

UPDATE equb_formats
SET slug = cadence || '-' || (contribution_amount::bigint)::text
WHERE slug IS NULL;

-- Backfill must be complete before enforcing uniqueness.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'equb_formats_slug_unique'
    ) THEN
        ALTER TABLE equb_formats
            ADD CONSTRAINT equb_formats_slug_unique UNIQUE (slug);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_equb_formats_slug ON equb_formats (slug);
