import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API_URL } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';
import { LeaderboardPanel } from './LeaderboardPanel.jsx';

const BUCKET_OPTIONS = [
  {
    id: '0-5',
    label: '0–5 Runs',
    desc: 'Tight / wickets',
    style: 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900',
  },
  {
    id: '6-10',
    label: '6–10 Runs',
    desc: 'Steady scoring',
    style: 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900',
  },
  {
    id: '11+',
    label: '11+ Runs',
    desc: 'Big over',
    style: 'border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-900',
  },
];

function StatusPill({ status, pointsAwarded }) {
  if (status === 'won') {
    return (
      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold shrink-0">
        WON +{pointsAwarded}
      </span>
    );
  }
  if (status === 'lost') {
    return (
      <span className="rounded-full bg-gray-100 text-gray-600 px-2 py-0.5 text-[11px] font-semibold shrink-0">
        LOST
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-semibold shrink-0">
      PENDING
    </span>
  );
}

export function PredictionsPanel({
  matchId,
  match,
  balls = [],
  lastSeq,
  leaderboard,
  onLeaderboardLoaded,
  lastPredictionEvent,
  onOpenAuth,
  showLeaderboard = true,
}) {
  const { user, authFetch, refreshUser } = useAuth();
  const userId = user?.id || null;

  const [predictions, setPredictions] = useState([]);
  const [stats, setStats] = useState({ totalPoints: 0, pendingCount: 0, wonCount: 0, lostCount: 0 });
  const [initialLoading, setInitialLoading] = useState(false);
  const [predsError, setPredsError] = useState('');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [selectedBucket, setSelectedBucket] = useState('');

  const leaderboardSeqRef = useRef(0);
  const predsSeqRef = useRef(0);
  const leaderboardAbortRef = useRef(null);
  const predsAbortRef = useRef(null);
  const prevLastSeqRef = useRef(lastSeq);
  const lastHandledEventAtRef = useRef(0);

  const currentInnings = match?.innings || 1;
  const completedOvers = match?.score?.overs ?? 0;
  const ballsInCurrentOver = match?.score?.balls ?? 0;

  const overAlreadyStarted =
    ballsInCurrentOver > 0 ||
    balls.some(
      (b) => !b.isDivider && (b.innings || 1) === currentInnings && b.over === completedOvers
    );

  const currentOverNumber = completedOvers + 1;
  const nextOpenOver = overAlreadyStarted ? currentOverNumber + 1 : currentOverNumber;
  const atOversLimit = Boolean(match?.oversLimit && nextOpenOver > match.oversLimit);
  const isLive = match?.status === 'live' && !atOversLimit;

  // Reset highlighted bucket selection only when the open innings/over window changes
  useEffect(() => {
    setSelectedBucket('');
    setFeedback('');
  }, [matchId, currentInnings, nextOpenOver]);

  const loadLeaderboard = useCallback(async () => {
    const reqId = ++leaderboardSeqRef.current;
    if (leaderboardAbortRef.current) {
      leaderboardAbortRef.current.abort();
    }
    const controller = new AbortController();
    leaderboardAbortRef.current = controller;
    setLeaderboardLoading(true);
    setLeaderboardError('');

    try {
      const res = await fetch(
        `${API_URL}/api/matches/${encodeURIComponent(matchId)}/leaderboard?limit=10`,
        { signal: controller.signal }
      );
      if (reqId !== leaderboardSeqRef.current) return;
      if (!res.ok) {
        setLeaderboardError('Could not load leaderboard.');
        return;
      }
      const data = await res.json();
      if (reqId === leaderboardSeqRef.current && Array.isArray(data.leaderboard)) {
        onLeaderboardLoaded(data.leaderboard);
      }
    } catch (err) {
      if (err?.name !== 'AbortError' && reqId === leaderboardSeqRef.current) {
        setLeaderboardError('Network error loading leaderboard.');
      }
    } finally {
      if (reqId === leaderboardSeqRef.current) {
        setLeaderboardLoading(false);
      }
    }
  }, [matchId, onLeaderboardLoaded]);

  const loadMyPredictions = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId) {
        setPredictions([]);
        setPredsError('');
        setInitialLoading(false);
        return;
      }
      const reqId = ++predsSeqRef.current;
      if (predsAbortRef.current) {
        predsAbortRef.current.abort();
      }
      const controller = new AbortController();
      predsAbortRef.current = controller;

      if (!silent) {
        setInitialLoading(true);
        setPredsError('');
      }
      try {
        const res = await authFetch(
          `/api/matches/${encodeURIComponent(matchId)}/predictions/me`,
          { signal: controller.signal }
        );
        if (reqId !== predsSeqRef.current) return;
        if (!res.ok) {
          if (!silent) setPredsError('Could not load your predictions.');
          return;
        }
        const data = await res.json();
        if (reqId !== predsSeqRef.current) {
          return;
        }
        setPredictions(Array.isArray(data.predictions) ? data.predictions : []);
        setStats({
          totalPoints: data.totalPoints ?? 0,
          pendingCount: data.pendingCount ?? 0,
          wonCount: data.wonCount ?? 0,
          lostCount: data.lostCount ?? 0,
        });
      } catch (err) {
        if (err?.name !== 'AbortError' && reqId === predsSeqRef.current && !silent) {
          setPredsError('Network error loading predictions.');
        }
      } finally {
        if (reqId === predsSeqRef.current) {
          setInitialLoading(false);
        }
      }
    },
    [authFetch, matchId, userId]
  );

  useEffect(() => {
    loadLeaderboard();
    return () => leaderboardAbortRef.current?.abort();
  }, [loadLeaderboard]);

  useEffect(() => {
    loadMyPredictions({ silent: false });
    return () => predsAbortRef.current?.abort();
  }, [loadMyPredictions]);

  // Only refresh predictions/leaderboard on explicit match reset (lastSeq dropped back to 0)
  useEffect(() => {
    const prev = prevLastSeqRef.current;
    prevLastSeqRef.current = lastSeq;
    if (prev > 0 && lastSeq === 0) {
      loadMyPredictions({ silent: true });
      loadLeaderboard();
    }
  }, [lastSeq, loadLeaderboard, loadMyPredictions]);

  // Silently re-sync once per evaluated prediction event (prevents refreshUser -> user loop)
  useEffect(() => {
    const eventTs = lastPredictionEvent?.receivedAt || 0;
    if (!lastPredictionEvent || !userId || eventTs <= lastHandledEventAtRef.current) {
      return;
    }
    if (lastPredictionEvent.userId === userId) {
      lastHandledEventAtRef.current = eventTs;
      loadMyPredictions({ silent: true });
      refreshUser();
    }
  }, [lastPredictionEvent, loadMyPredictions, refreshUser, userId]);

  const activePrediction = useMemo(
    () => predictions.find((p) => p.innings === currentInnings && p.over === nextOpenOver),
    [predictions, currentInnings, nextOpenOver]
  );

  async function handlePredict(bucket) {
    if (submitting || activePrediction || !isLive) {
      return;
    }
    setSelectedBucket(bucket);
    setSubmitting(true);
    setFeedback('');

    try {
      const res = await authFetch(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
        method: 'POST',
        body: JSON.stringify({
          innings: currentInnings,
          over: nextOpenOver,
          bucket,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(data.error || 'Could not submit over prediction');
        if (res.status === 409) {
          await loadMyPredictions({ silent: true });
        }
        return;
      }
      setPredictions((prev) =>
        [
          data,
          ...prev.filter((p) => !(p.innings === data.innings && p.over === data.over)),
        ].slice(0, 20)
      );
    } catch {
      setFeedback('Network error while submitting prediction');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="Over Run Predictions"
        className="rounded-xl border border-gray-200 bg-white p-3.5 sm:p-4 shadow-sm space-y-3 min-h-[210px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-gray-900">Next-Over Runs Predictor</h2>
            <p className="text-[11px] text-gray-500">
              Scoring: <strong>10 pts</strong> exact bucket · <strong>3 pts</strong> adjacent bucket
            </p>
          </div>
          {isLive ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-[#009270] tabular-nums">
              {overAlreadyStarted
                ? `Ov ${currentOverNumber} Locked · Open: Inn ${currentInnings} Ov ${nextOpenOver}`
                : `Open: Inn ${currentInnings} Ov ${nextOpenOver}`}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-gray-100 border border-gray-200 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
              Locked
            </span>
          )}
        </div>

        {!userId ? (
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-4 text-center space-y-2.5">
            <p className="text-xs text-gray-600">
              Sign in as a fan to predict runs in Over {nextOpenOver} before its first ball is bowled.
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] sm:min-h-0 w-full sm:w-auto rounded-lg bg-[#009270] px-4 py-2 text-xs font-bold text-white hover:bg-[#007a5e] transition"
            >
              Sign in to Predict
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-1.5 border border-gray-100">
              <span>
                1 prediction allowed per over ·{' '}
                {overAlreadyStarted
                  ? `Over ${currentOverNumber} in progress`
                  : `Locks when Over ${nextOpenOver} starts`}
              </span>
              <span className="tabular-nums font-semibold">
                <strong className="text-gray-900">{stats.totalPoints}</strong> pts ({stats.wonCount}W /{' '}
                {stats.lostCount}L)
              </span>
            </div>

            {activePrediction && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
              >
                Prediction locked for <strong>Inn {currentInnings} Over {nextOpenOver}</strong>:{' '}
                <strong>{activePrediction.bucket} runs</strong>
              </div>
            )}

            {feedback && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                {feedback}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Runs bucket options">
              {BUCKET_OPTIONS.map((opt) => {
                const isSelected =
                  activePrediction?.bucket === opt.id || (!activePrediction && selectedBucket === opt.id);
                const disabled = submitting || Boolean(activePrediction) || !isLive;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    tabIndex={0}
                    disabled={disabled}
                    aria-pressed={isSelected}
                    onClick={() => handlePredict(opt.id)}
                    className={`min-h-[48px] rounded-xl border px-2 sm:px-2.5 py-2.5 text-center transition-colors disabled:opacity-55 ${
                      isSelected
                        ? 'border-[#009270] bg-emerald-50 ring-2 ring-[#009270]/30 text-[#007358]'
                        : opt.style
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-extrabold">{opt.label}</span>
                    <span className="block text-[10px] opacity-75 mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}
            </div>

            <div className="min-h-[36px]">
              {predsError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center justify-between gap-2"
                >
                  <span>{predsError}</span>
                  <button
                    type="button"
                    onClick={() => loadMyPredictions({ silent: false })}
                    className="rounded bg-white border border-red-200 px-2 py-0.5 font-bold hover:bg-red-100 transition shrink-0"
                  >
                    Retry
                  </button>
                </div>
              ) : initialLoading && predictions.length === 0 ? (
                <p className="text-xs text-gray-400">Loading your predictions...</p>
              ) : predictions.length === 0 ? (
                <p className="text-xs text-gray-400">
                  Pick a run bucket above to lock in your first over prediction.
                </p>
              ) : (
                <div className="pt-2 border-t border-gray-100">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    My Over Predictions
                  </h3>
                  <ul className="divide-y divide-gray-100">
                    {predictions.slice(0, 6).map((pred) => (
                      <li
                        key={pred._id || `${pred.matchId}-${pred.innings}-${pred.over}`}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-gray-500 tabular-nums">
                            Inn {pred.innings} · Ov {pred.over}
                          </span>
                          <span className="font-bold text-gray-800">{pred.bucket}</span>
                          {typeof pred.actualRuns === 'number' && (
                            <span className="text-[11px] text-gray-500 tabular-nums">
                              (Actual: {pred.actualRuns} runs)
                            </span>
                          )}
                        </div>
                        <StatusPill status={pred.status} pointsAwarded={pred.pointsAwarded} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {showLeaderboard && (
        <LeaderboardPanel
          leaderboard={leaderboard}
          userId={userId}
          isLoading={leaderboardLoading}
          error={leaderboardError}
          onRetry={loadLeaderboard}
        />
      )}
    </div>
  );
}
