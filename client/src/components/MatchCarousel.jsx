import { useCallback, useEffect, useRef, useState } from 'react';
import { getFormatBadgeClass, matchHasPointsTable } from '../config.js';
import { TeamFlag, getFullTeamName } from './common/TeamFlag.jsx';

function getCardFooterLabel(match) {
  if (match.status === 'live') return 'LIVE CENTRE';
  if (match.status === 'upcoming') return 'SCHEDULE';
  return matchHasPointsTable(match) ? 'POINTS TABLE' : 'SCHEDULE';
}

function getTeamLineScore(match, teamCode) {
  const fromHistory = (match.inningsScores || []).filter((inn) => inn.team === teamCode);
  if (match.status === 'live' && match.battingTeam === teamCode) {
    const liveStr = `${match.score?.runs ?? 0}/${match.score?.wickets ?? 0} (${
      match.score?.overs ?? 0
    }.${match.score?.balls ?? 0})`;
    if (fromHistory.length > 0 && fromHistory.every((i) => i.innings !== match.innings)) {
      return `${fromHistory.map((i) => `${i.runs}/${i.wickets}`).join(' & ')} & ${liveStr}`;
    }
    return liveStr;
  }
  if (fromHistory.length > 0) {
    return fromHistory
      .map((i) => `${i.runs}/${i.wickets} (${i.overs}.${i.balls})`)
      .join(' & ');
  }
  return match.status === 'upcoming' ? 'Yet to bat' : '—';
}

function getCardStatusText(match) {
  if (match.status === 'live') {
    if (match.target) {
      const need = Math.max(0, match.target - (match.score?.runs ?? 0));
      return `${match.battingTeam} need ${need} runs`;
    }
    return match.format === 'TEST'
      ? `Live · Day ${match.currentDay || 1}`
      : `Live · Innings ${match.innings || 1}`;
  }
  if (match.status === 'completed') {
    return match.resultSummary || 'Completed';
  }
  const start = new Date(match.startTime);
  const label = Number.isNaN(start.getTime())
    ? 'Scheduled'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        start
      );
  return `Starts ${label}`;
}

export function MatchCarousel({
  matches,
  liveMatch,
  onSelectMatch,
  onFooterAction,
  onFooterPrimary,
}) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const merged = (matches || []).map((m) =>
    m.matchId === 'demo' && liveMatch ? liveMatch : m
  );

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 5);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = scrollRef.current;
    if (!el) return undefined;

    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons);
    return () => {
      el.removeEventListener('scroll', updateScrollButtons);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [merged.length, updateScrollButtons]);

  if (merged.length === 0) {
    return null;
  }

  function handleScrollBy(delta) {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }

  return (
    <section aria-label="Featured Matches" className="relative max-w-[980px] mx-auto px-2 overflow-hidden">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => handleScrollBy(-300)}
          aria-label="Scroll matches left"
          className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 p-0 rounded-full bg-[#009270] hover:bg-[#007a5e] text-white shadow-md inline-flex items-center justify-center leading-none cursor-pointer transition"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      )}

      {canScrollRight && (
        <button
          type="button"
          onClick={() => handleScrollBy(300)}
          aria-label="Scroll matches right"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 p-0 rounded-full bg-[#009270] hover:bg-[#007a5e] text-white shadow-md inline-flex items-center justify-center leading-none cursor-pointer transition"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      )}

      <div
        ref={scrollRef}
        className="flex gap-2.5 sm:gap-3 overflow-x-auto scroll-smooth no-scrollbar touch-pan-x py-3 px-0.5 sm:px-1 snap-x"
      >
        {merged.map((match) => {
          const isLive = match.status === 'live';
          const homeCode = match.teams?.home || 'HOME';
          const awayCode = match.teams?.away || 'AWAY';
          const footerLabel = getCardFooterLabel(match);

          return (
            <article
              key={match.matchId}
              className="w-[82vw] min-w-[260px] max-w-[280px] sm:w-[280px] sm:min-w-[280px] sm:max-w-[280px] shrink-0 snap-start bg-white rounded border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <button
                type="button"
                onClick={() => onSelectMatch(match)}
                className="p-3 text-left hover:bg-gray-50/70 transition flex-1"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] text-gray-500 font-medium truncate">
                    {match.title}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                      isLive
                        ? 'bg-red-50 text-red-600 border-red-200'
                        : getFormatBadgeClass(match.format)
                    }`}
                  >
                    {isLive ? `LIVE · ${match.format || 'T20'}` : match.format || 'T20'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {[homeCode, awayCode].map((code) => (
                    <div key={code} className="flex items-center justify-between gap-2 text-[13px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamFlag team={code} />
                        <span
                          className={`truncate ${
                            match.battingTeam === code && isLive
                              ? 'font-bold text-gray-900'
                              : 'font-medium text-gray-700'
                          }`}
                        >
                          {getFullTeamName(code)}
                        </span>
                      </div>
                      <span className="font-mono text-[13px] font-bold text-gray-900 tabular-nums shrink-0">
                        {getTeamLineScore(match, code)}
                      </span>
                    </div>
                  ))}
                </div>

                <p
                  className={`mt-2.5 text-[11px] font-medium truncate ${
                    isLive
                      ? 'text-[#009270]'
                      : match.status === 'completed'
                      ? 'text-sky-700'
                      : 'text-amber-700'
                  }`}
                >
                  {getCardStatusText(match)}
                </p>
              </button>

              <div className="bg-gray-50 border-t border-gray-100 px-3 py-1.5 flex items-center justify-between text-[10px] uppercase tracking-wide font-semibold text-gray-500">
                <button
                  type="button"
                  onClick={() =>
                    onFooterPrimary ? onFooterPrimary(match, footerLabel) : onSelectMatch(match)
                  }
                  className="hover:text-[#009270] transition"
                >
                  {footerLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onFooterAction(match)}
                  className="hover:text-[#009270] transition"
                >
                  {match.status === 'upcoming' ? 'REMINDERS' : 'FORECAST'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
