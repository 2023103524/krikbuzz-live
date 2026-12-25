import { useMemo, useState } from 'react';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';
import { FeaturedVideosSidebar } from './match/FeaturedVideosSidebar.jsx';
import { SeriesView } from './SeriesView.jsx';
import { TeamsView } from './TeamsView.jsx';
import { CompletedMatches } from './CompletedMatches.jsx';

const TOP_SUB_TABS = [
  { id: 'current', label: 'Current Matches' },
  { id: 'series', label: 'Current & Future Series' },
  { id: 'by_day', label: 'Matches By Day' },
  { id: 'teams', label: 'Teams' },
  { id: 'archive', label: 'Series Archive' },
];

const STATUS_TABS = [
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Recent' },
  { id: 'upcoming', label: 'Upcoming' },
];

const CATEGORY_PILLS = ['All', 'International', 'League', 'Domestic', 'Women'];

function deriveMatchCategory(match) {
  if (match.category) return match.category;
  const home = String(match.teams?.home || '').toUpperCase();
  const away = String(match.teams?.away || '').toUpperCase();
  if (home.endsWith('W') || away.endsWith('W')) return 'Women';
  if (['MI', 'CSK', 'RCB', 'KKR', 'MLR', 'HBH', 'ADS', 'SYT', 'SYS'].includes(home)) {
    return 'League';
  }
  if (['MUM', 'DEL'].includes(home)) return 'Domestic';
  return 'International';
}

function formatTeamScoreLine(match, teamCode) {
  const fromHistory = (match.inningsScores || []).filter((i) => i.team === teamCode);
  if (match.status === 'live' && match.battingTeam === teamCode) {
    const liveStr = `${match.score?.runs ?? 0}-${match.score?.wickets ?? 0} (${
      match.score?.overs ?? 0
    }.${match.score?.balls ?? 0})`;
    if (fromHistory.length > 0 && fromHistory.every((i) => i.innings !== match.innings)) {
      return `${fromHistory.map((i) => `${i.runs}-${i.wickets}`).join(' & ')} & ${liveStr}`;
    }
    return liveStr;
  }
  if (fromHistory.length > 0) {
    return fromHistory
      .map((i) => `${i.runs}-${i.wickets} (${i.overs}.${i.balls})`)
      .join(' & ');
  }
  return '';
}

function getStatusNote(match) {
  if (match.status === 'live') {
    if (match.target) {
      const need = Math.max(0, match.target - (match.score?.runs ?? 0));
      return `${getFullTeamName(match.battingTeam)} need ${need} runs`;
    }
    if (match.toss?.winner) {
      return `${match.toss.winner} opt to ${(match.toss.decision || 'bat').toLowerCase()}`;
    }
    return `Live · Innings ${match.innings || 1}`;
  }
  if (match.status === 'completed') {
    return match.resultSummary || 'Completed';
  }
  const d = new Date(match.startTime);
  if (Number.isNaN(d.getTime())) return 'Scheduled';
  return `Starts ${new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d)}`;
}

export function LiveScoresHub({
  matches,
  liveMatch,
  videos,
  onSelectMatch,
  onSelectVideo,
  onNavigateSection,
  onSelectTeam,
  onSelectSeries,
}) {
  const [subTab, setSubTab] = useState('current');
  const [statusTab, setStatusTab] = useState('live');
  const [categoryPill, setCategoryPill] = useState('All');

  const mergedMatches = useMemo(() => {
    const list = (matches || []).map((m) =>
      m.matchId === 'demo' && liveMatch ? liveMatch : m
    );
    if (liveMatch && !list.some((m) => m.matchId === 'demo')) {
      return [liveMatch, ...list];
    }
    return list;
  }, [matches, liveMatch]);

  const filteredMatches = useMemo(() => {
    return mergedMatches.filter((m) => {
      const matchesStatus =
        statusTab === 'live'
          ? m.status === 'live' || m.status === 'innings_break'
          : m.status === statusTab;
      if (!matchesStatus) return false;
      if (categoryPill === 'All') return true;
      return deriveMatchCategory(m) === categoryPill;
    });
  }, [mergedMatches, statusTab, categoryPill]);

  const seriesGroups = useMemo(() => {
    const groups = new Map();
    for (const m of filteredMatches) {
      const key = m.series || `${m.teams?.home || ''} vs ${m.teams?.away || ''}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    return Array.from(groups.entries()).map(([seriesName, items]) => ({
      seriesName,
      items,
    }));
  }, [filteredMatches]);

  const matchesByDay = useMemo(() => {
    const dayMap = new Map();
    const sorted = [...mergedMatches].sort(
      (a, b) => new Date(a.startTime) - new Date(b.startTime)
    );
    for (const m of sorted) {
      const d = new Date(m.startTime);
      const label = Number.isNaN(d.getTime())
        ? 'TBD'
        : new Intl.DateTimeFormat(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }).format(d);
      if (!dayMap.has(label)) dayMap.set(label, []);
      dayMap.get(label).push(m);
    }
    return Array.from(dayMap.entries()).map(([dayLabel, items]) => ({
      dayLabel,
      items,
    }));
  }, [mergedMatches]);

  return (
    <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-3 space-y-3">
      {/* Top Sub-Navigation Bar */}
      <nav
        aria-label="Live Cricket Score Sub-Navigation"
        className="bg-white border border-gray-200 rounded-t-lg px-3 flex items-center gap-5 overflow-x-auto no-scrollbar"
      >
        {TOP_SUB_TABS.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`py-2.5 text-[13px] whitespace-nowrap border-b-2 transition shrink-0 ${
                active
                  ? 'border-[#009270] text-[#009270] font-bold'
                  : 'border-transparent text-gray-700 hover:text-[#009270] font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Main Content */}
        <div className="min-w-0 w-full lg:col-span-8 space-y-3">
          {subTab === 'current' && (
            <div className="rounded-lg bg-white border border-gray-200 p-4 space-y-3 shadow-sm">
              <h1 className="text-xl font-extrabold text-gray-900">Live Cricket Score</h1>

              {/* Live | Recent | Upcoming */}
              <div className="flex items-center gap-6 border-b border-gray-200">
                {STATUS_TABS.map((st) => {
                  const active = statusTab === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusTab(st.id)}
                      className={`pb-2 text-[13px] border-b-2 transition ${
                        active
                          ? 'border-[#009270] text-[#009270] font-bold'
                          : 'border-transparent text-gray-600 hover:text-gray-900 font-medium'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {CATEGORY_PILLS.map((pill) => {
                  const active = categoryPill === pill;
                  return (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => setCategoryPill(pill)}
                      className={`px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                        active
                          ? 'bg-[#009270] text-white'
                          : 'bg-[#e3ece9] text-gray-800 hover:bg-[#d5e3de]'
                      }`}
                    >
                      {pill}
                    </button>
                  );
                })}
              </div>

              {/* Grouped Series Cards */}
              {seriesGroups.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-500">
                  No {statusTab} matches found for <strong>{categoryPill}</strong>. Try switching
                  status or category above.
                </div>
              ) : (
                <div className="space-y-4 pt-1">
                  {seriesGroups.map((group) => (
                    <section
                      key={group.seriesName}
                      className="rounded border border-gray-200 overflow-hidden bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectMatch(group.items[0], 'live')}
                        className="w-full bg-[#e6f2ef] hover:bg-[#dcece8] px-4 py-2.5 flex items-center justify-between text-left transition"
                      >
                        <h2 className="text-xs font-extrabold uppercase tracking-wide text-gray-800">
                          {group.seriesName}
                        </h2>
                        <span aria-hidden="true" className="text-sm font-bold text-gray-700">
                          &gt;
                        </span>
                      </button>

                      <div className="divide-y divide-gray-200">
                        {group.items.map((match) => {
                          const homeCode = match.teams?.home || 'HOME';
                          const awayCode = match.teams?.away || 'AWAY';
                          const homeScore = formatTeamScoreLine(match, homeCode);
                          const awayScore = formatTeamScoreLine(match, awayCode);

                          return (
                            <div key={match.matchId} className="p-4 space-y-2.5">
                              <p className="text-[12px] text-gray-500">
                                {match.title}
                                {match.venue ? ` • ${match.venue}` : ''}
                              </p>

                              <div
                                onClick={() => onSelectMatch(match, 'live')}
                                className="space-y-1.5 cursor-pointer"
                              >
                                {[
                                  { code: homeCode, score: homeScore },
                                  { code: awayCode, score: awayScore },
                                ].map(({ code, score }) => (
                                  <div
                                    key={`${match.matchId}-${code}`}
                                    className="flex items-center justify-between gap-4 max-w-md text-[13px]"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <TeamFlag team={code} />
                                      <span
                                        className={`truncate ${
                                          match.battingTeam === code && match.status === 'live'
                                            ? 'font-bold text-gray-900'
                                            : score
                                            ? 'font-semibold text-gray-800'
                                            : 'text-gray-500'
                                        }`}
                                      >
                                        {getFullTeamName(code)}
                                      </span>
                                    </div>
                                    {score && (
                                      <span className="font-mono font-bold text-gray-900 tabular-nums shrink-0">
                                        {score}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>

                              <p
                                className={`text-xs font-medium ${
                                  match.status === 'live'
                                    ? 'text-[#c2410c]'
                                    : match.status === 'completed'
                                    ? 'text-[#1D4ED8]'
                                    : 'text-amber-700'
                                }`}
                              >
                                {getStatusNote(match)}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 text-xs text-[#1D4ED8]">
                                {[
                                  { label: 'Live Score', tab: 'live' },
                                  { label: 'Scorecard', tab: 'scorecard' },
                                  { label: 'Full Commentary', tab: 'commentary' },
                                  { label: 'News', tab: 'news' },
                                ].map((act, idx) => (
                                  <span key={act.tab} className="inline-flex items-center gap-2">
                                    {idx > 0 && <span className="text-gray-300">|</span>}
                                    <button
                                      type="button"
                                      onClick={() => onSelectMatch(match, act.tab)}
                                      className="hover:underline font-medium"
                                    >
                                      {act.label}
                                    </button>
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}

          {subTab === 'series' && (
            <SeriesView onSelectMatch={onSelectMatch} onSelectSeries={onSelectSeries} />
          )}

          {subTab === 'by_day' && (
            <div className="space-y-3">
              {matchesByDay.map((dayGroup) => (
                <section
                  key={dayGroup.dayLabel}
                  className="rounded-lg bg-white border border-gray-200 overflow-hidden shadow-sm"
                >
                  <div className="bg-[#e6f2ef] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-gray-800">
                    {dayGroup.dayLabel}
                  </div>
                  <div className="divide-y divide-gray-100">
                    {dayGroup.items.map((m) => (
                      <button
                        key={m.matchId}
                        type="button"
                        onClick={() => onSelectMatch(m, 'live')}
                        className="w-full p-3.5 text-left hover:bg-gray-50 flex items-center justify-between gap-3 transition"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
                            <TeamFlag team={m.teams?.home} />
                            <span>{getFullTeamName(m.teams?.home)}</span>
                            <span className="text-gray-400">vs</span>
                            <TeamFlag team={m.teams?.away} />
                            <span>{getFullTeamName(m.teams?.away)}</span>
                          </div>
                          <p className="text-[11px] text-gray-500 truncate">
                            {m.series} • {m.venue}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-[#009270] shrink-0">
                          {m.status === 'live' ? 'LIVE' : m.format}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {subTab === 'teams' && (
            <TeamsView
              hideSidebar
              onSelectTeam={onSelectTeam}
              onNavigateSection={onNavigateSection}
            />
          )}

          {subTab === 'archive' && (
            <CompletedMatches
              formatFilter="ALL"
              onSelectMatch={(m) => onSelectMatch(m, 'scorecard')}
            />
          )}
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4">
          <FeaturedVideosSidebar
            videos={videos}
            onSelectVideo={onSelectVideo}
            onViewAll={() => onNavigateSection('videos')}
          />
        </div>
      </div>
    </div>
  );
}
