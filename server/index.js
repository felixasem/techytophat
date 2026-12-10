'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');

function resolvePersistentSecret() {
  if (process.env.TTH_SECRET && process.env.TTH_SECRET.length >= 32) {
    return process.env.TTH_SECRET;
  }
  const dataDir = path.resolve(__dirname, '..', 'data');
  const secretFile = path.join(dataDir, '.session_secret');
  fs.mkdirSync(dataDir, { recursive: true });
  if (fs.existsSync(secretFile)) {
    const existing = fs.readFileSync(secretFile, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const fresh = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretFile, fresh, { mode: 0o600 });
  return fresh;
}

const app = createApp({
  secret: resolvePersistentSecret()
});

app.server.listen(PORT, HOST, () => {
  console.log(`TechyTopHat server running at http://${HOST}:${PORT}`);
});

function shutdown() {
  app.close().then(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
