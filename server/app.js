'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {
  SESSION_COOKIE,
  createServerSecret,
  parseCookies,
  isSecureRequest,
  serializeCookie,
  appendSetCookie,
  applySecurityHeaders,
  ensureCsrfToken,
  verifyCsrfAndOrigin,
  isValidEmail,
  sanitizeText,
  sanitizeNextPath,
  validateAccessPayload,
  validateToolSubmission,
  resolveSafeStaticPath,
  readJsonBody,
  RateLimiter,
  getClientIp
} = require('./security');
const { createDatabase } = require('./db');
const { TOOLS_SEED } = require('./data/tools-data');
const { LIBRARY_SEED } = require('./data/library-data');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

function sendJson(res, statusCode, payload, { noStore = true } = {}) {
  applySecurityHeaders(res, { noStore });
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendHtmlFile(res, filePath, { noStore = false } = {}) {
  const content = fs.readFileSync(filePath);
  applySecurityHeaders(res, { noStore });
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': content.length
  });
  res.end(content);
}

function sendRedirect(res, location) {
  applySecurityHeaders(res, { noStore: true });
  res.writeHead(302, { Location: location });
  res.end();
}

function createApp(options = {}) {
  const dbPath = options.dbPath || path.resolve(__dirname, '..', 'data', 'techytophat.db');
  const serverSecret = options.secret || createServerSecret();
  const db = createDatabase(dbPath, {
    seedTools: options.seedTools || TOOLS_SEED,
    seedResources: options.seedResources || LIBRARY_SEED
  });

  const authLimiter = new RateLimiter({
    windowMs: options.authWindowMs || 60_000,
    max: options.authRateLimitMax || 25
  });
  const submitLimiter = new RateLimiter({
    windowMs: options.submitWindowMs || 60_000,
    max: options.submitRateLimitMax || 10
  });
  const apiLimiter = new RateLimiter({
    windowMs: options.apiWindowMs || 60_000,
    max: options.apiRateLimitMax || 240
  });

  function getAuthenticatedMember(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (!token) return { member: null, token: null };
    const member = db.getMemberFromSession(token);
    return { member, token };
  }

  function setSessionCookie(req, res, rawToken) {
    appendSetCookie(
      res,
      serializeCookie(SESSION_COOKIE, rawToken, {
        httpOnly: true,
        sameSite: 'Lax',
        secure: isSecureRequest(req),
        maxAge: 60 * 60 * 24 * 30
      })
    );
  }

  function clearSessionCookie(req, res) {
    appendSetCookie(
      res,
      serializeCookie(SESSION_COOKIE, '', {
        httpOnly: true,
        sameSite: 'Lax',
        secure: isSecureRequest(req),
        maxAge: 0
      })
    );
  }

  function enforceRateLimit(limiter, req, res) {
    const ip = getClientIp(req);
    const check = limiter.check(ip);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      sendJson(res, 429, { error: 'Too many requests. Please try again shortly.' });
      return false;
    }
    return true;
  }

  async function handleRequest(req, res) {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const rawUrl = req.url || '/';

      // Reject overly long URLs or null bytes immediately
      if (rawUrl.length > 2048 || rawUrl.includes('\0')) {
        return sendJson(res, 400, { error: 'Malformed request URL' });
      }

      let parsedUrl;
      try {
        parsedUrl = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request URL' });
      }

      const pathname = parsedUrl.pathname;

      // Health check
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, brand: 'TechyTopHat' });
      }

      // Page routes
      if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        ensureCsrfToken(req, res, serverSecret);
        return sendHtmlFile(res, path.join(PUBLIC_DIR, 'index.html'), { noStore: true });
      }

      if (method === 'GET' && (pathname === '/tools' || pathname === '/tools/')) {
        const { member } = getAuthenticatedMember(req);
        if (!member) {
          return sendRedirect(res, '/?next=/tools');
        }
        ensureCsrfToken(req, res, serverSecret);
        return sendHtmlFile(res, path.join(PUBLIC_DIR, 'tools.html'), { noStore: true });
      }

      if (method === 'GET' && (pathname === '/library' || pathname === '/library/')) {
        const { member } = getAuthenticatedMember(req);
        if (!member) {
          return sendRedirect(res, '/?next=/library');
        }
        ensureCsrfToken(req, res, serverSecret);
        return sendHtmlFile(res, path.join(PUBLIC_DIR, 'library.html'), { noStore: true });
      }

      // Block direct access to protected HTML templates via static file paths
      if (
        method === 'GET' &&
        (pathname === '/tools.html' || pathname === '/library.html')
      ) {
        const { member } = getAuthenticatedMember(req);
        const dest = pathname === '/tools.html' ? '/tools' : '/library';
        if (!member) {
          return sendRedirect(res, `/?next=${dest}`);
        }
        return sendRedirect(res, dest);
      }

      // Static assets (/css/*, /js/*, /favicon.svg)
      if (
        method === 'GET' &&
        (pathname.startsWith('/css/') || pathname.startsWith('/js/') || pathname === '/favicon.svg')
      ) {
        const safePath = resolveSafeStaticPath(PUBLIC_DIR, pathname);
        if (!safePath || !fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
          applySecurityHeaders(res, { noStore: true });
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        const ext = path.extname(safePath).toLowerCase();
        const mime = MIME_TYPES[ext];
        if (!mime) {
          applySecurityHeaders(res, { noStore: true });
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }
        const buf = fs.readFileSync(safePath);
        applySecurityHeaders(res, { noStore: false });
        res.writeHead(200, {
          'Content-Type': mime,
          'Content-Length': buf.length,
          'Cache-Control': 'public, max-age=300'
        });
        res.end(buf);
        return;
      }

      // API Routes
      if (pathname.startsWith('/api/')) {
        if (!enforceRateLimit(apiLimiter, req, res)) return;

        // Public stats + CSRF bootstrap
        if (method === 'GET' && pathname === '/api/public/stats') {
          const csrfToken = ensureCsrfToken(req, res, serverSecret);
          const { member } = getAuthenticatedMember(req);
          const stats = db.getPublicStats();
          return sendJson(res, 200, {
            brand: 'TechyTopHat',
            ...stats,
            authenticated: Boolean(member),
            member: member ? { name: member.name, email: member.email, role: member.role } : null,
            csrfToken
          });
        }

        // CSRF + Origin guard for all state-changing API requests
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
          const csrfCheck = verifyCsrfAndOrigin(req, serverSecret);
          if (!csrfCheck.ok) {
            return sendJson(res, 403, { error: csrfCheck.reason });
          }
        }

        // Gate form submission (register / unlock free access)
        if (method === 'POST' && pathname === '/api/access') {
          if (!enforceRateLimit(authLimiter, req, res)) return;
          const body = await readJsonBody(req);
          const validation = validateAccessPayload(body);
          if (!validation.ok) {
            return sendJson(res, 400, { error: validation.error });
          }
          const member = db.upsertMember(validation.data);
          const sessionToken = db.createSession(member.id);
          setSessionCookie(req, res, sessionToken);
          const redirectTo = sanitizeNextPath(body.next);
          return sendJson(res, 200, {
            ok: true,
            member,
            redirectTo
          });
        }

        // Returning member sign-in by email
        if (method === 'POST' && pathname === '/api/signin') {
          if (!enforceRateLimit(authLimiter, req, res)) return;
          const body = await readJsonBody(req);
          const email = sanitizeText(body && body.email, 160).toLowerCase();
          if (!isValidEmail(email)) {
            return sendJson(res, 400, { error: 'Please enter a valid email address.' });
          }
          const member = db.findMemberByEmail(email);
          if (!member) {
            return sendJson(res, 404, {
              error: 'No TechyTopHat account found for that email. Complete the quick access form above to unlock the library.'
            });
          }
          const sessionToken = db.createSession(member.id);
          setSessionCookie(req, res, sessionToken);
          const redirectTo = sanitizeNextPath(body.next);
          return sendJson(res, 200, {
            ok: true,
            member,
            redirectTo
          });
        }

        // Everything below requires an authenticated session
        const { member, token } = getAuthenticatedMember(req);
        if (!member) {
          return sendJson(res, 401, { error: 'Authentication required' });
        }

        if (method === 'GET' && pathname === '/api/me') {
          const csrfToken = ensureCsrfToken(req, res, serverSecret);
          const saved = db.getMemberSavedSets(member.id);
          const stats = db.getPublicStats();
          return sendJson(res, 200, {
            member,
            csrfToken,
            stats,
            savedCounts: {
              tools: saved.toolIds.size,
              resources: saved.resourceIds.size
            }
          });
        }

        if (method === 'PATCH' && pathname === '/api/me/preferences') {
          const body = await readJsonBody(req);
          const updated = db.updateMemberPrefs(member.id, {
            notifyDrops: Boolean(body.notifyDrops),
            newsletter: Boolean(body.newsletter)
          });
          return sendJson(res, 200, { ok: true, member: updated });
        }

        if (method === 'POST' && pathname === '/api/signout') {
          db.revokeSession(token);
          clearSessionCookie(req, res);
          return sendJson(res, 200, { ok: true });
        }

        if (method === 'GET' && pathname === '/api/tools') {
          const result = db.listTools(member.id, {
            q: parsedUrl.searchParams.get('q') || '',
            category: parsedUrl.searchParams.get('category') || 'All',
            pricing: parsedUrl.searchParams.get('pricing') || 'All',
            sort: parsedUrl.searchParams.get('sort') || 'featured',
            savedOnly: parsedUrl.searchParams.get('saved') === 'true'
          });
          return sendJson(res, 200, result);
        }

        if (method === 'GET' && pathname === '/api/library') {
          const result = db.listResources(member.id, {
            q: parsedUrl.searchParams.get('q') || '',
            type: parsedUrl.searchParams.get('type') || 'All',
            topic: parsedUrl.searchParams.get('topic') || 'All',
            difficulty: parsedUrl.searchParams.get('difficulty') || 'All',
            sort: parsedUrl.searchParams.get('sort') || 'featured',
            savedOnly: parsedUrl.searchParams.get('saved') === 'true'
          });
          return sendJson(res, 200, result);
        }

        if (method === 'POST' && pathname === '/api/bookmarks/toggle') {
          const body = await readJsonBody(req);
          const itemType = sanitizeText(body && body.itemType, 20);
          const itemId = sanitizeText(body && body.itemId, 80);
          if (!itemId) {
            return sendJson(res, 400, { error: 'Missing itemId' });
          }
          const result = db.toggleBookmark(member.id, itemType, itemId);
          if (!result.ok) {
            return sendJson(res, result.status, { error: result.error });
          }
          const saved = db.getMemberSavedSets(member.id);
          return sendJson(res, 200, {
            ok: true,
            saved: result.saved,
            savedCounts: {
              tools: saved.toolIds.size,
              resources: saved.resourceIds.size
            }
          });
        }

        if (method === 'POST' && pathname === '/api/tools/submit') {
          if (!enforceRateLimit(submitLimiter, req, res)) return;
          const body = await readJsonBody(req);
          const validCategories = db.getValidCategories();
          const validation = validateToolSubmission(body, validCategories);
          if (!validation.ok) {
            return sendJson(res, 400, { error: validation.error });
          }
          const created = db.submitTool(member.id, validation.data);
          return sendJson(res, 201, { ok: true, tool: created });
        }

        return sendJson(res, 404, { error: 'API endpoint not found' });
      }

      // Fallback 404 for unknown non-API paths
      applySecurityHeaders(res, { noStore: true });
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 — Page not found');
    } catch (err) {
      if (err && err.statusCode === 413) {
        return sendJson(res, 413, { error: 'Request payload too large' });
      }
      if (err && err.statusCode === 400) {
        return sendJson(res, 400, { error: err.message || 'Bad request' });
      }
      // Never leak internal error details or stack traces to client
      return sendJson(res, 500, { error: 'Internal server error' });
    }
  }

  const server = http.createServer((req, res) => {
    handleRequest(req, res);
  });

  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;

  return {
    server,
    db,
    close() {
      return new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      });
    }
  };
}

module.exports = { createApp };
