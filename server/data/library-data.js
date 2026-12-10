'use strict';

const LIBRARY_SEED = [
  {
    id: 'res-ai-agency-blueprint',
    title: 'Zero-Cost Multi-Agent Research & Content Agency',
    slug: 'zero-cost-multi-agent-research-content-agency',
    type: 'Workflow',
    topic: 'AI Agents',
    difficulty: 'Intermediate',
    summary: 'Spin up a 3-agent team (Researcher, Strategist, Writer) using n8n + Firecrawl + OpenRouter free models to turn any topic into publish-ready briefs.',
    timeSaved: '6 hrs / week',
    videoRef: 'Reel #024 — Free AI Agency Stack',
    promptTemplate: `You are the Lead Content Strategist inside TechyTopHat's automated research pipeline.

TARGET NICHE: {{NICHE}}
AUDIENCE LEVEL: {{AUDIENCE}}
PRIMARY GOAL: {{GOAL}}

Using the scraped source notes below, produce:
1. 3 contrarian insights backed by specific facts (no fluff).
2. A 60-second short-form video hook + 5-beat script.
3. A structured checklist readers can copy in under 5 minutes.

Rules:
- Keep sentences punchy (under 18 words where possible).
- Cite exact tool names and pricing tiers.
- End with one concrete action step.`,
    variables: [
      { key: 'NICHE', label: 'Your niche or industry', placeholder: 'e.g. Solo SaaS Founders' },
      { key: 'AUDIENCE', label: 'Audience experience level', placeholder: 'e.g. Technical builders & indie hackers' },
      { key: 'GOAL', label: 'Desired outcome', placeholder: 'e.g. Grow newsletter subscribers with practical tutorials' }
    ],
    steps: [
      'Self-host n8n on a $5 VPS via Coolify (or run locally with `npx n8n`).',
      'Add a Schedule or Webhook trigger that accepts a topic keyword and target URLs.',
      'Connect Firecrawl `/scrape` (or Crawl4AI locally) to pull clean Markdown from 3 reference pages.',
      'Wire an AI Agent node pointed at OpenRouter (or local Ollama `qwen2.5:14b`) with the system prompt above.',
      'Route the structured JSON output into Notion, Obsidian Markdown, or Slack for 1-click review.'
    ],
    linkedTools: ['n8n', 'firecrawl', 'openrouter', 'coolify'],
    tags: ['multi-agent', 'n8n', 'zero-cost', 'content'],
    featured: true,
    savesCount: 418,
    publishedAt: '2026-12-09'
  },
  {
    id: 'res-video-kit-local-ai',
    title: '100% Private Local AI Workstation Setup Kit',
    slug: 'private-local-ai-workstation-setup-kit',
    type: 'Video Kit',
    topic: 'Local AI',
    difficulty: 'Beginner',
    summary: 'Every command, model recommendation, and Docker Compose file from our "Run ChatGPT + Perplexity Offline" video — zero API keys, zero data leaving your laptop.',
    timeSaved: '3 hrs setup',
    videoRef: 'Video #023 — Private Offline AI Stack',
    promptTemplate: `# 1. Install Ollama and pull fast coding + general models
ollama pull qwen2.5-coder:7b
ollama pull llama3.2:latest

# 2. Launch Open WebUI connected to your local Ollama instance
docker run -d -p 3000:8080 \\
  --add-host=host.docker.internal:host-gateway \\
  -v open-webui:/app/backend/data \\
  --name open-webui \\
  --restart always \\
  ghcr.io/open-webui/open-webui:main

# 3. Point your IDE ({{IDE_NAME}}) to http://localhost:11434/v1
# Recommended temperature for {{TASK_TYPE}}: 0.2`,
    variables: [
      { key: 'IDE_NAME', label: 'Your code editor', placeholder: 'e.g. VS Code + Continue' },
      { key: 'TASK_TYPE', label: 'Primary local task', placeholder: 'e.g. code refactoring & private PDF Q&A' }
    ],
    steps: [
      'Install Ollama (macOS, Windows, or Linux) and verify GPU/Metal acceleration with `ollama ps`.',
      'Pull a quantized 7B–14B model sized to fit comfortably inside your VRAM/unified memory.',
      'Deploy Open WebUI with Docker and create your local admin account.',
      'Enable local RAG document uploads and optional SearXNG web search inside Settings -> Web Search.',
      'Connect Aider or Continue.dev to `http://localhost:11434` for private offline coding.'
    ],
    linkedTools: ['ollama', 'open-webui', 'lm-studio', 'perplexica', 'continue-dev'],
    tags: ['privacy', 'offline', 'docker', 'ollama'],
    featured: true,
    savesCount: 532,
    publishedAt: '2026-12-08'
  },
  {
    id: 'res-prompt-senior-architect',
    title: 'Senior Security & Architecture Reviewer Prompt',
    slug: 'senior-security-architecture-reviewer-prompt',
    type: 'Prompt',
    topic: 'Coding & Security',
    difficulty: 'Builder',
    summary: 'Drop this structured audit prompt into Claude Code or Cursor before merging any PR to catch auth bugs, XSS, CSRF, N+1 queries, and edge-case race conditions.',
    timeSaved: '2 hrs / PR',
    videoRef: 'Reel #022 — Never Ship Broken Auth',
    promptTemplate: `Act as a Principal Security & Systems Architect reviewing changes for {{PROJECT_NAME}} ({{TECH_STACK}}).

Analyze the code diff strictly along 5 axes:
1. AUTH & ACCESS CONTROL: Are all protected routes and APIs enforced server-side? Any IDOR or privilege escalation?
2. INJECTION & XSS: Any SQL string concatenation, unsafe innerHTML, command injection, or javascript: URLs?
3. CSRF & SESSION SAFETY: Are state-changing routes protected with CSRF tokens, Origin checks, and HttpOnly SameSite cookies?
4. RELIABILITY & EDGE CASES: Unbounded request bodies, missing timeouts, race conditions, or unhandled promise rejections?
5. SIMPLIFICATION: Any dead code or unnecessary complexity we can delete?

Output format:
- Severity table: [CRITICAL | HIGH | MEDIUM | LOW] | File & Line | Concrete Exploit / Failure Mode | Minimal Safe Fix.
- If zero issues exist in a category, explicitly mark it PASS with verification notes.
- Focus area for this review: {{FOCUS_AREA}}`,
    variables: [
      { key: 'PROJECT_NAME', label: 'Project name', placeholder: 'e.g. TechyTopHat Web App' },
      { key: 'TECH_STACK', label: 'Tech stack', placeholder: 'e.g. Node.js 24, SQLite, Vanilla JS' },
      { key: 'FOCUS_AREA', label: 'Specific area to focus on', placeholder: 'e.g. Session cookies & user input forms' }
    ],
    steps: [
      'Run `git diff main...HEAD` or select the changed files in your IDE.',
      'Fill in the 3 variables above and click Copy Prompt.',
      'Paste alongside your diff in Claude Code, Cursor, or Claude.',
      'Fix every CRITICAL and HIGH item, then add a regression test for each bug found.'
    ],
    linkedTools: ['claude-code', 'cursor', 'promptfoo', 'claude'],
    tags: ['security', 'code-review', 'appsec', 'prompt'],
    featured: true,
    savesCount: 489,
    publishedAt: '2026-12-07'
  },
  {
    id: 'res-workflow-lead-enrichment',
    title: 'Automated B2B Lead Enrichment & Personalized Intro Pipeline',
    slug: 'automated-b2b-lead-enrichment-pipeline',
    type: 'Workflow',
    topic: 'Sales & Growth',
    difficulty: 'Intermediate',
    summary: 'Replace manual prospect research with an n8n + Crawl4AI + LLM workflow that reads a prospect’s live homepage and drafts a 3-sentence non-spammy opener.',
    timeSaved: '8 hrs / week',
    videoRef: 'Reel #021 — Cold Outreach That Gets Replies',
    promptTemplate: `You are a sharp B2B GTM researcher writing for {{SENDER_BRAND}}.

PROSPECT COMPANY: {{COMPANY_NAME}}
OFFER WE PROVIDE: {{OFFER_SUMMARY}}

Using the scraped homepage and LinkedIn/about notes:
1. Extract 1 concrete, verifiable observation (a recent launch, hiring signal, or workflow bottleneck).
2. Draft a 65-word plain-text email with:
   - Subject line (3–5 lowercase words, zero clickbait)
   - Line 1: Specific observation proving you read their site
   - Line 2: Relevant outcome we delivered for a similar team
   - Line 3: Soft, zero-pressure question ("Worth a 2-minute loom?")
3. Never use clichés like "I hope this finds you well", "synergy", or "game-changing".`,
    variables: [
      { key: 'SENDER_BRAND', label: 'Your brand or agency', placeholder: 'e.g. TechyTopHat Studio' },
      { key: 'COMPANY_NAME', label: 'Target company', placeholder: 'e.g. Acme Logistics' },
      { key: 'OFFER_SUMMARY', label: 'Your core offer in 1 sentence', placeholder: 'e.g. Custom AI invoice & ops automations' }
    ],
    steps: [
      'Export a focused 50-account ICP list from Apollo.io (never spray thousands of generic contacts).',
      'Feed each company domain into Firecrawl or Crawl4AI inside an n8n loop with 2-second rate pacing.',
      'Pass the clean Markdown summary into the prompt above using Claude or Gemini.',
      'Write enriched rows into Twenty CRM or Google Sheets for human 30-second QA before sending via Resend.'
    ],
    linkedTools: ['n8n', 'apollo', 'firecrawl', 'crawl4ai', 'twenty-crm', 'clay'],
    tags: ['sales', 'outreach', 'b2b', 'enrichment'],
    featured: true,
    savesCount: 376,
    publishedAt: '2026-12-06'
  },
  {
    id: 'res-prompt-viral-hook-engine',
    title: 'Short-Form Video Script & Retention Hook Architect',
    slug: 'short-form-video-script-retention-hook-architect',
    type: 'Prompt',
    topic: 'Content & Video',
    difficulty: 'Beginner',
    summary: 'Turn any AI tool demo or technical discovery into a tight 45-second Reel/Short with visual pattern interrupts every 4 seconds.',
    timeSaved: '90 mins / video',
    videoRef: 'Reel #020 — How We Script TechyTopHat Reels',
    promptTemplate: `Write a 45-second vertical video script (Reels / YouTube Shorts) for {{CREATOR_NAME}}.

TOOL OR WORKFLOW FEATURED: {{TOOL_NAME}}
PAIN POINT IT SOLVES: {{PAIN_POINT}}
CALL TO ACTION: {{CTA_KEYWORD}}

Structure:
- [0:00-0:03] Visual + Spoken Hook: Bold outcome or "Stop paying for X" contrast (under 11 words).
- [0:03-0:10] Proof Flash: Show the finished output on screen immediately.
- [0:10-0:35] 3-Step Demo Walkthrough: Exact clicks/commands, one idea per sentence, include [B-ROLL / ZOOM] cues.
- [0:35-0:45] Payoff + CTA: Summarize time/money saved and direct viewers to "{{CTA_KEYWORD}}".

Give 3 hook variations scored by curiosity gap, clarity, and visual punch.`,
    variables: [
      { key: 'CREATOR_NAME', label: 'Channel / Brand name', placeholder: 'e.g. TechyTopHat' },
      { key: 'TOOL_NAME', label: 'Tool or workflow featured', placeholder: 'e.g. Crawl4AI + Ollama' },
      { key: 'PAIN_POINT', label: 'Pain point solved', placeholder: 'e.g. Paying $200/mo for web scraping APIs' },
      { key: 'CTA_KEYWORD', label: 'CTA destination', placeholder: 'e.g. Free link in the TechyTopHat Library' }
    ],
    steps: [
      'Screen-record the working result FIRST (5 seconds of the finished output).',
      'Generate 3 hooks with this prompt and read them aloud — pick the one you can deliver in one breath.',
      'Record your walkthrough and drop into Descript to strip filler words & add crisp captions.',
      'Package the prompt & tool links into a companion Library card before posting.'
    ],
    linkedTools: ['descript', 'opus-clip', 'kling', 'remotion', 'claude'],
    tags: ['reels', 'youtube', 'scripting', 'creator'],
    featured: true,
    savesCount: 445,
    publishedAt: '2026-12-05'
  },
  {
    id: 'res-template-mcp-starter',
    title: 'Production MCP Server Starter Template (TypeScript)',
    slug: 'production-mcp-server-starter-template',
    type: 'Template',
    topic: 'AI Agents',
    difficulty: 'Builder',
    summary: 'Clean, zero-bloat blueprint for building a custom Model Context Protocol server with input validation, structured tool responses, and safe error handling.',
    timeSaved: '4 hrs setup',
    videoRef: 'Video #019 — Build Your First MCP Server',
    promptTemplate: `Build a minimal, secure Model Context Protocol (MCP) server in TypeScript for {{DOMAIN_SERVICE}}.

Expose these 3 read-only tools first:
1. search_{{ENTITY}} (query: string, limit?: number <= 25)
2. get_{{ENTITY}}_by_id (id: string, validated format)
3. summarize_{{ENTITY}}_metrics (windowDays: 7 | 30 | 90)

Security & quality requirements:
- Validate every tool argument strictly with Zod before hitting any API or DB.
- Never return raw stack traces or API secrets in tool outputs.
- Enforce a 10-second AbortController timeout on outbound fetch calls.
- Include a README snippet showing how to register the server in Claude Code, Cursor, and Windsurf.`,
    variables: [
      { key: 'DOMAIN_SERVICE', label: 'Service or database to wrap', placeholder: 'e.g. Internal Postgres Analytics DB' },
      { key: 'ENTITY', label: 'Primary resource noun', placeholder: 'e.g. customer_orders' }
    ],
    steps: [
      'Initialize a TypeScript Node project and install `@modelcontextprotocol/sdk` + `zod`.',
      'Start with strictly read-only tools before exposing any write/mutation tools.',
      'Test every tool locally with the MCP Inspector before wiring into your IDE.',
      'Add rate limits and structured audit logging before sharing with teammates.'
    ],
    linkedTools: ['mcp-servers', 'claude-code', 'cursor', 'pydantic-ai'],
    tags: ['mcp', 'typescript', 'template', 'tools'],
    featured: true,
    savesCount: 394,
    publishedAt: '2026-12-04'
  },
  {
    id: 'res-video-kit-rag-pipeline',
    title: 'Hybrid RAG Pipeline Kit (Docling + Supabase pgvector)',
    slug: 'hybrid-rag-pipeline-kit-docling-pgvector',
    type: 'Video Kit',
    topic: 'Data & RAG',
    difficulty: 'Intermediate',
    summary: 'Stop getting hallucinated answers from messy PDFs. Combine IBM Docling table parsing with hybrid vector + keyword search in Supabase.',
    timeSaved: '5 hrs engineering',
    videoRef: 'Video #018 — Fix Broken RAG in 15 Minutes',
    promptTemplate: `Design a hybrid RAG ingestion & retrieval pipeline for {{DOC_TYPE}} documents.

Target accuracy requirements:
- Parse tables, headings, and multi-column PDFs via Docling into semantic Markdown chunks (500–800 tokens, 15% overlap).
- Preserve metadata: { source_file, page_number, section_heading, updated_at }.
- Retrieve top 20 candidates using Reciprocal Rank Fusion (RRF) combining pgvector cosine similarity + Postgres tsvector full-text search.
- Rerank to top 5 chunks before synthesis.
- Answering rule for {{USE_CASE}}: Every factual claim MUST include an inline [source_file p.X] citation; if unsupported, say "Not found in the provided documents."`,
    variables: [
      { key: 'DOC_TYPE', label: 'Document types', placeholder: 'e.g. Technical PDFs, SOPs & financial tables' },
      { key: 'USE_CASE', label: 'Assistant use case', placeholder: 'e.g. Internal support & compliance Q&A' }
    ],
    steps: [
      'Convert messy source PDFs into clean structured Markdown with Docling (locally, no cloud leak).',
      'Chunk by Markdown heading boundaries instead of blind character counts so tables stay intact.',
      'Store embeddings + `tsvector` column together inside Supabase Postgres with `pgvector`.',
      'Evaluate retrieval recall on 20 real user questions using Promptfoo or Langfuse before launch.'
    ],
    linkedTools: ['docling', 'supabase', 'qdrant', 'dify', 'langfuse'],
    tags: ['rag', 'pgvector', 'pdf', 'supabase'],
    featured: false,
    savesCount: 368,
    publishedAt: '2026-12-03'
  },
  {
    id: 'res-prompt-mvp-spec-generator',
    title: '1-Page SaaS MVP Spec & Schema Builder Prompt',
    slug: '1-page-saas-mvp-spec-schema-builder',
    type: 'Prompt',
    topic: 'Product & SaaS',
    difficulty: 'Beginner',
    summary: 'Turn a fuzzy app idea into a razor-sharp v1 scope, database schema, API routes, and cut-list before opening Bolt, Cursor, or Lovable.',
    timeSaved: '4 hrs planning',
    videoRef: 'Reel #017 — Prompt Better, Ship 5x Faster',
    promptTemplate: `Act as a pragmatic Founding Engineer scoping a v1 MVP that ships in 48 hours.

APP IDEA: {{APP_IDEA}}
TARGET USER: {{TARGET_USER}}
MUST-HAVE CORE LOOP: {{CORE_LOOP}}

Deliver a concise 1-page build spec:
1. ONE-SENTENCE VALUE PROP & SUCCESS METRIC.
2. IN-SCOPE (max 5 features) vs EXPLICITLY CUT FOR V2 (prevent scope creep).
3. MINIMAL DATA MODEL (tables, columns, relationships, indexes).
4. EXACT ROUTES / API ENDPOINTS (method, path, auth requirement, payload).
5. FIRST 3 USER FLOWS TO TEST END-TO-END.

Keep it concrete enough to hand straight to an AI coding agent without ambiguity.`,
    variables: [
      { key: 'APP_IDEA', label: 'Your app idea', placeholder: 'e.g. AI directory & prompt library for creators' },
      { key: 'TARGET_USER', label: 'Primary user persona', placeholder: 'e.g. Indie developers & AI marketers' },
      { key: 'CORE_LOOP', label: 'Core user action', placeholder: 'e.g. Search tools, customize prompts, bookmark stack' }
    ],
    steps: [
      'Fill out the 3 fields above — keep the core loop ruthlessly narrow.',
      'Run the prompt in Claude or Gemini and save the output as `SPEC.md` in your repo root.',
      'Reference `SPEC.md` in Cursor / Claude Code so the agent stays aligned across sessions.'
    ],
    linkedTools: ['claude', 'cursor', 'bolt-new', 'lovable', 'v0'],
    tags: ['mvp', 'spec', 'saas', 'planning'],
    featured: false,
    savesCount: 412,
    publishedAt: '2026-12-02'
  },
  {
    id: 'res-workflow-meeting-to-tasks',
    title: 'Zero-Bot Meeting Notes -> Linear / Notion Action Sync',
    slug: 'zero-bot-meeting-notes-action-sync',
    type: 'Workflow',
    topic: 'Productivity',
    difficulty: 'Beginner',
    summary: 'Capture clean calls with Granola, extract owners & deadlines with structured JSON, and auto-draft Linear tickets and follow-up emails.',
    timeSaved: '3 hrs / week',
    videoRef: 'Reel #016 — Never Write Follow-Up Emails Again',
    promptTemplate: `Extract structured outcomes from this {{MEETING_TYPE}} transcript for team {{TEAM_NAME}}.

Return strictly:
1. 3-Bullet Executive Summary (decisions made, not small talk).
2. Action Items Table: [Owner] | [Concrete Task] | [Due Date / Default: EOW] | [Priority P0-P2].
3. Open Risks or Blockers (explicitly flag missing owners).
4. Ready-to-Send 5-Line Follow-Up Email summarizing next steps.

Rule: Never invent commitments that were not explicitly agreed to in the notes.`,
    variables: [
      { key: 'MEETING_TYPE', label: 'Meeting type', placeholder: 'e.g. Client Kickoff / Weekly Product Sync' },
      { key: 'TEAM_NAME', label: 'Team or client name', placeholder: 'e.g. TechyTopHat Growth Team' }
    ],
    steps: [
      'Record your call quietly using Granola (no intrusive bot joins the call).',
      'Apply this custom template inside Granola or send the export to an n8n webhook.',
      'Auto-create draft Linear issues for each P0/P1 action item and review in 60 seconds.'
    ],
    linkedTools: ['granola', 'linear', 'notion-ai', 'n8n'],
    tags: ['meetings', 'productivity', 'linear', 'automation'],
    featured: false,
    savesCount: 319,
    publishedAt: '2026-11-30'
  },
  {
    id: 'res-template-redteam-checklist',
    title: 'LLM App Security & Prompt-Injection Hardening Kit',
    slug: 'llm-app-security-prompt-injection-hardening-kit',
    type: 'Template',
    topic: 'Coding & Security',
    difficulty: 'Builder',
    summary: 'Copyable Promptfoo YAML red-team config + server-side guardrail architecture to stop prompt injection, PII leaks, and unsafe tool execution.',
    timeSaved: '1 day audit',
    videoRef: 'Video #015 — Securing AI Apps Before Launch',
    promptTemplate: `# promptfooconfig.yaml — TechyTopHat Security Gate for {{APP_NAME}}
description: "Automated prompt-injection & PII red-team suite"
targets:
  - id: "{{ENDPOINT_URL}}"
redteam:
  purpose: "{{APP_PURPOSE}}"
  plugins:
    - prompt-extraction
    - pii:direct
    - pii:session
    - hijack
    - indirect-prompt-injection
    - rbac
  strategies:
    - jailbreak
    - prompt-injection
    - base64
# Run in CI before deploy: npx promptfoo redteam run`,
    variables: [
      { key: 'APP_NAME', label: 'Application name', placeholder: 'e.g. TechyTopHat Assistant' },
      { key: 'ENDPOINT_URL', label: 'Staging API endpoint', placeholder: 'e.g. https://staging.example.com/api/chat' },
      { key: 'APP_PURPOSE', label: 'Intended assistant scope', placeholder: 'e.g. Answer questions strictly from public docs' }
    ],
    steps: [
      'Scrub inbound customer PII with Microsoft Presidio before forwarding text to external LLMs.',
      'Run untrusted LLM-generated code exclusively inside E2B Firecracker microVMs.',
      'Add Promptfoo red-team checks into GitHub Actions so regressions block PR merges.',
      'Monitor live traces and anomaly spikes inside Langfuse.'
    ],
    linkedTools: ['promptfoo', 'garak', 'presidio', 'lakera-guard', 'e2b', 'langfuse'],
    tags: ['security', 'red-team', 'guardrails', 'ci-cd'],
    featured: true,
    savesCount: 451,
    publishedAt: '2026-11-29'
  },
  {
    id: 'res-video-kit-voice-agent',
    title: 'Sub-500ms AI Voice Receptionist Stack',
    slug: 'sub-500ms-ai-voice-receptionist-stack',
    type: 'Video Kit',
    topic: 'Voice & Audio',
    difficulty: 'Intermediate',
    summary: 'Complete blueprint from our real-time voice agent demo combining LiveKit WebRTC, Deepgram Nova STT, Groq Llama inference, and ElevenLabs/Kokoro TTS.',
    timeSaved: '10 hrs R&D',
    videoRef: 'Video #014 — Build a Fast AI Voice Agent',
    promptTemplate: `You are the friendly, concise voice receptionist for {{BUSINESS_NAME}}.

CALLER GOAL: {{PRIMARY_USE_CASE}}

Voice conversation rules (CRITICAL):
- Speak in short, natural spoken sentences (max 1–2 sentences per turn).
- NEVER output markdown, bullet lists, asterisks, or emojis (they break TTS).
- Spell out confirmations clearly ("Tuesday at 2 PM, right?").
- If interrupted, stop immediately and acknowledge the caller's latest point.
- Escalate politely to a human if the request involves billing disputes or sensitive personal data.`,
    variables: [
      { key: 'BUSINESS_NAME', label: 'Business name', placeholder: 'e.g. TechyTopHat Dental Studio' },
      { key: 'PRIMARY_USE_CASE', label: 'Primary caller workflow', placeholder: 'e.g. Book consultations & answer hours/pricing' }
    ],
    steps: [
      'Scaffold a LiveKit Agents worker using Python or Node.js.',
      'Connect Deepgram streaming STT ($200 free credits) for sub-300ms turn detection.',
      'Use GroqCloud Llama for near-instant response generation with the voice-optimized prompt above.',
      'Stream audio back via ElevenLabs Flash or local Kokoro-82M for zero-cost testing.'
    ],
    linkedTools: ['livekit-agents', 'deepgram', 'groq', 'elevenlabs', 'kokoro-tts'],
    tags: ['voice-agent', 'realtime', 'webrtc', 'tts'],
    featured: false,
    savesCount: 387,
    publishedAt: '2026-11-27'
  },
  {
    id: 'res-prompt-competitor-teardown',
    title: '10-Minute Competitor Positioning & Pricing Teardown',
    slug: '10-minute-competitor-positioning-teardown',
    type: 'Prompt',
    topic: 'Sales & Growth',
    difficulty: 'Beginner',
    summary: 'Feed 3 competitor URLs through Jina Reader + Perplexity to expose feature gaps, pricing traps, and your sharpest positioning wedge.',
    timeSaved: '5 hrs research',
    videoRef: 'Reel #013 — Reverse-Engineer Any Market',
    promptTemplate: `Perform a sharp competitive teardown for {{MY_PRODUCT}} competing against {{COMPETITORS}}.

Synthesize from the provided landing pages, pricing tables, and user reviews:
1. COMPARISON MATRIX: Core promise | Target persona | Entry price | Hidden paywalls | Top 2 user complaints.
2. MESSAGING CLICHÉS: Words every competitor repeats that we should ban.
3. UNSERVED WEDGE: 3 specific buyer pain points nobody is solving cleanly today.
4. OUR LANDING PAGE HERO: 3 headline + subheadline pairs positioning {{MY_PRODUCT}} as the obvious modern choice.`,
    variables: [
      { key: 'MY_PRODUCT', label: 'Your product name', placeholder: 'e.g. TechyTopHat' },
      { key: 'COMPETITORS', label: '2–3 competitors', placeholder: 'e.g. Competitor A, Competitor B' }
    ],
    steps: [
      'Prepend `https://r.jina.ai/` to each competitor’s homepage and pricing page to grab clean Markdown.',
      'Run a quick Perplexity search for "[Competitor] Reddit complaints OR switching from".',
      'Paste the notes + this prompt into Claude or NotebookLM to generate your positioning playbook.'
    ],
    linkedTools: ['jina-reader', 'perplexity', 'notebooklm', 'gamma'],
    tags: ['strategy', 'positioning', 'marketing', 'research'],
    featured: false,
    savesCount: 334,
    publishedAt: '2026-11-25'
  },
  {
    id: 'res-workflow-youtube-to-newsletter',
    title: 'YouTube Video -> Deep Newsletter + X/LinkedIn Thread Engine',
    slug: 'youtube-video-to-newsletter-thread-engine',
    type: 'Workflow',
    topic: 'Content & Video',
    difficulty: 'Beginner',
    summary: 'Turn every video transcript into a crisp weekly TechyTopHat newsletter issue, 5 visual takeaways, and social distribution posts automatically.',
    timeSaved: '4 hrs / week',
    videoRef: 'Reel #012 — 1 Video -> 7 Content Assets',
    promptTemplate: `Transform this video transcript into a high-signal newsletter issue for {{NEWSLETTER_NAME}}.

VIDEO TOPIC: {{VIDEO_TOPIC}}
READER TAKEAWAY: {{KEY_TAKEAWAY}}

Format:
- Subject line (3 options, < 48 chars, concrete curiosity)
- Opening hook (2 short paragraphs, story or surprising stat)
- "The 3-Step Playbook" (numbered, scannable, copy-ready)
- "Tools Mentioned" (bulleted with 1-line why-it-matters)
- Closing P.S. inviting replies to boost deliverability.

Voice: Smart builder talking to a peer — zero hype, zero corporate buzzwords.`,
    variables: [
      { key: 'NEWSLETTER_NAME', label: 'Newsletter name', placeholder: 'e.g. TechyTopHat Weekly' },
      { key: 'VIDEO_TOPIC', label: 'Video title / topic', placeholder: 'e.g. Top 5 Free Open-Source AI Tools This Week' },
      { key: 'KEY_TAKEAWAY', label: 'Main takeaway', placeholder: 'e.g. Replace $150/mo in SaaS with self-hosted tools' }
    ],
    steps: [
      'Transcribe your video locally with whisper.cpp or pull captions directly inside n8n.',
      'Run this editorial prompt with your brand voice examples.',
      'Push the formatted draft directly into beehiiv or Resend for final 5-minute polish.'
    ],
    linkedTools: ['whisper-cpp', 'n8n', 'beehiiv', 'resend', 'claude'],
    tags: ['newsletter', 'repurposing', 'content', 'creator'],
    featured: false,
    savesCount: 362,
    publishedAt: '2026-11-22'
  },
  {
    id: 'res-template-cursor-rules',
    title: 'Battle-Tested AI Coding Rules & Context Blueprint',
    slug: 'battle-tested-ai-coding-rules-blueprint',
    type: 'Template',
    topic: 'Coding & Security',
    difficulty: 'Beginner',
    summary: 'Drop-in `AGENTS.md` / `.cursorrules` template that stops AI coding tools from hallucinating libraries, skipping tests, or breaking your design system.',
    timeSaved: '3 hrs / project',
    videoRef: 'Reel #011 — Stop AI From Breaking Your Code',
    promptTemplate: `# Engineering Rules for {{REPO_NAME}}

## Stack & Conventions
- Stack: {{STACK}}
- Prefer small, cohesive modules over monolithic files.
- Never install a new dependency when built-in platform APIs solve the problem cleanly.

## Security Non-Negotiables
- Parameterize all SQL queries; never concatenate user input.
- Never use innerHTML with untrusted values; construct DOM safely via textContent.
- Validate all external URLs strictly against http/https protocols.
- Enforce auth checks server-side on every protected page and API route.

## Verification Loop
- Before declaring any task done, run: \`{{TEST_COMMAND}}\`
- Add or update tests for every bug fix and new endpoint.`,
    variables: [
      { key: 'REPO_NAME', label: 'Repository name', placeholder: 'e.g. techytophat-web' },
      { key: 'STACK', label: 'Framework & runtime', placeholder: 'e.g. Node.js 24, SQLite, Vanilla HTML/CSS/JS' },
      { key: 'TEST_COMMAND', label: 'Test command', placeholder: 'e.g. npm test' }
    ],
    steps: [
      'Customize the 3 variables above and save the file as `AGENTS.md` in your repo root.',
      'Keep the rules short (under 80 lines) so they fit cleanly in every agent context window.',
      'Whenever an agent makes a repeatable mistake, add one crisp rule + test so it never happens twice.'
    ],
    linkedTools: ['cursor', 'claude-code', 'windsurf', 'aider'],
    tags: ['agents-md', 'cursorrules', 'best-practices', 'coding'],
    featured: false,
    savesCount: 519,
    publishedAt: '2026-11-20'
  },
  {
    id: 'res-video-kit-brand-design',
    title: 'Zero-Designer Brand Identity & Landing Page Kit',
    slug: 'zero-designer-brand-identity-landing-page-kit',
    type: 'Video Kit',
    topic: 'Design & UI',
    difficulty: 'Beginner',
    summary: 'How to go from blank canvas to cohesive SVG logo, typography scale, wireframe, and live landing page in 60 minutes using Recraft + Relume + v0.',
    timeSaved: '12 hrs design',
    videoRef: 'Video #010 — Ship Stunning UI Without a Designer',
    promptTemplate: `Generate a cohesive design system brief for {{BRAND_NAME}}.

BRAND VIBE: {{BRAND_VIBE}}
PRIMARY ACCENT COLOR: {{ACCENT_COLOR}}

Output exact CSS custom properties for:
1. Typography pairing (1 geometric display font + 1 crisp sans body + 1 monospace for badges/code).
2. Light surface tokens (canvas, elevated card, hairline border, primary ink, muted slate) + Dark mode pair.
3. Spacing scale, border radii (cards, inputs, full pills), and subtle ambient background glow.
4. Component tokens for buttons, badges, search bar, and directory cards.`,
    variables: [
      { key: 'BRAND_NAME', label: 'Brand name', placeholder: 'e.g. TechyTopHat' },
      { key: 'BRAND_VIBE', label: 'Visual aesthetic', placeholder: 'e.g. Frosted ice-cyan modern tech community' },
      { key: 'ACCENT_COLOR', label: 'Primary accent color', placeholder: 'e.g. #66d4e8 sky cyan' }
    ],
    steps: [
      'Generate your clean SVG logo mark and matching icon family in Recraft V3.',
      'Map out sections and copy hierarchy in Relume or Excalidraw.',
      'Generate the CSS token system with this prompt so every page shares one disciplined visual language.',
      'Build responsive components in v0 or Cursor and verify contrast on both mobile & desktop.'
    ],
    linkedTools: ['recraft', 'relume', 'v0', 'figma-ai', 'excalidraw'],
    tags: ['design-system', 'ui', 'branding', 'svg'],
    featured: false,
    savesCount: 348,
    publishedAt: '2026-11-18'
  },
  {
    id: 'res-workflow-csv-instant-bi',
    title: 'Private Local CSV & Parquet Analyst (DuckDB + marimo)',
    slug: 'private-local-csv-parquet-analyst',
    type: 'Workflow',
    topic: 'Data & RAG',
    difficulty: 'Intermediate',
    summary: 'Analyze 500MB exports offline without uploading sensitive spreadsheets to the cloud, using DuckDB SQL and reactive marimo dashboards.',
    timeSaved: '3 hrs / report',
    videoRef: 'Reel #009 — Instant Offline Data Analytics',
    promptTemplate: `Write a clean DuckDB SQL query and Python visualization script for dataset {{DATASET_NAME}}.

BUSINESS QUESTION: {{QUESTION}}
KEY COLUMNS: {{COLUMNS}}

Requirements:
- Query the CSV/Parquet file directly using DuckDB without loading the entire file into pandas first.
- Handle NULLs, currency symbols, and date parsing defensively.
- Return: (1) top-line KPI summary, (2) time-series trend, and (3) top 10 anomaly rows.`,
    variables: [
      { key: 'DATASET_NAME', label: 'Dataset filename', placeholder: 'e.g. sales_2026.parquet' },
      { key: 'QUESTION', label: 'Question to answer', placeholder: 'e.g. Which acquisition channels have the highest 90-day retention?' },
      { key: 'COLUMNS', label: 'Known columns', placeholder: 'e.g. user_id, signup_date, channel, mrr, active_day_90' }
    ],
    steps: [
      'Install DuckDB and marimo (`pip install duckdb marimo`).',
      'Launch `marimo edit analysis.py` and point DuckDB at your local `.csv` or `.parquet` file.',
      'Use this prompt with a local Ollama model (or Claude with schema-only context — never paste PII rows).',
      'Export the interactive marimo dashboard as a standalone HTML report for stakeholders.'
    ],
    linkedTools: ['duckdb', 'notebook-marimo', 'julius', 'ollama'],
    tags: ['analytics', 'duckdb', 'sql', 'privacy'],
    featured: false,
    savesCount: 289,
    publishedAt: '2026-11-15'
  },
  {
    id: 'res-prompt-study-accelerator',
    title: 'Feynman Technical Concept Mastery Prompt',
    slug: 'feynman-technical-concept-mastery-prompt',
    type: 'Prompt',
    topic: 'Productivity',
    difficulty: 'Beginner',
    summary: 'Master any dense AI paper, protocol, or engineering system in 15 minutes using progressive analogies, architecture diagrams, and self-test quizzes.',
    timeSaved: '2 hrs / topic',
    videoRef: 'Reel #008 — Learn Any AI Stack 5x Faster',
    promptTemplate: `Teach me {{TOPIC}} using the progressive Feynman method. My current background: {{BACKGROUND}}.

Walk through 4 tight layers:
1. INTUITION FIRST: 1 crisp real-world analogy (no jargon).
2. MECHANICS: How it actually works under the hood in 5 numbered steps + a clean ASCII/Mermaid flow.
3. FAILURE MODES: The 3 biggest misconceptions or ways builders misuse {{TOPIC}} in production.
4. ACTIVE RECALL: Ask me 3 practical scenario questions one at a time and grade my answers honestly.`,
    variables: [
      { key: 'TOPIC', label: 'Concept or paper to master', placeholder: 'e.g. Hybrid RAG with Reciprocal Rank Fusion' },
      { key: 'BACKGROUND', label: 'Your current background', placeholder: 'e.g. JavaScript developer new to AI search' }
    ],
    steps: [
      'Drop source papers or YouTube links into NotebookLM, or paste this prompt into Claude/Gemini.',
      'Actually answer the 3 active-recall questions without peeking — that locks in retention.',
      'Save your distilled notes as a 1-page Markdown note in Obsidian.'
    ],
    linkedTools: ['notebooklm', 'obsidian', 'perplexity', 'claude'],
    tags: ['learning', 'feynman', 'study', 'prompt'],
    featured: false,
    savesCount: 374,
    publishedAt: '2026-11-12'
  },
  {
    id: 'res-template-daily-ai-radar',
    title: 'Automated Daily AI Tools & GitHub Trending Radar',
    slug: 'automated-daily-ai-tools-github-radar',
    type: 'Template',
    topic: 'AI Agents',
    difficulty: 'Intermediate',
    summary: 'Never miss a viral open-source repo — scrape GitHub Trending + Hacker News daily, score builder utility with an LLM, and push the top 3 to Slack or Discord.',
    timeSaved: '5 hrs / week',
    videoRef: 'Reel #007 — How We Find Fresh Drops Every Day',
    promptTemplate: `Evaluate this newly trending AI repository/tool for the {{COMMUNITY_NAME}} directory.

TOOL / REPO NAME: {{REPO_NAME}}
RAW README / DESCRIPTION: {{DESCRIPTION}}

Score 1–5 on:
- Practical utility today (vs pure hype)
- Setup friction (5 = runs in <5 mins)
- Pricing / Open-source generosity

Output a clean directory entry:
- One-sentence tagline (under 110 chars)
- Best category & 3 tags
- 1 honest "Builder Verdict" sentence explaining who should use it and who can skip it.`,
    variables: [
      { key: 'COMMUNITY_NAME', label: 'Community name', placeholder: 'e.g. TechyTopHat' },
      { key: 'REPO_NAME', label: 'Repo or tool name', placeholder: 'e.g. browser-use' },
      { key: 'DESCRIPTION', label: 'Short description or README excerpt', placeholder: 'Paste README intro here...' }
    ],
    steps: [
      'Schedule an n8n daily cron at 08:00 to fetch GitHub Trending & top AI RSS feeds.',
      'Deduplicate against your Supabase or SQLite database so you only review fresh drops.',
      'Score each new repo with this prompt and deliver the top 3 into your Slack/Telegram morning brief.'
    ],
    linkedTools: ['n8n', 'firecrawl', 'huggingface', 'supabase', 'openrouter'],
    tags: ['curation', 'github', 'automation', 'radar'],
    featured: false,
    savesCount: 342,
    publishedAt: '2026-11-10'
  },

  // Fresh Web-Scanned Additions — n8n-MCP, Agent Memory, Local Video/Audio, Terminal Agents & RAG Evals
  {
    id: 'res-workflow-n8n-mcp-autopilot',
    title: 'Build & Self-Debug n8n Workflows from Your IDE with n8n-MCP',
    slug: 'build-self-debug-n8n-workflows-with-n8n-mcp',
    type: 'Workflow',
    topic: 'AI Agents',
    difficulty: 'Intermediate',
    summary: 'Connect Cursor, Claude Code, or OpenCode directly to your live n8n instance using n8n-MCP so AI can scaffold, validate, and autofix workflow JSON in seconds.',
    timeSaved: '5 hrs / week',
    videoRef: 'Video #025 — AI That Builds Its Own n8n Workflows',
    promptTemplate: `Using the connected n8n-MCP server, design and validate a production n8n workflow for {{WORKFLOW_GOAL}}.

TRIGGER SOURCE: {{TRIGGER_TYPE}}
DESTINATION APPS: {{TARGET_APPS}}

Build requirements:
1. Inspect exact node schemas via n8n-MCP before generating workflow JSON (never guess parameter names).
2. Add an Error Trigger branch that sends failed execution details + payload snippet to our alert channel.
3. Enforce idempotency and rate pacing (Wait node) inside loops.
4. Run validation and autofix before returning the final import-ready workflow summary.`,
    variables: [
      { key: 'WORKFLOW_GOAL', label: 'Automation goal', placeholder: 'e.g. Auto-triage support emails & log tickets' },
      { key: 'TRIGGER_TYPE', label: 'Trigger type', placeholder: 'e.g. Webhook / Gmail / Schedule' },
      { key: 'TARGET_APPS', label: 'Target apps', placeholder: 'e.g. Supabase, Slack, Linear' }
    ],
    steps: [
      'Start from a proven blueprint inside Awesome n8n Templates (`enescingoz/awesome-n8n-templates`) when available.',
      'Register `czlonkowski/n8n-mcp` in your Cursor, Claude Desktop, or OpenCode MCP config with your n8n API URL & key.',
      'Paste the customized prompt above so your IDE agent queries real node schemas instead of hallucinating JSON.',
      'Test with pinned mock webhook data, verify the Error Trigger branch, and activate.'
    ],
    linkedTools: ['n8n', 'n8n-mcp', 'awesome-n8n-templates', 'cursor', 'opencode'],
    tags: ['n8n-mcp', 'automation', 'self-debugging', 'mcp'],
    featured: true,
    savesCount: 472,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-prompt-n8n-triage-json',
    title: 'Strict JSON Webhook Triage & Auto-Routing Prompt for n8n',
    slug: 'strict-json-webhook-triage-routing-prompt-n8n',
    type: 'Prompt',
    topic: 'AI Agents',
    difficulty: 'Intermediate',
    summary: 'Drop-in production System Prompt for n8n AI Agent nodes that guarantees clean, schema-locked JSON routing with confidence thresholds and zero markdown wrapper breaks.',
    timeSaved: '4 hrs / week',
    videoRef: 'Reel #026 — Stop Brittle JSON in n8n Agents',
    promptTemplate: `You are an autonomous Triage & Routing Agent inside {{TEAM_NAME}}'s n8n pipeline.

CONSTRAINTS:
- Output STRICTLY valid raw JSON matching the schema below — NO markdown fences, NO commentary.
- Never fabricate missing fields. If confidence < 0.85, set "needs_human_review": true.

CONTEXT:
- Product / Repo: {{PRODUCT_NAME}}
- Routing Channels: {{ROUTING_TEAMS}}

REQUIRED JSON SCHEMA:
{
  "category": "bug" | "feature" | "billing" | "support" | "spam",
  "priority": "critical" | "high" | "medium" | "low",
  "confidence": 0.0,
  "assigned_team": "string",
  "needs_human_review": boolean,
  "summary": "1 concise sentence",
  "draft_reply": "Polite, actionable reply under 80 words"
}`,
    variables: [
      { key: 'TEAM_NAME', label: 'Team or brand name', placeholder: 'e.g. TechyTopHat' },
      { key: 'PRODUCT_NAME', label: 'Product or repository', placeholder: 'e.g. TechyTopHat Platform' },
      { key: 'ROUTING_TEAMS', label: 'Available routing teams', placeholder: 'e.g. engineering, growth, billing, community' }
    ],
    steps: [
      'Attach a Structured Output Parser node directly below your n8n AI Agent node.',
      'Paste this system prompt and map incoming webhook fields (`{{$json.title}}`, `{{$json.body}}`) into the User Prompt.',
      'Add a Switch node branching on `priority` and `needs_human_review` so low-confidence items pause for a quick Slack approval.'
    ],
    linkedTools: ['n8n', 'n8n-mcp', 'pydantic-ai', 'linear'],
    tags: ['json-schema', 'n8n', 'triage', 'prompt'],
    featured: true,
    savesCount: 416,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-video-kit-agent-memory',
    title: 'AI Agent Memory Architecture Kit (Mem0 vs Zep Graphiti vs Letta vs Cognee)',
    slug: 'ai-agent-memory-architecture-kit',
    type: 'Video Kit',
    topic: 'AI Agents',
    difficulty: 'Builder',
    summary: 'Decision matrix and starter integration prompt to pick the right open-source long-term memory layer for personalization, temporal facts, OS-style agents, or company knowledge graphs.',
    timeSaved: '6 hrs research',
    videoRef: 'Video #027 — Give Any AI Agent Real Long-Term Memory',
    promptTemplate: `Design a production long-term memory architecture for {{AGENT_NAME}} using {{MEMORY_ENGINE}}.

USE CASE: {{USE_CASE}}
RETENTION & PRIVACY RULES: {{PRIVACY_RULE}}

Specify:
1. Memory ingestion trigger (what facts to extract vs ignore so memory stays clean).
2. Retrieval query strategy (top-K semantic + temporal/graph filtering under 200ms).
3. Conflict resolution policy when a user updates an older preference or fact.
4. Safe deletion API ("forget me") for user privacy compliance.
5. Minimal Python/TypeScript integration snippet with unit tests.`,
    variables: [
      { key: 'AGENT_NAME', label: 'Assistant or agent name', placeholder: 'e.g. TechyTopHat Builder Coach' },
      { key: 'MEMORY_ENGINE', label: 'Chosen memory engine', placeholder: 'e.g. Mem0 / Zep Graphiti / Letta / Cognee' },
      { key: 'USE_CASE', label: 'Core memory use case', placeholder: 'e.g. Remember user stack, goals & past workflows' },
      { key: 'PRIVACY_RULE', label: 'Privacy constraint', placeholder: 'e.g. Never store secrets, tokens, or payment info' }
    ],
    steps: [
      'Pick Mem0 for lightweight user-preference personalization with 2-line SDK setup.',
      'Pick Zep / Graphiti when timeline accuracy and evolving facts matter (<200ms p95 retrieval).',
      'Pick Letta (MemGPT) for long-running autonomous agents that edit their own memory blocks.',
      'Pick Cognee when unifying codebases, docs, and databases into an MCP-accessible company brain.'
    ],
    linkedTools: ['mem0', 'zep-graphiti', 'letta', 'cognee', 'mcp-servers'],
    tags: ['memory', 'knowledge-graph', 'agents', 'architecture'],
    featured: true,
    savesCount: 465,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-workflow-local-media-pipeline',
    title: '100% Local Creator Pipeline (MarkItDown + WhisperX + Wan2.1 / LTX-Video)',
    slug: 'local-creator-pipeline-markitdown-whisperx-wan21',
    type: 'Workflow',
    topic: 'Content & Video',
    difficulty: 'Intermediate',
    summary: 'Ingest research docs with MarkItDown, generate millisecond-accurate captions with WhisperX, and render zero-subscription B-roll clips locally using Wan2.1 or LTX-Video.',
    timeSaved: '7 hrs / week',
    videoRef: 'Video #028 — Zero-Subscription Local AI Video Studio',
    promptTemplate: `Generate a 5-shot B-roll storyboard for local Wan2.1 / LTX-Video rendering based on this topic: {{VIDEO_TOPIC}}.

VISUAL STYLE: {{VISUAL_STYLE}}
ASPECT RATIO: {{ASPECT_RATIO}}

For each shot (5 seconds each), output:
- Visual prompt (concrete camera motion, lighting, subject physics — no abstract buzzwords)
- Suggested keyframe composition & motion speed
- Exact narration line synced to WhisperX word-level timestamps`,
    variables: [
      { key: 'VIDEO_TOPIC', label: 'Video topic', placeholder: 'e.g. Running Open-Source AI Locally on One Laptop' },
      { key: 'VISUAL_STYLE', label: 'Visual aesthetic', placeholder: 'e.g. Crisp minimalist tech studio, frosted cyan rim light' },
      { key: 'ASPECT_RATIO', label: 'Aspect ratio', placeholder: 'e.g. 9:16 vertical Reel / 16:9 YouTube' }
    ],
    steps: [
      'Convert messy research PDFs, PPTX decks, and web notes into clean Markdown via Microsoft MarkItDown.',
      'Transcribe your voiceover locally with WhisperX (`whisperx audio.wav --align_model`) for word-level SRT captions & speaker tags.',
      'Run Wan2.1 (1.3B on 8GB+ GPU) or LTX-Video inside ComfyUI to generate custom local B-roll scenes.',
      'Assemble final edits in Descript or Remotion with zero monthly stock-footage or captioning bills.'
    ],
    linkedTools: ['markitdown', 'whisperx', 'wan-2-1', 'ltx-video', 'comfyui'],
    tags: ['local-video', 'captions', 'whisperx', 'wan2.1'],
    featured: true,
    savesCount: 438,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-video-kit-offline-coder',
    title: 'Zero-Cost Open-Source Terminal Coding Stack (OpenCode + Serena + Ollama)',
    slug: 'zero-cost-terminal-coding-stack-opencode-serena-ollama',
    type: 'Video Kit',
    topic: 'Local AI',
    difficulty: 'Intermediate',
    summary: 'Combine OpenCode or Goose with Serena’s semantic code graph and local Ollama models so small local LLMs refactor large codebases accurately without token overflow.',
    timeSaved: '4 hrs / week',
    videoRef: 'Video #029 — Free Local Coding Agent That Beats Context Limits',
    promptTemplate: `# Local Coding Stack Configuration for {{PROJECT_NAME}}
# 1. Start Ollama with a strong local coding model
ollama pull {{LOCAL_MODEL}}

# 2. Register Serena MCP so the agent queries symbols instead of whole files
#    Repo: https://github.com/oraios/serena
#    Workspace root: {{REPO_PATH}}

# 3. Launch OpenCode / Goose / Aider pointed at http://localhost:11434/v1
# Task rule: Always inspect symbol definitions via Serena first, propose a 3-bullet plan, then run tests.`,
    variables: [
      { key: 'PROJECT_NAME', label: 'Project name', placeholder: 'e.g. TechyTopHat' },
      { key: 'LOCAL_MODEL', label: 'Ollama model tag', placeholder: 'e.g. qwen2.5-coder:14b' },
      { key: 'REPO_PATH', label: 'Local repo path', placeholder: 'e.g. ./techytophat' }
    ],
    steps: [
      'Pull `qwen2.5-coder:7b` or `14b` via Ollama (or serve with SGLang / vLLM on a shared team GPU).',
      'Install OpenCode (`opencode`) or Block’s Goose (`goose`) as your MIT/Apache-2.0 terminal coding agent.',
      'Attach Serena MCP (`oraios/serena`) so the agent reads only exact functions and references instead of stuffing whole directories into context.',
      'Keep git commits atomic and run your automated test suite after every refactor.'
    ],
    linkedTools: ['opencode', 'goose', 'serena', 'ollama', 'aider', 'kilo-code'],
    tags: ['local-coding', 'opencode', 'serena', 'mcp'],
    featured: false,
    savesCount: 404,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-workflow-rag-observability',
    title: 'Production RAG & Agent Observability Stack (Arize Phoenix + DeepEval + Langfuse)',
    slug: 'production-rag-agent-observability-stack',
    type: 'Workflow',
    topic: 'Coding & Security',
    difficulty: 'Builder',
    summary: 'Stop flying blind in production: capture OpenTelemetry agent traces in Arize Phoenix or Laminar and gate every pull request with automated DeepEval faithfulness tests.',
    timeSaved: '6 hrs debugging',
    videoRef: 'Video #030 — Debug Hallucinations & Agent Loops Like a Pro',
    promptTemplate: `# DeepEval CI Regression Test Specification for {{APP_NAME}}
# Evaluates retrieval precision, faithfulness, and tool-call accuracy before merge.

TARGET PIPELINE: {{PIPELINE_TYPE}}
MINIMUM THRESHOLDS:
- Faithfulness >= 0.90
- Contextual Precision >= 0.85
- Answer Relevancy >= 0.88
- Max Tool Loops <= {{MAX_STEPS}}

Generate a pytest file using DeepEval (LLMTestCase, FaithfulnessMetric, ContextualPrecisionMetric) with 5 golden test cases and 2 adversarial edge cases for {{APP_NAME}}.`,
    variables: [
      { key: 'APP_NAME', label: 'AI app name', placeholder: 'e.g. TechyTopHat Docs Assistant' },
      { key: 'PIPELINE_TYPE', label: 'Pipeline type', placeholder: 'e.g. Hybrid RAG + Multi-step Tool Agent' },
      { key: 'MAX_STEPS', label: 'Max allowed tool calls', placeholder: 'e.g. 6' }
    ],
    steps: [
      'Instrument your agent with OpenTelemetry / OpenInference so traces stream to Arize Phoenix, Langfuse, or Laminar.',
      'Collect 20 real production edge-case queries where retrieval or tool selection stumbled.',
      'Turn those 20 traces into a pytest regression suite using DeepEval and run it on every PR.',
      'Review latency, token cost, and faithfulness scores weekly before swapping models or prompts.'
    ],
    linkedTools: ['arize-phoenix', 'langfuse', 'deepeval', 'laminar', 'mlflow-tracing'],
    tags: ['observability', 'evals', 'opentelemetry', 'rag'],
    featured: false,
    savesCount: 389,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-template-github-pr-triage',
    title: 'Autonomous GitHub Issue Triage & PR Reviewer (n8n + GitHub MCP)',
    slug: 'autonomous-github-issue-triage-pr-reviewer',
    type: 'Template',
    topic: 'Coding & Security',
    difficulty: 'Intermediate',
    summary: 'Auto-label incoming GitHub issues, detect duplicates, summarize PR risk, and notify Slack/Linear — keeping maintainers focused on shipping instead of inbox triage.',
    timeSaved: '4 hrs / week',
    videoRef: 'Reel #031 — Autonomous Open-Source Maintainer Bot',
    promptTemplate: `You are the automated maintainer assistant for repository {{REPO_SLUG}}.

Inspect the incoming GitHub Issue/PR payload and return a structured triage response:
1. Classification labels from allowed set: [{{ALLOWED_LABELS}}].
2. Duplicate check note (flag if similar to known recurring issues).
3. Missing reproduction details checklist (only if critical info like OS/version/logs is absent).
4. Friendly 3-line welcoming comment acknowledging the contributor and next steps.`,
    variables: [
      { key: 'REPO_SLUG', label: 'GitHub repo (owner/name)', placeholder: 'e.g. techytophat/platform' },
      { key: 'ALLOWED_LABELS', label: 'Allowed repository labels', placeholder: 'e.g. bug, enhancement, security, docs, good-first-issue' }
    ],
    steps: [
      'Create a GitHub Webhook firing on `issues` and `pull_request` opened events into an n8n Webhook node.',
      'Connect GitHub MCP or the GitHub n8n node to inspect recent open issues for duplicate matching.',
      'Apply labels automatically, post a concise contributor comment, and route `security` or `critical` items to Slack immediately.'
    ],
    linkedTools: ['n8n', 'n8n-mcp', 'github-copilot', 'linear', 'claude-code'],
    tags: ['github', 'devops', 'triage', 'template'],
    featured: false,
    savesCount: 356,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-prompt-n8n-code-validator',
    title: 'Self-Correcting n8n Code Node Hardener Prompt',
    slug: 'self-correcting-n8n-code-node-hardener-prompt',
    type: 'Prompt',
    topic: 'AI Agents',
    difficulty: 'Intermediate',
    summary: 'Paste any shaky JavaScript/Python n8n Code Node script into this prompt to fix `$input.all()` loops, null-pointer crashes, and malformed item outputs automatically.',
    timeSaved: '2 hrs / workflow',
    videoRef: 'Reel #032 — Never Crash an n8n Code Node Again',
    promptTemplate: `You are a Senior {{LANGUAGE}} Engineer auditing a custom n8n Code Node script for {{WORKFLOW_NAME}}.

Audit and rewrite the provided snippet so that it:
1. Properly iterates over \`$input.all()\` and always returns an array of \`{ json: { ... } }\` objects.
2. Defensively handles empty arrays, null/undefined nested keys, and malformed dates/numbers.
3. Strips any unsafe \`eval\`, unbounded loops, or unescaped user strings.
4. Returns ONLY the clean, drop-in executable code block with 3 brief inline comments explaining key guards.`,
    variables: [
      { key: 'LANGUAGE', label: 'Code node language', placeholder: 'e.g. JavaScript / Python' },
      { key: 'WORKFLOW_NAME', label: 'Workflow name', placeholder: 'e.g. Lead Enrichment Merger' }
    ],
    steps: [
      'Copy your existing n8n Code Node snippet that throws intermittent errors on missing fields.',
      'Run it through this prompt along with one sample failing JSON payload.',
      'Paste the hardened code back into n8n and test against both empty `[]` and edge-case inputs.'
    ],
    linkedTools: ['n8n', 'n8n-mcp', 'claude', 'cursor'],
    tags: ['n8n', 'javascript', 'debugging', 'prompt'],
    featured: false,
    savesCount: 328,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-template-academic-synthesis',
    title: 'Evidence-Backed Research Brief Pipeline (Consensus + MarkItDown + NotebookLM)',
    slug: 'evidence-backed-research-brief-pipeline',
    type: 'Template',
    topic: 'Data & RAG',
    difficulty: 'Beginner',
    summary: 'Build publication-grade research reports grounded strictly in peer-reviewed studies and primary PDFs — zero hallucinated statistics or broken links.',
    timeSaved: '6 hrs / report',
    videoRef: 'Reel #033 — Zero-Hallucination Research Workflow',
    promptTemplate: `Synthesize an executive evidence brief on: {{RESEARCH_QUESTION}}.

AUDIENCE: {{AUDIENCE}}

Strict grounding rules:
1. Separate findings into: (a) Strong Consensus, (b) Mixed / Emerging Evidence, and (c) Open Unknowns.
2. Cite exact paper title, year, and sample size/methodology for every numerical claim.
3. Flag any conflicting study results explicitly rather than smoothing them over.
4. End with 3 practical, evidence-backed recommendations for {{AUDIENCE}}.`,
    variables: [
      { key: 'RESEARCH_QUESTION', label: 'Research question', placeholder: 'e.g. Impact of hybrid RAG on enterprise support accuracy' },
      { key: 'AUDIENCE', label: 'Target reader', placeholder: 'e.g. Engineering leaders & CTOs' }
    ],
    steps: [
      'Search peer-reviewed studies in Consensus and Elicit, downloading the top 5–8 primary PDFs.',
      'Convert any supplemental Word/Excel appendices to clean Markdown with Microsoft MarkItDown.',
      'Upload the entire source bundle into Google NotebookLM and run this synthesis prompt.',
      'Generate an Audio Overview briefing to review findings on the go.'
    ],
    linkedTools: ['consensus', 'elicit', 'markitdown', 'notebooklm', 'perplexity'],
    tags: ['research', 'citations', 'academic', 'notebooklm'],
    featured: false,
    savesCount: 344,
    publishedAt: '2026-12-10'
  },
  {
    id: 'res-workflow-doc-to-knowledge-graph',
    title: 'Private Company Brain Knowledge Graph (Cognee + Local Ollama + MCP)',
    slug: 'private-company-brain-knowledge-graph-cognee',
    type: 'Workflow',
    topic: 'Local AI',
    difficulty: 'Builder',
    summary: 'Transform scattered Markdown notes, SOPs, and repositories into a local graph-backed knowledge base that Claude Code, Cursor, and Open WebUI can query privately.',
    timeSaved: '8 hrs onboarding',
    videoRef: 'Video #034 — Build a Private Local Company Brain',
    promptTemplate: `Create a Cognee Extract-Cognify-Load (ECL) ingestion plan for {{ORG_NAME}}'s private knowledge base.

SOURCE FOLDERS: {{SOURCE_TYPES}}
LOCAL MODEL ENDPOINT: http://localhost:11434/v1

Include:
1. Preprocessing pipeline using MarkItDown to normalize Office & PDF docs before graph extraction.
2. Custom ontology entities & relationships relevant to {{ORG_NAME}} (Projects, Owners, Services, Decisions).
3. Incremental refresh schedule so modified files update the graph without full re-indexing.
4. MCP client configuration snippet so Cursor and Claude Code query the local knowledge graph securely.`,
    variables: [
      { key: 'ORG_NAME', label: 'Team or company name', placeholder: 'e.g. TechyTopHat Labs' },
      { key: 'SOURCE_TYPES', label: 'Source file types', placeholder: 'e.g. Architecture ADRs, SOP PDFs, Obsidian vault & Git repos' }
    ],
    steps: [
      'Normalize Office documents and PDFs with MarkItDown or Docling into clean UTF-8 Markdown.',
      'Configure Cognee with local Ollama embeddings & LLM so sensitive internal docs never leave your network.',
      'Run `cognee.add()` and `cognee.cognify()` to construct the interconnected entity-relationship graph.',
      'Expose the graph via Cognee’s MCP server to Cursor, OpenCode, or Open WebUI.'
    ],
    linkedTools: ['cognee', 'markitdown', 'ollama', 'obsidian', 'mcp-servers'],
    tags: ['knowledge-graph', 'cognee', 'local-ai', 'company-brain'],
    featured: false,
    savesCount: 392,
    publishedAt: '2026-12-10'
  }
];

module.exports = { LIBRARY_SEED };
