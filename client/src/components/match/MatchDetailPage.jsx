import { useEffect, useState } from 'react';
import {
  API_URL,
  formatRelativeTime,
  getFormatBadgeClass,
  getOutcomeBadgeClass,
  getTeamBadgeColor,
} from '../../config.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { MatchHeader } from './MatchHeader.jsx';
import { MatchSubTabs } from './MatchSubTabs.jsx';
import { FeaturedVideosSidebar } from './FeaturedVideosSidebar.jsx';
import { LatestNewsSidebar } from './LatestNewsSidebar.jsx';
import { ScorecardTab } from './ScorecardTab.jsx';
import { OversTab } from './OversTab.jsx';
import { GraphsTab } from './GraphsTab.jsx';
import { HighlightsTab } from './HighlightsTab.jsx';
import { FullCommentaryTab } from './FullCommentaryTab.jsx';
import { BallFeed } from '../BallFeed.jsx';
import { PredictionsPanel } from '../PredictionsPanel.jsx';
import { ChatPanel } from '../ChatPanel.jsx';
import { AskPanel } from '../AskPanel.jsx';
import { LeaderboardPanel } from '../LeaderboardPanel.jsx';
import { InningsSummaryCard } from '../InningsSummaryCard.jsx';
import { PlayerAvatar } from '../player/PlayerAvatar.jsx';
import { TeamFlag, getFullTeamName } from '../common/TeamFlag.jsx';
import { ChevronRightIcon } from '../common/ChevronRightIcon.jsx';
import { RecentBallsStrip } from '../common/RecentBallsStrip.jsx';

function calculateCrr(score) {
  const totalOvers = (score?.overs || 0) + (score?.balls || 0) / 6;
  return totalOvers > 0 ? ((score?.runs || 0) / totalOvers).toFixed(2) : '0.00';
}

export function MatchDetailPage({
  match,
  activeTab,
  onTabChange,
  lastSeq,
  balls,
  isLoadingBalls,
  lastUpdated,
  onSwitchFormat,
  switchingFormat,
  chatMessages,
  hydrateChatMessages,
  leaderboard,
  setLeaderboard,
  lastPredictionEvent,
  onOpenAuth,
  videos,
  onSelectVideo,
  onSelectArticle,
  isReminderSet,
  onToggleReminder,
  onNavigateSection,
  onSelectSeries,
  onPlayerClick,
  initialInteractiveMode = 'feed',
  isOfflineSnapshot = false,
  wicketAlertsEnabled = false,
  onToggleWicketAlerts,
}) {
  const { user, authFetch } = useAuth();
  const [squads, setSquads] = useState({ home: [], away: [] });
  const [matchNews, setMatchNews] = useState([]);
  const [liveInteractiveMode, setLiveInteractiveMode] = useState(initialInteractiveMode);
  const [liveSummary, setLiveSummary] = useState(null);
  const [simulatingBall, setSimulatingBall] = useState(false);
  const [simError, setSimError] = useState('');

  const isDemo = match?.matchId === 'demo';

  async function handleAdminSimulate() {
    if (!match || simulatingBall) return;
    setSimulatingBall(true);
    setSimError('');
    try {
      const res = await authFetch(`/api/matches/${encodeURIComponent(match.matchId)}/simulate`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSimError(data.error || 'Simulation failed');
      }
    } catch {
      setSimError('Network error while simulating delivery');
    } finally {
      setSimulatingBall(false);
    }
  }

  useEffect(() => {
    if (initialInteractiveMode) {
      setLiveInteractiveMode(initialInteractiveMode);
    }
  }, [initialInteractiveMode]);

  useEffect(() => {
    if (!match) return;
    let cancelled = false;

    if (activeTab === 'live' || activeTab === 'forecast') {
      fetch(`${API_URL}/api/matches/${encodeURIComponent(match.matchId)}/live-summary`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data) setLiveSummary(data);
        })
        .catch(() => {});
    }

    if (activeTab === 'squads') {
      fetch(`${API_URL}/api/matches/${encodeURIComponent(match.matchId)}/squads`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data?.squads) setSquads(data.squads);
        })
        .catch(() => {});
    } else if (activeTab === 'news') {
      fetch(`${API_URL}/api/portal/news?limit=20`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data?.articles) {
            const home = (match.teams?.home || '').toLowerCase();
            const away = (match.teams?.away || '').toLowerCase();
            const related = data.articles.filter(
              (a) =>
                a.relatedMatchId === match.matchId ||
                a.title.toLowerCase().includes(home) ||
                a.title.toLowerCase().includes(away)
            );
            setMatchNews(related.length > 0 ? related : data.articles.slice(0, 6));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [activeTab, match?.matchId, lastSeq]);

  if (!match) {
    return (
      <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-4">
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center flex flex-col items-center gap-2 text-xs text-gray-500">
          <span className="inline-flex items-center rounded-md bg-[#009270] px-2.5 py-1">
            <img
              src="/krikbuzz-logo.png"
              alt="Krikbuzz Live"
              className="h-5 w-auto object-contain"
            />
          </span>
          <span>Loading match centre...</span>
        </div>
      </div>
    );
  }

  const displayedInnings =
    Array.isArray(match.inningsScores) && match.inningsScores.length > 0
      ? match.inningsScores.filter(
          (i) => match.status !== 'live' || i.innings !== match.innings
        )
      : [];

  return (
    <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left / Main Column */}
        <div className="min-w-0 w-full lg:col-span-8 rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
          <MatchHeader
            match={match}
            activeTab={activeTab}
            onSelectSeries={onSelectSeries}
            lastSeq={lastSeq}
            latestOutcome={balls?.[0]?.outcome || ''}
          />
          <MatchSubTabs activeTab={activeTab} onTabChange={onTabChange} />

          {/* TAB: INFO */}
          {activeTab === 'info' && (
            <div className="p-4 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                  <p className="text-[11px] font-bold uppercase text-gray-400">Series</p>
                  {onSelectSeries ? (
                    <button
                      type="button"
                      onClick={() => onSelectSeries(match.series || match.title)}
                      className="font-bold text-[#1D4ED8] hover:underline mt-0.5 text-left"
                    >
                      {match.series || match.title}
                    </button>
                  ) : (
                    <p className="font-bold text-gray-900 mt-0.5">{match.series || match.title}</p>
                  )}
                </div>
                <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                  <p className="text-[11px] font-bold uppercase text-gray-400">Format &amp; Status</p>
                  <p className="font-bold text-gray-900 mt-0.5 capitalize">
                    {match.format || 'T20'} · {match.status}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                  <p className="text-[11px] font-bold uppercase text-gray-400">Venue</p>
                  <p className="font-bold text-gray-900 mt-0.5">{match.venue}</p>
                </div>
                <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                  <p className="text-[11px] font-bold uppercase text-gray-400">Match Date &amp; Time</p>
                  <p className="font-bold text-gray-900 mt-0.5">
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'full',
                      timeStyle: 'short',
                    }).format(new Date(match.startTime))}
                  </p>
                </div>
              </div>

              {match.status === 'upcoming' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onToggleReminder(match)}
                    className={`rounded-full px-4 py-2 text-xs font-bold border transition ${
                      isReminderSet(match.matchId)
                        ? 'bg-emerald-50 text-[#007358] border-[#009270]'
                        : 'bg-[#009270] text-white border-[#009270]'
                    }`}
                  >
                    {isReminderSet(match.matchId) ? '🔔 Reminder Set' : '🔕 Set Match Reminder'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB: LIVE */}
          {activeTab === 'live' && (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-xs sm:text-sm font-extrabold ${
                    match.status === 'live'
                      ? 'text-[#009270]'
                      : match.status === 'completed'
                      ? 'text-sky-700'
                      : 'text-amber-700'
                  }`}
                >
                  {match.status === 'live'
                    ? `LIVE · Innings ${match.innings || 1}${
                        match.format === 'TEST'
                          ? ` · Day ${match.currentDay || 1}${
                              match.currentSession ? ` (${match.currentSession})` : ''
                            }`
                          : ''
                      }`
                    : match.status === 'completed'
                    ? match.resultSummary || 'Completed'
                    : 'Match Yet to Start'}
                </p>

              <div className="flex flex-wrap items-center gap-2">
                  {isOfflineSnapshot && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Offline snapshot
                    </span>
                  )}
                  {onToggleWicketAlerts && match.status === 'live' && (
                    <button
                      type="button"
                      onClick={onToggleWicketAlerts}
                      aria-pressed={wicketAlertsEnabled}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                        wicketAlertsEnabled
                          ? 'bg-emerald-50 border-[#009270] text-[#007358]'
                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {wicketAlertsEnabled ? 'Wicket Alerts On' : 'Wicket Alerts'}
                    </button>
                  )}
                  {user?.role === 'admin' && match.status === 'live' && (
                    <button
                      type="button"
                      onClick={handleAdminSimulate}
                      disabled={simulatingBall}
                      className="rounded-lg bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1 text-[10px] font-extrabold shadow-sm disabled:opacity-60 transition"
                    >
                      {simulatingBall ? 'Simulating...' : 'Admin: Simulate Ball'}
                    </button>
                  )}
                  {match.status === 'live' && liveSummary?.chase && (
                    <span className="text-[11px] font-bold text-gray-600 tabular-nums">
                      TAR: {liveSummary.chase.target} · REQ: {liveSummary.chase.reqRate}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${getFormatBadgeClass(
                      match.format || 'T20'
                    )}`}
                  >
                    {match.format || 'T20'}
                  </span>
                </div>
              </div>

              {simError && (
                <p role="alert" className="text-xs text-red-600 font-medium">
                  {simError}
                </p>
              )}

              {/* Big Stacked Team Scores */}
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-2.5">
                {displayedInnings.map((inn) => (
                  <div
                    key={`big-inn-${inn.innings}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <TeamFlag team={inn.team} />
                      <span className="text-sm font-bold text-gray-800">
                        {getFullTeamName(inn.team)}
                        {match.format === 'TEST' ? ` (Inn ${inn.innings})` : ''}
                      </span>
                    </div>
                    <span className="text-lg sm:text-xl font-black text-gray-800 tabular-nums">
                      {inn.runs}/{inn.wickets}{' '}
                      <span className="text-xs font-semibold text-gray-500">
                        ({inn.overs}.{inn.balls} ov)
                      </span>
                    </span>
                  </div>
                ))}

                {match.status === 'live' && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2.5">
                      <TeamFlag team={match.battingTeam} />
                      <div>
                        <span className="text-base font-extrabold text-gray-900">
                          {getFullTeamName(match.battingTeam)}
                        </span>
                        {liveSummary?.chase?.equation && (
                          <p className="text-[11px] font-semibold text-[#009270]">
                            {liveSummary.chase.equation}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                        {match.score?.runs ?? 0}/{match.score?.wickets ?? 0}
                      </span>{' '}
                      <span className="text-xs sm:text-sm font-semibold text-gray-500 tabular-nums">
                        ({match.score?.overs ?? 0}.{match.score?.balls ?? 0}
                        {match.oversLimit ? ` / ${match.oversLimit}` : ''} ov)
                      </span>
                      <p className="text-[11px] font-semibold text-gray-500 tabular-nums">
                        CRR: {calculateCrr(match.score)}
                        {liveSummary?.chase ? ` · REQ: ${liveSummary.chase.reqRate}` : ''}
                      </p>
                    </div>
                  </div>
                )}

                {match.status === 'completed' && match.resultSummary && (
                  <div className="pt-2 border-t border-gray-200 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sky-700">
                      {match.resultSummary}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                      Final Result
                    </span>
                  </div>
                )}

                {isDemo &&
                  ((Array.isArray(balls) && balls.some((b) => !b?.isDivider)) ||
                    (Array.isArray(match.lastSixBalls) && match.lastSixBalls.length > 0)) && (
                  <div className="pt-2.5 border-t border-gray-200 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <RecentBallsStrip
                        balls={balls}
                        match={match}
                        maxBalls={8}
                        label="Recent"
                      />
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getFormatBadgeClass(
                        match.format
                      )}`}
                    >
                      {match.format}
                    </span>
                  </div>
                )}
              </div>

              {/* Cricbuzz-style Live Mini-Scorecard (Win Probability, Batters, Bowlers, Key Stats) */}
              {match.status === 'live' && liveSummary && (
                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  {/* Key Stats + Win Probability Bar */}
                  <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-gray-600">
                      {typeof liveSummary.partnership?.runs === 'number' &&
                        typeof liveSummary.partnership?.balls === 'number' && (
                          <span>
                            <strong className="text-gray-800">P&apos;SHIP:</strong>{' '}
                            {liveSummary.partnership.runs}({liveSummary.partnership.balls})
                          </span>
                        )}
                      {liveSummary.lastWicket && (
                        <span>
                          <strong className="text-gray-800">LAST WKT:</strong>{' '}
                          {liveSummary.lastWicket.text}
                        </span>
                      )}
                      {liveSummary.last5Overs && (
                        <span>
                          <strong className="text-gray-800">LAST 5 OV:</strong>{' '}
                          {liveSummary.last5Overs.runs}/{liveSummary.last5Overs.wickets}
                        </span>
                      )}
                      {liveSummary.toss && (
                        <span>
                          <strong className="text-gray-800">TOSS:</strong> {liveSummary.toss}
                        </span>
                      )}
                    </div>

                    {liveSummary.winProbability && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="font-extrabold text-gray-800 shrink-0">
                          {liveSummary.winProbability.homeTeam}{' '}
                          {liveSummary.winProbability.homeWinPct}%
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden flex">
                          <div
                            className="bg-sky-600 transition-all duration-500"
                            style={{ width: `${liveSummary.winProbability.homeWinPct}%` }}
                          />
                          <div
                            className="bg-amber-500 transition-all duration-500"
                            style={{ width: `${liveSummary.winProbability.awayWinPct}%` }}
                          />
                        </div>
                        <span className="font-extrabold text-gray-800 shrink-0">
                          {liveSummary.winProbability.awayWinPct}%{' '}
                          {liveSummary.winProbability.awayTeam}
                        </span>
                        <button
                          type="button"
                          onClick={() => onTabChange('graphs')}
                          className="text-[11px] font-bold text-[#1D4ED8] hover:underline shrink-0"
                        >
                          More
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Active Batter & Bowler Tables */}
                  {(liveSummary.activeBatters?.length > 0 ||
                    liveSummary.activeBowlers?.length > 0) && (
                    <div className="overflow-x-auto text-[12px]">
                      {liveSummary.activeBatters?.length > 0 && (
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-gray-50/70 text-[11px] text-gray-500 border-b border-gray-200">
                              <th className="py-1.5 px-3 font-semibold">Batter</th>
                              <th className="py-1.5 px-2 text-right font-semibold">R</th>
                              <th className="py-1.5 px-2 text-right font-semibold">B</th>
                              <th className="py-1.5 px-2 text-right font-semibold">4s</th>
                              <th className="py-1.5 px-2 text-right font-semibold">6s</th>
                              <th className="py-1.5 px-3 text-right font-semibold">SR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {liveSummary.activeBatters.map((b) => (
                              <tr key={b.name}>
                                <td className="py-2 px-3">
                                  <button
                                    type="button"
                                    onClick={(e) => onPlayerClick && onPlayerClick(b.name, e, 'Batter')}
                                    className="font-bold text-[#1D4ED8] hover:underline text-left cursor-pointer"
                                  >
                                    {b.name}
                                    {b.isStriker ? ' *' : ''}
                                  </button>
                                </td>
                                <td className="py-2 px-2 text-right font-bold text-gray-900 tabular-nums">
                                  {b.runs}
                                </td>
                                <td className="py-2 px-2 text-right text-gray-600 tabular-nums">
                                  {b.balls}
                                </td>
                                <td className="py-2 px-2 text-right text-gray-600 tabular-nums">
                                  {b.fours}
                                </td>
                                <td className="py-2 px-2 text-right text-gray-600 tabular-nums">
                                  {b.sixes}
                                </td>
                                <td className="py-2 px-3 text-right text-gray-700 tabular-nums">
                                  {Number(b.sr || 0).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {liveSummary.activeBowlers?.length > 0 && (
                        <table className="w-full text-left border-collapse border-t border-gray-200">
                          <thead>
                            <tr className="bg-gray-50/70 text-[11px] text-gray-500 border-b border-gray-200">
                              <th className="py-1.5 px-3 font-semibold">Bowler</th>
                              <th className="py-1.5 px-2 text-right font-semibold">O</th>
                              <th className="py-1.5 px-2 text-right font-semibold">M</th>
                              <th className="py-1.5 px-2 text-right font-semibold">R</th>
                              <th className="py-1.5 px-2 text-right font-semibold">W</th>
                              <th className="py-1.5 px-3 text-right font-semibold">ECO</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {liveSummary.activeBowlers.map((bw) => (
                              <tr key={bw.name}>
                                <td className="py-2 px-3">
                                  <button
                                    type="button"
                                    onClick={(e) => onPlayerClick && onPlayerClick(bw.name, e, 'Bowler')}
                                    className="font-bold text-[#1D4ED8] hover:underline text-left cursor-pointer"
                                  >
                                    {bw.name}
                                    {bw.isCurrent ? ' *' : ''}
                                  </button>
                                </td>
                                <td className="py-2 px-2 text-right text-gray-700 tabular-nums">
                                  {bw.overs}
                                </td>
                                <td className="py-2 px-2 text-right text-gray-600 tabular-nums">
                                  {bw.maidens}
                                </td>
                                <td className="py-2 px-2 text-right text-gray-700 tabular-nums">
                                  {bw.runs}
                                </td>
                                <td className="py-2 px-2 text-right font-bold text-gray-900 tabular-nums">
                                  {bw.wickets}
                                </td>
                                <td className="py-2 px-3 text-right text-gray-700 tabular-nums">
                                  {Number(bw.econ || 0).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              )}

              {match.status === 'completed' && match.playerOfTheMatch?.name && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={match.playerOfTheMatch.name}
                      avatarUrl={match.playerOfTheMatch.avatarUrl}
                      size="md"
                      fallbackClass="bg-amber-400 text-amber-950"
                    />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                        Player of the Match
                      </p>
                      <button
                        type="button"
                        onClick={(e) =>
                          onPlayerClick && onPlayerClick(match.playerOfTheMatch.name, e)
                        }
                        className="text-sm font-extrabold text-[#1D4ED8] hover:underline cursor-pointer text-left"
                      >
                        {match.playerOfTheMatch.name}
                      </button>
                    </div>
                  </div>
                  <span className="rounded-full bg-white border border-amber-200 px-3 py-1 text-xs font-bold text-gray-800">
                    {match.playerOfTheMatch.summary}
                  </span>
                </div>
              )}

              <InningsSummaryCard summaries={match.inningsSummaries} />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTabChange('graphs')}
                  className="rounded-full border border-gray-300 bg-white hover:border-[#009270] hover:text-[#009270] px-3 py-1 text-xs font-bold text-gray-700 transition"
                >
                  Graphs
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('schedule')}
                  className="rounded-full border border-gray-300 bg-white hover:border-[#009270] hover:text-[#009270] px-3 py-1 text-xs font-bold text-gray-700 transition"
                >
                  Schedule
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onSelectSeries) {
                      onSelectSeries(match.series || match.title, 'stats');
                    } else {
                      onNavigateSection('series');
                    }
                  }}
                  className="rounded-full border border-gray-300 bg-white hover:border-[#009270] hover:text-[#009270] px-3 py-1 text-xs font-bold text-gray-700 transition"
                >
                  Series Stats
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange('forecast')}
                  className="rounded-full border border-gray-300 bg-white hover:border-[#009270] hover:text-[#009270] px-3 py-1 text-xs font-bold text-gray-700 transition"
                >
                  Forecast
                </button>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                    Match Videos
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('videos')}
                    className="inline-flex items-center gap-0.5 leading-none text-[11px] font-bold text-[#009270] hover:underline"
                  >
                    <span>VIEW ALL</span>
                    <ChevronRightIcon className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {(videos || [])
                    .filter((v) => v.section === 'match')
                    .slice(0, 5)
                    .map((v) => {
                    const thumb =
                      v.thumbnailUrl ||
                      (v.youtubeId
                        ? `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`
                        : '');
                    return (
                      <button
                        key={v.videoId}
                        type="button"
                        onClick={() => onSelectVideo(v)}
                        className="w-56 shrink-0 text-left group rounded-lg border border-gray-200 overflow-hidden hover:border-[#009270] transition"
                      >
                        <div className="relative w-full aspect-video bg-gradient-to-br from-slate-900 to-emerald-950 overflow-hidden rounded-t flex items-center justify-center">
                          {thumb && (
                            <img
                              src={thumb}
                              alt={v.title}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-full h-full object-cover rounded-t"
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
                          <span
                            className={`absolute bottom-1.5 right-1.5 z-10 rounded px-1 py-0.5 text-[9px] font-bold text-white ${
                              v.duration === 'LIVE' ? 'bg-red-600' : 'bg-black/75'
                            }`}
                          >
                            {v.duration}
                          </span>
                        </div>
                        <div className="p-2 space-y-0.5">
                          <p className="text-[11px] font-bold text-gray-800 line-clamp-2">
                            {v.title}
                          </p>
                          {v.channelName && (
                            <p className="text-[10px] text-gray-500 truncate">{v.channelName}</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isDemo && (
                <div className="pt-3 border-t border-gray-200 space-y-3">
                  {(() => {
                    const liveTabs = [
                      { id: 'feed', label: 'Ball Feed' },
                      { id: 'predictions', label: 'Predictions' },
                      { id: 'leaderboard', label: 'Leaderboard' },
                      { id: 'chat', label: 'Fan Chat' },
                      { id: 'ai', label: 'Ask AI' },
                    ];
                    return (
                      <div
                        role="tablist"
                        aria-label="Live Centre Interactive Tabs"
                        className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 rounded-lg bg-gray-100 p-1 gap-1"
                        onKeyDown={(e) => {
                          const idx = liveTabs.findIndex((t) => t.id === liveInteractiveMode);
                          if (idx < 0) return;
                          if (e.key === 'ArrowRight') {
                            e.preventDefault();
                            setLiveInteractiveMode(liveTabs[(idx + 1) % liveTabs.length].id);
                          } else if (e.key === 'ArrowLeft') {
                            e.preventDefault();
                            setLiveInteractiveMode(
                              liveTabs[(idx - 1 + liveTabs.length) % liveTabs.length].id
                            );
                          } else if (e.key === 'Home') {
                            e.preventDefault();
                            setLiveInteractiveMode(liveTabs[0].id);
                          } else if (e.key === 'End') {
                            e.preventDefault();
                            setLiveInteractiveMode(liveTabs[liveTabs.length - 1].id);
                          }
                        }}
                      >
                        {liveTabs.map((sub) => (
                          <button
                            key={sub.id}
                            id={`live-tab-${sub.id}`}
                            type="button"
                            role="tab"
                            aria-selected={liveInteractiveMode === sub.id}
                            aria-controls={`live-panel-${sub.id}`}
                            onClick={() => setLiveInteractiveMode(sub.id)}
                            className={`min-h-[44px] sm:min-h-0 shrink-0 px-3 sm:px-1 rounded-md py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition ${
                              liveInteractiveMode === sub.id
                                ? 'bg-white text-[#009270] shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            {sub.label}
                          </button>
                        ))}
                      </div>
                    );
                  })()}

                  <div
                    id={`live-panel-${liveInteractiveMode}`}
                    role="tabpanel"
                    aria-labelledby={`live-tab-${liveInteractiveMode}`}
                  >
                    {liveInteractiveMode === 'feed' && (
                      <BallFeed
                        balls={balls}
                        isLoading={isLoadingBalls}
                        lastUpdated={lastUpdated}
                      />
                    )}
                    {liveInteractiveMode === 'predictions' && (
                      <PredictionsPanel
                        matchId={match.matchId}
                        match={match}
                        balls={balls}
                        lastSeq={lastSeq}
                        leaderboard={leaderboard}
                        onLeaderboardLoaded={setLeaderboard}
                        lastPredictionEvent={lastPredictionEvent}
                        onOpenAuth={onOpenAuth}
                      />
                    )}
                    {liveInteractiveMode === 'leaderboard' && (
                      <LeaderboardPanel
                        matchId={match.matchId}
                        leaderboard={leaderboard}
                        onLeaderboardLoaded={setLeaderboard}
                        userId={user?.id || null}
                      />
                    )}
                    {liveInteractiveMode === 'chat' && (
                      <ChatPanel
                        matchId={match.matchId}
                        chatMessages={chatMessages}
                        onHydrateChat={hydrateChatMessages}
                        onOpenAuth={onOpenAuth}
                      />
                    )}
                    {liveInteractiveMode === 'ai' && <AskPanel matchId={match.matchId} />}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: FORECAST */}
          {activeTab === 'forecast' && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-gray-900">
                    Match Forecast &amp; Win Probability
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Live win likelihood, run-rate projection, and key momentum indicators.
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getFormatBadgeClass(
                    match.format || 'T20'
                  )}`}
                >
                  {match.format || 'T20'}
                </span>
              </div>

              {liveSummary?.winProbability ? (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-extrabold text-gray-900">
                    <div className="flex items-center gap-2">
                      <TeamFlag team={liveSummary.winProbability.homeTeam} />
                      <span>
                        {getFullTeamName(liveSummary.winProbability.homeTeam)} ·{' '}
                        {liveSummary.winProbability.homeWinPct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>
                        {liveSummary.winProbability.awayWinPct}% ·{' '}
                        {getFullTeamName(liveSummary.winProbability.awayTeam)}
                      </span>
                      <TeamFlag team={liveSummary.winProbability.awayTeam} />
                    </div>
                  </div>
                  <div className="h-3 rounded-full bg-gray-200 overflow-hidden flex">
                    <div
                      className="bg-sky-600 transition-all duration-500"
                      style={{ width: `${liveSummary.winProbability.homeWinPct}%` }}
                    />
                    <div
                      className="bg-amber-500 transition-all duration-500"
                      style={{ width: `${liveSummary.winProbability.awayWinPct}%` }}
                    />
                  </div>
                  {liveSummary.chase?.equation && (
                    <p className="text-xs font-bold text-[#009270]">
                      {liveSummary.chase.equation} (REQ: {liveSummary.chase.reqRate})
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs text-gray-600">
                  {match.status === 'completed'
                    ? match.resultSummary || 'Match completed.'
                    : 'Pre-match forecast balanced at 50% - 50% ahead of play.'}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-gray-200 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Current RR</p>
                  <p className="text-base font-black text-gray-900 mt-0.5 tabular-nums">
                    {calculateCrr(match.score)}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">
                    {liveSummary?.chase ? 'Required RR' : 'Projected Score'}
                  </p>
                  <p className="text-base font-black text-[#009270] mt-0.5 tabular-nums">
                    {liveSummary?.chase
                      ? liveSummary.chase.reqRate
                      : match.oversLimit
                      ? Math.round(Number(calculateCrr(match.score)) * match.oversLimit)
                      : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Last 5 Overs</p>
                  <p className="text-base font-black text-gray-900 mt-0.5 tabular-nums">
                    {liveSummary?.last5Overs
                      ? `${liveSummary.last5Overs.runs}/${liveSummary.last5Overs.wickets}`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onTabChange('graphs')}
                  className="rounded-full bg-[#009270] hover:bg-[#007a5e] text-white px-4 py-1.5 text-xs font-bold transition"
                >
                  Open Win Probability &amp; Graphs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isDemo) setLiveInteractiveMode('predictions');
                    onTabChange('live');
                  }}
                  className="rounded-full border border-gray-300 bg-white hover:border-[#009270] hover:text-[#009270] px-4 py-1.5 text-xs font-bold text-gray-700 transition"
                >
                  {isDemo ? 'Predict Next Ball' : 'Back to Live'}
                </button>
              </div>
            </div>
          )}

          {/* TAB: SCORECARD */}
          {activeTab === 'scorecard' && (
            <ScorecardTab match={match} lastSeq={lastSeq} onPlayerClick={onPlayerClick} />
          )}

          {/* TAB: SQUADS */}
          {activeTab === 'squads' && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'home', label: match.teams?.home || 'Home', list: squads.home || [] },
                { key: 'away', label: match.teams?.away || 'Away', list: squads.away || [] },
              ].map((side) => {
                const impact = match.impactPlayers?.[side.key];
                return (
                  <section
                    key={side.label}
                    className="rounded-lg border border-gray-200 overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
                      <TeamFlag team={side.label} />
                      <h3 className="text-xs font-extrabold text-gray-900">
                        {getFullTeamName(side.label)} · Playing XI
                      </h3>
                    </div>

                    {impact?.applied && (
                      <div className="px-3.5 py-2 bg-amber-50/80 border-b border-amber-200 text-[11px] text-gray-700">
                        <span className="rounded bg-amber-100 border border-amber-300 px-1 py-0.5 text-[9px] font-extrabold uppercase text-amber-800 mr-1.5">
                          IMPACT PLAYER
                        </span>
                        <strong className="text-emerald-800">{impact.in?.name}</strong> in for{' '}
                        <span className="text-gray-500">{impact.out?.name}</span> (Ov {impact.over})
                      </div>
                    )}

                    <ul className="divide-y divide-gray-100">
                      {side.list.length === 0 ? (
                        <li className="p-3 text-xs text-gray-400">Squad to be announced.</li>
                      ) : (
                        side.list.map((player) => (
                          <li
                            key={player.name}
                            className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <PlayerAvatar
                                name={player.name}
                                avatarUrl={player.avatarUrl}
                                size="sm"
                                fallbackClass={getTeamBadgeColor(side.label)}
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    onPlayerClick && onPlayerClick(player.name, e, player.role)
                                  }
                                  className="font-bold text-[#1D4ED8] hover:underline cursor-pointer text-left truncate block"
                                >
                                  {player.name}
                                  {player.isCaptain ? ' (C)' : ''}
                                  {player.isKeeper ? ' (WK)' : ''}
                                </button>
                                {(player.isImpactPlayer || player.isSubbedOut) && (
                                  <span
                                    className={`inline-block mt-0.5 rounded px-1 py-0.2 text-[9px] font-extrabold uppercase ${
                                      player.isImpactPlayer
                                        ? 'bg-amber-100 border border-amber-300 text-amber-800'
                                        : 'bg-gray-100 text-gray-500'
                                    }`}
                                  >
                                    {player.isImpactPlayer ? 'IMPACT PLAYER' : 'Subbed out'}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 shrink-0">
                              {player.role}
                            </span>
                          </li>
                        ))
                      )}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          {/* TAB: OVERS */}
          {activeTab === 'overs' && <OversTab match={match} lastSeq={lastSeq} />}

          {/* TAB: GRAPHS */}
          {activeTab === 'graphs' && (
            <GraphsTab match={match} lastSeq={lastSeq} onPlayerClick={onPlayerClick} />
          )}

          {/* TAB: HIGHLIGHTS */}
          {activeTab === 'highlights' && <HighlightsTab match={match} lastSeq={lastSeq} />}

          {/* TAB: FULL COMMENTARY */}
          {activeTab === 'commentary' && (
            <FullCommentaryTab
              match={match}
              liveBalls={balls}
              isLoadingBalls={isLoadingBalls}
              lastUpdated={lastUpdated}
              lastSeq={lastSeq}
            />
          )}

          {/* TAB: NEWS */}
          {activeTab === 'news' && (
            <div className="p-4 space-y-3">
              {matchNews.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-6">
                  No related news articles found.
                </p>
              ) : (
                matchNews.map((article) => (
                  <button
                    key={article.articleId}
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="w-full text-left rounded-lg border border-gray-200 p-3.5 hover:border-[#009270] transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-extrabold uppercase text-[#009270]">
                        {article.topicTag || article.category}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {formatRelativeTime(article.publishedAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-gray-900 mb-1">{article.title}</h3>
                    <p className="text-xs text-gray-600 line-clamp-2">{article.summary}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: LATEST NEWS on Highlights tab, FEATURED VIDEOS otherwise */}
        <div className="lg:col-span-4">
          {activeTab === 'highlights' ? (
            <LatestNewsSidebar
              onSelectArticle={onSelectArticle}
              onViewAll={() => onNavigateSection('news')}
            />
          ) : (
            <FeaturedVideosSidebar
              videos={videos}
              onSelectVideo={onSelectVideo}
              onViewAll={() => onNavigateSection('videos')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
