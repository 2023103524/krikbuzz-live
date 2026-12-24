import { useEffect, useState } from 'react';
import { API_URL, getOutcomeBadgeClass } from '../../config.js';

const HIGHLIGHT_FILTERS = [
  'All',
  'Fours',
  'Sixes',
  'Wickets',
  'Fifties',
  'Hundreds',
  'Dropped Catches',
  'UDRS',
  'Others',
];

export function HighlightsTab({ match, lastSeq }) {
  const [selectedInnings, setSelectedInnings] = useState(match.innings || 1);
  const [filter, setFilter] = useState('All');
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);

  const inningsChoices = [];
  const totalInn = Math.max(match.innings || 1, (match.inningsScores || []).length, 1);
  for (let i = 1; i <= totalInn; i += 1) {
    const team = i % 2 === 1 ? match.teams?.home || 'HOME' : match.teams?.away || 'AWAY';
    inningsChoices.push({ innings: i, label: team });
  }

  useEffect(() => {
    if (selectedInnings > totalInn) {
      setSelectedInnings(1);
    }
  }, [selectedInnings, totalInn]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(
      `${API_URL}/api/matches/${encodeURIComponent(
        match.matchId
      )}/highlights?innings=${selectedInnings}&filter=${encodeURIComponent(filter)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.highlights) {
          setHighlights(data.highlights);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [match.matchId, selectedInnings, filter, match.matchId === 'demo' ? lastSeq : 0]);

  return (
    <div className="p-3 sm:p-4 space-y-3">
      {/* Team / Innings Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {inningsChoices.map((choice) => {
          const active = choice.innings === selectedInnings;
          return (
            <button
              key={`hl-inn-${choice.innings}`}
              type="button"
              onClick={() => setSelectedInnings(choice.innings)}
              className={`px-4 py-1 rounded-full text-xs font-bold transition ${
                active
                  ? 'bg-[#009270] text-white'
                  : 'bg-[#e1ece8] text-gray-800 hover:bg-[#d3e4de]'
              }`}
            >
              {choice.label}
            </button>
          );
        })}
      </div>

      {/* Event Filter Chip Bar */}
      <div className="rounded-lg bg-gray-100 p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {HIGHLIGHT_FILTERS.map((item) => {
          const active = filter === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`px-2.5 py-1 rounded-md text-xs whitespace-nowrap transition shrink-0 ${
                active
                  ? 'bg-white text-gray-900 font-extrabold shadow-sm'
                  : 'text-gray-600 font-medium hover:text-gray-900'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Highlights List */}
      {loading && highlights.length === 0 ? (
        <div className="p-6 text-xs text-gray-400 text-center">Loading highlights...</div>
      ) : highlights.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center text-xs text-gray-500">
          No {filter === 'All' ? 'highlights' : filter} recorded in this innings yet.
        </div>
      ) : (
        <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {highlights.map((item) => (
            <div key={item.seq} className="p-3.5 flex items-start gap-3">
              <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                <span className="text-xs font-extrabold text-gray-900 font-mono tabular-nums">
                  {item.over}.{item.ballInOver}
                </span>
                <span
                  className={`inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-full text-xs font-bold ${getOutcomeBadgeClass(
                    item.outcome
                  )}`}
                >
                  {item.outcome}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-800 leading-relaxed">
                <strong className="font-bold">
                  {item.bowler} to {item.batter}
                </strong>
                {item.commentary ? ` — ${item.commentary}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
