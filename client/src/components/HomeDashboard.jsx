import { useState } from 'react';
import {
  NEWS_FALLBACK_IMAGE,
  formatRelativeTime,
  handleNewsImageError,
} from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';
import { RecentBallsStrip } from './common/RecentBallsStrip.jsx';
import { LeaderboardPanel } from './LeaderboardPanel.jsx';
import { PredictionsPanel } from './PredictionsPanel.jsx';
import { ChatPanel } from './ChatPanel.jsx';
import { AskPanel } from './AskPanel.jsx';
import { BallFeed } from './BallFeed.jsx';
import { InningsSummaryCard } from './InningsSummaryCard.jsx';

function computeLegalCrr(score) {
  const totalOvers = (score?.overs || 0) + (score?.balls || 0) / 6;
  return totalOvers > 0 ? ((score?.runs || 0) / totalOvers).toFixed(2) : '0.00';
}

export function HomeDashboard({
  newsData,
  videos,
  liveMatch,
  liveBalls = [],
  lastSeq = 0,
  isLoadingBalls = false,
  lastUpdated = null,
  isOfflineSnapshot = false,
  wicketAlertsEnabled = false,
  onToggleWicketAlerts,
  chatMessages = [],
  hydrateChatMessages,
  leaderboard = [],
  setLeaderboard,
  lastPredictionEvent = null,
  onOpenAuth,
  onSelectArticle,
  onSelectVideo,
  onOpenLiveCentre,
  onQuickAction,
}) {
  const { user, authFetch } = useAuth();
  const [homeInteractiveTab, setHomeInteractiveTab] = useState('predictions');
  const [simulatingBall, setSimulatingBall] = useState(false);
  const [simError, setSimError] = useState('');

  const featured = newsData?.featured || null;
  const articles = Array.isArray(newsData?.articles) ? newsData.articles : [];
  const latestList = articles
    .filter((a) => !featured || a.articleId !== featured.articleId)
    .slice(0, 7);

  const runs = liveMatch?.score?.runs ?? 0;
  const wickets = liveMatch?.score?.wickets ?? 0;
  const overs = liveMatch?.score?.overs ?? 0;
  const balls = liveMatch?.score?.balls ?? 0;
  const crr = computeLegalCrr(liveMatch?.score);
  const recentDetailedBalls = [...liveBalls]
    .filter((b) => !b.isDivider)
    .slice(0, 8)
    .reverse();
  const latestBall = recentDetailedBalls[recentDetailedBalls.length - 1] || null;

  async function handleAdminSimulate() {
    if (simulatingBall) return;
    setSimulatingBall(true);
    setSimError('');
    try {
      const res = await authFetch('/api/matches/demo/simulate', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSimError(data.error || 'Failed to simulate delivery');
      }
    } catch {
      setSimError('Network error while simulating delivery');
    } finally {
      setSimulatingBall(false);
    }
  }

  const quickLinks = [
    { id: 'ind-men', label: 'India - Men' },
    { id: 'ind-women', label: 'India - Women' },
    { id: 't20-live', label: 'T20 Live' },
    { id: 'reminders', label: 'Upcoming Reminders' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'ask-ai', label: 'Ask AI' },
  ];

  return (
    <div className="max-w-[980px] mx-auto px-2 sm:px-3 py-3 space-y-3">
      {/* Quick Access Strip */}
      <section className="w-full min-w-0 rounded-lg bg-white border border-gray-200 px-3 py-2 shadow-sm flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x">
        <span className="text-xs font-extrabold text-gray-800 whitespace-nowrap mr-1 shrink-0">
          Quick Access
        </span>
        {quickLinks.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onQuickAction(item.id)}
            className="min-h-[36px] sm:min-h-0 rounded-full border border-gray-200 bg-gray-50 hover:bg-emerald-50 hover:border-[#009270] hover:text-[#007358] px-3 py-1 text-xs font-semibold text-gray-700 whitespace-nowrap transition shrink-0"
          >
            {item.label}
          </button>
        ))}
      </section>

      {/* 3-Column Cricbuzz Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: LATEST NEWS */}
        <aside className="min-w-0 w-full lg:col-span-3 rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden order-2 lg:order-1">
          <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#009270]">
              Latest News
            </h2>
            <button
              type="button"
              onClick={() => onQuickAction('news')}
              className="text-[11px] font-semibold text-gray-500 hover:text-[#009270]"
            >
              More →
            </button>
          </div>

          <ul className="divide-y divide-gray-100">
            {latestList.length === 0 ? (
              <li className="p-4 text-xs text-gray-400">Loading latest headlines...</li>
            ) : (
              latestList.map((article) => (
                <li key={article.articleId}>
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 transition"
                  >
                    <p className="text-xs font-bold text-gray-800 leading-snug line-clamp-2">
                      {article.title}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      {formatRelativeTime(article.publishedAt)}
                    </p>
                  </button>
                </li>
              ))
            )}
          </ul>
        </aside>

        {/* Center Column: Embedded Live Demo Centre + Interactive Tabs + Featured Story */}
        <section className="min-w-0 w-full lg:col-span-6 space-y-3 order-1 lg:order-2">
          {/* Embedded Live Demo Match Strip (Above the fold on Mobile & Desktop) */}
          <div className="rounded-lg bg-white border border-gray-200 shadow-sm p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-extrabold text-red-600 shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                  LIVE
                </span>
                <h1 className="text-xs sm:text-sm font-extrabold text-gray-800 truncate">
                  {liveMatch?.title || 'IND vs AUS — Live Demo'}
                </h1>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isOfflineSnapshot && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                    Offline cache
                  </span>
                )}
                {onToggleWicketAlerts && (
                  <button
                    type="button"
                    onClick={onToggleWicketAlerts}
                    aria-pressed={wicketAlertsEnabled}
                    className={`rounded-full px-2.5 py-1 sm:py-0.5 text-[10px] font-bold border transition whitespace-nowrap ${
                      wicketAlertsEnabled
                        ? 'bg-emerald-50 border-[#009270] text-[#007358]'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {wicketAlertsEnabled ? 'Wicket Alerts On' : 'Wicket Alerts'}
                  </button>
                )}
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                  {liveMatch?.format || 'T20'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-y border-gray-100">
              <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 min-w-0">
                <TeamFlag team={liveMatch?.battingTeam || 'IND'} />
                <span className="text-xs font-bold text-gray-700">
                  {getFullTeamName(liveMatch?.battingTeam || 'IND')}
                </span>
                <span className="text-xl sm:text-2xl font-black text-gray-900 tabular-nums">
                  {runs}/{wickets}
                </span>
                <span className="text-xs font-medium text-gray-500 tabular-nums">
                  ({overs}.{balls}
                  {liveMatch?.oversLimit ? ` / ${liveMatch.oversLimit}` : ''} ov) · CRR: {crr}
                </span>
              </div>

              {user?.role === 'admin' && (
                <button
                  type="button"
                  onClick={handleAdminSimulate}
                  disabled={simulatingBall}
                  className="min-h-[36px] sm:min-h-0 rounded-lg bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1 text-[11px] font-extrabold shadow-sm disabled:opacity-60 transition"
                >
                  {simulatingBall ? 'Simulating...' : 'Admin: Simulate Ball'}
                </button>
              )}
            </div>

            {simError && (
              <p role="alert" className="text-[11px] text-red-600 font-medium">
                {simError}
              </p>
            )}

            {/* Recent Deliveries with Over.Ball markers, seq tooltip, and Over separators */}
            <RecentBallsStrip balls={liveBalls} match={liveMatch} maxBalls={8} label="Recent" />

            {latestBall?.aiNote && (
              <p className="rounded-md bg-emerald-50/80 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#007358]">
                AI Commentary ({latestBall.over}.{latestBall.ballInOver}
                {latestBall.outcome === 'WD' || latestBall.outcome === 'NB'
                  ? ` (${latestBall.outcome})`
                  : ''}
                ): {latestBall.aiNote}
              </p>
            )}

            <InningsSummaryCard summaries={liveMatch?.inningsSummaries} />

            {/* Compact Live Interactive Tabs directly on Homepage */}
            <div className="pt-1 space-y-2.5">
              {(() => {
                const homeTabs = [
                  { id: 'predictions', label: 'Predict' },
                  { id: 'leaderboard', label: 'Leaderboard' },
                  { id: 'chat', label: 'Fan Chat' },
                  { id: 'ai', label: 'Ask AI' },
                  { id: 'feed', label: 'Ball Feed' },
                ];
                return (
                  <div
                    role="tablist"
                    aria-label="Live Match Interactive Centre"
                    className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 rounded-lg bg-gray-100 p-1 gap-1"
                    onKeyDown={(e) => {
                      const idx = homeTabs.findIndex((t) => t.id === homeInteractiveTab);
                      if (idx < 0) return;
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setHomeInteractiveTab(homeTabs[(idx + 1) % homeTabs.length].id);
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setHomeInteractiveTab(
                          homeTabs[(idx - 1 + homeTabs.length) % homeTabs.length].id
                        );
                      } else if (e.key === 'Home') {
                        e.preventDefault();
                        setHomeInteractiveTab(homeTabs[0].id);
                      } else if (e.key === 'End') {
                        e.preventDefault();
                        setHomeInteractiveTab(homeTabs[homeTabs.length - 1].id);
                      }
                    }}
                  >
                    {homeTabs.map((tab) => (
                      <button
                        key={tab.id}
                        id={`home-tab-${tab.id}`}
                        type="button"
                        role="tab"
                        aria-selected={homeInteractiveTab === tab.id}
                        aria-controls={`home-panel-${tab.id}`}
                        onClick={() => setHomeInteractiveTab(tab.id)}
                        className={`min-h-[44px] sm:min-h-0 shrink-0 px-3 sm:px-1 rounded-md py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition ${
                          homeInteractiveTab === tab.id
                            ? 'bg-white text-[#009270] shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                );
              })()}

              <div
                id={`home-panel-${homeInteractiveTab}`}
                role="tabpanel"
                aria-labelledby={`home-tab-${homeInteractiveTab}`}
              >
                {homeInteractiveTab === 'predictions' && (
                  <PredictionsPanel
                    matchId="demo"
                    match={liveMatch}
                    balls={liveBalls}
                    lastSeq={lastSeq}
                    leaderboard={leaderboard}
                    onLeaderboardLoaded={setLeaderboard}
                    lastPredictionEvent={lastPredictionEvent}
                    onOpenAuth={onOpenAuth}
                  />
                )}
                {homeInteractiveTab === 'leaderboard' && (
                  <LeaderboardPanel
                    matchId="demo"
                    leaderboard={leaderboard}
                    onLeaderboardLoaded={setLeaderboard}
                    userId={user?.id || null}
                  />
                )}
                {homeInteractiveTab === 'chat' && (
                  <ChatPanel
                    matchId="demo"
                    chatMessages={chatMessages}
                    onHydrateChat={hydrateChatMessages}
                    onOpenAuth={onOpenAuth}
                  />
                )}
                {homeInteractiveTab === 'ai' && <AskPanel matchId="demo" />}
                {homeInteractiveTab === 'feed' && (
                  <BallFeed
                    balls={liveBalls}
                    isLoading={isLoadingBalls}
                    lastUpdated={lastUpdated}
                  />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenLiveCentre('live')}
              className="min-h-[44px] sm:min-h-0 w-full rounded-lg border border-[#009270] text-[#009270] hover:bg-emerald-50 py-2 px-4 text-xs font-bold transition"
            >
              Open Full Match Centre (Scorecard · Overs · Graphs) →
            </button>
          </div>

          {featured ? (
            <article className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
              <div className="relative aspect-video w-full bg-slate-100 overflow-hidden rounded-t-lg">
                <img
                  src={featured.imageUrl || NEWS_FALLBACK_IMAGE}
                  alt={featured.title}
                  onError={handleNewsImageError}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="bg-gradient-to-r from-[#009270] via-[#007358] to-slate-800 p-4 text-white">
                <span className="inline-block rounded bg-black/25 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-100 mb-2">
                  {featured.topicTag || featured.category}
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
                  {featured.title}
                </h2>
              </div>

              <div className="p-4 space-y-3">
                <p className="text-sm text-gray-700 leading-relaxed">{featured.summary}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-gray-400">
                    {formatRelativeTime(featured.publishedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectArticle(featured)}
                    className="text-xs font-bold text-[#009270] hover:underline"
                  >
                    Read full report →
                  </button>
                </div>
              </div>
            </article>
          ) : (
            <div className="rounded-lg bg-white border border-gray-200 p-6 animate-pulse">
              <div className="h-32 bg-gray-200 rounded mb-3" />
              <div className="h-4 w-3/4 bg-gray-200 rounded" />
            </div>
          )}
        </section>

        {/* Right Column: FEATURED VIDEOS */}
        <aside className="min-w-0 w-full lg:col-span-3 rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden order-3">
          <div className="px-3.5 py-2.5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-[13px] font-bold uppercase tracking-wide text-[#009270]">
              Featured Videos
            </h2>
            <button
              type="button"
              onClick={() => onQuickAction('videos')}
              className="text-[11px] font-semibold text-gray-500 hover:text-[#009270]"
            >
              All →
            </button>
          </div>

          <div className="p-3 space-y-3">
            {(videos || [])
              .filter((v) => v.section !== 'match')
              .slice(0, 5)
              .map((video) => {
              const thumbSrc =
                video.thumbnailUrl ||
                (video.youtubeId
                  ? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`
                  : '');
              return (
                <button
                  key={video.videoId}
                  type="button"
                  onClick={() => onSelectVideo(video)}
                  className="w-full text-left group rounded-lg border border-gray-200 overflow-hidden hover:border-[#009270] transition"
                >
                  <div className="relative w-full aspect-video bg-gradient-to-br from-slate-800 via-emerald-900 to-slate-900 overflow-hidden rounded-t flex items-center justify-center">
                    {thumbSrc && (
                      <img
                        src={thumbSrc}
                        alt={video.title}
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
                      className={`absolute bottom-1.5 right-1.5 z-10 rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                        video.duration === 'LIVE' ? 'bg-red-600' : 'bg-black/75'
                      }`}
                    >
                      {video.duration}
                    </span>
                    <span className="absolute top-1.5 left-1.5 z-10 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      {video.category}
                    </span>
                  </div>
                  <div className="p-2.5 bg-white space-y-1">
                    <p className="text-xs font-bold text-gray-800 leading-snug line-clamp-2">
                      {video.title}
                    </p>
                    {video.channelName && (
                      <p className="text-[11px] text-gray-500">{video.channelName}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
