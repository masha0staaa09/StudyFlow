
ALTER TABLE reflections
ADD COLUMN IF NOT EXISTS difficulties TEXT,
ADD COLUMN IF NOT EXISTS next_week_plan TEXT,
ADD COLUMN IF NOT EXISTS impressions TEXT,
ADD COLUMN IF NOT EXISTS productivity_rating INTEGER;

ALTER TABLE reflections
ADD CONSTRAINT check_reflection_rating
CHECK (
    productivity_rating IS NULL
    OR productivity_rating BETWEEN 1 AND 5
);
