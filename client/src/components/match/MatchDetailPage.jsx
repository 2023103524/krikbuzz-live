import { useEffect, useState } from 'react';
import {
  API_URL,
  formatRelativeTime,
  getFormatBadgeClass,
  getOutcomeBadgeClass,
  getTeamBadgeColor,
} from '../../config.js';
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
import { PlayerAvatar } from '../player/PlayerAvatar.jsx';
import { TeamFlag, getFullTeamName } from '../common/TeamFlag.jsx';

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
  onPlayerClick,
}) {
  const [squads, setSquads] = useState({ home: [], away: [] });
  const [matchNews, setMatchNews] = useState([]);
  const [liveInteractiveMode, setLiveInteractiveMode] = useState('feed');

  const isDemo = match?.matchId === 'demo';

  useEffect(() => {
    if (!match) return;
    let cancelled = false;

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
  }, [activeTab, match]);

  if (!match) {
    return (
      <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-4">
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-500">
          Loading match centre...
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
        <div className="lg:col-span-8 rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
          <MatchHeader match={match} />
          <MatchSubTabs activeTab={activeTab} onTabChange={onTabChange} />

          {/* TAB: INFO */}
          {activeTab === 'info' && (
            <div className="p-4 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                  <p className="text-[11px] font-bold uppercase text-gray-400">Series</p>
                  <p className="font-bold text-gray-900 mt-0.5">{match.series || match.title}</p>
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

                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${getFormatBadgeClass(
                    match.format || 'T20'
                  )}`}
                >
                  {match.format || 'T20'}
                </span>
              </div>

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
                      <span className="text-base font-extrabold text-gray-900">
                        {getFullTeamName(match.battingTeam)}
                      </span>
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
                      </p>
                    </div>
                  </div>
                )}

                {isDemo && Array.isArray(match.lastSixBalls) && (
                  <div className="pt-2.5 border-t border-gray-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      <span className="text-[10px] font-bold uppercase text-gray-400 mr-1">
                        Last 6
                      </span>
                      {match.lastSixBalls.map((o, idx) => (
                        <span
                          key={`${idx}-${o}`}
                          className={`inline-flex h-6 min-w-6 px-1 items-center justify-center rounded-full text-[11px] font-bold ${getOutcomeBadgeClass(
                            o
                          )}`}
                        >
                          {o}
                        </span>
                      ))}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getFormatBadgeClass(
                        match.format
                      )}`}
                    >
                      {match.format}
                    </span>
                  </div>
                )}
              </div>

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
                  onClick={() => onNavigateSection('series')}
                  className="rounded-full border border-gray-300 bg-white hover:border-[#009270] hover:text-[#009270] px-3 py-1 text-xs font-bold text-gray-700 transition"
                >
                  Series Stats
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isDemo) setLiveInteractiveMode('predictions');
                    else onTabChange('scorecard');
                  }}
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
                    className="text-[11px] font-bold text-[#009270] hover:underline"
                  >
                    VIEW ALL &gt;
                  </button>
                </div>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {(videos || []).slice(0, 4).map((v) => {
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
                        <div className="relative h-36 bg-gradient-to-br from-slate-900 to-emerald-950 overflow-hidden rounded-t flex items-center justify-center">
                          {thumb && (
                            <img
                              src={thumb}
                              alt={v.title}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-full h-36 object-cover rounded-t"
                            />
                          )}
                          <span className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition" />
                          <span className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white text-xs group-hover:bg-[#009270] transition">
                            ▶
                          </span>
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
                  <div className="grid grid-cols-4 rounded-lg bg-gray-100 p-1 gap-1">
                    {[
                      { id: 'feed', label: 'Ball Feed' },
                      { id: 'predictions', label: 'Predictions' },
                      { id: 'chat', label: 'Fan Chat' },
                      { id: 'ai', label: 'Ask AI' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setLiveInteractiveMode(sub.id)}
                        className={`rounded-md py-1.5 text-[11px] sm:text-xs font-bold transition ${
                          liveInteractiveMode === sub.id
                            ? 'bg-white text-[#009270] shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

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
                      lastSeq={lastSeq}
                      leaderboard={leaderboard}
                      onLeaderboardLoaded={setLeaderboard}
                      lastPredictionEvent={lastPredictionEvent}
                      onOpenAuth={onOpenAuth}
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
              )}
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
