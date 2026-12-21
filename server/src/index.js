import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { ensureDemoMatch } from './config/seedDemoMatch.js';
import { startBallSimulator, stopBallSimulator } from './services/ballSimulator.js';
import authRouter from './routes/auth.js';
import matchesRouter from './routes/matches.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'krikbuzz-live-api',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/matches', matchesRouter);

let httpServer = null;
let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(`Received ${signal}, shutting down gracefully...`);

  stopBallSimulator();

  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

async function start() {
  await connectDB();
  await ensureDemoMatch();

  httpServer = app.listen(PORT, () => {
    console.log(`krikbuzz-live-api listening on port ${PORT}`);
    startBallSimulator();
  });
}

start();
