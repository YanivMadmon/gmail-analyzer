# Gmail Analyzer

AI-powered Gmail dashboard that performs deep sentiment and strategic analysis on your emails using Claude.

## Architecture

```
gmail-analyzer/
├── backend/          # Node.js + Express API server (port 3001)
│   └── src/
│       ├── routes/   # auth.js · emails.js · analysis.js
│       ├── services/ # gmail.js · claude.js
│       └── index.js
└── frontend/         # React + Vite + Tailwind (port 5173)
    └── src/
        ├── components/  # LoginPage · Dashboard · EmailCard · AnalysisModal
        └── services/    # api.js
```

## Prerequisites

- Node.js 20+
- A Google Cloud project with the Gmail API enabled
- An Anthropic API key

---

## Step 1 — Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create a project → **Enable APIs** → search and enable **Gmail API** + **Google People API**
3. **OAuth consent screen** → External → fill in App name, User support email, Developer email
   - Add scope: `https://www.googleapis.com/auth/gmail.readonly`
   - Add yourself as a test user (while in development)
4. **Credentials** → Create Credentials → **OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorized redirect URI: `http://localhost:3001/auth/google/callback`
5. Copy the **Client ID** and **Client Secret**

---

## Step 2 — Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:

```env
GOOGLE_CLIENT_ID=<your_client_id>
GOOGLE_CLIENT_SECRET=<your_client_secret>
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/google/callback
ANTHROPIC_API_KEY=<your_anthropic_key>
SESSION_SECRET=<generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
PORT=3001
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

---

## Step 3 — Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## How It Works

### OAuth2 Flow
1. User clicks **Sign in with Google** → redirected to `/auth/google`
2. Backend generates a random CSRF `state`, stores it in the server-side session, redirects to Google
3. Google redirects back to `/auth/google/callback` with `code` + `state`
4. Backend verifies state (CSRF protection), exchanges `code` for access/refresh tokens
5. Tokens stored **server-side in the session only** — never exposed to the browser
6. User's public profile (name, email, picture) is stored in session and returned to frontend

### Email Fetching
- `GET /api/emails` → requires active session → calls Gmail API with session tokens
- Fetches last 20 INBOX messages, extracts headers + plain-text body
- Body capped at 8,000 characters before being returned to frontend

### Analysis Flow
- `POST /api/analysis` with email payload → backend re-sanitizes body to 8,000 chars
- Calls Claude claude-sonnet-4-6 with a structured prompt requesting JSON output
- Returns: Core Intent, Sentiment (label + confidence + explanation), Action Items, Urgency, Key Entities, Suggested Reply Tone

---

## The Analysis Prompt (Why It Works)

The Claude prompt is designed around three principles:

1. **JSON-only output** — the system prompt declares the role, the user prompt embeds the schema verbatim and instructs the model to return *only* valid JSON. This makes parsing reliable.

2. **Constrained labels** — Sentiment and Urgency use fixed enum values, so the frontend can map them to colors/badges deterministically without fuzzy matching.

3. **Explicit rules** — `actionItems` must be imperative sentences; empty array when nothing is required. This prevents hallucinated vague items like "review the email."

---

## Security Notes

- OAuth tokens live in `express-session` (server memory) with `httpOnly` cookies — browsers cannot access them via JavaScript
- CSRF protection via random `state` parameter verified on callback
- Session expires after 1 hour (`maxAge: 3600000`)
- Email body is length-capped server-side before being sent to Claude, preventing prompt injection via unusually large emails
- In production: set `NODE_ENV=production`, use a persistent session store (Redis), and serve over HTTPS

---

## Production Checklist

- [ ] Set `NODE_ENV=production` (enables `secure` cookies)
- [ ] Replace in-memory sessions with Redis (`connect-redis`)
- [ ] Serve backend behind HTTPS (nginx / Cloudflare)
- [ ] Update `GOOGLE_REDIRECT_URI` and `FRONTEND_URL` to production URLs
- [ ] Update Google OAuth consent screen authorized redirect URIs
- [ ] Add rate limiting to `/api/analysis` (Claude calls cost money)
- [ ] Move OAuth app from "Testing" to "Production" in Google Cloud Console
