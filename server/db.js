'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { sha256Hex, generateToken } = require('./security');

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function createDatabase(dbPath, { seedTools = [], seedResources = [] } = {}) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      country_code TEXT NOT NULL DEFAULT 'GH',
      country_name TEXT NOT NULL DEFAULT 'Ghana',
      dial_code TEXT NOT NULL DEFAULT '+233',
      phone TEXT NOT NULL DEFAULT '',
      knows_coding INTEGER NOT NULL DEFAULT 0,
      role TEXT NOT NULL DEFAULT 'Exploring AI',
      notify_drops INTEGER NOT NULL DEFAULT 1,
      newsletter INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      member_id INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_member ON sessions(member_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS tools (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      pricing TEXT NOT NULL,
      pricing_detail TEXT NOT NULL,
      url TEXT NOT NULL,
      tags_json TEXT NOT NULL,
      features_json TEXT NOT NULL,
      verdict TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      open_source INTEGER NOT NULL DEFAULT 0,
      saves_count INTEGER NOT NULL DEFAULT 0,
      added_at TEXT NOT NULL,
      submitted_by INTEGER NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tools_category ON tools(category);
    CREATE INDEX IF NOT EXISTS idx_tools_pricing ON tools(pricing);

    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      summary TEXT NOT NULL,
      time_saved TEXT NOT NULL,
      video_ref TEXT NOT NULL DEFAULT '',
      prompt_template TEXT NOT NULL DEFAULT '',
      variables_json TEXT NOT NULL DEFAULT '[]',
      steps_json TEXT NOT NULL DEFAULT '[]',
      linked_tools_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      saves_count INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
    CREATE INDEX IF NOT EXISTS idx_resources_topic ON resources(topic);

    CREATE TABLE IF NOT EXISTS bookmarks (
      member_id INTEGER NOT NULL,
      item_type TEXT NOT NULL CHECK (item_type IN ('tool', 'resource')),
      item_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (member_id, item_type, item_id),
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );
  `);

  // Seed tools idempotently
  const insertTool = db.prepare(`
    INSERT OR IGNORE INTO tools (
      id, name, tagline, description, category, pricing, pricing_detail,
      url, tags_json, features_json, verdict, featured, open_source,
      saves_count, added_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of seedTools) {
    insertTool.run(
      t.id,
      t.name,
      t.tagline,
      t.description,
      t.category,
      t.pricing,
      t.pricingDetail,
      t.url,
      JSON.stringify(t.tags || []),
      JSON.stringify(t.features || []),
      t.verdict || '',
      t.featured ? 1 : 0,
      t.pricing === 'Open Source' || t.openSource ? 1 : 0,
      Number(t.savesCount || 0),
      t.addedAt || '2026-11-15'
    );
  }

  // Seed resources idempotently
  const insertResource = db.prepare(`
    INSERT OR IGNORE INTO resources (
      id, title, slug, type, topic, difficulty, summary, time_saved,
      video_ref, prompt_template, variables_json, steps_json,
      linked_tools_json, tags_json, featured, saves_count, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of seedResources) {
    insertResource.run(
      r.id,
      r.title,
      r.slug,
      r.type,
      r.topic,
      r.difficulty,
      r.summary,
      r.timeSaved,
      r.videoRef || '',
      r.promptTemplate || '',
      JSON.stringify(r.variables || []),
      JSON.stringify(r.steps || []),
      JSON.stringify(r.linkedTools || []),
      JSON.stringify(r.tags || []),
      r.featured ? 1 : 0,
      Number(r.savesCount || 0),
      r.publishedAt || '2026-12-01'
    );
  }

  function mapToolRow(row, savedSet) {
    return {
      id: row.id,
      name: row.name,
      tagline: row.tagline,
      description: row.description,
      category: row.category,
      pricing: row.pricing,
      pricingDetail: row.pricing_detail,
      url: row.url,
      tags: JSON.parse(row.tags_json || '[]'),
      features: JSON.parse(row.features_json || '[]'),
      verdict: row.verdict,
      featured: Boolean(row.featured),
      openSource: Boolean(row.open_source),
      savesCount: row.saves_count,
      addedAt: row.added_at,
      saved: savedSet ? savedSet.has(row.id) : false
    };
  }

  function mapResourceRow(row, savedSet) {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      type: row.type,
      topic: row.topic,
      difficulty: row.difficulty,
      summary: row.summary,
      timeSaved: row.time_saved,
      videoRef: row.video_ref,
      promptTemplate: row.prompt_template,
      variables: JSON.parse(row.variables_json || '[]'),
      steps: JSON.parse(row.steps_json || '[]'),
      linkedTools: JSON.parse(row.linked_tools_json || '[]'),
      tags: JSON.parse(row.tags_json || '[]'),
      featured: Boolean(row.featured),
      savesCount: row.saves_count,
      publishedAt: row.published_at,
      saved: savedSet ? savedSet.has(row.id) : false
    };
  }

  function mapMemberRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      countryCode: row.country_code,
      countryName: row.country_name,
      dialCode: row.dial_code,
      phone: row.phone,
      knowsCoding: Boolean(row.knows_coding),
      role: row.role,
      notifyDrops: Boolean(row.notify_drops),
      newsletter: Boolean(row.newsletter),
      createdAt: row.created_at
    };
  }

  const stmts = {
    countTools: db.prepare('SELECT COUNT(*) AS cnt FROM tools'),
    countResources: db.prepare('SELECT COUNT(*) AS cnt FROM resources'),
    countCategories: db.prepare('SELECT COUNT(DISTINCT category) AS cnt FROM tools'),
    getToolCategories: db.prepare('SELECT category, COUNT(*) AS cnt FROM tools GROUP BY category ORDER BY cnt DESC, category ASC'),
    getMemberByEmail: db.prepare('SELECT * FROM members WHERE email = ?'),
    getMemberById: db.prepare('SELECT * FROM members WHERE id = ?'),
    insertMember: db.prepare(`
      INSERT INTO members (
        name, email, country_code, country_name, dial_code, phone,
        knows_coding, role, notify_drops, newsletter, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `),
    updateMember: db.prepare(`
      UPDATE members SET
        name = ?, country_code = ?, country_name = ?, dial_code = ?, phone = ?,
        knows_coding = ?, role = ?, notify_drops = ?, newsletter = ?, updated_at = ?
      WHERE id = ?
    `),
    updateMemberPrefs: db.prepare(`
      UPDATE members SET notify_drops = ?, newsletter = ?, updated_at = ? WHERE id = ?
    `),
    insertSession: db.prepare('INSERT INTO sessions (token_hash, member_id, created_at, expires_at) VALUES (?, ?, ?, ?)'),
    getSession: db.prepare(`
      SELECT s.token_hash, s.expires_at, m.*
      FROM sessions s
      JOIN members m ON m.id = s.member_id
      WHERE s.token_hash = ?
    `),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    pruneExpiredSessions: db.prepare('DELETE FROM sessions WHERE expires_at < ?'),
    getMemberBookmarks: db.prepare('SELECT item_type, item_id FROM bookmarks WHERE member_id = ?'),
    hasBookmark: db.prepare('SELECT 1 FROM bookmarks WHERE member_id = ? AND item_type = ? AND item_id = ?'),
    addBookmark: db.prepare('INSERT OR IGNORE INTO bookmarks (member_id, item_type, item_id, created_at) VALUES (?, ?, ?, ?)'),
    removeBookmark: db.prepare('DELETE FROM bookmarks WHERE member_id = ? AND item_type = ? AND item_id = ?'),
    getToolById: db.prepare('SELECT * FROM tools WHERE id = ?'),
    getResourceById: db.prepare('SELECT * FROM resources WHERE id = ?'),
    incToolSaves: db.prepare('UPDATE tools SET saves_count = saves_count + 1 WHERE id = ?'),
    decToolSaves: db.prepare('UPDATE tools SET saves_count = MAX(0, saves_count - 1) WHERE id = ?'),
    incResourceSaves: db.prepare('UPDATE resources SET saves_count = saves_count + 1 WHERE id = ?'),
    decResourceSaves: db.prepare('UPDATE resources SET saves_count = MAX(0, saves_count - 1) WHERE id = ?'),
    listAllTools: db.prepare('SELECT * FROM tools ORDER BY featured DESC, saves_count DESC, name ASC'),
    listAllResources: db.prepare('SELECT * FROM resources ORDER BY featured DESC, published_at DESC, title ASC'),
    insertSubmittedTool: db.prepare(`
      INSERT INTO tools (
        id, name, tagline, description, category, pricing, pricing_detail,
        url, tags_json, features_json, verdict, featured, open_source,
        saves_count, added_at, submitted_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?, ?)
    `)
  };

  return {
    close() {
      db.close();
    },

    getPublicStats() {
      return {
        toolCount: Number(stmts.countTools.get().cnt),
        resourceCount: Number(stmts.countResources.get().cnt),
        categoryCount: Number(stmts.countCategories.get().cnt)
      };
    },

    getValidCategories() {
      return new Set(stmts.getToolCategories.all().map((r) => r.category));
    },

    upsertMember(data) {
      const now = new Date().toISOString();
      const existing = stmts.getMemberByEmail.get(data.email);
      if (existing) {
        stmts.updateMember.run(
          data.name,
          data.countryCode,
          data.countryName,
          data.dialCode,
          data.phone,
          data.knowsCoding ? 1 : 0,
          data.role,
          data.notifyDrops ? 1 : 0,
          data.newsletter ? 1 : 0,
          now,
          existing.id
        );
        return mapMemberRow(stmts.getMemberById.get(existing.id));
      }
      const res = stmts.insertMember.run(
        data.name,
        data.email,
        data.countryCode,
        data.countryName,
        data.dialCode,
        data.phone,
        data.knowsCoding ? 1 : 0,
        data.role,
        data.notifyDrops ? 1 : 0,
        data.newsletter ? 1 : 0,
        now,
        now
      );
      return mapMemberRow(stmts.getMemberById.get(Number(res.lastInsertRowid)));
    },

    findMemberByEmail(email) {
      return mapMemberRow(stmts.getMemberByEmail.get(email.toLowerCase()));
    },

    updateMemberPrefs(memberId, { notifyDrops, newsletter }) {
      stmts.updateMemberPrefs.run(
        notifyDrops ? 1 : 0,
        newsletter ? 1 : 0,
        new Date().toISOString(),
        memberId
      );
      return mapMemberRow(stmts.getMemberById.get(memberId));
    },

    createSession(memberId) {
      const rawToken = generateToken(32);
      const tokenHash = sha256Hex(rawToken);
      const now = Date.now();
      stmts.pruneExpiredSessions.run(now);
      stmts.insertSession.run(tokenHash, memberId, now, now + SESSION_TTL_MS);
      return rawToken;
    },

    getMemberFromSession(rawToken) {
      if (!rawToken || typeof rawToken !== 'string' || !/^[a-f0-9]{64}$/.test(rawToken)) {
        return null;
      }
      const tokenHash = sha256Hex(rawToken);
      const row = stmts.getSession.get(tokenHash);
      if (!row) return null;
      if (Number(row.expires_at) < Date.now()) {
        stmts.deleteSession.run(tokenHash);
        return null;
      }
      return mapMemberRow(row);
    },

    revokeSession(rawToken) {
      if (!rawToken || typeof rawToken !== 'string') return;
      stmts.deleteSession.run(sha256Hex(rawToken));
    },

    getMemberSavedSets(memberId) {
      const rows = stmts.getMemberBookmarks.all(memberId);
      const toolIds = new Set();
      const resourceIds = new Set();
      for (const r of rows) {
        if (r.item_type === 'tool') toolIds.add(r.item_id);
        if (r.item_type === 'resource') resourceIds.add(r.item_id);
      }
      return { toolIds, resourceIds };
    },

    listTools(memberId, filters = {}) {
      const { toolIds } = this.getMemberSavedSets(memberId);
      let rows = stmts.listAllTools.all().map((row) => mapToolRow(row, toolIds));

      const categories = stmts.getToolCategories.all().map((r) => ({
        name: r.category,
        count: Number(r.cnt)
      }));

      const q = (filters.q || '').trim().toLowerCase();
      if (q) {
        rows = rows.filter((t) => {
          const hay = `${t.name} ${t.tagline} ${t.description} ${t.category} ${t.tags.join(' ')}`.toLowerCase();
          return hay.includes(q);
        });
      }

      if (filters.category && filters.category !== 'All') {
        rows = rows.filter((t) => t.category === filters.category);
      }

      if (filters.pricing && filters.pricing !== 'All') {
        rows = rows.filter((t) => t.pricing === filters.pricing);
      }

      if (filters.savedOnly) {
        rows = rows.filter((t) => t.saved);
      }

      const sort = filters.sort || 'featured';
      if (sort === 'name') {
        rows.sort((a, b) => a.name.localeCompare(b.name));
      } else if (sort === 'newest') {
        rows.sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.name.localeCompare(b.name));
      } else if (sort === 'popular') {
        rows.sort((a, b) => b.savesCount - a.savesCount || a.name.localeCompare(b.name));
      } else {
        rows.sort((a, b) => Number(b.featured) - Number(a.featured) || b.savesCount - a.savesCount || a.name.localeCompare(b.name));
      }

      return {
        items: rows,
        total: rows.length,
        categories,
        savedCount: toolIds.size
      };
    },

    listResources(memberId, filters = {}) {
      const { resourceIds } = this.getMemberSavedSets(memberId);
      let rows = stmts.listAllResources.all().map((row) => mapResourceRow(row, resourceIds));

      const typeCounts = {};
      const topicCounts = {};
      for (const r of rows) {
        typeCounts[r.type] = (typeCounts[r.type] || 0) + 1;
        topicCounts[r.topic] = (topicCounts[r.topic] || 0) + 1;
      }

      const q = (filters.q || '').trim().toLowerCase();
      if (q) {
        rows = rows.filter((r) => {
          const hay = `${r.title} ${r.summary} ${r.topic} ${r.type} ${r.tags.join(' ')} ${r.linkedTools.join(' ')}`.toLowerCase();
          return hay.includes(q);
        });
      }

      if (filters.type && filters.type !== 'All') {
        rows = rows.filter((r) => r.type === filters.type);
      }

      if (filters.topic && filters.topic !== 'All') {
        rows = rows.filter((r) => r.topic === filters.topic);
      }

      if (filters.difficulty && filters.difficulty !== 'All') {
        rows = rows.filter((r) => r.difficulty === filters.difficulty);
      }

      if (filters.savedOnly) {
        rows = rows.filter((r) => r.saved);
      }

      const sort = filters.sort || 'featured';
      if (sort === 'newest') {
        rows.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
      } else if (sort === 'popular') {
        rows.sort((a, b) => b.savesCount - a.savesCount);
      } else if (sort === 'title') {
        rows.sort((a, b) => a.title.localeCompare(b.title));
      } else {
        rows.sort((a, b) => Number(b.featured) - Number(a.featured) || b.publishedAt.localeCompare(a.publishedAt));
      }

      return {
        items: rows,
        total: rows.length,
        typeCounts,
        topicCounts,
        savedCount: resourceIds.size
      };
    },

    toggleBookmark(memberId, itemType, itemId) {
      if (itemType !== 'tool' && itemType !== 'resource') {
        return { ok: false, status: 400, error: 'Invalid bookmark type' };
      }
      const exists = itemType === 'tool'
        ? stmts.getToolById.get(itemId)
        : stmts.getResourceById.get(itemId);
      if (!exists) {
        return { ok: false, status: 404, error: 'Item not found' };
      }

      const already = stmts.hasBookmark.get(memberId, itemType, itemId);
      if (already) {
        stmts.removeBookmark.run(memberId, itemType, itemId);
        if (itemType === 'tool') stmts.decToolSaves.run(itemId);
        else stmts.decResourceSaves.run(itemId);
        return { ok: true, saved: false };
      }
      stmts.addBookmark.run(memberId, itemType, itemId, new Date().toISOString());
      if (itemType === 'tool') stmts.incToolSaves.run(itemId);
      else stmts.incResourceSaves.run(itemId);
      return { ok: true, saved: true };
    },

    submitTool(memberId, data) {
      const slugBase = data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'tool';
      const id = `community-${slugBase}-${generateToken(3)}`;
      const today = new Date().toISOString().slice(0, 10);
      const pricingDetail =
        data.pricing === 'Free'
          ? '100% Free community pick'
          : data.pricing === 'Open Source'
            ? 'Open-source repository & self-hostable'
            : data.pricing === 'Freemium'
              ? 'Free starter tier with optional pro upgrade'
              : 'Commercial subscription plan';

      stmts.insertSubmittedTool.run(
        id,
        data.name,
        data.tagline,
        `${data.tagline} Submitted by a TechyTopHat community builder and verified for safe external access.`,
        data.category,
        data.pricing,
        pricingDetail,
        data.url,
        JSON.stringify(data.tags.length ? data.tags : ['community-pick']),
        JSON.stringify(['Community verified link', `Category: ${data.category}`, `Pricing: ${data.pricing}`]),
        'Freshly added by a TechyTopHat builder — bookmark it to keep track.',
        data.pricing === 'Open Source' ? 1 : 0,
        today,
        memberId
      );

      stmts.addBookmark.run(memberId, 'tool', id, new Date().toISOString());
      const row = stmts.getToolById.get(id);
      return mapToolRow(row, new Set([id]));
    }
  };
}

module.exports = { createDatabase };
