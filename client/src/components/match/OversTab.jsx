import { useEffect, useState } from 'react';
import { API_URL, getSquareBallTileClass } from '../../config.js';

function getOrdinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

export function OversTab({ match, lastSeq }) {
  const [selectedInnings, setSelectedInnings] = useState(match.innings || 1);
  const [overs, setOvers] = useState([]);
  const [loading, setLoading] = useState(true);

  const inningsChoices = [];
  const totalInn = Math.max(match.innings || 1, (match.inningsScores || []).length, 1);
  for (let i = 1; i <= totalInn; i += 1) {
    const team = i % 2 === 1 ? match.teams?.home || 'HOME' : match.teams?.away || 'AWAY';
    inningsChoices.push({ innings: i, label: `${team} (${getOrdinal(i)} Inn)` });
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
      `${API_URL}/api/matches/${encodeURIComponent(match.matchId)}/overs?innings=${selectedInnings}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.overs) {
          setOvers(data.overs);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [match.matchId, selectedInnings, match.matchId === 'demo' ? lastSeq : 0]);

  return (
    <div className="p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {inningsChoices.map((choice) => {
          const active = choice.innings === selectedInnings;
          return (
            <button
              key={`ov-inn-${choice.innings}`}
              type="button"
              onClick={() => setSelectedInnings(choice.innings)}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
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

      {loading && overs.length === 0 ? (
        <div className="p-6 text-xs text-gray-400 text-center">Loading overs...</div>
      ) : overs.length === 0 ? (
        <div className="p-6 text-xs text-gray-500 text-center">
          No overs bowled in this innings yet.
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 overflow-hidden bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#e6f2ef] text-gray-700 border-b border-gray-200 text-[11px]">
              <tr>
                <th className="py-2 px-3 w-20">Overs</th>
                <th className="py-2 px-3">Balls</th>
                <th className="py-2 px-3 text-right w-16">Runs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {overs.map((ov) => (
                <tr key={`ov-row-${ov.innings}-${ov.over}`} className="hover:bg-gray-50/70">
                  <td className="py-3 px-3 align-top">
                    <p className="font-extrabold text-gray-900 whitespace-nowrap">
                      Ov {ov.over}
                    </p>
                    <p className="text-[11px] text-gray-400 tabular-nums mt-0.5">
                      {ov.cumulativeScore}
                    </p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="text-xs text-gray-600 mb-2">
                      {ov.bowler} to {(ov.batters || []).join(' & ')}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(ov.balls || []).map((b) => (
                        <span
                          key={b.seq}
                          className={`inline-flex h-6 min-w-6 px-1.5 items-center justify-center rounded text-[11px] font-bold ${getSquareBallTileClass(
                            b.outcome
                          )}`}
                        >
                          {b.outcome === '0' ? '•' : b.outcome}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right align-middle font-extrabold text-sm text-gray-900 tabular-nums">
                    {ov.runsInOver}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
