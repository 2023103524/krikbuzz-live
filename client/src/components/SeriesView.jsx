import { useEffect, useState } from 'react';
import { API_URL, getFormatBadgeClass } from '../config.js';

export function SeriesView({ onSelectMatch }) {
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
          className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-extrabold text-gray-900">{tour.name}</h2>
              <p className="text-[11px] text-gray-500">
                {tour.matchCount} match{tour.matchCount === 1 ? '' : 'es'} · Status:{' '}
                <span className="font-semibold capitalize">{tour.status}</span>
              </p>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getFormatBadgeClass(
                tour.format
              )}`}
            >
              {tour.format}
            </span>
          </div>

          <div className="divide-y divide-gray-100 rounded-lg border border-gray-100 bg-gray-50">
            {tour.matches.map((m) => (
              <button
                key={m.matchId}
                type="button"
                onClick={() => onSelectMatch(m)}
                className="w-full px-3 py-2.5 text-left hover:bg-emerald-50/60 transition flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-800 truncate">{m.title}</p>
                  <p className="text-[11px] text-gray-500 truncate">{m.venue}</p>
                </div>
                <span className="text-[11px] font-bold text-[#009270] shrink-0">
                  {m.status === 'live'
                    ? 'LIVE →'
                    : m.status === 'completed'
                    ? m.resultSummary || 'Result →'
                    : 'Schedule →'}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
