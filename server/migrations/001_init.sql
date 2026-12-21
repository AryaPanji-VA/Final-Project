CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL,
  handle text NOT NULL UNIQUE,
  bio text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()

);

CREATE TABLE universes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  genre text NOT NULL,
  description text NOT NULL DEFAULT '',
  visibility text NOT NULL DEFAULT 'private'
             CHECK (visibility IN ('private', 'public')),
  tone text NOT NULL DEFAULT 'ink',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  universe_id uuid REFERENCES universes(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  genre text NOT NULL,
  synopsis text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft'
         check (status IN ('draft', 'published')),
  tags text[] NOT NULL DEFAULT '{}',
  reads integer NOT NULL DEFAULT 0,
  likes integer NOT NULL DEFAULT 0,
  featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  chapter_number integer NOT NULL,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft'
         CHECK (status IN ('draft', 'published')),
  words integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, chapter_number)
);

CREATE TABLE lore_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id uuid NOT NULL REFERENCES universes(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL
           CHECK (category IN ('Character', 'Location', 'Faction', 'Artifact', 'Mythology', 'Event')),
  canon text NOT NULL DEFAULT 'draft'
        CHECK (canon IN ('canon', 'draft')),
  summary text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE timeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id uuid NOT NULL REFERENCES universes(id) ON DELETE CASCADE,
  era text NOT NULL,
  date_label text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  canon text NOT NULL DEFAULT 'canon'
        CHECK (canon IN ('canon', 'draft')),
  sort_key integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  universe_id uuid REFERENCES universes(id) ON DELETE SET NULL,
  title text NOT NULL,
  system text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  setting text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'in progress',
  session_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE campaign_quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'unstarted'
         CHECK (status IN ('unstarted', 'active', 'complete')),
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE campaign_npcs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT ''
);

CREATE TABLE bookmarks (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

CREATE TABLE reading_progress (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  chapter_id uuid REFERENCES chapters(id) ON DELETE SET NULL,
  percent integer NOT NULL DEFAULT 0
          CHECK (percent BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

CREATE TABLE follows (
  follower_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, creator_id),
  CHECK (follower_id <> creator_id)
);

CREATE INDEX idx_universes_owner ON universes(owner_id);
CREATE INDEX idx_stories_author ON stories(author_id);
CREATE INDEX idx_stories_universe ON stories(universe_id);
CREATE INDEX idx_stories_published ON stories(status, published_at DESC);
CREATE INDEX idx_chapters_story ON chapters(story_id, chapter_number);
CREATE INDEX idx_lore_universe ON lore_entries(universe_id);
CREATE INDEX idx_events_universe ON timeline_events(universe_id, sort_key);
CREATE INDEX idx_campaigns_owner ON campaigns(owner_id);
CREATE INDEX idx_quests_campaign ON campaign_quests(campaign_id);
CREATE INDEX idx_npcs_campaign ON campaign_npcs(campaign_id);
CREATE INDEX idx_stories_tags ON stories USING GIN (tags);
CREATE INDEX idx_lore_tags ON lore_entries USING GIN (tags);
