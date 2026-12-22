import { useEffect, useState } from 'react';
import { API_URL, getTeamBadgeColor } from '../../config.js';

const PROFILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'batting', label: 'Batting Stats' },
  { id: 'bowling', label: 'Bowling Stats' },
  { id: 'recent', label: 'Recent Matches' },
];

const RANK_TABS = [
  { id: 'batting', label: 'Batting' },
  { id: 'bowling', label: 'Bowling' },
  { id: 'allRounder', label: 'All-Rounder' },
];

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function PlayerProfilePage({ playerId, onBack, onOpenMatch }) {
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [rankTab, setRankTab] = useState('batting');

  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`${API_URL}/api/players/${encodeURIComponent(playerId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setPlayer(data?.player || null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6">
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-400">
          Loading player profile...
        </div>
      </div>
    );
  }

  if (!player) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6 space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-bold text-[#009270] hover:underline"
        >
          ← Back
        </button>
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-500">
          Player profile not found.
        </div>
      </div>
    );
  }

  const batT20 = player.careerStats?.batting?.T20 || {};
  const batOdi = player.careerStats?.batting?.ODI || {};
  const batTest = player.careerStats?.batting?.TEST || {};
  const bowlT20 = player.careerStats?.bowling?.T20 || {};
  const bowlOdi = player.careerStats?.bowling?.ODI || {};
  const bowlTest = player.careerStats?.bowling?.TEST || {};

  const totalMatches = (batTest.matches || 0) + (batOdi.matches || 0) + (batT20.matches || 0);
  const totalRuns = (batTest.runs || 0) + (batOdi.runs || 0) + (batT20.runs || 0);
  const totalWickets = (bowlTest.wickets || 0) + (bowlOdi.wickets || 0) + (bowlT20.wickets || 0);

  const selectedRanks = player.iccRankings?.[rankTab] || {};

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 rounded-full bg-white border border-gray-200 px-3 py-1 text-xs font-bold text-gray-700 hover:border-[#009270] hover:text-[#009270] transition"
      >
        ← Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Bio + ICC Rankings Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <section className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-[#009270] to-slate-800 text-white text-lg font-black shrink-0">
                {getInitials(player.name)}
              </span>
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-gray-900 leading-tight">
                  {player.name}
                </h1>
                <div className="flex items-center gap-1.5 mt-1">
                  {player.teamCode && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${getTeamBadgeColor(
                        player.teamCode
                      )}`}
                    >
                      {player.teamCode}
                    </span>
                  )}
                  <span className="text-xs font-medium text-gray-600">{player.country}</span>
                </div>
              </div>
            </div>

            <dl className="divide-y divide-gray-100 text-xs">
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-gray-400 font-semibold">Role</dt>
                <dd className="font-bold text-gray-800 text-right">{player.role}</dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-gray-400 font-semibold">Batting Style</dt>
                <dd className="font-medium text-gray-800 text-right">{player.battingStyle}</dd>
              </div>
              {player.bowlingStyle && (
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-gray-400 font-semibold">Bowling Style</dt>
                  <dd className="font-medium text-gray-800 text-right">{player.bowlingStyle}</dd>
                </div>
              )}
              {player.born && (
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-gray-400 font-semibold">Born</dt>
                  <dd className="font-medium text-gray-800 text-right">{player.born}</dd>
                </div>
              )}
              {player.birthPlace && (
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-gray-400 font-semibold">Birth Place</dt>
                  <dd className="font-medium text-gray-800 text-right">{player.birthPlace}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* ICC Rankings Card */}
          <section className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
              ICC RANKINGS
            </h2>
            <div className="grid grid-cols-3 rounded-lg bg-gray-100 p-1 text-[11px] font-bold">
              {RANK_TABS.map((rt) => (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => setRankTab(rt.id)}
                  className={`py-1 rounded-md transition ${
                    rankTab === rt.id ? 'bg-white text-[#009270] shadow-sm' : 'text-gray-600'
                  }`}
                >
                  {rt.label}
                </button>
              ))}
            </div>
            <div className="divide-y divide-gray-100 text-xs">
              {[
                ['Test', selectedRanks.test],
                ['ODI', selectedRanks.odi],
                ['T20I', selectedRanks.t20],
              ].map(([fmt, rank]) => (
                <div key={fmt} className="py-2 flex items-center justify-between">
                  <span className="font-semibold text-gray-600">{fmt}</span>
                  <span className="font-mono font-extrabold text-gray-900">
                    {rank ? `#${rank}` : '--'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* Right Career Stats & Recent Matches */}
        <section className="lg:col-span-8 rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
          <nav className="border-b border-gray-200 flex items-center overflow-x-auto no-scrollbar px-2">
            {PROFILE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-3 text-xs font-bold whitespace-nowrap border-b-2 transition ${
                  activeTab === tab.id
                    ? 'border-[#009270] text-[#009270]'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="p-4">
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-gray-500">Matches</p>
                    <p className="text-lg font-black text-gray-900 tabular-nums">{totalMatches}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-gray-500">Career Runs</p>
                    <p className="text-lg font-black text-[#009270] tabular-nums">{totalRuns}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-gray-500">Wickets</p>
                    <p className="text-lg font-black text-gray-900 tabular-nums">{totalWickets}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-gray-500">Best Bat / Bowl</p>
                    <p className="text-sm font-black text-gray-900 tabular-nums mt-0.5">
                      {batOdi.highScore || batT20.highScore || '0'} /{' '}
                      {bowlT20.bestFigures || bowlOdi.bestFigures || '-'}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-700 mb-1.5">
                    Profile Bio
                  </h3>
                  <p className="text-sm text-gray-700 leading-relaxed">{player.bio}</p>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-700 mb-2">
                    Teams
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(player.teams || []).map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-gray-100 border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'batting' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-[11px] text-gray-500">
                    <tr>
                      <th className="py-2 px-3">Format</th>
                      <th className="py-2 px-2 text-right">M</th>
                      <th className="py-2 px-2 text-right">Inn</th>
                      <th className="py-2 px-2 text-right">Runs</th>
                      <th className="py-2 px-2 text-right">HS</th>
                      <th className="py-2 px-2 text-right">Avg</th>
                      <th className="py-2 px-2 text-right">BF</th>
                      <th className="py-2 px-2 text-right">SR</th>
                      <th className="py-2 px-2 text-right">100s</th>
                      <th className="py-2 px-2 text-right">50s</th>
                      <th className="py-2 px-2 text-right">4s</th>
                      <th className="py-2 px-3 text-right">6s</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[
                      ['TEST', batTest],
                      ['ODI', batOdi],
                      ['T20', batT20],
                    ].map(([fmt, st]) => (
                      <tr key={fmt} className="hover:bg-gray-50">
                        <td className="py-2.5 px-3 font-extrabold text-[#009270]">{fmt}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.matches || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.innings || 0}</td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums">
                          {st.runs || 0}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums">
                          {st.highScore || '0'}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.avg || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.balls || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.sr || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.hundreds || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.fifties || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.fours || 0}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{st.sixes || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'bowling' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-[11px] text-gray-500">
                    <tr>
                      <th className="py-2 px-3">Format</th>
                      <th className="py-2 px-2 text-right">M</th>
                      <th className="py-2 px-2 text-right">Inn</th>
                      <th className="py-2 px-2 text-right">Wkts</th>
                      <th className="py-2 px-2 text-right">Best</th>
                      <th className="py-2 px-2 text-right">Avg</th>
                      <th className="py-2 px-2 text-right">Econ</th>
                      <th className="py-2 px-2 text-right">SR</th>
                      <th className="py-2 px-3 text-right">5W</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[
                      ['TEST', bowlTest],
                      ['ODI', bowlOdi],
                      ['T20', bowlT20],
                    ].map(([fmt, st]) => (
                      <tr key={fmt} className="hover:bg-gray-50">
                        <td className="py-2.5 px-3 font-extrabold text-[#009270]">{fmt}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.matches || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.innings || 0}</td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums">
                          {st.wickets || 0}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums">
                          {st.bestFigures || '-'}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.avg || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.econ || 0}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{st.sr || 0}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {st.fiveWickets || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'recent' && (
              <div className="space-y-2.5">
                {(player.recentMatches || []).map((rm) => (
                  <button
                    key={rm.matchId}
                    type="button"
                    onClick={() => onOpenMatch && onOpenMatch(rm.matchId)}
                    className="w-full text-left rounded-lg border border-gray-200 p-3 hover:border-[#009270] transition flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-gray-900">
                        {rm.matchTitle} ({rm.format})
                      </p>
                      <p className="text-[11px] text-gray-500">vs {rm.opponent}</p>
                    </div>
                    <div className="text-right text-xs font-mono tabular-nums">
                      <span className="font-bold text-gray-900">
                        Bat: {rm.batting?.runs ?? 0}({rm.batting?.balls ?? 0})
                      </span>
                      {rm.bowling && rm.bowling.overs !== '0.0' && (
                        <span className="ml-3 text-[#009270] font-bold">
                          Bowl: {rm.bowling.wickets}/{rm.bowling.runs} ({rm.bowling.overs})
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
