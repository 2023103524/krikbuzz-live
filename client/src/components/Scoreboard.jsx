import { getOutcomeBadgeClass } from '../config.js';

function calculateRunRate(score) {
  if (!score) {
    return '0.00';
  }
  const totalOvers = (score.overs || 0) + (score.balls || 0) / 6;
  if (totalOvers <= 0) {
    return '0.00';
  }
  return ((score.runs || 0) / totalOvers).toFixed(2);
}

export function Scoreboard({ match, lastSeq }) {
  if (!match) {
    return (
      <section className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm px-4 py-4 animate-pulse">
        <div className="h-4 w-44 bg-gray-200 rounded mb-3" />
        <div className="h-8 w-36 bg-gray-200 rounded mb-2" />
        <div className="h-6 w-48 bg-gray-100 rounded" />
      </section>
    );
  }

  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const crr = calculateRunRate(match.score);
  const lastSix = Array.isArray(match.lastSixBalls) ? match.lastSixBalls : [];

  return (
    <section className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm px-4 py-3.5">
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-xs font-medium text-gray-500 truncate">{match.title}</p>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-krik-green border border-emerald-200">
            Innings {match.innings || 1}
          </span>
          {match.status === 'completed' && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
              Completed
            </span>
          )}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-sm font-bold uppercase tracking-wide text-gray-700">
            {match.battingTeam}
          </span>
          <span className="text-3xl font-extrabold tracking-tight text-gray-900 tabular-nums">
            {runs}/{wickets}
          </span>
          <span className="text-sm font-medium text-gray-500 tabular-nums">
            ({overs}.{balls})
          </span>
        </div>

        <div className="text-right shrink-0">
          <span className="block text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
            CRR
          </span>
          <span className="text-sm font-bold text-gray-800 tabular-nums">{crr}</span>
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mr-1 shrink-0">
            Last 6
          </span>
          {lastSix.length === 0 ? (
            <span className="text-xs text-gray-400">—</span>
          ) : (
            lastSix.map((outcome, idx) => (
              <span
                key={`${idx}-${outcome}`}
                className={`inline-flex h-6 min-w-6 px-1 items-center justify-center rounded-full text-[11px] font-bold shrink-0 ${getOutcomeBadgeClass(
                  outcome
                )}`}
              >
                {outcome}
              </span>
            ))
          )}
        </div>

        <span className="text-[11px] font-mono text-gray-400 shrink-0 tabular-nums">
          seq #{lastSeq}
        </span>
      </div>
    </section>
  );
}
