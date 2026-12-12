// The shape of the database, as an ordered list. Each entry runs once and is never edited
// after a release: a change to the tables is a new entry at the end.
export const MIGRATIONS = [
  {
    version: 1,
    name: 'accounts, creators and event logs',
    sql: `
      CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL
      ) STRICT;

      CREATE TABLE sessions (
        digest TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX sessions_user ON sessions(user_id);
      CREATE INDEX sessions_expiry ON sessions(expires_at);

      -- The columns are the values to edit. roster_json is the record as it was imported.
      CREATE TABLE creators (
        id TEXT PRIMARY KEY CHECK (id <> ''),
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        platform TEXT NOT NULL,
        city TEXT NOT NULL,
        followers INTEGER NOT NULL CHECK (followers >= 0),
        format TEXT NOT NULL,
        roster_json TEXT NOT NULL CHECK (json_valid(roster_json))
      ) STRICT;

      CREATE TABLE creator_datasets (
        creator_id TEXT PRIMARY KEY REFERENCES creators(id) ON DELETE CASCADE,
        log_json TEXT NOT NULL CHECK (json_valid(log_json)),
        seed_checksum TEXT NOT NULL
      ) STRICT;

      -- Derived from the event log by the engine, with its default controls. Safe to delete.
      CREATE TABLE creator_summaries (
        creator_id TEXT PRIMARY KEY REFERENCES creators(id) ON DELETE CASCADE,
        posts INTEGER NOT NULL,
        quality TEXT,
        traffic_review INTEGER NOT NULL CHECK (traffic_review IN (0, 1)),
        input_checksum TEXT NOT NULL,
        engine_version TEXT NOT NULL
      ) STRICT;

      CREATE TABLE creator_islands (
        creator_id TEXT PRIMARY KEY REFERENCES creators(id) ON DELETE CASCADE,
        region_key TEXT NOT NULL,
        position INTEGER NOT NULL CHECK (position >= 0),
        theme_key TEXT NOT NULL,
        settings_json TEXT CHECK (settings_json IS NULL OR json_valid(settings_json)),
        preview_path TEXT,
        UNIQUE (region_key, position)
      ) STRICT;

      CREATE TABLE seeds (
        name TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        completed_at INTEGER NOT NULL
      ) STRICT;
    `,
  },
]
