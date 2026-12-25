import { useCallback, useEffect, useMemo, useState } from 'react';
import { API_URL } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';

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
      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
        WON +{pointsAwarded}
      </span>
    );
  }
  if (status === 'lost') {
    return (
      <span className="rounded-full bg-gray-100 text-gray-600 px-2 py-0.5 text-[11px] font-semibold">
        LOST
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-semibold">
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
}) {
  const { user, authFetch, refreshUser } = useAuth();
  const [predictions, setPredictions] = useState([]);
  const [stats, setStats] = useState({ totalPoints: 0, pendingCount: 0, wonCount: 0, lostCount: 0 });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const currentInnings = match?.innings || 1;
  const completedOvers = match?.score?.overs ?? 0;
  const ballsInCurrentOver = match?.score?.balls ?? 0;

  const overAlreadyStarted = useMemo(() => {
    if (ballsInCurrentOver > 0) return true;
    return balls.some(
      (b) => !b.isDivider && (b.innings || 1) === currentInnings && b.over === completedOvers
    );
  }, [balls, ballsInCurrentOver, completedOvers, currentInnings]);

  const currentOverNumber = completedOvers + 1;
  const nextOpenOver = overAlreadyStarted ? currentOverNumber + 1 : currentOverNumber;
  const atOversLimit = Boolean(match?.oversLimit && nextOpenOver > match.oversLimit);
  const isLive = match?.status === 'live' && !atOversLimit;

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/leaderboard?limit=10`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.leaderboard)) {
          onLeaderboardLoaded(data.leaderboard);
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }, [matchId, onLeaderboardLoaded]);

  const loadMyPredictions = useCallback(async () => {
    if (!user) {
      setPredictions([]);
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(
        `/api/matches/${encodeURIComponent(matchId)}/predictions/me`
      );
      if (res.ok) {
        const data = await res.json();
        setPredictions(Array.isArray(data.predictions) ? data.predictions : []);
        setStats({
          totalPoints: data.totalPoints ?? 0,
          pendingCount: data.pendingCount ?? 0,
          wonCount: data.wonCount ?? 0,
          lostCount: data.lostCount ?? 0,
        });
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [authFetch, matchId, user]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    loadMyPredictions();
  }, [loadMyPredictions]);

  useEffect(() => {
    if (lastSeq === 0) {
      loadMyPredictions();
      loadLeaderboard();
    }
  }, [lastSeq, loadLeaderboard, loadMyPredictions]);

  useEffect(() => {
    if (!lastPredictionEvent || !user) {
      return;
    }
    if (lastPredictionEvent.userId === user.id) {
      loadMyPredictions();
      refreshUser();
    }
  }, [lastPredictionEvent, loadMyPredictions, refreshUser, user]);

  const activePrediction = predictions.find(
    (p) => p.innings === currentInnings && p.over === nextOpenOver
  );

  async function handlePredict(bucket) {
    if (submitting || activePrediction || !isLive) {
      return;
    }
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
          await loadMyPredictions();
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
        className="rounded-xl border border-gray-200 bg-white p-3.5 sm:p-4 shadow-sm space-y-3"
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

        {!user ? (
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
                const isSelected = activePrediction?.bucket === opt.id;
                const disabled = submitting || Boolean(activePrediction) || !isLive;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    tabIndex={0}
                    disabled={disabled}
                    aria-pressed={isSelected}
                    onClick={() => handlePredict(opt.id)}
                    className={`min-h-[48px] rounded-xl border px-2 sm:px-2.5 py-2.5 text-center transition disabled:opacity-55 ${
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

            {loading ? (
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
          </>
        )}
      </section>

      <section
        aria-label="Live Fan Leaderboard"
        className="rounded-xl border border-gray-200 bg-white p-3.5 sm:p-4 shadow-sm"
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-gray-900">Live Leaderboard</h2>
          <span className="text-[11px] text-gray-400">Top 10 Fans</span>
        </div>

        {leaderboard.length === 0 ? (
          <p className="text-xs text-gray-500 py-3 text-center">
            No fan scores yet. Predict an over to climb the board!
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {leaderboard.map((entry) => {
              const isSelf = user && entry.id === user.id;
              return (
                <li
                  key={entry.id}
                  className={`py-2 px-2 rounded-md flex items-center justify-between gap-2 text-xs ${
                    isSelf ? 'bg-emerald-50 font-bold text-[#007358]' : 'text-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center font-mono text-gray-400 tabular-nums">
                      #{entry.rank}
                    </span>
                    <span className="truncate">
                      {entry.name}
                      {isSelf ? ' (You)' : ''}
                    </span>
                  </div>
                  <span className="font-mono font-bold tabular-nums shrink-0">
                    {entry.points} pts
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
