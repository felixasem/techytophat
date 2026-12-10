'use strict';

const crypto = require('node:crypto');
const path = require('node:path');

const SESSION_COOKIE = 'tth_session';
const CSRF_COOKIE = 'tth_csrf_s';
const MAX_BODY_BYTES = 32 * 1024; // 32 KB strict request body cap

const ALLOWED_ROLES = new Set([
  'Software Engineer',
  'AI / ML Builder',
  'Indie Hacker / Founder',
  'Student / Researcher',
  'DevOps / Systems Engineer',
  'Creator / Marketer',
  'Founder / Operator',
  'Designer / Product',
  'Analyst / Consultant',
  'Exploring AI'
]);

const ALLOWED_PRICING = new Set(['Free', 'Open Source', 'Freemium', 'Paid']);

function createServerSecret() {
  if (process.env.TTH_SECRET && process.env.TTH_SECRET.length >= 32) {
    return process.env.TTH_SECRET;
  }
  return crypto.randomBytes(32).toString('hex');
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function hmacHex(secret, value) {
  return crypto.createHmac('sha256', secret).update(String(value)).digest('hex');
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length || a.length === 0) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(cookieHeader) {
  const result = Object.create(null);
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isSecureRequest(req) {
  if (req.socket && req.socket.encrypted) return true;
  const proto = req.headers['x-forwarded-proto'];
  return typeof proto === 'string' && proto.split(',')[0].trim() === 'https';
}

function serializeCookie(name, value, options = {}) {
  const segments = [`${name}=${encodeURIComponent(value)}`];
  segments.push(`Path=${options.path || '/'}`);
  if (options.maxAge !== undefined) {
    segments.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  if (options.httpOnly !== false) {
    segments.push('HttpOnly');
  }
  segments.push(`SameSite=${options.sameSite || 'Lax'}`);
  if (options.secure) {
    segments.push('Secure');
  }
  return segments.join('; ');
}

function appendSetCookie(res, cookieStr) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieStr]);
  }
}

function applySecurityHeaders(res, { noStore = false } = {}) {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: https:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'"
    ].join('; ')
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  if (noStore) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
  }
}

function ensureCsrfToken(req, res, serverSecret) {
  const cookies = parseCookies(req.headers.cookie);
  let csrfSeed = cookies[CSRF_COOKIE];
  if (!csrfSeed || !/^[a-f0-9]{32,64}$/.test(csrfSeed)) {
    csrfSeed = generateToken(24);
    appendSetCookie(
      res,
      serializeCookie(CSRF_COOKIE, csrfSeed, {
        httpOnly: true,
        sameSite: 'Lax',
        secure: isSecureRequest(req),
        maxAge: 60 * 60 * 24 * 7
      })
    );
  }
  return hmacHex(serverSecret, csrfSeed);
}

function verifyCsrfAndOrigin(req, serverSecret) {
  const secFetchSite = req.headers['sec-fetch-site'];
  if (typeof secFetchSite === 'string' && secFetchSite === 'cross-site') {
    return { ok: false, reason: 'Cross-site request blocked' };
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host !== host) {
        return { ok: false, reason: 'Origin mismatch' };
      }
    } catch {
      return { ok: false, reason: 'Invalid origin header' };
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const csrfSeed = cookies[CSRF_COOKIE];
  const providedToken = req.headers['x-csrf-token'];
  if (!csrfSeed || typeof providedToken !== 'string') {
    return { ok: false, reason: 'Missing CSRF token' };
  }

  const expected = hmacHex(serverSecret, csrfSeed);
  if (!safeEqualHex(providedToken, expected)) {
    return { ok: false, reason: 'Invalid CSRF token' };
  }

  return { ok: true };
}

function sanitizeText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  if (email.length < 5 || email.length > 160) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email);
}

function validateSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return { ok: false, error: 'URL is required' };
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0 || trimmed.length > 300) {
    return { ok: false, error: 'URL length must be between 1 and 300 characters' };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only http:// and https:// URLs are allowed' };
  }
  if (!parsed.hostname || parsed.hostname.includes(' ')) {
    return { ok: false, error: 'Invalid URL hostname' };
  }
  return { ok: true, url: parsed.toString() };
}

function sanitizeNextPath(nextParam) {
  if (typeof nextParam !== 'string') return '/library';
  const trimmed = nextParam.trim();
  if (/^\/(tools|library)(\?[a-zA-Z0-9_=&%.-]*)?$/.test(trimmed)) {
    return trimmed;
  }
  return '/library';
}

function validateAccessPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid request payload' };
  }
  const name = sanitizeText(body.name, 80);
  if (name.length < 2) {
    return { ok: false, error: 'Please enter your name (at least 2 characters).' };
  }

  const email = sanitizeText(body.email, 160).toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const countryCode = sanitizeText(body.countryCode || 'GH', 4).toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return { ok: false, error: 'Invalid country code.' };
  }

  const countryName = sanitizeText(body.countryName || 'Ghana', 60);
  const dialCode = sanitizeText(body.dialCode || '+233', 8);
  if (!/^\+[0-9]{1,4}$/.test(dialCode)) {
    return { ok: false, error: 'Invalid country dial code.' };
  }

  const phone = sanitizeText(body.phone || '', 24);
  if (phone && !/^[0-9()\s.-]{5,24}$/.test(phone)) {
    return { ok: false, error: 'Please enter a valid phone number or leave it blank.' };
  }

  if (typeof body.knowsCoding !== 'boolean') {
    return { ok: false, error: 'Please indicate whether you know coding.' };
  }

  const role = sanitizeText(body.role, 60);
  if (!ALLOWED_ROLES.has(role)) {
    return { ok: false, error: 'Please select what describes you best.' };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      countryCode,
      countryName,
      dialCode,
      phone,
      knowsCoding: body.knowsCoding,
      role,
      notifyDrops: Boolean(body.notifyDrops),
      newsletter: Boolean(body.newsletter)
    }
  };
}

function validateToolSubmission(body, validCategories) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid submission payload' };
  }
  const name = sanitizeText(body.name, 70);
  if (name.length < 2) {
    return { ok: false, error: 'Tool name must be at least 2 characters.' };
  }

  const urlCheck = validateSafeHttpUrl(body.url);
  if (!urlCheck.ok) {
    return { ok: false, error: urlCheck.error };
  }

  const category = sanitizeText(body.category, 50);
  if (!validCategories.has(category)) {
    return { ok: false, error: 'Please pick a valid category.' };
  }

  const pricing = sanitizeText(body.pricing, 20);
  if (!ALLOWED_PRICING.has(pricing)) {
    return { ok: false, error: 'Please pick a valid pricing tier.' };
  }

  const tagline = sanitizeText(body.tagline, 180);
  if (tagline.length < 10) {
    return { ok: false, error: 'Please provide a brief description (at least 10 characters).' };
  }

  const rawTags = Array.isArray(body.tags)
    ? body.tags
    : typeof body.tags === 'string'
      ? body.tags.split(',')
      : [];
  const tags = rawTags
    .map((t) => sanitizeText(String(t), 24).toLowerCase())
    .filter((t) => /^[a-z0-9][a-z0-9\s-]{0,23}$/.test(t))
    .slice(0, 5);

  return {
    ok: true,
    data: {
      name,
      url: urlCheck.url,
      category,
      pricing,
      tagline,
      tags
    }
  };
}

function resolveSafeStaticPath(publicDir, requestPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(requestPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) {
    return null;
  }
  const normalized = path.posix.normalize(decoded);
  if (normalized.includes('..')) {
    return null;
  }
  const segments = normalized.split('/').filter(Boolean);
  for (const seg of segments) {
    if (seg.startsWith('.')) return null;
  }
  const root = path.resolve(publicDir);
  const target = path.resolve(root, ...segments);
  const rel = path.relative(root, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    return null;
  }
  return target;
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    let aborted = false;

    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > maxBytes) {
        aborted = true;
        const err = new Error('Request payload too large');
        err.statusCode = 413;
        reject(err);
        req.resume();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed);
      } catch {
        const err = new Error('Invalid JSON body');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

class RateLimiter {
  constructor({ windowMs = 60_000, max = 60 } = {}) {
    this.windowMs = windowMs;
    this.max = max;
    this.hits = new Map();
    this.lastSweep = Date.now();
  }

  check(key) {
    const now = Date.now();
    if (now - this.lastSweep > this.windowMs) {
      this.sweep(now);
    }
    const cutoff = now - this.windowMs;
    let timestamps = this.hits.get(key);
    if (!timestamps) {
      timestamps = [];
      this.hits.set(key, timestamps);
    }
    while (timestamps.length > 0 && timestamps[0] <= cutoff) {
      timestamps.shift();
    }
    if (timestamps.length >= this.max) {
      const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec, remaining: 0 };
    }
    timestamps.push(now);
    return { allowed: true, retryAfterSec: 0, remaining: this.max - timestamps.length };
  }

  sweep(now) {
    const cutoff = now - this.windowMs;
    for (const [key, timestamps] of this.hits.entries()) {
      while (timestamps.length > 0 && timestamps[0] <= cutoff) {
        timestamps.shift();
      }
      if (timestamps.length === 0) {
        this.hits.delete(key);
      }
    }
    this.lastSweep = now;
  }
}

function getClientIp(req) {
  const addr = (req.socket && req.socket.remoteAddress) || 'unknown';
  return String(addr).replace(/^::ffff:/, '');
}

module.exports = {
  SESSION_COOKIE,
  CSRF_COOKIE,
  MAX_BODY_BYTES,
  ALLOWED_ROLES,
  ALLOWED_PRICING,
  createServerSecret,
  sha256Hex,
  generateToken,
  hmacHex,
  safeEqualHex,
  parseCookies,
  isSecureRequest,
  serializeCookie,
  appendSetCookie,
  applySecurityHeaders,
  ensureCsrfToken,
  verifyCsrfAndOrigin,
  sanitizeText,
  isValidEmail,
  validateSafeHttpUrl,
  sanitizeNextPath,
  validateAccessPayload,
  validateToolSubmission,
  resolveSafeStaticPath,
  readJsonBody,
  RateLimiter,
  getClientIp
};
