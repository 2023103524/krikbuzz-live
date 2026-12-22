import { useEffect, useState } from 'react';
import { API_URL } from '../../config.js';

function getOrdinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function formatBatterSuffix(b) {
  if (b.isCaptain && b.isKeeper) return ' (c & wk)';
  if (b.isCaptain) return ' (c)';
  if (b.isKeeper) return ' (wk)';
  return '';
}

export function ScorecardTab({ match, lastSeq, onPlayerClick }) {
  const [inningsList, setInningsList] = useState([]);
  const [resultSummary, setResultSummary] = useState(match.resultSummary || '');
  const [loading, setLoading] = useState(true);
  const [selectedInnings, setSelectedInnings] = useState(1);

  useEffect(() => {
    let cancelled = false;
    async function loadScorecard() {
      try {
        const res = await fetch(
          `${API_URL}/api/matches/${encodeURIComponent(match.matchId)}/scorecard`
        );
        if (!cancelled && res.ok) {
          const data = await res.json();
          const list = Array.isArray(data.innings)
            ? data.innings
            : Array.isArray(data.scorecard)
            ? data.scorecard
            : [];
          setInningsList(list);
          setResultSummary(data.resultSummary || match.resultSummary || '');
          if (list.length > 0 && !list.some((i) => i.innings === selectedInnings)) {
            setSelectedInnings(list[0].innings);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadScorecard();
    return () => {
      cancelled = true;
    };
  }, [match.matchId, match.matchId === 'demo' ? lastSeq : 0]);

  if (loading && inningsList.length === 0) {
    return <div className="p-6 text-xs text-gray-400 text-center">Loading scorecard...</div>;
  }

  if (inningsList.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-gray-500">
        Scorecard will populate once play begins.
      </div>
    );
  }

  const activeInnings =
    inningsList.find((i) => i.innings === selectedInnings) || inningsList[0];

  return (
    <div className="p-3 sm:p-4 space-y-3">
      {resultSummary && (
        <p className="text-xs sm:text-sm font-semibold text-sky-700">{resultSummary}</p>
      )}

      {/* Innings Toggle Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {inningsList.map((inn) => {
          const active = inn.innings === activeInnings.innings;
          return (
            <button
              key={`sc-pill-${inn.innings}`}
              type="button"
              onClick={() => setSelectedInnings(inn.innings)}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
                active
                  ? 'bg-[#009270] text-white'
                  : 'bg-[#e1ece8] text-gray-800 hover:bg-[#d3e4de]'
              }`}
            >
              {inn.shortName || inn.team} ({getOrdinal(inn.innings)} Inn)
            </button>
          );
        })}
      </div>

      {/* Active Innings Card */}
      <section className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="px-4 py-2.5 bg-[#009270] text-white flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
          <span>{activeInnings.team}</span>
          <span className="font-mono tabular-nums">
            {activeInnings.total}-{activeInnings.wickets} ({activeInnings.overs} Ov)
          </span>
        </div>

        {/* Batting Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-[11px] text-gray-500">
              <tr>
                <th className="py-2 px-3">Batter</th>
                <th className="py-2 px-2">Dismissal</th>
                <th className="py-2 px-2 text-right">R</th>
                <th className="py-2 px-2 text-right">B</th>
                <th className="py-2 px-2 text-right">4s</th>
                <th className="py-2 px-2 text-right">6s</th>
                <th className="py-2 px-3 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {activeInnings.batting.map((b) => (
                <tr key={b.name} className="hover:bg-gray-50">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => onPlayerClick && onPlayerClick(b.name, e, 'Batter')}
                      className="font-medium text-[#1D4ED8] hover:underline cursor-pointer text-left"
                    >
                      {b.name}
                      {formatBatterSuffix(b)}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-gray-500 whitespace-nowrap">
                    {b.dismissal}
                  </td>
                  <td className="py-2.5 px-2 text-right font-bold text-gray-900 tabular-nums">
                    {b.runs}
                  </td>
                  <td className="py-2.5 px-2 text-right text-gray-600 tabular-nums">{b.balls}</td>
                  <td className="py-2.5 px-2 text-right text-gray-600 tabular-nums">{b.fours}</td>
                  <td className="py-2.5 px-2 text-right text-gray-600 tabular-nums">{b.sixes}</td>
                  <td className="py-2.5 px-3 text-right text-gray-600 tabular-nums">
                    {Number(b.sr || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Extras & Total */}
        <div className="px-3 py-2.5 bg-gray-50 border-y border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-gray-800">Extras</span>
          <span className="text-gray-800 tabular-nums">
            <strong>{activeInnings.extras?.total ?? 0}</strong>{' '}
            <span className="text-gray-500">{activeInnings.extras?.detail || ''}</span>
          </span>
        </div>

        <div className="px-3 py-2 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs bg-white">
          <span className="font-bold text-gray-900">Total</span>
          <span className="font-bold text-gray-900 tabular-nums">
            {activeInnings.total}-{activeInnings.wickets} ({activeInnings.overs} Overs)
          </span>
        </div>

        {Array.isArray(activeInnings.fallOfWickets) && activeInnings.fallOfWickets.length > 0 && (
          <div className="px-3 py-2 border-b border-gray-200 text-[11px] text-gray-600 bg-gray-50/50">
            <strong className="text-gray-800">Fall of Wickets: </strong>
            {activeInnings.fallOfWickets
              .map((f) => `${f.score}-${f.wicket} (${f.batter}, ${f.over})`)
              .join(', ')}
          </div>
        )}

        {/* Bowling Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-[11px] text-gray-500">
              <tr>
                <th className="py-2 px-3">Bowler</th>
                <th className="py-2 px-2 text-right">O</th>
                <th className="py-2 px-2 text-right">M</th>
                <th className="py-2 px-2 text-right">R</th>
                <th className="py-2 px-2 text-right">W</th>
                <th className="py-2 px-3 text-right">ECON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {activeInnings.bowling.map((bw) => (
                <tr key={bw.name} className="hover:bg-gray-50">
                  <td className="py-2 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => onPlayerClick && onPlayerClick(bw.name, e, 'Bowler')}
                      className="font-medium text-[#1D4ED8] hover:underline cursor-pointer text-left"
                    >
                      {bw.name}
                    </button>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">{bw.overs}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{bw.maidens}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{bw.runs}</td>
                  <td className="py-2 px-2 text-right font-bold text-[#009270] tabular-nums">
                    {bw.wickets}
                  </td>
                  <td className="py-2 px-3 text-right text-gray-600 tabular-nums">
                    {Number(bw.econ || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
