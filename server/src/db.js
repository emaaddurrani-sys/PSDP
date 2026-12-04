// User accounts, sessions and the activity log, kept in one SQLite file.
'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

function open(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY,
      username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name          TEXT NOT NULL,
      role          TEXT NOT NULL CHECK (role IN ('admin','viewer')),
      pass_hash     TEXT NOT NULL,
      must_change   INTEGER NOT NULL DEFAULT 1,
      active        INTEGER NOT NULL DEFAULT 1,
      failed        INTEGER NOT NULL DEFAULT 0,
      locked_until  INTEGER,
      created_at    INTEGER NOT NULL,
      last_login    INTEGER,
      pass_changed  INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (
      sid      TEXT PRIMARY KEY,
      expires  INTEGER NOT NULL,
      data     TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires);
    CREATE TABLE IF NOT EXISTS activity (
      id       INTEGER PRIMARY KEY,
      at       INTEGER NOT NULL,
      username TEXT,
      action   TEXT NOT NULL,
      detail   TEXT,
      ip       TEXT
    );
  `);
  return db;
}

module.exports = { open };
