// Account rules: password hashing, temporary passwords, lockout after repeated failures.
'use strict';
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const ROUNDS = 12;
const MAX_FAILED = 8;              // wrong passwords in a row before the account pauses
const LOCK_MS = 15 * 60 * 1000;    // pause length
const MIN_LEN = 10;

// Easy to read aloud or type from a phone: no 0/O, 1/l/I.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
function tempPassword() {
  const pick = (n) => Array.from(crypto.randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${pick(4)}-${pick(4)}-${pick(4)}`; // 12 random characters, about 69 bits
}

function checkNewPassword(pw, { username, current } = {}) {
  if (typeof pw !== 'string' || pw.length < MIN_LEN) return `Use at least ${MIN_LEN} characters.`;
  if (pw.length > 200) return 'Use 200 characters or fewer.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Use both letters and numbers.';
  if (username && pw.toLowerCase().includes(String(username).toLowerCase())) return 'Do not include your username.';
  if (current && pw === current) return 'Choose a password different from the current one.';
  if (/^(password|psdp|balochistan|pulse)/i.test(pw)) return 'Choose a less predictable password.';
  return null;
}

function make(db) {
  const q = {
    byName: db.prepare('SELECT * FROM users WHERE username = ?'),
    byId: db.prepare('SELECT * FROM users WHERE id = ?'),
    all: db.prepare('SELECT id, username, name, role, active, must_change, created_at, last_login, locked_until FROM users ORDER BY role, name COLLATE NOCASE'),
    insert: db.prepare('INSERT INTO users (username, name, role, pass_hash, must_change, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
    setPass: db.prepare('UPDATE users SET pass_hash = ?, must_change = ?, failed = 0, locked_until = NULL, pass_changed = ? WHERE id = ?'),
    fail: db.prepare('UPDATE users SET failed = failed + 1, locked_until = CASE WHEN failed + 1 >= ? THEN ? ELSE locked_until END WHERE id = ?'),
    ok: db.prepare('UPDATE users SET failed = 0, locked_until = NULL, last_login = ? WHERE id = ?'),
    active: db.prepare('UPDATE users SET active = ?, failed = 0, locked_until = NULL WHERE id = ?'),
    del: db.prepare("DELETE FROM users WHERE id = ? AND role = 'viewer'"),
    admins: db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'admin'"),
    log: db.prepare('INSERT INTO activity (at, username, action, detail, ip) VALUES (?, ?, ?, ?, ?)'),
    recent: db.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT ?')
  };
  // A fixed hash to compare against when the username does not exist, so the reply takes the same time.
  const DUMMY = bcrypt.hashSync('not-a-real-password-0', ROUNDS);

  return {
    tempPassword, checkNewPassword, MIN_LEN,
    find: (username) => q.byName.get(String(username || '').trim()),
    get: (id) => q.byId.get(id),
    list: () => q.all.all(),
    adminCount: () => q.admins.get().n,
    create({ username, name, role = 'viewer', password, mustChange = true }) {
      username = String(username || '').trim();
      name = String(name || '').trim();
      if (!/^[A-Za-z0-9._@-]{3,64}$/.test(username)) throw new Error('Username: 3 to 64 letters, numbers, dots, dashes, underscores or @.');
      if (!name || name.length > 80) throw new Error('Enter the person’s name (up to 80 characters).');
      if (!['admin', 'viewer'].includes(role)) throw new Error('Unknown role.');
      if (q.byName.get(username)) throw new Error('That username is already taken.');
      const pw = password || tempPassword();
      q.insert.run(username, name, role, bcrypt.hashSync(pw, ROUNDS), mustChange ? 1 : 0, Date.now());
      return { user: q.byName.get(username), password: pw };
    },
    async verify(username, password) {
      const u = q.byName.get(String(username || '').trim());
      if (!u) { await bcrypt.compare(String(password || ''), DUMMY); return { ok: false, reason: 'bad' }; }
      if (!u.active) return { ok: false, reason: 'disabled', user: u };
      if (u.locked_until && u.locked_until > Date.now()) return { ok: false, reason: 'locked', user: u };
      const good = await bcrypt.compare(String(password || ''), u.pass_hash);
      if (!good) { q.fail.run(MAX_FAILED, Date.now() + LOCK_MS, u.id); return { ok: false, reason: 'bad', user: u }; }
      q.ok.run(Date.now(), u.id);
      return { ok: true, user: q.byId.get(u.id) };
    },
    setPassword(id, pw, mustChange) { q.setPass.run(bcrypt.hashSync(pw, ROUNDS), mustChange ? 1 : 0, Date.now(), id); },
    resetPassword(id) { const pw = tempPassword(); this.setPassword(id, pw, true); return pw; },
    setActive(id, on) { q.active.run(on ? 1 : 0, id); },
    remove(id) { return q.del.run(id).changes > 0; },
    log(username, action, detail, ip) { q.log.run(Date.now(), username || null, action, detail || null, ip || null); },
    recent: (n = 300) => q.recent.all(n)
  };
}

module.exports = { make, tempPassword, checkNewPassword };
