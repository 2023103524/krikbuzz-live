# Krikbuzz Live

Real-time cricket match centre and portal featuring an always-live simulated `demo` match (with T20, ODI, and Test format switching), sub-second WebSocket delivery with `seq` + `runId` reconnect replay, server-authoritative over predictions and leaderboard scoring, AI-moderated fan chat, full Cricbuzz-style scorecards and interactive graphs, player profiles, series/team hubs, news, videos, rankings, and AI match Q&A grounded in MongoDB deliveries.

- **Live Web App (Vercel):** https://krikbuzz-live-ten-peach.vercel.app
- **Source Repository:** https://github.com/2023103524/krikbuzz-live

---

## 1. Setup Instructions (Local Development)

### Prerequisites
- Node.js `>= 18`
- MongoDB (local instance or MongoDB Atlas cluster)

### Backend (`/server`)
```bash
cd server
npm install
cp .env.example .env
# Edit server/.env and fill in MONGODB_URI, JWT_SECRET, and optional NVIDIA_API_KEY / GEMINI_API_KEY
npm run dev
```
The API and WebSocket hub run together on `http://localhost:5000` (health check at `GET /health` and `GET /api/health`).

### Frontend (`/client`)
```bash
cd client
npm install
cp .env.example .env
# Default client/.env points VITE_API_URL=http://localhost:5000 and VITE_WS_URL=ws://localhost:5000
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 2. Environment Variables Reference

All secrets live in gitignored `.env` files (`server/.env` and `client/.env`). Never commit real keys; use the `.env.example` templates:

- **`server/.env.example`:**
  - `PORT` (`5000`) — HTTP & WebSocket server port
  - `CLIENT_URL` (`http://localhost:5173`) — comma-separated allowed CORS origins (add your Vercel production URL in production)
  - `MONGODB_URI` — MongoDB connection string
  - `JWT_SECRET` — long random signing secret for Bearer JWTs
  - `LLM_PROVIDER` (`nemotron` by default in `.env.example`; supports `nemotron`, `gemini`, or `groq`)
  - `NVIDIA_API_KEY`, `NVIDIA_BASE_URL` (`https://integrate.api.nvidia.com/v1`), `NVIDIA_MODEL` (defaults in code to `nvidia/llama-3.1-nemotron-70b-instruct` if unset)
  - `GEMINI_API_KEY`, `GEMINI_MODEL` (optional Gemini Flash-Lite fallback/toggle; defaults in code to `gemini-3.5-flash-lite`)
  - `AI_TIMEOUT_MS` (`6000`), `BALL_INTERVAL_MS` (`3000`), `REDIS_URL` (optional)
- **`client/.env.example`:**
  - `VITE_API_URL` (`http://localhost:5000` locally; Render backend URL in Vercel)
  - `VITE_WS_URL` (`ws://localhost:5000` locally; `wss://...` Render WebSocket URL in Vercel)

---

## 3. Test Logins & Authentication

No hardcoded personal credentials are seeded into the repository. Any reviewer can test authentication in seconds:

- **UI Flow:** Click **Sign Up** (top-right header) with any name, email, and password to create a `fan` account immediately, or **Sign In** with an existing account. Authenticated users see their name and role badge (`fan` / `admin`) in the header.
- **API Endpoints:**
  - `POST /api/auth/signup` (and `POST /api/auth/register`) with `{ "name": "...", "email": "...", "password": "..." }` → returns `{ token, user }` (`role: "fan"`).
  - `POST /api/auth/login` with `{ "email": "...", "password": "..." }` → returns `{ token, user }`.
  - `GET /api/auth/me` (Bearer token) → returns the authenticated user profile.
- **RBAC:** Protected prediction and chat endpoints reject missing/invalid tokens with `401`. `POST /api/matches/:matchId/simulate` is strictly server-enforced for `admin` only (`403 Forbidden` for `fan` users).

---

## 4. Feature Status

- [x] **Monorepo & Health Checks:** Express + Vite setup with `GET /health` and `GET /api/health`
- [x] **MongoDB Persistence & Indexing:** Mongoose schemas (`Match`, `Ball`, `User`, `OverPrediction`, `ChatMessage`, `Player`, `NewsArticle`, `VideoItem`, `RankingEntry`) with compound unique indexes
- [x] **Always-Live Ball Simulator:** `demo` match simulating deliveries every 3s across `T20`, `ODI`, and `TEST` formats, with automatic post-completion cleanup & reset (`runId` + `match_reset`)
- [x] **Real-Time WebSocket Hub:** `/ws?matchId=demo&since=<seq>` room fan-out, heartbeat ping/pong, and ordered missed-ball catch-up replay before live streaming
- [x] **Server-Authoritative Over Predictions & Leaderboard:** Next-over bucket predictions (`0-5`, `6-10`, `11+`), server lock enforcement, automatic settlement on over completion, and live `Leaderboard`
- [x] **AI-Moderated Fan Chat:** Real-time WebSocket chat (`POST /api/matches/:matchId/chat`, `GET /api/chat/:matchId`) with toxicity/spam guardrails
- [x] **Ask the Match AI & Key-Moment Commentary:** Compact `LIVE_MATCH_STATS` snapshot grounded strictly in MongoDB deliveries, commentary guardrails against hallucinated wicket ordinals/ducks/dismissal modes, and deterministic intent router fallback
- [x] **Full Cricbuzz Portal & Match Centre:** Match carousel (`SCHEDULE` on bilateral series, `POINTS TABLE` on leagues/tournaments), full scorecards, overs, interactive graphs, highlights, squads, clickable player profiles, news (11 categories), featured/match videos, ICC rankings, schedule, and local match reminders
- [x] **Responsive Mobile & Desktop UI:** Mobile drawer navigation, horizontal snap carousels, and persistent footer

---

## 5. Key API & WebSocket Endpoints

| Surface | Endpoint | Purpose |
| :--- | :--- | :--- |
| Health | `GET /health`, `GET /api/health` | Service status check |
| Auth | `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me` | JWT authentication & role check |
| Live & Portal Matches | `GET /api/matches`, `GET /api/matches/:matchId`, `POST /api/matches/demo/format` | Match list, detail, and `demo` format switch |
| Ball Feed & Detail Tabs | `GET /api/matches/:matchId/balls?since=<seq>`, `/live-summary`, `/scorecard`, `/overs`, `/graphs`, `/highlights`, `/commentary`, `/squads` | Sequenced deliveries & match detail tabs |
| Predictions & Leaderboard | `POST /api/matches/:matchId/predictions`, `GET /api/matches/:matchId/predictions/me`, `GET /api/matches/:matchId/leaderboard` | Over bucket predictions & top fan scores |
| Chat & Ask AI | `GET /api/chat/:matchId`, `POST /api/matches/:matchId/chat`, `POST /api/matches/:matchId/ask` | Moderated fan chat & grounded match Q&A |
| Admin Control | `POST /api/matches/:matchId/simulate`, `POST /api/matches/:matchId/reset` | Server-enforced `admin` step/reset controls |
| Portal & Players | `GET /api/portal/news`, `/videos`, `/rankings`, `/series`, `/teams`, `GET /api/players/:playerId` | News, videos, rankings, series, teams, player stats |
| WebSocket | `WS /ws?matchId=demo&since=<seq>` | Real-time `ball`, `match_reset`, `prediction_settled`, `chat_message` fan-out & replay |

---

## 6. AI Usage Log

- **LLM Runtime Provider in App:** **NVIDIA Nemotron** via OpenAI-compatible **NVIDIA NIM** (`https://integrate.api.nvidia.com/v1`, configured via `LLM_PROVIDER=nemotron`, `NVIDIA_API_KEY`, `NVIDIA_MODEL`), with optional **Gemini Flash-Lite** (`LLM_PROVIDER=gemini`) toggle and full deterministic fallback when no API key is configured or requests time out (`AI_TIMEOUT_MS=6000`).
- **AI Features Built:**
  1. **Grounded Ask the Match AI (`POST /api/matches/:matchId/ask`):** Summarizes MongoDB deliveries into a compact `LIVE_MATCH_STATS` payload (score, recent 3-over vs overall run rate, projections, active batters/bowlers, fall of wickets, last 12-ball form, and recent commentary digest) and routes specific intents (Player of the Match/MVP impact scoring, player lookup, win probability, run-rate/target queries) reliably.
  2. **Key-Moment Broadcast Commentary & Validation:** Generates short commentary for key moments (`4`, `6`, `W`, end of over) and runs `validateLLMCommentaryAgainstBall()` to reject contradictory wicket ordinals, false "duck" claims, or mismatched dismissal descriptions before display.
  3. **Chat Moderation:** Screens chat payloads for abuse/spam before broadcasting over WebSockets.
- **Development Workflow:** Used AI coding assistance iteratively across architecture scaffolding, MongoDB schema & scorecard consistency audits, WebSocket `seq` + `runId` reconnect handling, Cricbuzz-style UI polish, contract test verification (`node --test tests/contract.test.js`), and pre-submission security/documentation checks.
