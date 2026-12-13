import { PREPARATION_SQL } from './preparation.mjs'
import { PARTNERSHIP_SQL } from './partnerships.mjs'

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
  {
    version: 2,
    name: 'private creator workspaces and comparable account series',
    sql: `
      ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'explorer' CHECK(role IN ('creator','explorer'));
      ALTER TABLE users ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;

      -- Existence of this row represents active, explicit permission. Deleting it
      -- cascades to every attached series. The login and revision survive.
      CREATE TABLE workspaces (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        member_id TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        craft TEXT NOT NULL,
        goal TEXT NOT NULL,
        consented_at INTEGER NOT NULL,
        consent_version INTEGER NOT NULL,
        listed INTEGER NOT NULL DEFAULT 0 CHECK(listed IN (0,1))
      ) STRICT;

      CREATE TABLE channels (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES workspaces(user_id) ON DELETE CASCADE,
        scope TEXT NOT NULL,
        platform TEXT NOT NULL,
        handle TEXT NOT NULL,
        format TEXT NOT NULL,
        distribution TEXT NOT NULL CHECK(distribution IN ('organic','paid')),
        genres TEXT NOT NULL CHECK(json_valid(genres)),
        chosen INTEGER NOT NULL DEFAULT 0 CHECK(chosen IN (0,1)),
        UNIQUE(user_id, scope)
      ) STRICT;
      CREATE UNIQUE INDEX channel_primary ON channels(user_id) WHERE chosen = 1;
    `,
  },
  {
    version: 3,
    name: 'one replaceable local snapshot per comparable series',
    sql: `
      CREATE TABLE channel_evidence (
        channel_id TEXT PRIMARY KEY REFERENCES channels(id) ON DELETE CASCADE,
        source TEXT NOT NULL CHECK(source IN ('sample', 'fictional', 'summary')),
        saved_at INTEGER NOT NULL,
        input_json TEXT NOT NULL CHECK(json_valid(input_json)),
        result_json TEXT NOT NULL CHECK(json_valid(result_json)),
        revision_key TEXT NOT NULL
      ) STRICT;
    `,
  },
  {
    version: 4,
    name: 'opt-in member cards and private follows',
    sql: `
      CREATE TABLE member_cards (
        id TEXT PRIMARY KEY REFERENCES workspaces(member_id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL UNIQUE REFERENCES workspaces(user_id) ON DELETE CASCADE,
        sort_key TEXT NOT NULL,
        search TEXT NOT NULL,
        card TEXT NOT NULL CHECK(json_valid(card))
      ) STRICT;
      CREATE INDEX member_order ON member_cards(sort_key,id);
      CREATE TABLE member_topics (
        member_id TEXT NOT NULL REFERENCES member_cards(id) ON DELETE CASCADE,
        platform TEXT NOT NULL,
        genre TEXT NOT NULL,
        PRIMARY KEY(member_id,platform,genre)
      ) STRICT;
      CREATE TABLE follows (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        member_id TEXT NOT NULL REFERENCES member_cards(id) ON DELETE CASCADE,
        PRIMARY KEY(user_id,member_id)
      ) STRICT;
      CREATE INDEX followed_member ON follows(member_id);
    `,
  },
  {
    version: 5,
    name: 'private Forum entries and intentionally shared member posts',
    sql: `
      CREATE TABLE forum_posts (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        -- Only explicitly shared posts have a card. Unlisting removes them.
        member_id TEXT REFERENCES member_cards(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX forum_dates ON forum_posts(created_at DESC, id);
      CREATE INDEX forum_owner ON forum_posts(user_id);

      -- Reactions can also point to a built-in fictional post (by-<id>).
      CREATE TABLE forum_likes (
        post_id TEXT NOT NULL,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY(post_id, user_id)
      ) STRICT;
      CREATE TABLE forum_reviews (
        post_id TEXT NOT NULL,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        member_id TEXT REFERENCES member_cards(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
        created_at INTEGER NOT NULL,
        PRIMARY KEY(post_id,user_id)
      ) STRICT;
      CREATE TRIGGER forum_cleanup AFTER DELETE ON forum_posts BEGIN
        DELETE FROM forum_likes WHERE post_id=OLD.id;
        DELETE FROM forum_reviews WHERE post_id=OLD.id;
      END;
      CREATE TRIGGER workspace_cleanup AFTER DELETE ON workspaces BEGIN
        DELETE FROM forum_posts WHERE user_id=OLD.user_id;
        DELETE FROM forum_likes WHERE user_id=OLD.user_id;
        DELETE FROM forum_reviews WHERE user_id=OLD.user_id;
        DELETE FROM follows WHERE user_id=OLD.user_id;
      END;
    `,
  },
  {
    version: 6,
    name: 'scope a Forum retry to its own author and draft',
    sql: `
      CREATE TABLE forum_receipts (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        request_id TEXT NOT NULL,
        post_id TEXT UNIQUE REFERENCES forum_posts(id) ON DELETE SET NULL,
        PRIMARY KEY(user_id,request_id)
      ) STRICT;
      CREATE TRIGGER forget_forum_receipts AFTER DELETE ON workspaces BEGIN
        DELETE FROM forum_receipts WHERE user_id=OLD.user_id;
      END;
    `,
  },
  {
    version: 7,
    name: 'one owner-selected island look, existing islands unchanged',
    sql: 'ALTER TABLE workspaces ADD COLUMN island_choice INTEGER NOT NULL DEFAULT 0 CHECK(island_choice IN (0,1,2));',
  },
  {
    version: 8,
    name: 'version the opt-in display card separately from the account',
    sql: 'ALTER TABLE member_cards ADD COLUMN card_version INTEGER NOT NULL DEFAULT 1;',
  },
  {
    version: 9,
    name: 'private creator tools, topic evidence and island preparation',
    sql: `
      CREATE TABLE studio_settings (
        user_id INTEGER PRIMARY KEY REFERENCES workspaces(user_id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK(kind IN ('creator','artist','brand')),
        interests TEXT NOT NULL CHECK(json_valid(interests)),
        collab INTEGER NOT NULL CHECK(collab IN (0,1))
      ) STRICT;
      CREATE TABLE studio_topics (
        channel_id TEXT PRIMARY KEY REFERENCES channels(id) ON DELETE CASCADE,
        source TEXT NOT NULL CHECK(source IN ('example','import')),
        evidence TEXT NOT NULL CHECK(json_valid(evidence))
      ) STRICT;
    ` + PREPARATION_SQL,
  },
  { version: 10, name: 'mutual introductions and partnership reviews', sql: PARTNERSHIP_SQL },
  {
    version: 11,
    name: 'independent private seed for a prepared island',
    sql: 'ALTER TABLE workspaces ADD COLUMN prepared_seed TEXT;',
  },
]
