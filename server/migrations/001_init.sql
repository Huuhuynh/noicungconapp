CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email citext UNIQUE,
  phone text UNIQUE,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_email_or_phone CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id);

CREATE TABLE children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text NOT NULL,
  birth_year smallint,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX children_user_id_idx ON children (user_id);

CREATE TABLE levels (
  id smallint PRIMARY KEY,
  title text NOT NULL,
  sort_order int NOT NULL
);

CREATE TABLE assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('image', 'audio')),
  status text NOT NULL CHECK (status IN ('pending', 'ready', 'failed')),
  source text NOT NULL CHECK (source IN ('upload', 'tts')),
  storage_key text NOT NULL,
  cdn_url text,
  mime text,
  duration_ms int,
  checksum text,
  transcript text,
  voice text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX assets_status_idx ON assets (status);

CREATE TABLE lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  level_id smallint NOT NULL REFERENCES levels (id),
  title text NOT NULL,
  description text NOT NULL,
  duration_minutes smallint NOT NULL,
  sort_order int NOT NULL,
  published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX lessons_level_published_idx
  ON lessons (level_id, published, sort_order);

CREATE TABLE lesson_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  sort_order int NOT NULL,
  title text NOT NULL,
  instruction text NOT NULL,
  image_asset_id uuid REFERENCES assets (id) ON DELETE SET NULL,
  audio_asset_id uuid REFERENCES assets (id) ON DELETE SET NULL,
  UNIQUE (lesson_id, sort_order)
);

CREATE INDEX lesson_steps_lesson_id_idx ON lesson_steps (lesson_id, sort_order);

CREATE TABLE lesson_progress (
  child_id uuid NOT NULL REFERENCES children (id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('in_progress', 'completed')),
  current_step_id uuid REFERENCES lesson_steps (id) ON DELETE SET NULL,
  client_updated_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (child_id, lesson_id)
);

CREATE INDEX lesson_progress_child_id_idx ON lesson_progress (child_id);

CREATE TABLE lesson_step_completions (
  child_id uuid NOT NULL REFERENCES children (id) ON DELETE CASCADE,
  step_id uuid NOT NULL REFERENCES lesson_steps (id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (child_id, step_id)
);

CREATE TABLE aac_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  sort_order int NOT NULL,
  published boolean NOT NULL DEFAULT false
);

CREATE TABLE aac_tiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES aac_categories (id) ON DELETE CASCADE,
  label text NOT NULL,
  image_asset_id uuid REFERENCES assets (id) ON DELETE SET NULL,
  audio_asset_id uuid REFERENCES assets (id) ON DELETE SET NULL,
  sort_order int NOT NULL,
  published boolean NOT NULL DEFAULT false
);

CREATE INDEX aac_tiles_category_idx ON aac_tiles (category_id, sort_order);
