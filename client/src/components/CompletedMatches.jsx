import { useEffect, useState } from 'react';
import { API_URL, getFormatBadgeClass } from '../config.js';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';

function formatMatchDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export function CompletedMatches({ formatFilter, onSelectMatch }) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadCompleted() {
      setLoading(true);
      setError('');
      try {
        const formatQuery =
          formatFilter && formatFilter !== 'ALL'
            ? `&format=${encodeURIComponent(formatFilter)}`
            : '';
        const res = await fetch(`${API_URL}/api/matches?status=completed${formatQuery}`);
        if (!res.ok) {
          throw new Error('Failed to load match results');
        }
        const data = await res.json();
        if (!cancelled) {
          setMatches(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not fetch completed matches');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCompleted();
    return () => {
      cancelled = true;
    };
  }, [formatFilter]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((row) => (
          <div key={row} className="rounded-xl border border-gray-200 bg-white p-4 animate-pulse">
            <div className="h-4 w-20 bg-gray-200 rounded mb-2" />
            <div className="h-5 w-44 bg-gray-200 rounded mb-3" />
            <div className="h-12 w-full bg-gray-100 rounded" />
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
        <p className="text-sm font-semibold text-gray-700">No completed matches</p>
        <p className="text-xs text-gray-400 mt-1">Try switching the format filter above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {matches.map((match) => {
        const scores =
          Array.isArray(match.inningsScores) && match.inningsScores.length > 0
            ? match.inningsScores
            : [
                {
                  innings: match.innings || 1,
                  team: match.battingTeam,
                  runs: match.score?.runs ?? 0,
                  wickets: match.score?.wickets ?? 0,
                  overs: match.score?.overs ?? 0,
                  balls: match.score?.balls ?? 0,
                },
              ];

        return (
          <article
            key={match.matchId}
            onClick={() => onSelectMatch && onSelectMatch(match)}
            className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${
              onSelectMatch ? 'cursor-pointer hover:border-[#009270] transition' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getFormatBadgeClass(
                  match.format
                )}`}
              >
                {match.format}
              </span>
              <span className="text-[11px] text-gray-400">
                {formatMatchDate(match.startTime)}
              </span>
            </div>

            <h3 className="text-sm font-bold text-gray-900">{match.title}</h3>
            <p className="text-xs text-gray-500 mb-3">{match.venue}</p>

            <div className="space-y-1.5 rounded-lg bg-gray-50 border border-gray-100 p-2.5">
              {scores.map((inn) => (
                <div
                  key={`${match.matchId}-inn-${inn.innings}`}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-bold text-gray-800 inline-flex items-center gap-1.5">
                    <TeamFlag team={inn.team} />
                    <span>{getFullTeamName(inn.team)}</span>
                    {match.format === 'TEST' ? (
                      <span className="font-normal text-gray-400">
                        (Inn {inn.innings})
                      </span>
                    ) : null}
                  </span>
                  <span className="font-mono font-semibold text-gray-900 tabular-nums">
                    {inn.runs}/{inn.wickets} ({inn.overs}.{inn.balls} ov)
                    {inn.declared ? ' dec' : ''}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-krik-dark">
                {match.resultSummary || 'Completed'}
              </span>
              {match.playerOfTheMatch?.name && (
                <span className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 border border-amber-200 rounded-full px-2.5 py-0.5">
                  POTM: {match.playerOfTheMatch.name}
                  {match.playerOfTheMatch.summary ? ` (${match.playerOfTheMatch.summary})` : ''}
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
