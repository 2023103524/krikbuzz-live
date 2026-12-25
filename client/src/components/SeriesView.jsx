import { useEffect, useState } from 'react';
import { API_URL, getFormatBadgeClass } from '../config.js';
import { TeamFlag } from './common/TeamFlag.jsx';

export function SeriesView({ onSelectMatch, onSelectSeries }) {
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadSeries() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/portal/series`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          setSeries(Array.isArray(data.series) ? data.series : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadSeries();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="rounded-lg bg-white border border-gray-200 p-4 animate-pulse">
            <div className="h-4 w-48 bg-gray-200 rounded mb-2" />
            <div className="h-10 w-full bg-gray-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {series.map((tour) => (
        <section
          key={tour.seriesId}
          className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#E8F5F1] border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <a
                href={`/series/${encodeURIComponent(tour.seriesId)}`}
                onClick={(e) => {
                  if (onSelectSeries) {
                    e.preventDefault();
                    onSelectSeries(tour.seriesId, 'matches');
                  }
                }}
                className="text-sm font-extrabold text-[#1D4ED8] hover:underline"
              >
                {tour.name}
              </a>
              <p className="text-[11px] text-gray-600 mt-0.5">
                {tour.subtitle ||
                  `${tour.matches?.length || 0} Matches${
                    tour.dateRange ? ` • ${tour.dateRange}` : ''
                  }`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {tour.hasPointsTable && (
                <button
                  type="button"
                  onClick={() => onSelectSeries && onSelectSeries(tour.seriesId, 'points_table')}
                  className="rounded-full bg-white border border-gray-300 px-2.5 py-0.5 text-[10px] font-bold text-gray-700 hover:border-[#009270] hover:text-[#009270] transition"
                >
                  Points Table
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectSeries && onSelectSeries(tour.seriesId, 'stats')}
                className="rounded-full bg-white border border-gray-300 px-2.5 py-0.5 text-[10px] font-bold text-gray-700 hover:border-[#009270] hover:text-[#009270] transition"
              >
                Stats
              </button>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {(tour.matches || []).map((m) => (
              <button
                key={m.matchId}
                type="button"
                onClick={() => onSelectMatch && onSelectMatch(m, 'live')}
                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 flex flex-wrap items-center justify-between gap-2 transition"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border shrink-0 ${getFormatBadgeClass(
                      m.format || 'T20'
                    )}`}
                  >
                    {m.format || 'T20'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-900 truncate">
                    <TeamFlag team={m.teams?.home} />
                    {m.teams?.home} vs <TeamFlag team={m.teams?.away} />
                    {m.teams?.away}
                  </span>
                  <span className="text-[11px] text-gray-500 truncate hidden sm:inline">
                    · {m.title}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    m.status === 'live'
                      ? 'text-[#009270]'
                      : m.status === 'completed'
                      ? 'text-sky-700'
                      : 'text-amber-700'
                  }`}
                >
                  {m.status === 'live'
                    ? 'LIVE'
                    : m.status === 'completed'
                    ? m.resultSummary || 'Completed'
                    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
                        new Date(m.startTime)
                      )}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
