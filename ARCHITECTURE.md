# Krikbuzz Live — Architecture & Design Decisions

## 1. System Architecture Diagram

```mermaid
flowchart LR
    U["React 18 + Vite Client (Vercel)<br/>Live Match Centre · Portal · Forecast · Chat · Ask AI"]
    API["Node.js + Express HTTP API + WebSocket Hub (Render)<br/>/api/* REST · /ws?matchId=demo&since=seq"]
    SIM["Ball Simulator Engine<br/>3s tick · T20/ODI/TEST · auto reset"]
    EVAL["Prediction Evaluator & Chat Moderator"]
    LLM["NVIDIA NIM (Nemotron) / Gemini Flash-Lite<br/>Grounded Q&A · Key-Moment Commentary"]
    DB[("MongoDB Atlas<br/>Matches · Balls · Users · OverPredictions<br/>ChatMessages · Players · Portal Content")]

    U -- "HTTPS REST (JWT + JSON)" --> API
    U <-- "WSS /ws (ball, match_reset, chat_message, prediction_settled)" --> API
    SIM -- "Persists Ball (seq, runId) & Match" --> DB
    SIM -- "Emits matchEvents (ball, match_reset)" --> API
    SIM -- "Triggers over settlement" --> EVAL
    API -- "Queries & writes" --> DB
    EVAL -- "Atomic points & status update" --> DB
    API -- "Compact LIVE_MATCH_STATS (~200-350 tokens)" --> LLM
    SIM -- "Key moments (4, 6, W, over end)" --> LLM
```

---

## 2. Data Model (MongoDB / Mongoose)

### Core Real-Time Collections
1. **`Match` (`server/src/models/Match.js`)**
   - `matchId` (unique), `title`, `series`, `category` (`International | League | Domestic | Women`), `teams` (`home`, `away`), `format` (`T20 | ODI | TEST`), `oversLimit`, `totalInnings`, `status` (`upcoming | live | innings_break | completed`), `innings`, `battingTeam`
   - Live state: `score` (`runs`, `wickets`, `overs`, `balls`), `creaseState` (`battingOrder`, `strikerIdx`, `nonStrikerIdx`, `nextBatterIdx`, `dismissedIndices`), `target`, `resultSummary`, `lastSeq`, `runId` (UUID per simulation cycle), `lastSixBalls`
   - Rich detail fields: `toss`, `preview`, `captainQuotes`, `playerOfTheMatch`, `viewCount`, `startTime`, `venue`, `inningsScores`, `inningsSummaries`, `squads`, `scorecard`
   - Index: `{ status: 1, format: 1, startTime: 1 }`

2. **`Ball` (`server/src/models/Ball.js`)**
   - `matchId`, `runId`, `seq`, `innings`, `over`, `ballInOver`, `outcome` (`0`, `1`, `2`, `3`, `4`, `6`, `W`, `WD`, `NB`), `runs`, `extras`, `isLegal`, `isWicket`, `highlightTag`, `batter`, `bowler`, `totalRuns`, `totalWickets`, `batterRuns`, `batterBalls`, `bowlerFigures`, `dismissalText`, `commentary`, `aiNote`, `isHighlight`
   - Indexes: `{ matchId: 1, seq: 1 }` (unique), `{ matchId: 1, createdAt: -1 }`

3. **`User` (`server/src/models/User.js`)**
   - `name`, `email` (unique, lowercase), `passwordHash` (`select: false`, stripped in `toJSON`), `points` (default `0`), `role` (`fan | user | admin`, default `fan`)
   - Index: `{ points: -1 }` (fast leaderboard ranking)

4. **`OverPrediction` (`server/src/models/OverPrediction.js`)**
   - `matchId`, `userId` (`ObjectId` ref `User`), `innings`, `over`, `bucket` (`0-5 | 6-10 | 11+`), `actualRuns`, `actualBucket`, `status` (`pending | won | lost`), `pointsAwarded`
   - Indexes: `{ matchId: 1, userId: 1, innings: 1, over: 1 }` (unique — prevents duplicate over predictions), `{ matchId: 1, innings: 1, over: 1, status: 1 }` (fast batch settlement)

5. **`ChatMessage` (`server/src/models/ChatMessage.js`)**
   - `matchId`, `userId`, `userName`, `message` (max 300 chars), `flagged`, `moderationReason`
   - Index: `{ matchId: 1, createdAt: -1 }`

### Portal & Stats Collections
- **`Player` (`server/src/models/Player.js`)**: `playerId` (unique), bio, `role`, batting/bowling career tables across `TEST`/`ODI`/`T20`, and `recentMatches`.
- **`NewsArticle` (`server/src/models/NewsArticle.js`)**, **`VideoItem` (`server/src/models/VideoItem.js`)**, **`RankingEntry` (`server/src/models/RankingEntry.js`)**, and **Series metadata** (`server/src/models/Series` / portal data): store all 11 news categories, YouTube video embeds, ICC rankings, bilateral vs league/tournament flags (controlling `SCHEDULE` vs `POINTS TABLE`), and completed/upcoming fixtures.

---

## 3. Key Architectural Trade-Offs

1. **Compact `LIVE_MATCH_STATS` Snapshot vs. Streaming Raw Balls to the LLM**
   - *Choice:* Before calling **NVIDIA NIM (`Nemotron`)** or **Gemini**, `buildCompactLiveMatchStats()` (`server/src/services/aiService.js`) aggregates MongoDB `Ball` documents into a compact JSON snapshot (score, CRR, last-3-over run rate, projections, active batters' last-12-ball form, bowlers' figures, fall of wickets, and the last 8–10 commentary lines).
   - *Trade-off:* Keeps prompt size bounded (~200–350 tokens per Q&A request), lowers latency/cost, and stops LLM hallucinations over raw ball lists, at the expense of not passing every single historical delivery verbatim.

2. **Ordered `seq` + `runId` Replay & Clean Loop Resets vs. Unbounded Ball Growth**
   - *Choice:* Each delivery increments a per-match monotonic `seq` under a unique `{ matchId: 1, seq: 1 }` index, while each `demo` simulation cycle carries a `runId`. Clients subscribe via `/ws?matchId=demo&since=<seq>` so missed balls are replayed in order before live pushes resume. On match completion (or boot reset), old `demo` `Ball` docs are deleted and `match_reset` clears client feeds cleanly.
   - *Trade-off:* Keeps MongoDB Atlas storage flat across continuous 24/7 `demo` loops instead of retaining unbounded historical simulated deliveries; cross-cycle `seq` restarts cleanly at `1` paired with `match_reset` and `runId`.

3. **Deterministic Fallback Intent Router & Commentary Validator Alongside External LLMs**
   - *Choice:* `POST /api/matches/:matchId/ask` pairs the LLM with a specificity-ordered deterministic intent router (checking `Player of the Match` / MVP impact scoring and named player stats before broader run-rate or win-probability queries). Separately, `validateLLMCommentaryAgainstBall()` rejects any LLM commentary claiming the wrong wicket ordinal, false zero/duck dismissal, or contradicting `dismissalText`.
   - *Trade-off:* Slightly more deterministic template logic to maintain in Node.js, but guarantees instant accurate responses and zero broken UI even when `NVIDIA_API_KEY` is omitted, rate-limited, or times out (`AI_TIMEOUT_MS=6000`).

4. **Single-Process Express + `ws` Hub vs. Separate Socket Microservice**
   - *Choice:* `WebSocketServer` attaches to the same HTTP server (`path: '/ws'`) with 30s ping/pong heartbeats and in-memory room sets, decoupled from `ballSimulator.js` via `matchEvents`.
   - *Trade-off:* Zero extra deployment cost on Render and instant local startup, while keeping a clean `EventEmitter` seam (`REDIS_URL` placeholder ready) if horizontal multi-instance scaling via Redis Pub/Sub is added later.
