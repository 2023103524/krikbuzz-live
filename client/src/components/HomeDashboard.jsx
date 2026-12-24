import { formatRelativeTime, getOutcomeBadgeClass } from '../config.js';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';

export function HomeDashboard({
  newsData,
  videos,
  liveMatch,
  onSelectArticle,
  onSelectVideo,
  onOpenLiveCentre,
  onQuickAction,
}) {
  const featured = newsData?.featured || null;
  const articles = Array.isArray(newsData?.articles) ? newsData.articles : [];
  const latestList = articles
    .filter((a) => !featured || a.articleId !== featured.articleId)
    .slice(0, 7);

  const runs = liveMatch?.score?.runs ?? 0;
  const wickets = liveMatch?.score?.wickets ?? 0;
  const overs = liveMatch?.score?.overs ?? 0;
  const balls = liveMatch?.score?.balls ?? 0;
  const lastSix = Array.isArray(liveMatch?.lastSixBalls) ? liveMatch.lastSixBalls : [];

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
      <section className="rounded-lg bg-white border border-gray-200 px-3 py-2.5 shadow-sm flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-xs font-extrabold text-gray-800 whitespace-nowrap mr-1">
          Quick Access
        </span>
        {quickLinks.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onQuickAction(item.id)}
            className="rounded-full border border-gray-200 bg-gray-50 hover:bg-emerald-50 hover:border-[#009270] hover:text-[#007358] px-3 py-1 text-xs font-semibold text-gray-700 whitespace-nowrap transition shrink-0"
          >
            {item.label}
          </button>
        ))}
      </section>

      {/* 3-Column Cricbuzz Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: LATEST NEWS */}
        <aside className="lg:col-span-3 rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden order-2 lg:order-1">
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

        {/* Center Column: Featured Story + Embedded Live Demo Strip */}
        <section className="lg:col-span-6 space-y-4 order-1 lg:order-2">
          {featured ? (
            <article className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[#009270] via-[#007358] to-slate-800 p-5 text-white">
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

          {/* Embedded Live Demo Match Strip */}
          <div className="rounded-lg bg-white border border-gray-200 shadow-sm p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-extrabold text-red-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                  LIVE DEMO
                </span>
                <span className="text-xs font-bold text-gray-700">
                  {liveMatch?.title || 'IND vs AUS — Live Demo'}
                </span>
              </div>
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                {liveMatch?.format || 'T20'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-y border-gray-100">
              <div className="flex items-center gap-2">
                <TeamFlag team={liveMatch?.battingTeam || 'IND'} />
                <span className="text-xs font-bold text-gray-700">
                  {getFullTeamName(liveMatch?.battingTeam || 'IND')}
                </span>
                <span className="text-2xl font-black text-gray-900 tabular-nums">
                  {runs}/{wickets}
                </span>
                <span className="text-xs font-medium text-gray-500 tabular-nums">
                  ({overs}.{balls}
                  {liveMatch?.oversLimit ? ` / ${liveMatch.oversLimit}` : ''} ov)
                </span>
              </div>

              <div className="flex items-center gap-1">
                {lastSix.map((outcome, idx) => (
                  <span
                    key={`${idx}-${outcome}`}
                    className={`inline-flex h-6 min-w-6 px-1 items-center justify-center rounded-full text-[11px] font-bold ${getOutcomeBadgeClass(
                      outcome
                    )}`}
                  >
                    {outcome}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenLiveCentre('live')}
              className="mt-3 w-full rounded-lg bg-[#009270] hover:bg-[#007358] py-2.5 px-4 text-xs sm:text-sm font-bold text-white transition"
            >
              Open Live Centre (Predictions · Chat · Ask AI)
            </button>
          </div>
        </section>

        {/* Right Column: FEATURED VIDEOS */}
        <aside className="lg:col-span-3 rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden order-3">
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
            {(videos || []).slice(0, 4).map((video) => {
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
                  <div className="relative h-36 bg-gradient-to-br from-slate-800 via-emerald-900 to-slate-900 overflow-hidden rounded-t flex items-center justify-center">
                    {thumbSrc && (
                      <img
                        src={thumbSrc}
                        alt={video.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full h-36 object-cover rounded-t"
                      />
                    )}
                    <span className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition" />
                    <span className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white text-sm group-hover:bg-[#009270] transition">
                      ▶
                    </span>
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
