import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';

const PREDICTION_OPTIONS = [
  { id: 'dot', label: 'Dot (0)', pts: '+10 pts', style: 'border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-800' },
  { id: 'runs', label: 'Runs (1–3)', pts: '+10 pts', style: 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800' },
  { id: 'boundary', label: 'Boundary (4/6)', pts: '+20 pts', style: 'border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-900' },
  { id: 'wicket', label: 'Wicket (W)', pts: '+30 pts', style: 'border-red-300 bg-red-50 hover:bg-red-100 text-red-900' },
];

const OUTCOME_LABELS = {
  dot: 'Dot (0)',
  runs: 'Runs (1–3)',
  boundary: 'Boundary (4/6)',
  wicket: 'Wicket (W)',
};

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
  lastSeq,
  leaderboard,
  onLeaderboardLoaded,
  lastPredictionEvent,
  onOpenAuth,
}) {
  const { user, authFetch, refreshUser } = useAuth();
  const [predictions, setPredictions] = useState([]);
  const [stats, setStats] = useState({ totalPoints: 0, pendingCount: 0, wonCount: 0, lostCount: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/leaderboard?limit=10`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.leaderboard)) {
          onLeaderboardLoaded(data.leaderboard);
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }, [onLeaderboardLoaded]);

  const loadMyPredictions = useCallback(async () => {
    if (!user) {
      setPredictions([]);
      return;
    }
    try {
      const res = await authFetch(`/api/predictions/me?matchId=${encodeURIComponent(matchId)}`);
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
      // Ignore transient network errors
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
    }
  }, [lastSeq, loadMyPredictions]);

  useEffect(() => {
    if (!lastPredictionEvent || !user) {
      return;
    }
    if (lastPredictionEvent.userId === user.id) {
      loadMyPredictions();
      refreshUser();
    }
  }, [lastPredictionEvent, loadMyPredictions, refreshUser, user]);

  const nextTargetSeq = lastSeq + 1;
  const activePrediction = predictions.find((p) => p.targetSeq === nextTargetSeq);

  async function handlePredict(predictedOutcome) {
    if (submitting || activePrediction) {
      return;
    }
    setSubmitting(true);
    setFeedback('');

    try {
      const res = await authFetch('/api/predictions', {
        method: 'POST',
        body: JSON.stringify({ matchId, predictedOutcome }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(data.error || 'Could not submit prediction');
        if (res.status === 409) {
          await loadMyPredictions();
        }
        return;
      }
      setPredictions((prev) => [data, ...prev.filter((p) => p.targetSeq !== data.targetSeq)].slice(0, 20));
    } catch {
      setFeedback('Network error while submitting prediction');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        {!user ? (
          <div className="text-center py-4">
            <h2 className="text-sm font-bold text-gray-900">Ball-by-Ball Predictions</h2>
            <p className="text-xs text-gray-500 mt-1 mb-3">
              Predict the next delivery outcome to earn points and climb the live leaderboard.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-krik-green px-4 py-2 text-xs font-bold text-white hover:bg-krik-dark transition"
            >
              Sign in to Predict
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-krik-green tabular-nums">
                Predict Ball #{nextTargetSeq}
              </span>
              <span className="text-xs text-gray-500 tabular-nums">
                <strong className="text-gray-800">{stats.totalPoints}</strong> pts ·{' '}
                {stats.wonCount}W / {stats.lostCount}L
              </span>
            </div>

            {activePrediction && (
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                Locked in! You picked{' '}
                <strong>{OUTCOME_LABELS[activePrediction.predictedOutcome]}</strong> for Ball #
                {nextTargetSeq}.
              </div>
            )}

            {feedback && (
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {feedback}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {PREDICTION_OPTIONS.map((opt) => {
                const isSelected = activePrediction?.predictedOutcome === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submitting || Boolean(activePrediction)}
                    onClick={() => handlePredict(opt.id)}
                    className={`rounded-xl border px-3 py-3 text-left transition active:scale-98 disabled:opacity-60 ${
                      isSelected
                        ? 'border-krik-green bg-emerald-50 ring-2 ring-krik-green/30 text-krik-dark'
                        : opt.style
                    }`}
                  >
                    <span className="block text-sm font-bold">{opt.label}</span>
                    <span className="block text-[11px] font-medium opacity-75">{opt.pts}</span>
                  </button>
                );
              })}
            </div>

            {predictions.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                  Recent Predictions
                </h3>
                <ul className="divide-y divide-gray-100">
                  {predictions.slice(0, 8).map((pred) => (
                    <li
                      key={pred._id || `${pred.matchId}-${pred.targetSeq}`}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-semibold text-gray-500 tabular-nums">
                          #{pred.targetSeq}
                        </span>
                        <span className="font-medium text-gray-800 truncate">
                          {OUTCOME_LABELS[pred.predictedOutcome] || pred.predictedOutcome}
                        </span>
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

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-bold text-gray-900">Live Leaderboard</h2>
          <span className="text-[11px] text-gray-400">Top 10 Fans</span>
        </div>

        {leaderboard.length === 0 ? (
          <p className="text-xs text-gray-500 py-3 text-center">
            No fan scores yet. Predict a ball to top the board!
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {leaderboard.map((entry) => {
              const isSelf = user && entry.id === user.id;
              return (
                <li
                  key={entry.id}
                  className={`py-2 px-2 rounded-md flex items-center justify-between gap-2 text-xs ${
                    isSelf ? 'bg-emerald-50 font-bold text-krik-dark' : 'text-gray-700'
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
