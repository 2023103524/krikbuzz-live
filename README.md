# Krikbuzz Live

Real-time, mobile-first cricket match centre featuring an always-live `demo` match, sub-second WebSocket updates with sequence-based catch-up (`lastSeq`), server-authoritative ball-by-ball predictions with a live leaderboard, AI-moderated fan chat, and grounded match commentary & Q&A.

## Live Demo Links

- **Frontend (Vercel):** `https://<your-app>.vercel.app`
- **Backend API Health Check (Render/Railway):** `https://<your-api>.onrender.com/health`
- **WebSocket Endpoint:** `wss://<your-api>.onrender.com/ws`

> Update the URLs above with your deployed Vercel and Render/Railway domains prior to final submission.

## Tech Stack

- **Frontend:** React 18, Vite 5, Tailwind CSS, native `WebSocket` client (`useMatchSocket`)
- **Backend:** Node.js (ES Modules), Express, `ws` WebSocketServer, `EventEmitter` (`matchEvents`)
- **Database:** MongoDB / MongoDB Atlas via Mongoose (`User`, `Match`, `Ball`, `Prediction`, `ChatMessage`)
- **Authentication:** Stateless JWT (`jsonwebtoken`) + `bcryptjs` password hashing
- **AI / LLM:** Provider-agnostic native `fetch` integration (`Gemini` default or `Groq`) with `AbortController` timeouts and deterministic fallbacks

## Test Login Credentials

You can register a fresh fan account directly from the **Sign In → Register** modal in the app (or via `POST /api/auth/register`).

For multi-user testing (predictions, leaderboard updates, and two-way chat), register or use two test accounts after deploying:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Fan A | `Demo Fan 1` | `fan1@krikbuzz.dev` | `Cricket123!` |
| Fan B | `Demo Fan 2` | `fan2@krikbuzz.dev` | `Cricket123!` |

```bash
# Optional quick registration via curl
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Fan 1","email":"fan1@krikbuzz.dev","password":"Cricket123!"}'
```

## Local Setup Guide

### Prerequisites
- Node.js 18+ (for `--watch` and native `fetch`)
- npm
- MongoDB (local `mongod` or MongoDB Atlas URI)

### 1. Clone & Configure Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` with your MongoDB URI, a strong `JWT_SECRET`, and (optionally) your `LLM_API_KEY` (`gemini` or `groq`). If `LLM_API_KEY` is left as the placeholder, the server automatically uses deterministic fallbacks for commentary, Q&A, and moderation.

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Run Both Servers Locally

Terminal 1 — Backend API + WebSocket server (`http://localhost:5000`):
```bash
cd server
npm run dev
```

Terminal 2 — Frontend Vite dev server (`http://localhost:5173`):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in two browser windows (normal + incognito) to verify live scoreboard ticks, reconnect catch-up, predictions/leaderboard, fan chat moderation, and Ask AI.

### Production Deployment Notes

- **Backend (Render / Railway):**
  - Root directory: `server`
  - Build command: `npm install`
  - Start command: `npm start`
  - Set `CLIENT_URL` to comma-separated origins if needed (e.g., `https://<your-app>.vercel.app,http://localhost:5173`), `MONGODB_URI`, `JWT_SECRET`, `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`, `AI_TIMEOUT_MS=6000`, `BALL_INTERVAL_MS=3000`.
- **Frontend (Vercel):**
  - Root directory: `client`
  - Build command: `npm run build`, Output directory: `dist`
  - Includes [client/vercel.json](client/vercel.json) SPA rewrite rule.
  - Set `VITE_API_URL=https://<your-api>.onrender.com` and `VITE_WS_URL=wss://<your-api>.onrender.com`.

## Feature Status Checklist

| Feature | Implementation Summary | Status |
| :--- | :--- | :--- |
| Live Scoreboard | Sticky mobile-first header & scoreboard with score, overs, CRR, last 6 balls, `seq` sync | Complete |
| Ball-by-Ball Feed | Reverse-chronological delivery feed with outcome badges, commentary, and reset dividers | Complete |
| Ball Simulator (`<=3s` loop) | Always-live T5 `demo` match worker (`BALL_INTERVAL_MS=3000`), innings transitions, loop reset | Complete |
| WebSocket Hub + Catch-up | `/ws` room fan-out, 30s heartbeat, exponential backoff reconnect, `seq > lastSeq` catch-up | Complete |
| Auth (JWT) | Register/login/me with `bcryptjs`, 7d JWT, `requireAuth` middleware, `AuthModal` | Complete |
| Predictions & Leaderboard | Server-derived `targetSeq`, duplicate `409` guard, auto-scoring, live Top 10 leaderboard | Complete |
| Fan Chat + AI Moderation | Persistent match chat, `<1s` WS broadcast, local + LLM moderation (`422` + `flagged: true`) | Complete |
| AI Commentary | Async key-moment enrichment (`4`, `6`, `W`, over-end) via `commentary_update` | Complete |
| Ask the Match RAG | `POST /api/ask` grounded strictly in `Match` + last 20 `Ball` docs with fallback mode | Complete |

## API Endpoints & WebSocket Protocol

### REST API

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /health` | Public | Server status, MongoDB connection state (`dbState`), timestamp |
| `GET /api/ws/stats` | Public | Connected WebSocket client count and active room sizes |
| `POST /api/auth/register` | Public | Register a new fan account and issue 7d JWT |
| `POST /api/auth/login` | Public | Authenticate user and issue 7d JWT |
| `GET /api/auth/me` | Bearer JWT | Return current authenticated user profile |
| `GET /api/matches` | Public | List available matches |
| `GET /api/matches/:matchId` | Public | Fetch live match state |
| `GET /api/matches/:matchId/balls` | Public | Fetch latest deliveries (`limit`) or missed deliveries (`afterSeq`) |
| `POST /api/predictions` | Bearer JWT | Lock in prediction (`dot`, `runs`, `boundary`, `wicket`) for `lastSeq + 1` |
| `GET /api/predictions/me` | Bearer JWT | Fetch user's recent 20 predictions and W/L/pending stats |
| `GET /api/leaderboard` | Public | Fetch top ranked fans sorted by points |
| `GET /api/chat/:matchId` | Public | Fetch recent non-flagged chat history |
| `POST /api/chat/:matchId` | Bearer JWT | Moderate, save, and broadcast a fan chat message (or `422` if blocked) |
| `POST /api/ask` | Public | Answer a question grounded strictly in live match + last 20 balls |

### WebSocket (`/ws`) Messages

- **Client → Server:** `subscribe` (`{ matchId, lastSeq }`), `ping`
- **Server → Client:** `subscribed`, `snapshot`, `catchup`, `ball`, `match_reset`, `commentary_update`, `prediction_result`, `leaderboard_update`, `chat_message`, `pong`, `error`

## AI Usage Log

- **Tools Used:** Google Antigravity / Gemini assistant used across project setup, boilerplate generation (Express routes, Mongoose schemas, Tailwind components), and verification script authoring.
- **Human Review & Verification:** Every file, schema index, WebSocket lifecycle handler, prediction evaluation rule, and LLM timeout/fallback guard was reviewed line-by-line and verified via automated integration tests (`npm run build`, REST/WebSocket end-to-end tests against MongoDB, and mocked LLM timeout/malformed-JSON checks).
