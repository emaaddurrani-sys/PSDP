// Settings from environment variables (see .env.example).
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

function config() {
  const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
  fs.mkdirSync(dataDir, { recursive: true });
  let secret = process.env.SESSION_SECRET;
  if (!secret) {
    const f = path.join(dataDir, 'session-secret');
    if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(48).toString('base64url'), { mode: 0o600 });
    secret = fs.readFileSync(f, 'utf8').trim();
  }
  return {
    port: Number(process.env.PORT || 3000),
    dataDir,
    dbFile: path.join(dataDir, 'pulse-users.db'),
    dashboardDir: path.resolve(process.env.DASHBOARD_DIR || path.join(__dirname, '..', '..', 'dashboard')),
    secret,
    secureCookies: process.env.COOKIE_SECURE !== 'false',
    trustProxy: process.env.TRUST_PROXY !== 'false',
    siteUrl: (process.env.SITE_URL || '').replace(/\/$/, '')
  };
}
module.exports = { config };
