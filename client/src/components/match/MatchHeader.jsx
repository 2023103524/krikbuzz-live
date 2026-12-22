function formatMatchDateTime(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'TBD';
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function MatchHeader({ match }) {
  const home = match.teams?.home || 'HOME';
  const away = match.teams?.away || 'AWAY';
  const viewers = Number(match.viewCount || 0).toLocaleString();

  return (
    <div className="px-4 pt-4 pb-3 border-b border-gray-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-1.5">
        <h1 className="text-base sm:text-lg font-extrabold text-gray-900 leading-snug">
          {home} vs {away}, {match.title} - Commentary
        </h1>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 border border-gray-200 px-2.5 py-1 text-[11px] font-bold text-gray-700 shrink-0 tabular-nums">
          <span aria-hidden="true">👁</span>
          <span>{match.status === 'live' ? `${viewers} watching` : `${viewers} views`}</span>
        </span>
      </div>

      <p className="text-xs text-gray-500 leading-relaxed">
        <strong className="text-gray-700">Series:</strong>{' '}
        {match.series || `${home} vs ${away}`}
        {' · '}
        <strong className="text-gray-700">Venue:</strong> {match.venue || 'TBD'}
        {' · '}
        <strong className="text-gray-700">Date &amp; Time:</strong>{' '}
        {formatMatchDateTime(match.startTime)}
      </p>
    </div>
  );
}
