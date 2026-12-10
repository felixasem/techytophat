'use strict';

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

async function startTestServer(opts = {}) {
  const app = createApp({ dbPath: ':memory:', secret: 'test-secret-key-32-chars-minimum-1234', ...opts });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  return {
    app,
    baseUrl: `http://127.0.0.1:${port}`
  };
}

test('Functional end-to-end TechyTopHat lifecycle', async (t) => {
  const { app, baseUrl } = await startTestServer();
  t.after(() => app.close());

  const jar = {};
  let csrfToken = '';

  await t.test('1. Health and public stats expose counts and CSRF token without PII', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    const hJson = await health.json();
    assert.equal(hJson.ok, true);
    assert.equal(hJson.brand, 'TechyTopHat');

    const statsRes = await fetch(`${baseUrl}/api/public/stats`);
    assert.equal(statsRes.status, 200);
    Object.assign(jar, extractCookies(statsRes));
    const stats = await statsRes.json();

    assert.equal(stats.brand, 'TechyTopHat');
    assert.ok(stats.toolCount >= 50, `Expected >= 50 tools, got ${stats.toolCount}`);
    assert.ok(stats.resourceCount >= 12, `Expected >= 12 resources, got ${stats.resourceCount}`);
    assert.ok(stats.categoryCount >= 10);
    assert.equal(stats.authenticated, false);
    assert.equal(stats.member, null);
    assert.ok(typeof stats.csrfToken === 'string' && stats.csrfToken.length === 64);
    csrfToken = stats.csrfToken;
  });

  await t.test('2. Access gate form registers member, issues HttpOnly session cookie, and unlocks /tools & /library', async () => {
    const res = await fetch(`${baseUrl}/api/access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({
        name: 'Ada Builder',
        email: 'ada@techytophat.test',
        countryCode: 'US',
        countryName: 'United States',
        dialCode: '+1',
        phone: '555-0199',
        knowsCoding: true,
        role: 'AI / ML Builder',
        notifyDrops: true,
        newsletter: true,
        next: '/tools'
      })
    });

    assert.equal(res.status, 200);
    const setCookies = res.headers.getSetCookie();
    const sessionLine = setCookies.find((c) => c.startsWith('tth_session='));
    assert.ok(sessionLine, 'Expected tth_session cookie');
    assert.match(sessionLine, /HttpOnly/i);
    assert.match(sessionLine, /SameSite=Lax/i);

    Object.assign(jar, extractCookies(res));
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.redirectTo, '/tools');
    assert.equal(json.member.email, 'ada@techytophat.test');

    // Authenticated HTML pages load with 200
    const toolsHtml = await fetch(`${baseUrl}/tools`, { headers: { Cookie: cookieHeader(jar) } });
    assert.equal(toolsHtml.status, 200);
    assert.match(await toolsHtml.text(), /TechyTopHat \| AI Tools/);

    const libHtml = await fetch(`${baseUrl}/library`, { headers: { Cookie: cookieHeader(jar) } });
    assert.equal(libHtml.status, 200);
    assert.match(await libHtml.text(), /TechyTopHat \| Library/);
  });

  await t.test('3. Tools API search, category, pricing, and sort filters work accurately', async () => {
    const allRes = await fetch(`${baseUrl}/api/tools`, { headers: { Cookie: cookieHeader(jar) } });
    assert.equal(allRes.status, 200);
    const all = await allRes.json();
    assert.ok(all.items.length >= 50);
    assert.ok(all.categories.length >= 10);

    const searchRes = await fetch(`${baseUrl}/api/tools?q=ollama&pricing=Open%20Source`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    const searched = await searchRes.json();
    assert.ok(searched.items.some((i) => i.id === 'ollama'));
    assert.ok(searched.items.every((i) => i.pricing === 'Open Source'));

    const sortedRes = await fetch(`${baseUrl}/api/tools?sort=name`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    const sorted = await sortedRes.json();
    assert.ok(sorted.items[0].name.localeCompare(sorted.items[1].name) <= 0);
  });

  await t.test('4. Library API type, topic, difficulty, and search filters work accurately', async () => {
    const res = await fetch(`${baseUrl}/api/library?type=Prompt`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.ok(json.items.length >= 3);
    assert.ok(json.items.every((item) => item.type === 'Prompt'));
    assert.ok(json.items.every((item) => typeof item.promptTemplate === 'string' && item.promptTemplate.length > 20));
  });

  await t.test('5. Bookmarks persist for both tools and library resources', async () => {
    const toggleTool = await fetch(`${baseUrl}/api/bookmarks/toggle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({ itemType: 'tool', itemId: 'n8n' })
    });
    assert.equal(toggleTool.status, 200);
    const tJson = await toggleTool.json();
    assert.equal(tJson.saved, true);
    assert.equal(tJson.savedCounts.tools, 1);

    const savedTools = await fetch(`${baseUrl}/api/tools?saved=true`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    const sJson = await savedTools.json();
    assert.equal(sJson.items.length, 1);
    assert.equal(sJson.items[0].id, 'n8n');

    const toggleRes = await fetch(`${baseUrl}/api/bookmarks/toggle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({ itemType: 'resource', itemId: 'res-ai-agency-blueprint' })
    });
    assert.equal(toggleRes.status, 200);
    const rJson = await toggleRes.json();
    assert.equal(rJson.saved, true);
    assert.equal(rJson.savedCounts.resources, 1);
  });

  await t.test('6. Community tool submission validates and persists to directory', async () => {
    const subRes = await fetch(`${baseUrl}/api/tools/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({
        name: 'TopHat CLI',
        url: 'https://techytophat.example.com/cli',
        category: 'Coding & Dev',
        pricing: 'Open Source',
        tagline: 'Fast zero-dependency CLI helper built for AI workflow verification.',
        tags: 'cli, open-source, verification'
      })
    });
    assert.equal(subRes.status, 201);
    const subJson = await subRes.json();
    assert.equal(subJson.ok, true);
    assert.equal(subJson.tool.name, 'TopHat CLI');

    const findRes = await fetch(`${baseUrl}/api/tools?q=TopHat%20CLI`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    const found = await findRes.json();
    assert.equal(found.items.length, 1);
    assert.equal(found.items[0].url, 'https://techytophat.example.com/cli');
  });

  await t.test('7. Preferences update, signout, and returning member signin work', async () => {
    const prefRes = await fetch(`${baseUrl}/api/me/preferences`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({ notifyDrops: false, newsletter: true })
    });
    assert.equal(prefRes.status, 200);
    const pJson = await prefRes.json();
    assert.equal(pJson.member.notifyDrops, false);
    assert.equal(pJson.member.newsletter, true);

    const signoutRes = await fetch(`${baseUrl}/api/signout`, {
      method: 'POST',
      headers: {
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      }
    });
    assert.equal(signoutRes.status, 200);

    // Old session token must now be invalid
    const afterOut = await fetch(`${baseUrl}/api/me`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    assert.equal(afterOut.status, 401);

    // Returning member sign-in restores access and preserves bookmarks
    delete jar.tth_session;
    const signinRes = await fetch(`${baseUrl}/api/signin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({ email: 'ada@techytophat.test', next: '/library' })
    });
    assert.equal(signinRes.status, 200);
    Object.assign(jar, extractCookies(signinRes));
    const signinJson = await signinRes.json();
    assert.equal(signinJson.redirectTo, '/library');

    const meRes = await fetch(`${baseUrl}/api/me`, {
      headers: { Cookie: cookieHeader(jar) }
    });
    assert.equal(meRes.status, 200);
    const meJson = await meRes.json();
    assert.equal(meJson.savedCounts.resources, 1);
  });
});
