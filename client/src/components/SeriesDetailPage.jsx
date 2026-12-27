import { useEffect, useMemo, useState } from 'react';
import {
  API_URL,
  NEWS_FALLBACK_IMAGE,
  formatRelativeTime,
  getFormatBadgeClass,
  handleNewsImageError,
} from '../config.js';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';
import { ChevronRightIcon } from './common/ChevronRightIcon.jsx';
import { LatestNewsSidebar } from './match/LatestNewsSidebar.jsx';

const SERIES_TABS = [
  { id: 'home', label: 'Home' },
  { id: 'matches', label: 'Matches' },
  { id: 'points_table', label: 'Points Table' },
  { id: 'stats', label: 'Stats' },
  { id: 'squads', label: 'Squads' },
  { id: 'news', label: 'News' },
  { id: 'venues', label: 'Venues' },
  { id: 'videos', label: 'Videos' },
  { id: 'photos', label: 'Photos' },
];

function formatDateBanner(dateInput) {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return 'TBD';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
    .format(dt)
    .toUpperCase();
}

function formatLocalTime(dateInput) {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
}

function renderInningsLine(match, teamCode) {
  const matching = (match.inningsScores || []).filter((i) => i.team === teamCode);
  if (matching.length > 0) {
    return matching
      .map((i) => `${i.runs}-${i.wickets} (${i.overs}.${i.balls})`)
      .join(' & ');
  }
  if (match.status === 'live' && match.battingTeam === teamCode && match.score) {
    return `${match.score.runs ?? 0}-${match.score.wickets ?? 0} (${match.score.overs ?? 0}.${match.score.balls ?? 0})`;
  }
  return '';
}

export function SeriesDetailPage({
  seriesId,
  activeTab = 'matches',
  onTabChange,
  liveMatch,
  onSelectMatch,
  onSelectArticle,
  onSelectVideo,
  onPlayerClick,
  onViewAllNews,
}) {
  const [series, setSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [venueFilter, setVenueFilter] = useState('ALL');
  const [selectedSquadTeam, setSelectedSquadTeam] = useState('');

  useEffect(() => {
    if (!seriesId) return;
    let cancelled = false;

    async function loadDetail() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/portal/series/${encodeURIComponent(seriesId)}`);
        if (!res.ok) {
          throw new Error('Series not found');
        }
        const data = await res.json();
        if (!cancelled && data?.series) {
          setSeries(data.series);
          const squadTeams = Object.keys(data.series.squads || {});
          if (squadTeams.length > 0) {
            setSelectedSquadTeam(squadTeams[0]);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load series');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [seriesId]);

  useEffect(() => {
    if (series && !series.hasPointsTable && activeTab === 'points_table' && onTabChange) {
      onTabChange('matches');
    }
  }, [series, activeTab, onTabChange]);

  const mergedMatches = useMemo(() => {
    if (!series?.matches) return [];
    return series.matches.map((m) =>
      m.matchId === 'demo' && liveMatch ? { ...m, ...liveMatch } : m
    );
  }, [series, liveMatch]);

  const filteredMatches = useMemo(() => {
    return mergedMatches.filter((m) => {
      const fmtOk = formatFilter === 'ALL' || (m.format || 'T20') === formatFilter;
      const venueOk = venueFilter === 'ALL' || (m.venue || '') === venueFilter;
      return fmtOk && venueOk;
    });
  }, [mergedMatches, formatFilter, venueFilter]);

  const groupedByDate = useMemo(() => {
    const groups = new Map();
    for (const m of filteredMatches) {
      const label = formatDateBanner(m.startTime);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(m);
    }
    return Array.from(groups.entries());
  }, [filteredMatches]);

  if (loading) {
    return (
      <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-4">
        <div className="rounded-lg bg-white border border-gray-200 p-6 animate-pulse space-y-3">
          <div className="h-6 w-72 bg-gray-200 rounded" />
          <div className="h-4 w-48 bg-gray-100 rounded" />
          <div className="h-40 w-full bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-4">
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-500">
          {error || 'Series details unavailable.'}
        </div>
      </div>
    );
  }

  const squadTeams = Object.keys(series.squads || {});
  const activeSquadList = (series.squads || {})[selectedSquadTeam] || [];

  return (
    <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
          {/* Series Header */}
          <div className="px-4 pt-4 pb-2 border-b border-gray-100">
            <h1 className="text-[18px] sm:text-[20px] font-bold text-gray-900 leading-snug">
              {series.name}
            </h1>
            <p className="text-[12px] text-gray-500 mt-1">
              {series.subtitle ||
                `${series.matches?.length || 0} Matches${
                  series.dateRange ? ` • ${series.dateRange}` : ''
                }`}
            </p>
          </div>

          {/* Series Sub-Tabs */}
          <div className="flex items-center overflow-x-auto no-scrollbar border-b border-gray-200 px-3 bg-white">
            {SERIES_TABS.filter((tab) => tab.id !== 'points_table' || series.hasPointsTable).map(
              (tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange && onTabChange(tab.id)}
                  className={`shrink-0 px-2.5 py-2.5 text-[12.5px] font-semibold border-b-2 transition whitespace-nowrap ${
                    isActive
                      ? 'border-[#009270] text-[#009270] font-bold'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB: HOME */}
          {activeTab === 'home' && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                  Featured Matches
                </h2>
                <button
                  type="button"
                  onClick={() => onTabChange && onTabChange('matches')}
                  className="inline-flex items-center gap-0.5 leading-none text-xs font-bold text-[#009270] hover:underline"
                >
                  <span>All Matches</span>
                  <ChevronRightIcon className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mergedMatches.slice(0, 4).map((m) => (
                  <button
                    key={m.matchId}
                    type="button"
                    onClick={() => onSelectMatch && onSelectMatch(m, 'live')}
                    className="text-left rounded-lg border border-gray-200 p-3 hover:border-[#009270] transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] text-gray-500 truncate">{m.title}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getFormatBadgeClass(
                          m.format || 'T20'
                        )}`}
                      >
                        {m.format || 'T20'}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-gray-800">
                          <TeamFlag team={m.teams?.home} />
                          {getFullTeamName(m.teams?.home)}
                        </span>
                        <span className="font-bold text-gray-900 tabular-nums">
                          {renderInningsLine(m, m.teams?.home) || '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-gray-800">
                          <TeamFlag team={m.teams?.away} />
                          {getFullTeamName(m.teams?.away)}
                        </span>
                        <span className="font-bold text-gray-900 tabular-nums">
                          {renderInningsLine(m, m.teams?.away) || '—'}
                        </span>
                      </div>
                    </div>
                    <p
                      className={`mt-2 text-[11px] font-semibold ${
                        m.status === 'live'
                          ? 'text-[#009270]'
                          : m.status === 'completed'
                          ? 'text-sky-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {m.status === 'live'
                        ? `Live · Innings ${m.innings || 1}`
                        : m.status === 'completed'
                        ? m.resultSummary
                        : `Starts ${formatDateBanner(m.startTime)} · ${formatLocalTime(m.startTime)}`}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB: MATCHES */}
          {activeTab === 'matches' && (
            <div className="p-4 space-y-4">
              {/* Format & Venues Dropdown Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex flex-col rounded border border-gray-200 bg-gray-50 px-2.5 py-1 min-w-[110px]">
                  <span className="text-[10px] text-gray-500 font-semibold">Format</span>
                  <select
                    value={formatFilter}
                    onChange={(e) => setFormatFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-gray-900 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">ALL</option>
                    {(series.formats?.length ? series.formats : ['T20', 'ODI', 'TEST']).map(
                      (fmt) => (
                        <option key={fmt} value={fmt}>
                          {fmt}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label className="flex flex-col rounded border border-gray-200 bg-gray-50 px-2.5 py-1 min-w-[160px] max-w-xs">
                  <span className="text-[10px] text-gray-500 font-semibold">Venues</span>
                  <select
                    value={venueFilter}
                    onChange={(e) => setVenueFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-gray-900 focus:outline-none cursor-pointer truncate"
                  >
                    <option value="ALL">ALL</option>
                    {(series.venues || []).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {groupedByDate.length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">
                  No matches found for selected filters.
                </p>
              ) : (
                <div className="space-y-4">
                  {groupedByDate.map(([dateLabel, items]) => (
                    <div key={dateLabel} className="space-y-2">
                      <div className="rounded bg-[#E8F5F1] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-gray-700">
                        {dateLabel}
                      </div>

                      <div className="divide-y divide-gray-100">
                        {items.map((m) => {
                          const homeScore = renderInningsLine(m, m.teams?.home);
                          const awayScore = renderInningsLine(m, m.teams?.away);
                          return (
                            <button
                              key={m.matchId}
                              type="button"
                              onClick={() => onSelectMatch && onSelectMatch(m, 'live')}
                              className="w-full text-left py-3 px-1 hover:bg-gray-50/80 rounded transition space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500">
                                <span>
                                  {m.title} • {m.venue}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getFormatBadgeClass(
                                    m.format || 'T20'
                                  )}`}
                                >
                                  {m.format || 'T20'}
                                </span>
                              </div>

                              <div className="space-y-1.5 max-w-md text-[13px]">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="inline-flex items-center gap-2 font-medium text-gray-800">
                                    <TeamFlag team={m.teams?.home} />
                                    {getFullTeamName(m.teams?.home)}
                                  </span>
                                  <span className="font-bold text-gray-900 tabular-nums">
                                    {homeScore || (m.status === 'upcoming' ? formatLocalTime(m.startTime) : '—')}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <span className="inline-flex items-center gap-2 font-medium text-gray-800">
                                    <TeamFlag team={m.teams?.away} />
                                    {getFullTeamName(m.teams?.away)}
                                  </span>
                                  <span className="font-bold text-gray-900 tabular-nums">
                                    {awayScore || (m.status === 'upcoming' ? 'Yet to bat' : '—')}
                                  </span>
                                </div>
                              </div>

                              <p
                                className={`text-[12px] font-semibold ${
                                  m.status === 'live'
                                    ? 'text-[#009270]'
                                    : m.status === 'completed'
                                    ? 'text-sky-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {m.status === 'live'
                                  ? `Live · Innings ${m.innings || 1}`
                                  : m.status === 'completed'
                                  ? m.resultSummary || 'Match completed'
                                  : `Starts at ${formatLocalTime(m.startTime)} local`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: POINTS TABLE */}
          {activeTab === 'points_table' && (
            <div className="p-4">
              {!series.hasPointsTable ? (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center space-y-3">
                  <p className="text-sm font-bold text-gray-800">
                    Points Table Not Applicable for Bilateral Series
                  </p>
                  <p className="text-xs text-gray-600 max-w-md mx-auto">
                    Points Tables are only maintained for franchise leagues, domestic tournaments, and multi-team series.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onTabChange && onTabChange('matches')}
                      className="rounded-full bg-[#009270] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#007a5e] transition"
                    >
                      View Matches
                    </button>
                    <button
                      type="button"
                      onClick={() => onTabChange && onTabChange('stats')}
                      className="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-[#009270] hover:text-[#009270] transition"
                    >
                      View Stats
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-[11px] font-bold uppercase text-gray-500 border-b border-gray-200">
                        <th className="py-2.5 px-3">Teams</th>
                        <th className="py-2.5 px-2 text-right">P</th>
                        <th className="py-2.5 px-2 text-right">W</th>
                        <th className="py-2.5 px-2 text-right">L</th>
                        <th className="py-2.5 px-2 text-right">NR</th>
                        <th className="py-2.5 px-2 text-right">PTS</th>
                        <th className="py-2.5 px-3 text-right">NRR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(series.pointsTable || []).map((row) => (
                        <tr key={row.code} className="hover:bg-gray-50">
                          <td className="py-2.5 px-3">
                            <span className="inline-flex items-center gap-2 font-bold text-gray-900">
                              <TeamFlag team={row.code} />
                              {row.name}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums">{row.played}</td>
                          <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-emerald-700">
                            {row.won}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-rose-700">
                            {row.lost}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-gray-500">
                            {row.nr}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums font-black text-gray-900">
                            {row.points}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-gray-700">
                            {row.nrr}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB: STATS */}
          {activeTab === 'stats' && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 text-xs font-extrabold text-gray-800">
                  Most Runs
                </div>
                <ul className="divide-y divide-gray-100 text-xs">
                  {(series.stats?.topBatters || []).length === 0 ? (
                    <li className="p-3 text-gray-400">No batting stats yet.</li>
                  ) : (
                    series.stats.topBatters.map((b, idx) => (
                      <li key={b.name} className="px-3 py-2 flex items-center justify-between">
                        <div>
                          <span className="text-gray-400 mr-1.5">{idx + 1}.</span>
                          <button
                            type="button"
                            onClick={(e) => onPlayerClick && onPlayerClick(b.name, e, 'Batter')}
                            className="font-bold text-[#1D4ED8] hover:underline"
                          >
                            {b.name}
                          </button>{' '}
                          <span className="text-[10px] text-gray-400">({b.team})</span>
                        </div>
                        <span className="font-extrabold text-gray-900 tabular-nums">
                          {b.runs} runs
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 text-xs font-extrabold text-gray-800">
                  Most Wickets
                </div>
                <ul className="divide-y divide-gray-100 text-xs">
                  {(series.stats?.topBowlers || []).length === 0 ? (
                    <li className="p-3 text-gray-400">No bowling stats yet.</li>
                  ) : (
                    series.stats.topBowlers.map((bw, idx) => (
                      <li key={bw.name} className="px-3 py-2 flex items-center justify-between">
                        <div>
                          <span className="text-gray-400 mr-1.5">{idx + 1}.</span>
                          <button
                            type="button"
                            onClick={(e) => onPlayerClick && onPlayerClick(bw.name, e, 'Bowler')}
                            className="font-bold text-[#1D4ED8] hover:underline"
                          >
                            {bw.name}
                          </button>{' '}
                          <span className="text-[10px] text-gray-400">({bw.team})</span>
                        </div>
                        <span className="font-extrabold text-gray-900 tabular-nums">
                          {bw.wickets} wkts
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          )}

          {/* TAB: SQUADS */}
          {activeTab === 'squads' && (
            <div className="p-4 space-y-3">
              {squadTeams.length === 0 ? (
                <p className="text-xs text-gray-500">Squads will be announced closer to match day.</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {squadTeams.map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setSelectedSquadTeam(code)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                          selectedSquadTeam === code
                            ? 'bg-[#009270] text-white border-[#009270]'
                            : 'bg-gray-50 text-gray-700 border-gray-200'
                        }`}
                      >
                        <TeamFlag team={code} />
                        {getFullTeamName(code)}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeSquadList.map((player) => (
                      <button
                        key={player.name}
                        type="button"
                        onClick={(e) =>
                          onPlayerClick && onPlayerClick(player.name, e, player.role)
                        }
                        className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-left hover:border-[#009270] transition"
                      >
                        <span className="text-xs font-bold text-[#1D4ED8] hover:underline">
                          {player.name}
                          {player.isCaptain ? ' (c)' : ''}
                          {player.isKeeper ? ' (wk)' : ''}
                        </span>
                        <span className="text-[10px] font-semibold text-gray-500">
                          {player.role}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB: NEWS */}
          {activeTab === 'news' && (
            <div className="p-4 space-y-3">
              {(series.news || []).map((article) => (
                <button
                  key={article.articleId}
                  type="button"
                  onClick={() => onSelectArticle && onSelectArticle(article)}
                  className="w-full text-left rounded-lg border border-gray-200 p-3 hover:border-[#009270] transition"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] mb-1">
                    <span className="font-extrabold uppercase text-[#009270]">
                      {article.topicTag || article.category}
                    </span>
                    <span className="text-gray-400">{formatRelativeTime(article.publishedAt)}</span>
                  </div>
                  <h3 className="text-sm font-bold text-gray-900">{article.title}</h3>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">{article.summary}</p>
                </button>
              ))}
            </div>
          )}

          {/* TAB: VENUES */}
          {activeTab === 'venues' && (
            <div className="p-4 space-y-2.5">
              {(series.venues || []).map((venue) => {
                const count = mergedMatches.filter((m) => m.venue === venue).length;
                return (
                  <div
                    key={venue}
                    className="rounded-lg border border-gray-200 px-3.5 py-2.5 flex items-center justify-between"
                  >
                    <span className="text-xs font-bold text-gray-900">{venue}</span>
                    <span className="text-[11px] font-semibold text-gray-500">
                      {count} {count === 1 ? 'Match' : 'Matches'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB: VIDEOS */}
          {activeTab === 'videos' && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(series.videos || []).map((vid) => (
                <button
                  key={vid.videoId}
                  type="button"
                  onClick={() => onSelectVideo && onSelectVideo(vid)}
                  className="text-left group rounded-lg border border-gray-200 overflow-hidden hover:border-[#009270] transition"
                >
                  <div className="relative h-28 bg-gray-900 overflow-hidden">
                    {vid.thumbnailUrl && (
                      <img
                        src={vid.thumbnailUrl}
                        alt={vid.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition" />
                    <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white group-hover:bg-[#009270] group-hover:scale-110 transition-all shadow-md">
                        <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </span>
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 z-10 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {vid.duration}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-bold text-gray-900 line-clamp-2">{vid.title}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* TAB: PHOTOS */}
          {activeTab === 'photos' && (
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(series.news || [])
                .filter((a) => a.imageUrl)
                .map((a) => (
                  <button
                    key={`photo-${a.articleId}`}
                    type="button"
                    onClick={() => onSelectArticle && onSelectArticle(a)}
                    className="group text-left rounded-lg border border-gray-200 overflow-hidden"
                  >
                    <img
                      src={a.imageUrl || NEWS_FALLBACK_IMAGE}
                      alt={a.title}
                      onError={handleNewsImageError}
                      className="w-full aspect-video object-cover group-hover:scale-105 transition"
                    />
                    <p className="p-2 text-[11px] font-semibold text-gray-800 line-clamp-2">
                      {a.title}
                    </p>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4">
          <LatestNewsSidebar
            onSelectArticle={onSelectArticle}
            onViewAll={onViewAllNews}
          />
        </div>
      </div>
    </div>
  );
}
