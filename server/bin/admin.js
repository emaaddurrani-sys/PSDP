#!/usr/bin/env node
// Administrator commands, run on the server itself:
//   node bin/admin.js create-admin <username> "<Full name>"   first-time setup (only one administrator)
//   node bin/admin.js reset-admin                              forgotten administrator password
//   node bin/admin.js list                                     list all users
//   node bin/admin.js backup [file]                            safe copy of the user database
'use strict';
const { config } = require('../src/config');
const { open } = require('../src/db');
const Users = require('../src/users');

const cfg = config();
const db = open(cfg.dbFile);
const users = Users.make(db);
const [cmd, a1, a2] = process.argv.slice(2);
const show = (u, pw) => console.log(`\n  Username:            ${u.username}\n  Temporary password:  ${pw}\n\n  Sign in at ${cfg.siteUrl || 'your dashboard address'}/login; you will be asked to choose your own password.\n`);

try {
  if (cmd === 'create-admin') {
    if (users.adminCount() > 0) throw new Error('An administrator already exists. Use "reset-admin" if the password is lost.');
    if (!a1 || !a2) throw new Error('Usage: node bin/admin.js create-admin <username> "<Full name>"');
    const { user, password } = users.create({ username: a1, name: a2, role: 'admin' });
    users.log(user.username, 'admin_created', 'command line', 'server');
    console.log('Administrator created.'); show(user, password);
  } else if (cmd === 'reset-admin') {
    const admin = users.list().find((u) => u.role === 'admin');
    if (!admin) throw new Error('No administrator yet. Use create-admin.');
    const pw = users.resetPassword(admin.id);
    db.prepare('DELETE FROM sessions').run(); // sign everyone out to be safe
    users.log(admin.username, 'password_reset', 'command line', 'server');
    console.log('Administrator password reset. Everyone has been signed out.'); show(admin, pw);
  } else if (cmd === 'list') {
    for (const u of users.list()) console.log(`${u.role.padEnd(7)} ${u.active ? 'active  ' : 'disabled'} ${u.username.padEnd(28)} ${u.name}`);
  } else if (cmd === 'backup') {
    const path = require('path');
    const dest = a1 || path.join(cfg.dataDir, 'backups', `pulse-users-${new Date().toISOString().slice(0, 10)}.db`);
    require('fs').mkdirSync(path.dirname(dest), { recursive: true });
    db.backup(dest).then(() => { console.log('Backup written to ' + dest); db.close(); }).catch((e) => { console.error('Error: ' + e.message); process.exitCode = 1; });
    return;
  } else {
    console.log('Commands: create-admin <username> "<Full name>" | reset-admin | list | backup [file]');
  }
} catch (e) { console.error('Error: ' + e.message); process.exitCode = 1; } finally { if (cmd !== 'backup') db.close(); }
