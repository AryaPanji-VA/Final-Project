ALTER TABLE universes
  ADD COLUMN IF NOT EXISTS opened_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE stories
  ADD COLUMN IF NOT EXISTS opened_at timestamptz NOT NULL DEFAULT now();
