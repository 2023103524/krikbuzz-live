import { useEffect, useMemo, useState } from 'react';
import { API_URL, getFormatBadgeClass } from '../config.js';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';
import { PlayerAvatar } from './player/PlayerAvatar.jsx';

const TEAM_TABS = [
  { id: 'home', label: 'Home' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'results', label: 'Results' },
  { id: 'news', label: 'News' },
  { id: 'videos', label: 'Videos' },
  { id: 'photos', label: 'Photos' },
  { id: 'stats', label: 'Stats' },
  { id: 'players', label: 'Players' },
];

function formatStoryDate(dateInput) {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(dt);
}

function formatSidebarTime(dateInput) {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return 'TBD';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

function formatSidebarScore(match, teamCode) {
  const matchInnings = (match.inningsScores || []).filter((i) => i.team === teamCode);
  if (match.status === 'live' && match.battingTeam === teamCode && match.score) {
    return `${match.score.runs ?? 0}-${match.score.wickets ?? 0} (${match.score.overs ?? 0}.${match.score.balls ?? 0})`;
  }
  if (matchInnings.length > 0) {
    return matchInnings
      .map((i) => `${i.runs}-${i.wickets} (${i.overs}.${i.balls})`)
      .join(' & ');
  }
  return '';
}

function getRoleGroup(role = '') {
  const r = String(role).toLowerCase();
  if (r.includes('wk') || r.includes('keeper')) return 'Wicket-keepers';
  if (r.includes('allrounder') || r.includes('all-rounder')) return 'All-rounders';
  if (r.includes('bowler')) return 'Bowlers';
  return 'Batters';
}

export function TeamDetailPage({
  teamSlug,
  activeTab = 'home',
  onTabChange,
  liveMatch,
  onSelectMatch,
  onSelectArticle,
  onSelectVideo,
  onSelectPlayer,
  isReminderSet,
  onToggleReminder,
}) {
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!teamSlug) return;
    let cancelled = false;

    async function loadTeam() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/portal/teams/${encodeURIComponent(teamSlug)}`);
        if (!res.ok) {
          throw new Error('Team not found');
        }
        const data = await res.json();
        if (!cancelled) {
          setPayload(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load team details');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTeam();
    return () => {
      cancelled = true;
    };
  }, [teamSlug]);

  const mergedMatches = useMemo(() => {
    const base = payload?.matches || [];
    return base.map((m) => (m.matchId === 'demo' && liveMatch ? { ...m, ...liveMatch } : m));
  }, [payload, liveMatch]);

  const upcomingMatches = useMemo(
    () => mergedMatches.filter((m) => m.status === 'upcoming'),
    [mergedMatches]
  );

  const completedMatches = useMemo(
    () => mergedMatches.filter((m) => m.status === 'completed'),
    [mergedMatches]
  );

  const groupedPlayers = useMemo(() => {
    const groups = {
      Batters: [],
      'Wicket-keepers': [],
      'All-rounders': [],
      Bowlers: [],
    };
    for (const p of payload?.players || []) {
      groups[getRoleGroup(p.role)].push(p);
    }
    return groups;
  }, [payload]);

  if (loading) {
    return (
      <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-4">
        <div className="rounded-lg bg-white border border-gray-200 p-6 animate-pulse space-y-4">
          <div className="h-7 w-64 bg-gray-200 rounded" />
          <div className="h-4 w-full bg-gray-100 rounded" />
          <div className="h-48 w-full bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  if (error || !payload?.team) {
    return (
      <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-4">
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-500">
          {error || 'Team details unavailable.'}
        </div>
      </div>
    );
  }

  const { team, news = [], videos = [], stats = {} } = payload;

  return (
    <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        {/* Team Header */}
        <div className="px-4 pt-4 pb-2 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TeamFlag team={team.code} className="w-8 h-5" />
            <div>
              <h1 className="text-[19px] sm:text-[21px] font-bold text-gray-900 leading-tight">
                {team.title || `${team.name} National Cricket Team`}
              </h1>
              <p className="text-[11px] text-gray-500">
                {team.subGroup || team.category} · {team.gender}
              </p>
            </div>
          </div>

          {Array.isArray(team.rankings) && team.rankings.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {team.rankings.map((r) => (
                <span
                  key={`${r.format}-${r.rank}`}
                  className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-[#007358]"
                >
                  #{r.rank} {r.format}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Team Sub-Tabs */}
        <nav
          aria-label="Team Detail Tabs"
          className="flex items-center overflow-x-auto no-scrollbar border-b border-gray-200 px-3 bg-white"
        >
          {TEAM_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange && onTabChange(tab.id)}
                className={`shrink-0 px-3 py-2.5 text-[12.5px] font-semibold border-b-2 transition whitespace-nowrap ${
                  isActive
                    ? 'border-[#009270] text-[#009270] font-bold'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* TAB: HOME (2-Column: Top Stories + Matches Sidebar) */}
        {activeTab === 'home' && (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Top Stories */}
            <div className="lg:col-span-8 p-4 lg:border-r border-gray-200">
              <h2 className="text-[17px] font-extrabold text-gray-900 mb-3">Top Stories</h2>

              {news.length === 0 ? (
                <p className="text-xs text-gray-500 py-6">No recent stories available.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {news.map((article) => (
                    <button
                      key={article.articleId}
                      type="button"
                      onClick={() => onSelectArticle && onSelectArticle(article)}
                      className="w-full text-left py-3.5 first:pt-1 flex flex-col sm:flex-row gap-3.5 group"
                    >
                      {article.imageUrl ? (
                        <img
                          src={article.imageUrl}
                          alt={article.title}
                          className="w-full sm:w-44 h-28 sm:h-24 object-cover rounded shrink-0 bg-gray-100"
                        />
                      ) : (
                        <div className="w-full sm:w-44 h-24 rounded bg-emerald-50 border border-emerald-100 flex items-center justify-center text-xs font-bold text-[#009270] shrink-0">
                          {team.code}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">
                          {article.topicTag || article.category}
                        </p>
                        <h3 className="text-[14px] sm:text-[15px] font-bold text-gray-900 group-hover:text-[#009270] group-hover:underline leading-snug">
                          {article.title}
                        </h3>
                        <p className="text-xs text-gray-600 line-clamp-2">{article.summary}</p>
                        <p className="text-[11px] text-gray-400">
                          {formatStoryDate(article.publishedAt)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Matches Sidebar */}
            <aside className="lg:col-span-4 p-4 bg-white">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#009270] mb-3">
                Matches
              </h2>

              {mergedMatches.length === 0 ? (
                <p className="text-xs text-gray-500">
                  No scheduled fixtures or recent results found for {team.name}.
                </p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {mergedMatches.map((m) => {
                    const homeScore = formatSidebarScore(m, m.teams?.home);
                    const awayScore = formatSidebarScore(m, m.teams?.away);
                    return (
                      <button
                        key={m.matchId}
                        type="button"
                        onClick={() => onSelectMatch && onSelectMatch(m, 'live')}
                        className="w-full text-left py-3 first:pt-0 hover:bg-gray-50/70 rounded px-1 -mx-1 transition space-y-1.5"
                      >
                        <p className="text-[11px] text-gray-500 truncate">
                          {m.title} · {m.venue}
                        </p>

                        <div className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 font-bold text-gray-800">
                              <TeamFlag team={m.teams?.home} />
                              {m.teams?.home}
                            </span>
                            {homeScore && (
                              <span className="font-mono font-bold text-gray-900 tabular-nums">
                                {homeScore}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 font-bold text-gray-800">
                              <TeamFlag team={m.teams?.away} />
                              {m.teams?.away}
                            </span>
                            {awayScore && (
                              <span className="font-mono font-bold text-gray-900 tabular-nums">
                                {awayScore}
                              </span>
                            )}
                          </div>
                        </div>

                        <p
                          className={`text-[11px] font-semibold ${
                            m.status === 'live'
                              ? 'text-[#009270]'
                              : m.status === 'completed'
                              ? 'text-[#92400e]'
                              : 'text-[#92400e]'
                          }`}
                        >
                          {m.status === 'live'
                            ? `LIVE · Innings ${m.innings || 1}`
                            : m.status === 'completed'
                            ? m.resultSummary || 'Completed'
                            : `Match starts at ${formatSidebarTime(m.startTime)}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        )}

        {/* TAB: SCHEDULE */}
        {activeTab === 'schedule' && (
          <div className="p-4 space-y-3">
            {upcomingMatches.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">
                No upcoming fixtures scheduled for {team.name}.
              </p>
            ) : (
              upcomingMatches.map((m) => {
                const reminded = isReminderSet ? isReminderSet(m.matchId) : false;
                return (
                  <div
                    key={m.matchId}
                    onClick={() => onSelectMatch && onSelectMatch(m, 'info')}
                    className="rounded-lg border border-gray-200 p-3.5 hover:border-[#009270] cursor-pointer transition space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getFormatBadgeClass(
                          m.format || 'T20'
                        )}`}
                      >
                        {m.format || 'T20'}
                      </span>
                      <span className="text-[11px] text-gray-500">
                        {formatSidebarTime(m.startTime)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-gray-900">
                      <span className="inline-flex items-center gap-1.5">
                        <TeamFlag team={m.teams?.home} />
                        {getFullTeamName(m.teams?.home)}
                      </span>
                      <span className="text-xs text-gray-400 font-normal">vs</span>
                      <span className="inline-flex items-center gap-1.5">
                        <TeamFlag team={m.teams?.away} />
                        {getFullTeamName(m.teams?.away)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                      <span>
                        {m.title} · {m.venue}
                      </span>
                      {onToggleReminder && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleReminder(m);
                          }}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold border transition ${
                            reminded
                              ? 'bg-emerald-50 text-[#007358] border-[#009270]'
                              : 'bg-white text-gray-700 border-gray-300'
                          }`}
                        >
                          {reminded ? '🔔 Reminder Set' : '🔕 Remind me'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB: RESULTS */}
        {activeTab === 'results' && (
          <div className="p-4 space-y-3">
            {completedMatches.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">
                No completed results recorded for {team.name}.
              </p>
            ) : (
              completedMatches.map((m) => (
                <button
                  key={m.matchId}
                  type="button"
                  onClick={() => onSelectMatch && onSelectMatch(m, 'scorecard')}
                  className="w-full text-left rounded-lg border border-gray-200 p-3.5 hover:border-[#009270] transition space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900">{m.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getFormatBadgeClass(
                        m.format || 'T20'
                      )}`}
                    >
                      {m.format || 'T20'}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs">
                    {[m.teams?.home, m.teams?.away].map((code) => (
                      <div key={code} className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-semibold text-gray-800">
                          <TeamFlag team={code} />
                          {getFullTeamName(code)}
                        </span>
                        <span className="font-mono font-bold text-gray-900 tabular-nums">
                          {formatSidebarScore(m, code) || '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs font-bold text-sky-700">
                    {m.resultSummary || 'Completed'}
                  </p>
                </button>
              ))
            )}
          </div>
        )}

        {/* TAB: NEWS */}
        {activeTab === 'news' && (
          <div className="p-4 space-y-3">
            {news.map((article) => (
              <button
                key={article.articleId}
                type="button"
                onClick={() => onSelectArticle && onSelectArticle(article)}
                className="w-full text-left rounded-lg border border-gray-200 p-3.5 hover:border-[#009270] transition"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-extrabold uppercase text-[#009270]">
                    {article.topicTag || article.category}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {formatStoryDate(article.publishedAt)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-gray-900">{article.title}</h3>
                <p className="text-xs text-gray-600 mt-1 line-clamp-2">{article.summary}</p>
              </button>
            ))}
          </div>
        )}

        {/* TAB: VIDEOS */}
        {activeTab === 'videos' && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {videos.map((vid) => (
              <button
                key={vid.videoId}
                type="button"
                onClick={() => onSelectVideo && onSelectVideo(vid)}
                className="text-left group rounded-lg border border-gray-200 overflow-hidden hover:border-[#009270] transition"
              >
                <div className="relative h-32 bg-gray-900 overflow-hidden">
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
            {news
              .filter((a) => a.imageUrl)
              .map((a) => (
                <button
                  key={`team-photo-${a.articleId}`}
                  type="button"
                  onClick={() => onSelectArticle && onSelectArticle(a)}
                  className="group text-left rounded-lg border border-gray-200 overflow-hidden"
                >
                  <img
                    src={a.imageUrl}
                    alt={a.title}
                    className="w-full h-28 object-cover group-hover:scale-105 transition"
                  />
                  <p className="p-2 text-[11px] font-semibold text-gray-800 line-clamp-2">
                    {a.title}
                  </p>
                </button>
              ))}
          </div>
        )}

        {/* TAB: STATS */}
        {activeTab === 'stats' && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 text-xs font-extrabold text-gray-800">
                Career Run Leaders ({team.name})
              </div>
              <ul className="divide-y divide-gray-100 text-xs">
                {(stats.topBatters || []).length === 0 ? (
                  <li className="p-3 text-gray-400">No career batting records seeded yet.</li>
                ) : (
                  stats.topBatters.map((p, idx) => (
                    <li key={p.playerId} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-gray-400">{idx + 1}.</span>
                        <PlayerAvatar name={p.name} avatarUrl={p.avatarUrl} size="sm" />
                        <button
                          type="button"
                          onClick={() => onSelectPlayer && onSelectPlayer(p.playerId)}
                          className="font-bold text-[#1D4ED8] hover:underline truncate"
                        >
                          {p.name}
                        </button>
                      </div>
                      <span className="font-bold text-gray-900 tabular-nums shrink-0">
                        {p.totalRuns.toLocaleString()} runs
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 text-xs font-extrabold text-gray-800">
                Career Wicket Leaders ({team.name})
              </div>
              <ul className="divide-y divide-gray-100 text-xs">
                {(stats.topBowlers || []).length === 0 ? (
                  <li className="p-3 text-gray-400">No career bowling records seeded yet.</li>
                ) : (
                  stats.topBowlers.map((p, idx) => (
                    <li key={p.playerId} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-gray-400">{idx + 1}.</span>
                        <PlayerAvatar name={p.name} avatarUrl={p.avatarUrl} size="sm" />
                        <button
                          type="button"
                          onClick={() => onSelectPlayer && onSelectPlayer(p.playerId)}
                          className="font-bold text-[#1D4ED8] hover:underline truncate"
                        >
                          {p.name}
                        </button>
                      </div>
                      <span className="font-bold text-[#009270] tabular-nums shrink-0">
                        {p.totalWickets.toLocaleString()} wkts
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        )}

        {/* TAB: PLAYERS */}
        {activeTab === 'players' && (
          <div className="p-4 space-y-5">
            {(payload.players || []).length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">
                Squad roster for {team.name} will be updated ahead of upcoming fixtures.
              </p>
            ) : (
              Object.entries(groupedPlayers).map(([roleGroup, list]) =>
                list.length === 0 ? null : (
                  <section key={roleGroup} className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-700 bg-[#e6f2ef] px-3 py-1.5 rounded">
                      {roleGroup}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {list.map((p) => (
                        <button
                          key={p.playerId || p.name}
                          type="button"
                          onClick={() => onSelectPlayer && onSelectPlayer(p.playerId || p.name)}
                          className="flex items-center gap-3 rounded-lg border border-gray-200 p-2.5 text-left hover:border-[#009270] hover:bg-emerald-50/30 transition"
                        >
                          <PlayerAvatar name={p.name} avatarUrl={p.avatarUrl} size="md" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1D4ED8] hover:underline truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">{p.role}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
