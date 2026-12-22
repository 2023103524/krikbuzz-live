import { useEffect, useState } from 'react';
import { API_URL, getTeamBadgeColor } from '../config.js';

export function TeamsView({ initialGender = 'All', onNavigateSection }) {
  const [gender, setGender] = useState(initialGender);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setGender(initialGender);
  }, [initialGender]);

  useEffect(() => {
    let cancelled = false;
    async function loadTeams() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/portal/teams`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          setTeams(Array.isArray(data.teams) ? data.teams : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadTeams();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleTeams = teams.filter((t) => (gender === 'All' ? true : t.gender === gender));

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-gray-200 p-3 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          {['All', 'Men', 'Women'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGender(g)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                gender === g
                  ? 'bg-[#009270] text-white border-[#009270]'
                  : 'bg-gray-50 text-gray-700 border-gray-200'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-gray-500">{visibleTeams.length} teams</span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="rounded-lg bg-white border border-gray-200 p-4 animate-pulse">
              <div className="h-6 w-28 bg-gray-200 rounded mb-2" />
              <div className="h-4 w-40 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleTeams.map((team) => (
            <article
              key={`${team.gender}-${team.code}`}
              className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex h-7 w-11 items-center justify-center rounded text-xs font-black shrink-0 ${getTeamBadgeColor(
                        team.code
                      )}`}
                    >
                      {team.code}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-gray-900 truncate">
                        {team.name}
                      </h3>
                      <p className="text-[10px] text-gray-400">{team.gender}</p>
                    </div>
                  </div>
                  {team.bestRank && (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-[#009270] shrink-0">
                      #{team.bestRank.rank} {team.bestRank.format}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 mb-2">
                  {team.formats.map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>

                {team.recentResult && (
                  <p className="text-xs text-gray-600 mb-1">
                    <strong>Recent:</strong> {team.recentResult}
                  </p>
                )}
                {team.upcomingMatch && (
                  <p className="text-xs text-amber-800">
                    <strong>Next:</strong> {team.upcomingMatch}
                  </p>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-gray-100 flex items-center gap-3 text-[11px] font-bold text-[#009270]">
                <button type="button" onClick={() => onNavigateSection('schedule')}>
                  Schedule
                </button>
                <button type="button" onClick={() => onNavigateSection('rankings')}>
                  Rankings
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
