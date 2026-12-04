#!/usr/bin/env node
// Start the PSDP Pulse login server.
'use strict';
const fs = require('fs');
const { config } = require('../src/config');
const { open } = require('../src/db');
const { createApp } = require('../src/app');

const cfg = config();
if (!fs.existsSync(cfg.dashboardDir + '/summary.html')) { console.error('Dashboard not found at ' + cfg.dashboardDir); process.exit(1); }
const db = open(cfg.dbFile);
const { app, users } = createApp({ db, ...cfg });
if (users.adminCount() === 0) console.warn('No administrator yet. Create one with:  node bin/admin.js create-admin <username> "<Full name>"');
const server = app.listen(cfg.port, () => console.log(`PSDP Pulse login server on port ${cfg.port}; dashboard ${cfg.dashboardDir}; secure cookies ${cfg.secureCookies}`));
const stop = () => server.close(() => { db.close(); process.exit(0); });
process.on('SIGTERM', stop); process.on('SIGINT', stop);
