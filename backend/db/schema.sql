-- RepoCity database schema (PostgreSQL / Neon)

CREATE TABLE IF NOT EXISTS repos (
  id              BIGSERIAL PRIMARY KEY,
  owner           VARCHAR(100) NOT NULL,
  name            VARCHAR(100) NOT NULL,
  default_branch  VARCHAR(100) NOT NULL,
  description     TEXT,
  stars           INTEGER NOT NULL DEFAULT 0,
  file_count      INTEGER NOT NULL DEFAULT 0,
  tree            JSONB NOT NULL,
  fetched_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT repos_owner_name_unique UNIQUE (owner, name)
);

CREATE TABLE IF NOT EXISTS file_summaries (
  id          BIGSERIAL PRIMARY KEY,
  repo_id     BIGINT NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  path        TEXT NOT NULL,
  sha         VARCHAR(40) NOT NULL,
  summary     TEXT NOT NULL,
  model       VARCHAR(100) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT file_summaries_repo_path_sha_unique UNIQUE (repo_id, path, sha)
);

CREATE INDEX IF NOT EXISTS idx_file_summaries_repo_id ON file_summaries(repo_id);

-- Poore repo ka AI overview (scope, architecture, flow diagram, folders)
CREATE TABLE IF NOT EXISTS repo_overviews (
  repo_id     BIGINT PRIMARY KEY REFERENCES repos(id) ON DELETE CASCADE,
  overview    TEXT NOT NULL,
  model       VARCHAR(100) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Login with GitHub ----------

-- GitHub se login karne wale users (password kabhi save nahi hota)
CREATE TABLE IF NOT EXISTS users (
  id             BIGSERIAL PRIMARY KEY,
  github_id      BIGINT NOT NULL UNIQUE,
  username       VARCHAR(100) NOT NULL,
  name           VARCHAR(255),
  avatar_url     TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Login sessions: cookie ka token sirf hash (SHA-256) ki shakal mein save hota hai
CREATE TABLE IF NOT EXISTS sessions (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

-- User ne kaunse repos kab dekhe (home page par "Recent cities")
CREATE TABLE IF NOT EXISTS user_repo_visits (
  user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  repo_id          BIGINT NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  last_visited_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, repo_id)
);

-- Har user ki har repo ke saath chat
CREATE TABLE IF NOT EXISTS chat_messages (
  id             BIGSERIAL PRIMARY KEY,
  user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  repo_id        BIGINT NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  role           VARCHAR(10) NOT NULL CHECK (role IN ('user', 'assistant')),
  content        TEXT NOT NULL,
  related_files  JSONB NOT NULL DEFAULT '[]'::jsonb,
  read_files     JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_repo ON chat_messages(user_id, repo_id, id);

-- Guest (bina login) ke muft AI sawal, har din ki ginti.
-- Asli IP save nahi hoti, sirf us ka hash.
CREATE TABLE IF NOT EXISTS guest_ai_usage (
  key_hash  CHAR(64) NOT NULL,
  day       DATE NOT NULL DEFAULT CURRENT_DATE,
  used      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key_hash, day)
);

-- AI ke banaye UML diagrams (use case, class, activity, sequence), 7 din ka cache
CREATE TABLE IF NOT EXISTS repo_diagrams (
  repo_id     BIGINT PRIMARY KEY REFERENCES repos(id) ON DELETE CASCADE,
  diagrams    TEXT NOT NULL,
  model       VARCHAR(100) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guest (bina login) har din kaunsi repos khol chuka hai (had: GUEST_FREE_REPOS, default 2)
CREATE TABLE IF NOT EXISTS guest_repo_views (
  key_hash  CHAR(64) NOT NULL,
  day       DATE NOT NULL DEFAULT CURRENT_DATE,
  repo_key  VARCHAR(220) NOT NULL,
  PRIMARY KEY (key_hash, day, repo_key)
);
