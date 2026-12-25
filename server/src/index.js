import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { ensureDemoMatch } from './config/seedDemoMatch.js';
import { ensureRecentMatchesDec2026 } from './scripts/seedRecentMatchesDec2026.js';
import { ensurePortalData } from './config/seedPortalData.js';
import { ensurePlayers } from './config/seedPlayers.js';
import { startBallSimulator, stopBallSimulator } from './services/ballSimulator.js';
import {
  initWebSocketHub,
  closeWebSocketHub,
  getWebSocketStats,
} from './ws/wsHub.js';
import authRouter from './routes/auth.js';
import matchesRouter from './routes/matches.js';
import predictionsRouter from './routes/predictions.js';
import leaderboardRouter from './routes/leaderboard.js';
import chatRouter from './routes/chat.js';
import askRouter from './routes/ask.js';
import portalRouter from './routes/portal.js';
import playersRouter from './routes/players.js';

const app = express();
const PORT = process.env.PORT || 5000;
const ALLOWED_ORIGINS = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(requestOrigin, callback) {
      if (!requestOrigin) {
        return callback(null, true);
      }
      const normalized = requestOrigin.replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.includes(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());

const healthPayload = () => ({
  status: 'ok',
  service: 'krikbuzz-live-api',
  dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  timestamp: new Date().toISOString(),
});

app.get('/health', (_req, res) => {
  res.status(200).json(healthPayload());
});

app.get('/api/health', (_req, res) => {
  res.status(200).json(healthPayload());
});

app.get('/api/ws/stats', (_req, res) => {
  res.status(200).json(getWebSocketStats());
});

app.use('/api/auth', authRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/predictions', predictionsRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/chat', chatRouter);
app.use('/api/ask', askRouter);
app.use('/api/portal', portalRouter);
app.use('/api/players', playersRouter);

const server = createServer(app);
initWebSocketHub(server, { allowedOrigins: ALLOWED_ORIGINS });

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(`Received ${signal}, shutting down gracefully...`);

  stopBallSimulator();
  await closeWebSocketHub();

  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

async function start() {
  await connectDB();
  await ensureDemoMatch();
  await ensureRecentMatchesDec2026();
  await ensurePortalData();
  await ensurePlayers();
  await startBallSimulator();

  server.listen(PORT, () => {
    console.log(`krikbuzz-live-api listening on port ${PORT}`);
  });
}

start();
