import { useEffect, useState } from 'react';
import { API_URL, getFormatBadgeClass } from '../config.js';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';

function formatLocalDateTime(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'TBD';
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatCountdown(isoDate, nowMs) {
  const targetMs = new Date(isoDate).getTime();
  if (Number.isNaN(targetMs)) {
    return '';
  }
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return 'Starting now';
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `Starts in ${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `Starts in ${hours}h ${minutes}m`;
  }
  return `Starts in ${Math.max(1, minutes)}m`;
}

export function UpcomingMatches({
  formatFilter,
  isReminderSet,
  onToggleReminder,
  onSelectMatch,
}) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadUpcoming() {
      setLoading(true);
      setError('');
      try {
        const formatQuery =
          formatFilter && formatFilter !== 'ALL'
            ? `&format=${encodeURIComponent(formatFilter)}`
            : '';
        const res = await fetch(`${API_URL}/api/matches?status=upcoming${formatQuery}`);
        if (!res.ok) {
          throw new Error('Failed to load upcoming fixtures');
        }
        const data = await res.json();
        if (!cancelled) {
          setMatches(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not fetch upcoming matches');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUpcoming();
    return () => {
      cancelled = true;
    };
  }, [formatFilter]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((row) => (
          <div key={row} className="rounded-xl border border-gray-200 bg-white p-4 animate-pulse">
            <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-5 w-48 bg-gray-200 rounded mb-2" />
            <div className="h-3.5 w-36 bg-gray-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
        {error}
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-gray-700">No upcoming fixtures</p>
        <p className="text-xs text-gray-400 mt-1">Try switching the format filter above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {matches.map((match) => {
        const reminded = isReminderSet(match.matchId);
        return (
          <article
            key={match.matchId}
            onClick={() => onSelectMatch && onSelectMatch(match)}
            className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${
              onSelectMatch ? 'cursor-pointer hover:border-[#009270] transition' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getFormatBadgeClass(
                  match.format
                )}`}
              >
                {match.format}
              </span>
              <span className="text-[11px] font-semibold text-krik-green bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full tabular-nums">
                {formatCountdown(match.startTime, nowMs)}
              </span>
            </div>

            <div className="flex items-center gap-2 mb-1">
              <TeamFlag team={match.teams?.home} />
              <span className="text-sm font-bold text-gray-900">
                {getFullTeamName(match.teams?.home)}
              </span>
              <span className="text-xs text-gray-400">vs</span>
              <TeamFlag team={match.teams?.away} />
              <span className="text-sm font-bold text-gray-900">
                {getFullTeamName(match.teams?.away)}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              {match.title} • {match.venue}
              {match.series && (
                <>
                  {' · '}
                  <span className="text-[#1D4ED8] font-medium">{match.series}</span>
                </>
              )}
            </p>

            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-700">
                {formatLocalDateTime(match.startTime)}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleReminder(match);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition active:scale-95 ${
                  reminded
                    ? 'bg-emerald-50 text-krik-dark border-krik-green'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <span aria-hidden="true">{reminded ? '🔔' : '🔕'}</span>
                <span>{reminded ? 'Reminder set' : 'Remind me'}</span>
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
