import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, WS_URL } from '../config.js';

const MAX_FEED_ITEMS = 100;
const MAX_CHAT_ITEMS = 100;
const BACKOFF_STEPS = [1000, 2000, 4000, 8000, 10000];
const WICKET_PREF_KEY = 'krikbuzz_wicket_alerts';

function getSnapshotStorageKey(matchId) {
  return `krikbuzz_offline_snapshot_${matchId}`;
}

function readOfflineSnapshot(matchId) {
  try {
    const raw = localStorage.getItem(getSnapshotStorageKey(matchId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeOfflineSnapshot(matchId, matchObj, ballsList) {
  if (!matchObj) return;
  try {
    localStorage.setItem(
      getSnapshotStorageKey(matchId),
      JSON.stringify({
        match: matchObj,
        balls: Array.isArray(ballsList) ? ballsList.slice(0, 25) : [],
        runId: matchObj.runId || '',
        savedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clearOfflineSnapshot(matchId) {
  try {
    localStorage.removeItem(getSnapshotStorageKey(matchId));
    sessionStorage.removeItem(getSnapshotStorageKey(matchId));
  } catch {
    // Ignore storage access errors
  }
  if (typeof caches !== 'undefined') {
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) =>
            caches
              .open(key)
              .then((cache) =>
                Promise.all([
                  cache.delete(`/api/matches/${matchId}`),
                  cache.delete(`/api/matches/${matchId}/balls?limit=30`),
                ])
              )
              .catch(() => {})
          )
        )
      )
      .catch(() => {});
  }
}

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
  const [match, setMatch] = useState(() => readOfflineSnapshot(matchId)?.match || null);
  const [balls, setBalls] = useState(() => readOfflineSnapshot(matchId)?.balls || []);
  const [lastSeq, setLastSeq] = useState(0);
  const [status, setStatus] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'connecting'
  );
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOfflineSnapshot, setIsOfflineSnapshot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lastPredictionEvent, setLastPredictionEvent] = useState(null);
  const [wicketAlertsEnabled, setWicketAlertsEnabled] = useState(() => {
    try {
      return localStorage.getItem(WICKET_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [wicketToast, setWicketToast] = useState('');

  const lastSeqRef = useRef(0);
  const runIdRef = useRef(readOfflineSnapshot(matchId)?.match?.runId || '');
  const matchRef = useRef(match);
  const ballsRef = useRef(balls);
  const wicketAlertsRef = useRef(wicketAlertsEnabled);
  const lastWicketNotifiedSeqRef = useRef(0);
  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const retryIndexRef = useRef(0);
  const unmountedRef = useRef(false);

  useEffect(() => {
    matchRef.current = match;
    writeOfflineSnapshot(matchId, match, ballsRef.current);
  }, [match, matchId]);

  useEffect(() => {
    ballsRef.current = balls;
    if (matchRef.current) {
      writeOfflineSnapshot(matchId, matchRef.current, balls);
    }
  }, [balls, matchId]);

  useEffect(() => {
    wicketAlertsRef.current = wicketAlertsEnabled;
  }, [wicketAlertsEnabled]);

  const toggleWicketAlerts = useCallback(async () => {
    if (wicketAlertsRef.current) {
      setWicketAlertsEnabled(false);
      try {
        localStorage.setItem(WICKET_PREF_KEY, 'false');
      } catch {}
      return false;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {}
      }
    }

    setWicketAlertsEnabled(true);
    try {
      localStorage.setItem(WICKET_PREF_KEY, 'true');
    } catch {}
    return true;
  }, []);

  const notifyWicketIfEnabled = useCallback((matchObj, ballObj) => {
    if (!wicketAlertsRef.current || !ballObj) return;
    if (!ballObj.isWicket && ballObj.outcome !== 'W') return;
    if (ballObj.seq <= lastWicketNotifiedSeqRef.current) return;
    lastWicketNotifiedSeqRef.current = ballObj.seq;

    const scoreStr = matchObj?.score
      ? `${matchObj.battingTeam} ${matchObj.score.runs}/${matchObj.score.wickets} (${matchObj.score.overs}.${matchObj.score.balls})`
      : '';
    const title = `WICKET! ${ballObj.batter} out`;
    const body = `${ballObj.bowler} strikes (${ballObj.over}.${ballObj.ballInOver}). ${scoreStr}`;
    setWicketToast(`${title} — ${body}`);

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, { body, icon: '/krikbuzz-favicon.png' });
      } catch {
        // Fallback already shown via wicketToast
      }
    }
  }, []);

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

  const applyRunReset = useCallback(
    (nextMatch = null, resetSeq = 0, nextRunId = '') => {
      clearOfflineSnapshot(matchId);
      const resolvedRunId = nextRunId || nextMatch?.runId || '';
      if (resolvedRunId) {
        runIdRef.current = resolvedRunId;
      }
      lastWicketNotifiedSeqRef.current = 0;
      ballsRef.current = [];
      setBalls([]);
      updateLastSeq(resetSeq, true);
      if (nextMatch) {
        setMatch({ ...nextMatch, lastSeq: resetSeq });
      }
    },
    [matchId, updateLastSeq]
  );

  const isRunMismatch = useCallback((incomingMatch, incomingBalls = [], incomingRunId = '') => {
    const targetRunId =
      incomingRunId || incomingMatch?.runId || incomingBalls?.[0]?.runId || '';
    if (targetRunId && runIdRef.current && targetRunId !== runIdRef.current) {
      return true;
    }
    const maxIncomingBallSeq =
      Array.isArray(incomingBalls) && incomingBalls.length > 0
        ? Math.max(...incomingBalls.map((b) => (typeof b?.seq === 'number' ? b.seq : 0)))
        : null;
    const targetSeq =
      typeof incomingMatch?.lastSeq === 'number' ? incomingMatch.lastSeq : maxIncomingBallSeq;
    if (targetSeq !== null && targetSeq < lastSeqRef.current) {
      return true;
    }
    return false;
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
      setIsOfflineSnapshot(true);
      return;
    }

    clearReconnectTimer();
    cleanupSocket(socketRef.current);

    setStatus((prev) => (prev === 'live' ? 'reconnecting' : prev === 'offline' ? 'connecting' : prev));

    const socket = new WebSocket(`${WS_URL}/ws?matchId=${encodeURIComponent(matchId)}`);
    socketRef.current = socket;

    socket.onopen = () => {
      if (unmountedRef.current || socketRef.current !== socket) {
        cleanupSocket(socket);
        return;
      }
      retryIndexRef.current = 0;
      setStatus('live');
      setIsOfflineSnapshot(false);
      socket.send(
        JSON.stringify({
          type: 'subscribe',
          matchId,
          lastSeq: lastSeqRef.current,
          runId: runIdRef.current || undefined,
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

      if (payload.type === 'reset' || payload.type === 'match_reset') {
        const resetSeq = typeof payload.seq === 'number' ? payload.seq : 0;
        const resetScore = payload.score || { runs: 0, wickets: 0, overs: 0, balls: 0 };
        const resetInnings = payload.currentInnings || 1;
        const resetRunId = payload.runId || payload.match?.runId || '';
        clearOfflineSnapshot(matchId);
        if (resetRunId) {
          runIdRef.current = resetRunId;
        }
        lastWicketNotifiedSeqRef.current = 0;
        ballsRef.current = [];
        setBalls([]);
        updateLastSeq(resetSeq, true);
        setMatch((prev) =>
          payload.match
            ? { ...payload.match, lastSeq: resetSeq }
            : prev
            ? {
                ...prev,
                runId: resetRunId || prev.runId,
                status: payload.status || 'live',
                innings: resetInnings,
                battingTeam: prev.teams?.home || 'IND',
                score: resetScore,
                target: null,
                resultSummary: '',
                inningsScores: [],
                inningsSummaries: [],
                scorecard: [],
                lastSixBalls: [],
                lastSeq: resetSeq,
              }
            : null
        );
        setLastUpdated(Date.now());
      } else if (payload.type === 'snapshot') {
        const mismatch = isRunMismatch(payload.match, [], payload.runId);
        if (mismatch) {
          applyRunReset(payload.match, payload.lastSeq ?? 0, payload.runId);
        } else {
          if (payload.runId || payload.match?.runId) {
            runIdRef.current = payload.runId || payload.match.runId;
          }
          if (payload.match) {
            setMatch(payload.match);
          }
          if (typeof payload.lastSeq === 'number') {
            updateLastSeq(payload.lastSeq);
          }
        }
      } else if (payload.type === 'catchup') {
        const incomingBalls = Array.isArray(payload.balls) ? payload.balls : [];
        const mismatch = isRunMismatch(payload.match, incomingBalls, payload.runId);
        if (mismatch) {
          applyRunReset(payload.match, 0, payload.runId);
        }
        if (payload.runId || payload.match?.runId) {
          runIdRef.current = payload.runId || payload.match.runId;
        }
        if (payload.match) {
          setMatch(payload.match);
        }
        if (incomingBalls.length > 0) {
          setBalls((prev) => mergeBalls(mismatch ? [] : prev, incomingBalls));
          setLastUpdated(Date.now());
        }
        if (typeof payload.lastSeq === 'number') {
          updateLastSeq(payload.lastSeq, mismatch);
        }
      } else if (payload.type === 'ball') {
        const incomingBalls = payload.ball ? [payload.ball] : [];
        const mismatch = isRunMismatch(payload.match, incomingBalls, payload.runId);
        if (mismatch) {
          applyRunReset(payload.match, 0, payload.runId);
        }
        if (payload.runId || payload.match?.runId || payload.ball?.runId) {
          runIdRef.current = payload.runId || payload.match?.runId || payload.ball.runId;
        }
        if (payload.match) {
          setMatch(payload.match);
        }
        if (payload.ball) {
          setBalls((prev) => mergeBalls(mismatch ? [] : prev, [payload.ball]));
          updateLastSeq(payload.ball.seq, mismatch);
          setLastUpdated(Date.now());
          if (!payload.replayed) {
            notifyWicketIfEnabled(payload.match, payload.ball);
          }
        }
        if (typeof payload.lastSeq === 'number') {
          updateLastSeq(payload.lastSeq, mismatch);
        }
      } else if (payload.type === 'chat_message') {
        if (payload.message) {
          setChatMessages((prev) => mergeChatMessages(prev, [payload.message]));
        }
      } else if (payload.type === 'leaderboard_update') {
        if (Array.isArray(payload.leaderboard)) {
          setLeaderboard(payload.leaderboard);
        }
      } else if (
        payload.type === 'prediction_result' ||
        payload.type === 'over_prediction_result'
      ) {
        setLastPredictionEvent({
          ...payload,
          receivedAt: Date.now(),
        });
      } else if (payload.type === 'commentary_update') {
        if (typeof payload.seq === 'number') {
          setBalls((prev) =>
            prev.map((item) =>
              !item.isDivider && item.seq === payload.seq
                ? {
                    ...item,
                    ...(typeof payload.commentary === 'string' && payload.commentary
                      ? { commentary: payload.commentary }
                      : {}),
                    ...(typeof payload.aiNote === 'string' && payload.aiNote
                      ? { aiNote: payload.aiNote }
                      : {}),
                  }
                : item
            )
          );
        }
      } else if (payload.type === 'innings_summary' && payload.inningsSummary) {
        setMatch((prev) => {
          if (!prev) return prev;
          const existing = Array.isArray(prev.inningsSummaries) ? prev.inningsSummaries : [];
          const nextSummaries = [
            ...existing.filter((s) => s.innings !== payload.inningsSummary.innings),
            payload.inningsSummary,
          ].sort((a, b) => a.innings - b.innings);
          return { ...prev, inningsSummaries: nextSummaries };
        });
      }
    };

    socket.onclose = () => {
      if (unmountedRef.current || socketRef.current !== socket) {
        return;
      }
      socketRef.current = null;

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatus('offline');
        setIsOfflineSnapshot(true);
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
  }, [
    applyRunReset,
    cleanupSocket,
    clearReconnectTimer,
    isRunMismatch,
    matchId,
    notifyWicketIfEnabled,
    updateLastSeq,
  ]);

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

        let matchData = null;
        if (matchRes.ok) {
          matchData = await matchRes.json();
        }

        if (ballsRes.ok) {
          const ballsData = await ballsRes.json();
          const initialBalls = Array.isArray(ballsData.balls) ? ballsData.balls : [];
          const incomingRunId = ballsData.runId || matchData?.runId || initialBalls[0]?.runId || '';
          const mismatch = isRunMismatch(matchData, initialBalls, incomingRunId);
          if (mismatch) {
            clearOfflineSnapshot(matchId);
          }
          if (incomingRunId) {
            runIdRef.current = incomingRunId;
          }
          if (matchData) {
            setMatch(matchData);
            setIsOfflineSnapshot(false);
          }
          // Initial HTTP hydration from MongoDB is authoritative for the latest window:
          // replace any stale cached offline snapshot balls rather than merging with them.
          const freshBalls = mergeBalls([], initialBalls);
          ballsRef.current = freshBalls;
          setBalls(freshBalls);
          const maxBallSeq =
            initialBalls.length > 0 ? Math.max(...initialBalls.map((b) => b.seq || 0)) : 0;
          const authoritativeSeq =
            typeof matchData?.lastSeq === 'number'
              ? matchData.lastSeq
              : typeof ballsData.lastSeq === 'number'
              ? ballsData.lastSeq
              : maxBallSeq;
          updateLastSeq(authoritativeSeq, true);
        } else if (matchData) {
          if (matchData.runId) {
            runIdRef.current = matchData.runId;
          }
          setMatch(matchData);
          setIsOfflineSnapshot(false);
          if (typeof matchData.lastSeq === 'number') {
            updateLastSeq(matchData.lastSeq, isRunMismatch(matchData, []));
          }
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          const cached = readOfflineSnapshot(matchId);
          if (cached?.match) {
            setMatch(cached.match);
            setBalls(cached.balls || []);
            setIsOfflineSnapshot(true);
          }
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
      setIsOfflineSnapshot(false);
      connect();
    };
    const handleOffline = () => {
      clearReconnectTimer();
      cleanupSocket(socketRef.current);
      socketRef.current = null;
      setStatus('offline');
      setIsOfflineSnapshot(true);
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
  }, [cleanupSocket, clearReconnectTimer, connect, isRunMismatch, matchId, updateLastSeq]);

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
    isOfflineSnapshot,
    reconnectNow,
    chatMessages,
    hydrateChatMessages,
    leaderboard,
    setLeaderboard,
    lastPredictionEvent,
    wicketAlertsEnabled,
    toggleWicketAlerts,
    wicketToast,
    clearWicketToast: () => setWicketToast(''),
  };
}
