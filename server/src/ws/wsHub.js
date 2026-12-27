import { WebSocket, WebSocketServer } from 'ws';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { matchEvents } from '../services/matchEvents.js';
import { createRedisPubSubAdapter } from './redisPubSub.js';

const HEARTBEAT_INTERVAL_MS = 30000;
const CATCHUP_LIMIT = 200;

const rooms = new Map();
let wss = null;
let heartbeatInterval = null;
let redisAdapter = { mode: 'memory', publish: () => false, close: async () => {} };
let onBallHandler = null;
let onMatchResetHandler = null;
let onPredictionsEvaluatedHandler = null;
let onOverPredictionsEvaluatedHandler = null;
let onCommentaryUpdateHandler = null;
let onInningsSummaryHandler = null;

function safeSend(ws, payload) {
  if (ws.readyState !== WebSocket.OPEN) {
    return;
  }
  const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
  ws.send(message);
}

function sendFrameToClient(client, payload, serialized) {
  if (client._replaying) {
    client._pendingLive = client._pendingLive || [];
    client._pendingLive.push(payload);
    return;
  }
  if (payload?.type === 'reset' || payload?.type === 'match_reset') {
    client._lastSentSeq = payload.seq ?? 0;
    client._runId = payload.runId || null;
  } else if (payload?.type === 'ball') {
    if (payload.runId && client._runId && payload.runId !== client._runId) {
      client._lastSentSeq = 0;
      client._runId = payload.runId;
    } else if (payload.runId && !client._runId) {
      client._runId = payload.runId;
    }
    const ballSeq = payload.seq ?? payload.ball?.seq;
    if (typeof ballSeq === 'number') {
      if (typeof client._lastSentSeq === 'number' && ballSeq <= client._lastSentSeq) {
        return;
      }
      client._lastSentSeq = ballSeq;
    }
  }
  safeSend(client, serialized || payload);
}

function broadcastLocalToMatch(matchId, payload) {
  const room = rooms.get(matchId);
  if (!room || room.size === 0) {
    return;
  }
  const serialized = JSON.stringify(payload);
  for (const client of room) {
    sendFrameToClient(client, payload, serialized);
  }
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
  broadcastLocalToMatch(matchId, payload);
  redisAdapter.publish(matchId, payload);
}

export function getWebSocketStats() {
  const roomCounts = {};
  for (const [matchId, clients] of rooms.entries()) {
    roomCounts[matchId] = clients.size;
  }
  return {
    connectedClients: wss ? wss.clients.size : 0,
    rooms: roomCounts,
    pubsubMode: redisAdapter.mode,
    redisReady: typeof redisAdapter.isReady === 'function' ? redisAdapter.isReady() : false,
  };
}

async function handleSubscribe(ws, msg, { emitBallFramesOnSince = false } = {}) {
  const matchId =
    typeof msg.matchId === 'string' && msg.matchId.trim() ? msg.matchId.trim() : 'demo';

  ws._replaying = true;
  ws._pendingLive = [];
  joinRoom(ws, matchId);

  const rawSince =
    typeof msg.since === 'number'
      ? msg.since
      : typeof msg.lastSeq === 'number'
      ? msg.lastSeq
      : null;
  const lastSeq =
    rawSince !== null && Number.isFinite(rawSince) && rawSince >= 0 ? rawSince : null;
  const clientRunId =
    typeof msg.runId === 'string' && msg.runId.trim() ? msg.runId.trim() : null;

  try {
    const match = await Match.findOne({ matchId }).select('-__v').lean();
    if (!match) {
      ws._replaying = false;
      ws._pendingLive = [];
      safeSend(ws, { type: 'error', message: `Match "${matchId}" not found` });
      return;
    }

    const serverRunId = match.runId || '';
    const serverLastSeq = match.lastSeq ?? 0;
    const isRunReset = Boolean(
      (clientRunId && serverRunId && clientRunId !== serverRunId) ||
        (lastSeq !== null && lastSeq > serverLastSeq)
    );
    ws._runId = serverRunId || null;

    let effectiveSince = lastSeq;
    if (isRunReset) {
      effectiveSince = 0;
      ws._lastSentSeq = 0;
    }

    safeSend(ws, {
      type: 'subscribed',
      matchId,
      runId: serverRunId,
      since: effectiveSince ?? 0,
    });

    if (isRunReset) {
      safeSend(ws, {
        type: 'reset',
        matchId,
        runId: serverRunId,
        seq: 0,
        lastSeq: 0,
        score: match.score || { runs: 0, wickets: 0, overs: 0, balls: 0 },
        currentInnings: match.innings || 1,
        status: match.status || 'live',
        match,
      });
    }

    if (effectiveSince !== null && (effectiveSince > 0 || emitBallFramesOnSince || isRunReset)) {
      const ballQuery = {
        matchId,
        ...(serverRunId ? { runId: serverRunId } : {}),
        seq: { $gt: effectiveSince },
      };
      const missedBalls = await Ball.find(ballQuery)
        .select('-__v')
        .sort({ seq: 1 })
        .limit(CATCHUP_LIMIT)
        .lean();

      if (missedBalls.length > 0) {
        if (emitBallFramesOnSince) {
          for (const b of missedBalls) {
            if (typeof ws._lastSentSeq === 'number' && b.seq <= ws._lastSentSeq) {
              continue;
            }
            ws._lastSentSeq = b.seq;
            safeSend(ws, {
              type: 'ball',
              seq: b.seq,
              matchId,
              runId: serverRunId,
              ball: b,
              match,
              lastSeq: match.lastSeq,
              replayed: true,
            });
          }
        } else {
          ws._lastSentSeq = Math.max(
            typeof ws._lastSentSeq === 'number' ? ws._lastSentSeq : 0,
            missedBalls[missedBalls.length - 1].seq
          );
          safeSend(ws, {
            type: 'catchup',
            matchId,
            runId: serverRunId,
            balls: missedBalls,
            match,
            lastSeq: match.lastSeq,
          });
        }
      }
    }

    safeSend(ws, {
      type: 'snapshot',
      matchId,
      runId: serverRunId,
      match,
      lastSeq: match.lastSeq,
    });

    const pending = ws._pendingLive || [];
    ws._pendingLive = [];
    ws._replaying = false;
    for (const queued of pending) {
      sendFrameToClient(ws, queued);
    }
  } catch (err) {
    ws._replaying = false;
    ws._pendingLive = [];
    console.error('[WS] Subscribe catch-up error:', err.message);
    safeSend(ws, { type: 'error', message: 'Failed to load match state' });
  }
}

export function initWebSocketHub(httpServer, { allowedOrigins = [] } = {}) {
  if (wss) {
    return wss;
  }

  const normalizedOrigins = allowedOrigins.map((origin) => origin.replace(/\/+$/, ''));
  redisAdapter = createRedisPubSubAdapter(process.env.REDIS_URL, (remoteMatchId, remotePayload) => {
    broadcastLocalToMatch(remoteMatchId, remotePayload);
  });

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

  wss.on('connection', (ws, req) => {
    ws.isAlive = true;
    ws.matchId = 'demo';
    ws.userId = null;
    ws._replaying = false;
    ws._pendingLive = [];
    ws._lastSentSeq = null;
    ws._runId = null;

    if (req?.url) {
      try {
        const parsedUrl = new URL(req.url, 'http://localhost');
        const qMatchId = parsedUrl.searchParams.get('matchId');
        const qSinceRaw = parsedUrl.searchParams.get('since');
        const qRunId = parsedUrl.searchParams.get('runId');
        if (qMatchId || qSinceRaw !== null) {
          const parsedSince = qSinceRaw !== null ? Number(qSinceRaw) : null;
          ws._lastSentSeq =
            parsedSince !== null && Number.isFinite(parsedSince) && parsedSince >= 0
              ? parsedSince
              : null;
          handleSubscribe(
            ws,
            {
              matchId: qMatchId || 'demo',
              runId: qRunId || undefined,
              since:
                parsedSince !== null && Number.isFinite(parsedSince) && parsedSince >= 0
                  ? parsedSince
                  : undefined,
            },
            { emitBallFramesOnSince: qSinceRaw !== null }
          );
        }
      } catch {
        // Ignore malformed WS query strings; explicit subscribe still works
      }
    }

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
        handleSubscribe(ws, msg, { emitBallFramesOnSince: false });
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
      seq: ball.seq,
      matchId: match.matchId,
      runId: match.runId || ball.runId || '',
      ball,
      match,
      lastSeq: match.lastSeq,
    });
  };

  onMatchResetHandler = ({ match }) => {
    broadcastToMatch(match.matchId, {
      type: 'reset',
      matchId: match.matchId,
      runId: match.runId || '',
      seq: 0,
      lastSeq: 0,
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

  onOverPredictionsEvaluatedHandler = ({
    matchId,
    innings,
    over,
    overRuns,
    results = [],
    leaderboard = null,
  }) => {
    for (const result of results) {
      broadcastToMatch(matchId, {
        type: 'over_prediction_result',
        matchId,
        innings,
        over,
        overRuns,
        ...result,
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

  onCommentaryUpdateHandler = ({ matchId, seq, commentary, aiNote }) => {
    broadcastToMatch(matchId, {
      type: 'commentary_update',
      matchId,
      seq,
      commentary,
      aiNote: aiNote || '',
    });
  };

  onInningsSummaryHandler = ({ matchId, inningsSummary }) => {
    broadcastToMatch(matchId, {
      type: 'innings_summary',
      matchId,
      inningsSummary,
    });
  };

  matchEvents.on('ball', onBallHandler);
  matchEvents.on('match_reset', onMatchResetHandler);
  matchEvents.on('predictions_evaluated', onPredictionsEvaluatedHandler);
  matchEvents.on('over_predictions_evaluated', onOverPredictionsEvaluatedHandler);
  matchEvents.on('commentary_update', onCommentaryUpdateHandler);
  matchEvents.on('innings_summary', onInningsSummaryHandler);

  console.log(`WebSocket hub initialized at /ws (pubsub: ${redisAdapter.mode})`);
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
  if (onOverPredictionsEvaluatedHandler) {
    matchEvents.off('over_predictions_evaluated', onOverPredictionsEvaluatedHandler);
    onOverPredictionsEvaluatedHandler = null;
  }
  if (onCommentaryUpdateHandler) {
    matchEvents.off('commentary_update', onCommentaryUpdateHandler);
    onCommentaryUpdateHandler = null;
  }
  if (onInningsSummaryHandler) {
    matchEvents.off('innings_summary', onInningsSummaryHandler);
    onInningsSummaryHandler = null;
  }

  await redisAdapter.close();
  redisAdapter = { mode: 'memory', publish: () => false, close: async () => {} };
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
