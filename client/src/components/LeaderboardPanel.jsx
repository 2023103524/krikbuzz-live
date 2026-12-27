import { memo, useCallback, useEffect, useState } from 'react';
import { API_URL } from '../config.js';

const LeaderboardRow = memo(function LeaderboardRow({ entry, isSelf }) {
  return (
    <li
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
});

export function LeaderboardPanel({
  matchId = '',
  leaderboard = [],
  onLeaderboardLoaded = null,
  userId = null,
  isLoading: externalLoading = false,
  error: externalError = '',
  onRetry = null,
}) {
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalError, setInternalError] = useState('');

  const fetchBoard = useCallback(async () => {
    if (!matchId || !onLeaderboardLoaded) return;
    setInternalLoading(true);
    setInternalError('');
    try {
      const res = await fetch(
        `${API_URL}/api/matches/${encodeURIComponent(matchId)}/leaderboard?limit=10`
      );
      if (!res.ok) {
        setInternalError('Could not load leaderboard.');
        return;
      }
      const data = await res.json();
      if (Array.isArray(data.leaderboard)) {
        onLeaderboardLoaded(data.leaderboard);
      }
    } catch {
      setInternalError('Network error loading leaderboard.');
    } finally {
      setInternalLoading(false);
    }
  }, [matchId, onLeaderboardLoaded]);

  useEffect(() => {
    if (matchId && onLeaderboardLoaded && !onRetry) {
      fetchBoard();
    }
  }, [fetchBoard, matchId, onLeaderboardLoaded, onRetry]);

  const isLoading = externalLoading || internalLoading;
  const error = externalError || internalError;
  const handleRetry = onRetry || (matchId && onLeaderboardLoaded ? fetchBoard : null);

  return (
    <section
      aria-label="Live Fan Leaderboard"
      className="rounded-xl border border-gray-200 bg-white p-3.5 sm:p-4 shadow-sm min-h-[120px]"
    >
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-bold text-gray-900">Live Leaderboard</h2>
        <span className="text-[11px] text-gray-400">Top 10 Fans</span>
      </div>

      {isLoading && leaderboard.length === 0 ? (
        <div className="space-y-2 py-2" aria-busy="true" aria-label="Loading leaderboard">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-7 rounded bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : error && leaderboard.length === 0 ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 flex items-center justify-between gap-2"
        >
          <span>{error}</span>
          {handleRetry && (
            <button
              type="button"
              onClick={handleRetry}
              className="rounded bg-white border border-red-200 px-2 py-1 font-bold text-red-700 hover:bg-red-100 transition shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      ) : leaderboard.length === 0 ? (
        <p className="text-xs text-gray-500 py-3 text-center">
          No fan scores yet. Predict an over to climb the board!
        </p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {leaderboard.map((entry) => (
            <LeaderboardRow
              key={entry.id}
              entry={entry}
              isSelf={Boolean(userId && entry.id === userId)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
