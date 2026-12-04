// express-session store backed by the same SQLite file, so sign-ins survive a restart.
'use strict';
const session = require('express-session');

class SqliteStore extends session.Store {
  constructor(db, ttlMs) {
    super();
    this.db = db;
    this.ttl = ttlMs;
    this.q = {
      get: db.prepare('SELECT data, expires FROM sessions WHERE sid = ?'),
      set: db.prepare('INSERT INTO sessions (sid, expires, data) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET expires = excluded.expires, data = excluded.data'),
      del: db.prepare('DELETE FROM sessions WHERE sid = ?'),
      touch: db.prepare('UPDATE sessions SET expires = ? WHERE sid = ?'),
      purge: db.prepare('DELETE FROM sessions WHERE expires < ?')
    };
    this.timer = setInterval(() => this.q.purge.run(Date.now()), 10 * 60 * 1000);
    this.timer.unref();
  }
  expiry(sess) {
    const e = sess && sess.cookie && sess.cookie.expires;
    return e ? new Date(e).getTime() : Date.now() + this.ttl;
  }
  get(sid, cb) {
    try {
      const row = this.q.get.get(sid);
      if (!row) return cb(null, null);
      if (row.expires < Date.now()) { this.q.del.run(sid); return cb(null, null); }
      cb(null, JSON.parse(row.data));
    } catch (e) { cb(e); }
  }
  set(sid, sess, cb) {
    try { this.q.set.run(sid, this.expiry(sess), JSON.stringify(sess)); cb && cb(null); } catch (e) { cb && cb(e); }
  }
  destroy(sid, cb) {
    try { this.q.del.run(sid); cb && cb(null); } catch (e) { cb && cb(e); }
  }
  touch(sid, sess, cb) {
    try { this.q.touch.run(this.expiry(sess), sid); cb && cb(null); } catch (e) { cb && cb(e); }
  }
  // Sign a user out everywhere (used when an admin disables a user or resets a password).
  destroyUser(userId) {
    const rows = this.db.prepare('SELECT sid, data FROM sessions').all();
    for (const r of rows) {
      try { if (JSON.parse(r.data).uid === userId) this.q.del.run(r.sid); } catch (_) { /* skip */ }
    }
  }
}

module.exports = { SqliteStore };
