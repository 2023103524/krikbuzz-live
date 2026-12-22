# Krikbuzz Live — Architecture

## System Architecture Diagram

```mermaid
flowchart LR
    subgraph Client ["React + Vite Client (Vercel)"]
        UI["Mobile-First UI<br/>(Scoreboard, Feed, Predictions, Chat, Ask AI)"]
        Hook["useMatchSocket Hook<br/>(Backoff Reconnect + lastSeq Catch-up)"]
    end

    subgraph Server ["Node.js + Express Server (Render / Railway)"]
        API["REST API<br/>(Auth, Matches, Predictions, Leaderboard, Chat, Ask)"]
        WS["WebSocket Hub (/ws)<br/>(Room Fan-out + Heartbeat)"]
        Sim["Ball Simulator Worker<br/>(3s Loop for matchId: 'demo')"]
        Eval["Prediction Evaluator<br/>(Server-Side Scoring)"]
        LLM["LLM Service<br/>(Commentary, RAG Q&A, Moderation)"]
        Bus["matchEvents Emitter"]
    end

    DB[("MongoDB Atlas<br/>(Users, Matches, Balls, Predictions, ChatMessages)")]
    AI["External LLM API<br/>(Gemini / Groq)"]

    UI <-->|"HTTPS REST + JWT"| API
    UI <--> Hook
    Hook <-->|"WSS JSON Events"| WS
    Sim -->|"Save Ball + seq"| DB
    Sim -->|"emit('ball')"| Bus
    Bus --> WS
    Bus --> Eval
    Eval -->|"Update Points"| DB
    API <--> DB
    WS -->|"Catch-up: seq > lastSeq"| DB
    LLM <-->|"Timeout-guarded Fetch"| AI
    Sim -.->|"Key Balls Only"| LLM
    API <-->|"Ask / Moderate"| LLM
```

## Data Model

All collections use Mongoose timestamps (`createdAt`, `updatedAt`) and targeted indexes:

1. **`User`** (`users`)
   - `name`, `email` (unique, lowercase), `passwordHash` (`select: false` + stripped in `toJSON`), `points` (default `0`), `role` (`'user' | 'admin'`).
   - **Index:** `{ points: -1 }` for fast Top-N leaderboard queries.

2. **`Match`** (`matches`)
   - `matchId` (unique, e.g. `'demo'`), `title`, `teams` (`home`, `away`), `status` (`'live' | 'innings_break' | 'completed'`), `innings`, `battingTeam`, `score` (`runs`, `wickets`, `overs`, `balls`), `lastSeq`, `lastSixBalls`.

3. **`Ball`** (`balls`)
   - `matchId`, `seq`, `innings`, `over`, `ballInOver`, `outcome`, `runs`, `extras`, `isWicket`, `batter`, `bowler`, `commentary`.
   - **Compound Unique Index:** `{ matchId: 1, seq: 1 }` guarantees strict delivery ordering and `O(log n)` catch-up queries (`seq > lastSeq`).

4. **`Prediction`** (`predictions`)
   - `matchId`, `userId`, `targetSeq`, `predictedOutcome` (`'dot' | 'runs' | 'boundary' | 'wicket'`), `status` (`'pending' | 'won' | 'lost'`), `pointsAwarded`.
   - **Compound Unique Index:** `{ matchId: 1, userId: 1, targetSeq: 1 }` enforces one prediction per user per upcoming ball at the database level (`409 Conflict` on duplicate).
   - **Compound Index:** `{ matchId: 1, targetSeq: 1, status: 1 }` speeds up per-ball settlement.

5. **`ChatMessage`** (`chatmessages`)
   - `matchId`, `userId`, `userName` (denormalized to avoid joins on chat reads), `message` (max 300 chars), `flagged`, `moderationReason`.
   - **Index:** `{ matchId: 1, createdAt: -1 }` for fast recent chat history reads.

## Key Design Decisions & Trade-offs

- **Monotonic `lastSeq` & Catch-up Protocol vs. Stateless Polling:**
  - `Ball` documents receive a strictly incrementing `seq` per match (even across `demo` match loop resets, while pruning deliveries older than the latest 300).
  - On WebSocket reconnect, `useMatchSocket` sends its stored `lastSeq` in `subscribe`, allowing `wsHub` to return only missed deliveries (`catchup`) and deduplicate client-side by `seq`.
  - *Trade-off:* Assumes single-writer ball simulation per match (`isTicking` lock on one Node instance); scaling to multiple API replicas would swap the in-process `matchEvents` `EventEmitter` for Redis Pub/Sub.

- **Server-Authoritative Predictions:**
  - `POST /api/predictions` ignores any client-supplied sequence number and always binds `targetSeq = match.lastSeq + 1` on the server, paired with the MongoDB unique index `{ matchId, userId, targetSeq }`.
  - *Trade-off:* A user submitting right as a ball tick lands predicts `seq + 1` cleanly without race-condition double-dipping.

- **Async Key-Moment AI Enrichment & Timeout Isolation:**
  - Every `tick()` broadcasts the ball immediately with deterministic fallback commentary so the 3-second simulator cadence never stalls behind an external LLM call.
  - Only key events (`4`, `6`, `W`, or `ballInOver === 6`) trigger an asynchronous `generateCommentary` call guarded by `AbortController` (`AI_TIMEOUT_MS=6000`), pushing a `commentary_update` patch if the LLM responds.
  - Chat moderation runs a synchronous local pre-check first, then calls the LLM in strict JSON mode and fails open to the local pre-check on timeout or malformed JSON so chat availability is preserved.

- **Grounded Match Q&A ("Ask the Match"):**
  - `POST /api/ask` injects only the live `Match` snapshot and last `20` `Ball` documents from MongoDB, instructing the model to decline out-of-scope queries and falling back to deterministic MongoDB summarization when `LLM_API_KEY` is absent or unavailable.
