# TechyTopHat

**TechyTopHat** — Free AI Community, Curated AI Tools Directory (`/tools`), and Interactive Prompt/Workflow Resource Library (`/library`).

Built with **zero third-party runtime dependencies** on Node.js 24 (`node:http`, `node:sqlite`, `node:crypto`, `node:test`).

## Pages & Features

- **`/` — Community Landing & Free Access Gate**: Frosted ice-cyan light theme + obsidian-teal dark mode toggle, Ghana (`+233`) default country & dial-code picker (with global country switcher), dynamic coding background & role selector, returning-member email unlock, live SQLite tool & resource counters.
- **`/tools` — AI Tools Directory**: 120+ curated AI tools across 13 categories with instant `/` keyboard search, category counts, pricing filters (`Free`, `Open Source`, `Freemium`, `Paid`), Grid/Table views, saved stack bookmarks, deep-linked detail modals, and validated community tool submission.
- **`/library` — Resource Library**: 28+ Video Kits, Ready-to-Use Prompts, Copyable Workflows, and Starter Templates with an interactive `{{VARIABLE}}` prompt customizer, 1-click copy, downloadable `.md` playbook export, checkable workflow steps, and direct deep-links into `/tools`.

## Security Controls

- **Server-Side Session Gate**: Cryptographic 256-bit session tokens stored SHA-256 hashed in SQLite, issued via `HttpOnly; SameSite=Lax` cookies (`Secure` on HTTPS). Unauthenticated `/tools`, `/library`, and protected APIs are strictly blocked server-side.
- **CSRF & Origin Guard**: HMAC-SHA256 CSRF token verified with `crypto.timingSafeEqual` alongside `Origin` and `Sec-Fetch-Site` enforcement on every state-changing API route.
- **Strict CSP & Security Headers**: `script-src 'self'`, `style-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `COOP`/`CORP`, and `Cache-Control: no-store` on gated pages & APIs.
- **Zero DOM XSS & Zero SQLi**: Frontend constructs all DOM safely via `textContent`/`createElement` (zero `innerHTML`, inline scripts, or inline styles); backend uses parameterized SQLite queries, strict `http/https` URL allowlisting, path-traversal guards, 32 KB body size caps, and sliding-window rate limiting.

## Local Development & Tests

```bash
# Start local server (http://127.0.0.1:3456)
npm start

# Run full functional + security verification suite
npm test
```

## Hosting on Hostinger

### Option A: Hostinger Web Hosting (Node.js Web App in hPanel)
1. In **hPanel -> Websites -> Add Website -> Node.js Web App**, connect your GitHub account and select the **`techytophat`** repository (`main` branch).
2. Set **Node.js Version** to **22+** (24 recommended), **Start Command** to `npm start`, and leave Build Command empty (zero dependencies to install).
3. Add environment variable `TTH_SECRET` (any random 64-character hex string) under **Environment Variables**.
4. Deploy — Hostinger automatically injects `PORT` and serves HTTPS via reverse proxy (`X-Forwarded-Proto: https`).

### Option B: Hostinger VPS (Docker / Coolify)
```bash
git clone https://github.com/<your-username>/techytophat.git
cd techytophat
docker compose up -d --build
```
Point Nginx/Caddy or Hostinger's VPS reverse proxy / Coolify domain to port `3000` with HTTPS enabled.
