const TAB_HEADING_SUFFIX = {
  info: 'Info',
  live: 'Commentary',
  scorecard: 'Scorecard',
  squads: 'Squads',
  overs: 'Overs',
  graphs: 'Graphs',
  highlights: 'Highlights',
  commentary: 'Full Commentary',
  news: 'News',
  forecast: 'Forecast',
};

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

export function MatchHeader({ match, activeTab = 'live', onSelectSeries }) {
  const home = match.teams?.home || 'HOME';
  const away = match.teams?.away || 'AWAY';
  const viewers = Number(match.viewCount || 0).toLocaleString();
  const titleText = String(match.title || '');
  const alreadyHasTeams =
    titleText.toLowerCase().includes(home.toLowerCase()) ||
    titleText.toLowerCase().includes(away.toLowerCase());
  const prefix = alreadyHasTeams ? '' : `${home} vs ${away}, `;
  const suffix = TAB_HEADING_SUFFIX[activeTab] || 'Commentary';
  const seriesLabel = match.series || `${home} vs ${away}`;

  return (
    <div className="px-4 pt-4 pb-3 border-b border-gray-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-1.5">
        <h1 className="text-[18px] font-bold text-gray-900 leading-snug">
          {prefix}
          {titleText} - {suffix}
        </h1>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 border border-gray-200 px-2.5 py-1 text-[11px] font-bold text-gray-700 shrink-0 tabular-nums">
          <span aria-hidden="true">👁</span>
          <span>{match.status === 'live' ? `${viewers} watching` : `${viewers} views`}</span>
        </span>
      </div>

      <p className="text-[12px] text-gray-600 leading-relaxed">
        <strong className="text-gray-700">Series:</strong>{' '}
        {onSelectSeries ? (
          <button
            type="button"
            onClick={() => onSelectSeries(seriesLabel)}
            className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
          >
            {seriesLabel}
          </button>
        ) : (
          seriesLabel
        )}
        {' · '}
        <strong className="text-gray-700">Venue:</strong> {match.venue || 'TBD'}
        {' · '}
        <strong className="text-gray-700">Date &amp; Time:</strong>{' '}
        {formatMatchDateTime(match.startTime)}
      </p>
    </div>
  );
}
