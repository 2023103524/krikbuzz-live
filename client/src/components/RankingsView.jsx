import { useEffect, useState } from 'react';
import { API_URL } from '../config.js';
import { TeamFlag, getFullTeamName, getTeamSlug } from './common/TeamFlag.jsx';
import { PlayerAvatar } from './player/PlayerAvatar.jsx';

const GENDERS = ['Men', 'Women'];
const FORMATS = ['TEST', 'ODI', 'T20'];
const CATEGORIES = ['Teams', 'Batters', 'Bowlers', 'All-rounders'];

function TrendIndicator({ trend = 'same', delta = 0 }) {
  if (trend === 'up') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600">
        ▲{delta > 0 ? delta : ''}
      </span>
    );
  }
  if (trend === 'down') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-600">
        ▼{delta > 0 ? delta : ''}
      </span>
    );
  }
  return <span className="text-[10px] font-bold text-gray-300">—</span>;
}

export function RankingsView({ onSelectTeam, onSelectPlayer }) {
  const [gender, setGender] = useState('Men');
  const [format, setFormat] = useState('T20');
  const [category, setCategory] = useState('Teams');
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadRankings() {
      setLoading(true);
      try {
        const res = await fetch(
          `${API_URL}/api/portal/rankings?format=${format}&category=${encodeURIComponent(
            category
          )}&gender=${gender}`
        );
        if (!cancelled && res.ok) {
          const data = await res.json();
          setRankings(Array.isArray(data.rankings) ? data.rankings : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadRankings();
    return () => {
      cancelled = true;
    };
  }, [category, format, gender]);

  const isTeamTable = category === 'Teams';

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-gray-900">
              ICC Cricket Rankings
            </h1>
            <p className="text-[11px] text-gray-500">
              {gender}&apos;s {format} · {category} ({rankings.length} ranked)
            </p>
          </div>

          <div className="inline-flex rounded-full bg-gray-100 p-0.5 border border-gray-200">
            {GENDERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  gender === g ? 'bg-[#009270] text-white' : 'text-gray-600'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-gray-100 p-0.5 border border-gray-200">
            {FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`px-3 py-1 rounded-md text-xs font-bold transition ${
                  format === fmt ? 'bg-white text-[#009270] shadow-sm' : 'text-gray-600'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                  category === cat
                    ? 'bg-emerald-50 text-[#007358] border-[#009270]'
                    : 'bg-white text-gray-600 border-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-6 text-xs text-gray-400 text-center">Loading ICC rankings...</div>
        ) : rankings.length === 0 ? (
          <div className="p-6 text-xs text-gray-500 text-center">No ranking data available.</div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200 text-[11px] uppercase tracking-wider text-gray-500">
              <tr>
                <th className="py-2.5 px-3 w-12">Pos</th>
                <th className="py-2.5 px-2 w-10 text-center">Trend</th>
                <th className="py-2.5 px-3">{isTeamTable ? 'Team' : 'Player'}</th>
                {isTeamTable ? (
                  <>
                    <th className="py-2.5 px-3 text-right">Matches</th>
                    <th className="py-2.5 px-3 text-right">Points</th>
                  </>
                ) : (
                  <th className="py-2.5 px-3">Country</th>
                )}
                <th className="py-2.5 px-4 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rankings.map((row) => {
                const teamSlug = row.teamSlug || getTeamSlug(row.team);
                return (
                  <tr key={`${row.rank}-${row.name}`} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-gray-500 tabular-nums">
                      {row.rank}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <TrendIndicator trend={row.trend} delta={row.trendDelta} />
                    </td>
                    <td className="py-2.5 px-3">
                      {isTeamTable ? (
                        <a
                          href={`/teams/${encodeURIComponent(teamSlug)}`}
                          onClick={(e) => {
                            if (onSelectTeam) {
                              e.preventDefault();
                              onSelectTeam(teamSlug);
                            }
                          }}
                          className="inline-flex items-center gap-2.5 font-bold text-[#1D4ED8] hover:underline"
                        >
                          <TeamFlag team={row.team} />
                          <span>{row.name}</span>
                        </a>
                      ) : (
                        <div className="inline-flex items-center gap-2.5">
                          <PlayerAvatar
                            name={row.name}
                            avatarUrl={row.avatarUrl}
                            size="sm"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onSelectPlayer &&
                              onSelectPlayer(row.playerId || row.name)
                            }
                            className="font-bold text-[#1D4ED8] hover:underline text-left"
                          >
                            {row.name}
                          </button>
                        </div>
                      )}
                    </td>

                    {isTeamTable ? (
                      <>
                        <td className="py-2.5 px-3 text-right text-gray-600 tabular-nums">
                          {row.matches || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-700 font-semibold tabular-nums">
                          {row.points ? row.points.toLocaleString() : '—'}
                        </td>
                      </>
                    ) : (
                      <td className="py-2.5 px-3">
                        <a
                          href={`/teams/${encodeURIComponent(teamSlug)}`}
                          onClick={(e) => {
                            if (onSelectTeam) {
                              e.preventDefault();
                              onSelectTeam(teamSlug);
                            }
                          }}
                          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 hover:text-[#009270]"
                        >
                          <TeamFlag team={row.team} />
                          <span>{getFullTeamName(row.team)}</span>
                        </a>
                      </td>
                    )}

                    <td className="py-2.5 px-4 text-right font-mono font-extrabold text-[#009270] tabular-nums">
                      {row.rating}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
