import { WebSocket, WebSocketServer } from 'ws';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { matchEvents } from '../services/matchEvents.js';

const HEARTBEAT_INTERVAL_MS = 30000;
const CATCHUP_LIMIT = 100;

const rooms = new Map();
let wss = null;
let heartbeatInterval = null;
let onBallHandler = null;
let onMatchResetHandler = null;
let onPredictionsEvaluatedHandler = null;
let onCommentaryUpdateHandler = null;

function safeSend(ws, payload) {
  if (ws.readyState !== WebSocket.OPEN) {
    return;
  }
  const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
  ws.send(message);
}

function joinRoom(ws, matchId) {
  leaveRoom(ws);
  let room = rooms.get(matchId);
  if (!room) {
    room = new Set();
    rooms.set(matchId, room);
  }
  room.add(ws);
  ws.matchId = matchId;
}

function leaveRoom(ws) {
  if (!ws.matchId) {
    return;
  }
  const room = rooms.get(ws.matchId);
  if (room) {
    room.delete(ws);
    if (room.size === 0) {
      rooms.delete(ws.matchId);
    }
  }
}

export function broadcastToMatch(matchId, payload) {
  const room = rooms.get(matchId);
  if (!room || room.size === 0) {
    return;
  }
  const serialized = JSON.stringify(payload);
  for (const client of room) {
    safeSend(client, serialized);
  }
}

export function getWebSocketStats() {
  const roomCounts = {};
  for (const [matchId, clients] of rooms.entries()) {
    roomCounts[matchId] = clients.size;
  }
  return {
    connectedClients: wss ? wss.clients.size : 0,
    rooms: roomCounts,
  };
}

async function handleSubscribe(ws, msg) {
  const matchId =
    typeof msg.matchId === 'string' && msg.matchId.trim() ? msg.matchId.trim() : 'demo';

  joinRoom(ws, matchId);
  safeSend(ws, { type: 'subscribed', matchId });

  const lastSeq =
    typeof msg.lastSeq === 'number' && Number.isFinite(msg.lastSeq) && msg.lastSeq >= 0
      ? msg.lastSeq
      : 0;

  try {
    const match = await Match.findOne({ matchId }).select('-__v').lean();
    if (!match) {
      safeSend(ws, { type: 'error', message: `Match "${matchId}" not found` });
      return;
    }

    if (lastSeq > 0) {
      const missedBalls = await Ball.find({ matchId, seq: { $gt: lastSeq } })
        .select('-__v')
        .sort({ seq: 1 })
        .limit(CATCHUP_LIMIT)
        .lean();

      if (missedBalls.length > 0) {
        safeSend(ws, {
          type: 'catchup',
          matchId,
          balls: missedBalls,
          match,
          lastSeq: match.lastSeq,
        });
        return;
      }
    }

    safeSend(ws, {
      type: 'snapshot',
      matchId,
      match,
      lastSeq: match.lastSeq,
    });
  } catch (err) {
    console.error('[WS] Subscribe catch-up error:', err.message);
    safeSend(ws, { type: 'error', message: 'Failed to load match state' });
  }
}

export function initWebSocketHub(httpServer, { allowedOrigins = [] } = {}) {
  if (wss) {
    return wss;
  }

  const normalizedOrigins = allowedOrigins.map((origin) => origin.replace(/\/+$/, ''));

  wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    verifyClient: (info, done) => {
      if (!info.origin || normalizedOrigins.length === 0) {
        return done(true);
      }
      const reqOrigin = info.origin.replace(/\/+$/, '');
      if (normalizedOrigins.includes(reqOrigin)) {
        return done(true);
      }
      return done(false, 403, 'WebSocket origin not allowed');
    },
  });

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.matchId = 'demo';
    ws.userId = null;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (rawData) => {
      let msg;
      try {
        msg = JSON.parse(rawData.toString());
      } catch (_err) {
        safeSend(ws, { type: 'error', message: 'Invalid JSON payload' });
        return;
      }

      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
        safeSend(ws, { type: 'error', message: 'Message must include a string type' });
        return;
      }

      if (msg.type === 'subscribe') {
        handleSubscribe(ws, msg);
        return;
      }

      if (msg.type === 'ping') {
        safeSend(ws, { type: 'pong', timestamp: Date.now() });
        return;
      }

      safeSend(ws, { type: 'error', message: `Unsupported message type: ${msg.type}` });
    });

    ws.on('close', () => {
      leaveRoom(ws);
    });

    ws.on('error', () => {
      leaveRoom(ws);
    });
  });

  heartbeatInterval = setInterval(() => {
    if (!wss) {
      return;
    }
    for (const client of wss.clients) {
      if (client.isAlive === false) {
        leaveRoom(client);
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, HEARTBEAT_INTERVAL_MS);

  wss.on('close', () => {
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
  });

  onBallHandler = ({ match, ball }) => {
    broadcastToMatch(match.matchId, {
      type: 'ball',
      matchId: match.matchId,
      ball,
      match,
      lastSeq: match.lastSeq,
    });
  };

  onMatchResetHandler = ({ match }) => {
    broadcastToMatch(match.matchId, {
      type: 'match_reset',
      matchId: match.matchId,
      seq: match.lastSeq ?? 0,
      lastSeq: match.lastSeq ?? 0,
      score: match.score || { runs: 0, wickets: 0, overs: 0, balls: 0 },
      currentInnings: match.innings || 1,
      status: match.status || 'live',
      match,
    });
  };

  onPredictionsEvaluatedHandler = ({ matchId, results = [], leaderboard = null }) => {
    for (const result of results) {
      broadcastToMatch(matchId, {
        type: 'prediction_result',
        matchId,
        userId: result.userId,
        targetSeq: result.targetSeq,
        status: result.status,
        pointsAwarded: result.pointsAwarded,
      });
    }

    if (leaderboard) {
      broadcastToMatch(matchId, {
        type: 'leaderboard_update',
        matchId,
        leaderboard,
      });
    }
  };

  onCommentaryUpdateHandler = ({ matchId, seq, commentary }) => {
    broadcastToMatch(matchId, {
      type: 'commentary_update',
      matchId,
      seq,
      commentary,
    });
  };

  matchEvents.on('ball', onBallHandler);
  matchEvents.on('match_reset', onMatchResetHandler);
  matchEvents.on('predictions_evaluated', onPredictionsEvaluatedHandler);
  matchEvents.on('commentary_update', onCommentaryUpdateHandler);

  console.log('WebSocket hub initialized at /ws');
  return wss;
}

export async function closeWebSocketHub() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }

  if (onBallHandler) {
    matchEvents.off('ball', onBallHandler);
    onBallHandler = null;
  }
  if (onMatchResetHandler) {
    matchEvents.off('match_reset', onMatchResetHandler);
    onMatchResetHandler = null;
  }
  if (onPredictionsEvaluatedHandler) {
    matchEvents.off('predictions_evaluated', onPredictionsEvaluatedHandler);
    onPredictionsEvaluatedHandler = null;
  }
  if (onCommentaryUpdateHandler) {
    matchEvents.off('commentary_update', onCommentaryUpdateHandler);
    onCommentaryUpdateHandler = null;
  }

  rooms.clear();

  if (!wss) {
    return;
  }

  const currentWss = wss;
  wss = null;

  for (const client of currentWss.clients) {
    client.terminate();
  }

  await new Promise((resolve) => currentWss.close(resolve));
  console.log('WebSocket hub closed');
}
