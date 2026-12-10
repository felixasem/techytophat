'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server/app');

function extractCookies(res) {
  const setCookies = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie()
    : [];
  const jar = {};
  for (const line of setCookies) {
    const pair = line.split(';')[0];
    const idx = pair.indexOf('=');
    if (idx > 0) {
      jar[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }
  return jar;
}

function cookieHeader(jar) {
  return Object.entries(jar)
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

function rawHttpGet(port, rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: rawPath, method: 'GET' }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function startTestServer(opts = {}) {
  const app = createApp({
    dbPath: ':memory:',
    secret: 'security-test-secret-at-least-32-chars!!',
    ...opts
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  return { app, port, baseUrl: `http://127.0.0.1:${port}` };
}

test('Security hardening verification suite', async (t) => {
  const { app, port, baseUrl } = await startTestServer({ authRateLimitMax: 5 });
  t.after(() => app.close());

  await t.test('1. Server-side auth gate blocks all unauthenticated access to /tools, /library, and protected APIs', async () => {
    for (const p of ['/tools', '/library', '/tools.html', '/library.html']) {
      const res = await fetch(`${baseUrl}${p}`, { redirect: 'manual' });
      assert.equal(res.status, 302, `Expected 302 redirect on ${p}`);
      const loc = res.headers.get('location') || '';
      assert.ok(loc.startsWith('/?next=/'), `Unexpected redirect target for ${p}: ${loc}`);
      const body = await res.text();
      assert.equal(body.length, 0, `Redirect response for ${p} should not leak HTML body`);
    }

    for (const apiPath of ['/api/me', '/api/tools', '/api/library']) {
      const res = await fetch(`${baseUrl}${apiPath}`);
      assert.equal(res.status, 401, `Expected 401 on unauthenticated ${apiPath}`);
    }

    // Forged session token rejected
    const forged = await fetch(`${baseUrl}/api/tools`, {
      headers: { Cookie: `tth_session=${'a'.repeat(64)}` }
    });
    assert.equal(forged.status, 401);
  });

  await t.test('2. Strict security headers and CSP are set on HTML and API responses', async () => {
    const res = await fetch(`${baseUrl}/`);
    const csp = res.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /script-src 'self'/);
    assert.doesNotMatch(csp, /unsafe-inline.*script|script-src[^;]*unsafe-inline|unsafe-eval/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /object-src 'none'/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin');
    assert.match(res.headers.get('cache-control') || '', /no-store/);
  });

  // Bootstrap CSRF + authenticated session for subsequent security tests
  const statsRes = await fetch(`${baseUrl}/api/public/stats`);
  const jar = extractCookies(statsRes);
  const { csrfToken } = await statsRes.json();

  await t.test('3. CSRF and Origin checks reject missing, forged, or cross-site mutations', async () => {
    // Missing CSRF header
    const noCsrf = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader(jar) },
      body: JSON.stringify({ name: 'Test', email: 'a@b.com', knowsCoding: true, role: 'AI / ML Builder' })
    });
    assert.equal(noCsrf.status, 403);

    // Tampered CSRF header
    const badCsrf = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': '0'.repeat(64)
      },
      body: JSON.stringify({ name: 'Test', email: 'a@b.com', knowsCoding: true, role: 'AI / ML Builder' })
    });
    assert.equal(badCsrf.status, 403);

    // Cross-site Origin header
    const badOrigin = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken,
        Origin: 'https://evil-attacker.example'
      },
      body: JSON.stringify({ name: 'Test', email: 'a@b.com', knowsCoding: true, role: 'AI / ML Builder' })
    });
    assert.equal(badOrigin.status, 403);

    // Cross-site Sec-Fetch-Site header
    const badFetchSite = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken,
        'Sec-Fetch-Site': 'cross-site'
      },
      body: JSON.stringify({ name: 'Test', email: 'a@b.com', knowsCoding: true, role: 'AI / ML Builder' })
    });
    assert.equal(badFetchSite.status, 403);
  });

  await t.test('4. Open redirect attempts in `next` are neutralized safely', async () => {
    const res = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({
        name: 'Sec Tester',
        email: 'sec@techytophat.test',
        countryCode: 'US',
        countryName: 'United States',
        dialCode: '+1',
        knowsCoding: true,
        role: 'Software Engineer',
        next: 'https://evil.example/phish'
      })
    });
    assert.equal(res.status, 200);
    Object.assign(jar, extractCookies(res));
    const json = await res.json();
    assert.equal(json.redirectTo, '/library');

    const res2 = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({
        name: 'Sec Tester',
        email: 'sec@techytophat.test',
        countryCode: 'US',
        countryName: 'United States',
        dialCode: '+1',
        knowsCoding: true,
        role: 'Software Engineer',
        next: '//evil.example/phish'
      })
    });
    const json2 = await res2.json();
    assert.equal(json2.redirectTo, '/library');
  });

  await t.test('5. Dangerous URL schemes (javascript:, data:, file:) are rejected on tool submission', async () => {
    for (const badUrl of [
      'javascript:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'vbscript:msgbox(1)'
    ]) {
      const res = await fetch(`${baseUrl}/api/tools/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader(jar),
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({
          name: 'Malicious Tool',
          url: badUrl,
          category: 'Coding & Dev',
          pricing: 'Free',
          tagline: 'Attempting dangerous URI injection.'
        })
      });
      assert.equal(res.status, 400, `Expected 400 for dangerous URL: ${badUrl}`);
    }
  });

  await t.test('6. SQL injection payloads cannot break queries or bypass authorization', async () => {
    const sqli = encodeURIComponent("' OR 1=1; DROP TABLE members; --");
    const res = await fetch(`${baseUrl}/api/tools?q=${sqli}&category=${sqli}`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.items.length, 0);

    // Confirm members table is completely intact
    const meRes = await fetch(`${baseUrl}/api/me`, { headers: { Cookie: cookieHeader(jar) } });
    assert.equal(meRes.status, 200);
  });

  await t.test('7. Path traversal and null-byte static requests are blocked', async () => {
    for (const badPath of [
      '/css/../../server/app.js',
      '/js/%2e%2e/%2e%2e/package.json',
      '/css/styles.css%00.png',
      '/js/../.env'
    ]) {
      const res = await rawHttpGet(port, badPath);
      assert.ok(
        res.status === 400 || res.status === 403 || res.status === 404,
        `Path traversal attempt ${badPath} returned unexpected status ${res.status}`
      );
      assert.doesNotMatch(res.body, /createServerSecret|node:sqlite|"dependencies"/);
    }
  });

  await t.test('8. Oversized payloads are rejected with 413', async () => {
    const huge = 'x'.repeat(40 * 1024);
    const res = await fetch(`${baseUrl}/api/tools/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({ name: 'Big', tagline: huge })
    });
    assert.equal(res.status, 413);
  });

  await t.test('9. Rate limiter enforces 429 + Retry-After on auth bursts', async () => {
    let saw429 = false;
    for (let i = 0; i < 8; i++) {
      const res = await fetch(`${baseUrl}/api/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader(jar),
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({ email: `nonexistent${i}@techytophat.test` })
      });
      if (res.status === 429) {
        assert.ok(Number(res.headers.get('retry-after')) >= 1);
        saw429 = true;
        break;
      }
    }
    assert.equal(saw429, true, 'Expected rate limiter to trigger 429 on auth burst');
  });

  await t.test('10. Static audit: frontend files contain zero unsafe innerHTML/outerHTML/eval/inline scripts or inline styles', async () => {
    const publicDir = path.resolve(__dirname, '..', 'public');
    const jsFiles = fs.readdirSync(path.join(publicDir, 'js')).map((f) => path.join(publicDir, 'js', f));
    for (const file of jsFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(src, /\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\beval\s*\(|new Function\s*\(/, `Unsafe sink in ${file}`);
      assert.doesNotMatch(src, /\bstyle\s*:\s*['"]|\.style\./, `Inline style mutation violating strict CSP in ${file}`);
    }

    const htmlFiles = ['index.html', 'tools.html', 'library.html'].map((f) => path.join(publicDir, f));
    for (const file of htmlFiles) {
      const html = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, `Inline <script> found in ${file}`);
      assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `Inline event handler found in ${file}`);
      assert.doesNotMatch(html, /\sstyle\s*=/i, `Inline style attribute violating strict CSP in ${file}`);
    }
  });
});
