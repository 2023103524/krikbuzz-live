import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, WS_URL } from '../config.js';

const MAX_FEED_ITEMS = 100;
const MAX_CHAT_ITEMS = 100;
const BACKOFF_STEPS = [1000, 2000, 4000, 8000, 10000];

function mergeChatMessages(existing, incoming) {
  const byId = new Map();
  for (const msg of existing) {
    if (msg?._id) {
      byId.set(msg._id, msg);
    }
  }
  for (const msg of incoming) {
    if (msg?._id) {
      byId.set(msg._id, msg);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-MAX_CHAT_ITEMS);
}

function mergeBalls(existing, incoming) {
  const byKey = new Map();

  for (const item of existing) {
    const key = item.isDivider ? `divider-${item.seq}` : item.seq;
    byKey.set(key, item);
  }
  for (const item of incoming) {
    const key = item.isDivider ? `divider-${item.seq}` : item.seq;
    byKey.set(key, item);
  }

  return Array.from(byKey.values())
    .sort((a, b) => b.seq - a.seq)
    .slice(0, MAX_FEED_ITEMS);
}

export function useMatchSocket(matchId) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [lastSeq, setLastSeq] = useState(0);
  const [status, setStatus] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'connecting'
  );
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [chatMessages, setChatMessages] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lastPredictionEvent, setLastPredictionEvent] = useState(null);

  const lastSeqRef = useRef(0);
  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const retryIndexRef = useRef(0);
  const unmountedRef = useRef(false);

  const updateLastSeq = useCallback((nextSeq, force = false) => {
    if (
      typeof nextSeq === 'number' &&
      Number.isFinite(nextSeq) &&
      (force || nextSeq > lastSeqRef.current)
    ) {
      lastSeqRef.current = nextSeq;
      setLastSeq(nextSeq);
    }
  }, []);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const cleanupSocket = useCallback((socket) => {
    if (!socket) {
      return;
    }
    socket.onopen = null;
    socket.onmessage = null;
    socket.onclose = null;
    socket.onerror = null;
    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      socket.close();
    }
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current) {
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('offline');
      return;
    }

    clearReconnectTimer();
    cleanupSocket(socketRef.current);

    setStatus((prev) => (prev === 'live' ? 'reconnecting' : prev === 'offline' ? 'connecting' : prev));

    const socket = new WebSocket(`${WS_URL}/ws`);
    socketRef.current = socket;

    socket.onopen = () => {
      if (unmountedRef.current || socketRef.current !== socket) {
        cleanupSocket(socket);
        return;
      }
      retryIndexRef.current = 0;
      setStatus('live');
      socket.send(
        JSON.stringify({
          type: 'subscribe',
          matchId,
          lastSeq: lastSeqRef.current,
        })
      );
    };

    socket.onmessage = (event) => {
      if (unmountedRef.current) {
        return;
      }

      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }

      if (payload.type === 'snapshot') {
        if (payload.match) {
          setMatch(payload.match);
        }
        if (typeof payload.lastSeq === 'number') {
          updateLastSeq(payload.lastSeq);
        }
      } else if (payload.type === 'catchup') {
        if (payload.match) {
          setMatch(payload.match);
        }
        if (Array.isArray(payload.balls) && payload.balls.length > 0) {
          setBalls((prev) => mergeBalls(prev, payload.balls));
          setLastUpdated(Date.now());
        }
        if (typeof payload.lastSeq === 'number') {
          updateLastSeq(payload.lastSeq);
        }
      } else if (payload.type === 'ball') {
        if (payload.match) {
          setMatch(payload.match);
        }
        if (payload.ball) {
          setBalls((prev) => mergeBalls(prev, [payload.ball]));
          updateLastSeq(payload.ball.seq);
          setLastUpdated(Date.now());
        }
        if (typeof payload.lastSeq === 'number') {
          updateLastSeq(payload.lastSeq);
        }
      } else if (payload.type === 'match_reset') {
        const resetSeq = typeof payload.seq === 'number' ? payload.seq : 0;
        const resetScore = payload.score || { runs: 0, wickets: 0, overs: 0, balls: 0 };
        const resetInnings = payload.currentInnings || 1;
        setMatch((prev) =>
          payload.match
            ? { ...payload.match, lastSeq: resetSeq }
            : prev
            ? {
                ...prev,
                status: payload.status || 'live',
                innings: resetInnings,
                battingTeam: prev.teams?.home || 'IND',
                score: resetScore,
                target: null,
                resultSummary: '',
                inningsScores: [],
                scorecard: [],
                lastSixBalls: [],
                lastSeq: resetSeq,
              }
            : null
        );
        setBalls([]);
        updateLastSeq(resetSeq, true);
        setLastUpdated(Date.now());
      } else if (payload.type === 'chat_message') {
        if (payload.message) {
          setChatMessages((prev) => mergeChatMessages(prev, [payload.message]));
        }
      } else if (payload.type === 'leaderboard_update') {
        if (Array.isArray(payload.leaderboard)) {
          setLeaderboard(payload.leaderboard);
        }
      } else if (payload.type === 'prediction_result') {
        setLastPredictionEvent({
          ...payload,
          receivedAt: Date.now(),
        });
      } else if (payload.type === 'commentary_update') {
        if (typeof payload.seq === 'number' && typeof payload.commentary === 'string') {
          setBalls((prev) =>
            prev.map((item) =>
              !item.isDivider && item.seq === payload.seq
                ? { ...item, commentary: payload.commentary }
                : item
            )
          );
        }
      }
    };

    socket.onclose = () => {
      if (unmountedRef.current || socketRef.current !== socket) {
        return;
      }
      socketRef.current = null;

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatus('offline');
        return;
      }

      setStatus('reconnecting');
      const delay = BACKOFF_STEPS[Math.min(retryIndexRef.current, BACKOFF_STEPS.length - 1)];
      retryIndexRef.current += 1;
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    socket.onerror = () => {
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    };
  }, [cleanupSocket, clearReconnectTimer, matchId, updateLastSeq]);

  const reconnectNow = useCallback(() => {
    retryIndexRef.current = 0;
    setStatus('connecting');
    connect();
  }, [connect]);

  useEffect(() => {
    unmountedRef.current = false;
    const abortController = new AbortController();

    async function hydrateInitialState() {
      setIsLoading(true);
      try {
        const [matchRes, ballsRes] = await Promise.all([
          fetch(`${API_URL}/api/matches/${matchId}`, { signal: abortController.signal }),
          fetch(`${API_URL}/api/matches/${matchId}/balls?limit=30`, {
            signal: abortController.signal,
          }),
        ]);

        if (unmountedRef.current || abortController.signal.aborted) {
          return;
        }

        if (matchRes.ok) {
          const matchData = await matchRes.json();
          setMatch(matchData);
          if (typeof matchData.lastSeq === 'number') {
            updateLastSeq(matchData.lastSeq);
          }
        }

        if (ballsRes.ok) {
          const ballsData = await ballsRes.json();
          const initialBalls = Array.isArray(ballsData.balls) ? ballsData.balls : [];
          if (initialBalls.length > 0) {
            setBalls((prev) => mergeBalls(prev, initialBalls));
            const maxBallSeq = Math.max(...initialBalls.map((b) => b.seq || 0));
            updateLastSeq(maxBallSeq);
          }
          if (typeof ballsData.lastSeq === 'number') {
            updateLastSeq(ballsData.lastSeq);
          }
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          // WebSocket reconnect will recover state once API is reachable
        }
      } finally {
        if (!unmountedRef.current && !abortController.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    hydrateInitialState();
    connect();

    const handleOnline = () => {
      retryIndexRef.current = 0;
      connect();
    };
    const handleOffline = () => {
      clearReconnectTimer();
      cleanupSocket(socketRef.current);
      socketRef.current = null;
      setStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unmountedRef.current = true;
      abortController.abort();
      clearReconnectTimer();
      cleanupSocket(socketRef.current);
      socketRef.current = null;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [cleanupSocket, clearReconnectTimer, connect, matchId, updateLastSeq]);

  const hydrateChatMessages = useCallback((history) => {
    if (!Array.isArray(history) || history.length === 0) {
      return;
    }
    setChatMessages((prev) => mergeChatMessages(prev, history));
  }, []);

  return {
    match,
    balls,
    lastSeq,
    status,
    lastUpdated,
    isLoading,
    reconnectNow,
    chatMessages,
    hydrateChatMessages,
    leaderboard,
    setLeaderboard,
    lastPredictionEvent,
  };
}
