import { getFormatBadgeClass, getOutcomeBadgeClass } from '../config.js';

const DEMO_FORMATS = ['T20', 'ODI', 'TEST'];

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

function buildChaseEquation(match) {
  if (!match.target || match.status === 'completed') {
    return '';
  }
  const runsNeeded = Math.max(0, match.target - (match.score?.runs ?? 0));
  if (match.format === 'TEST' || !match.oversLimit) {
    return `Target ${match.target} · Need ${runsNeeded} more run${runsNeeded === 1 ? '' : 's'}`;
  }
  const ballsBowled = (match.score?.overs ?? 0) * 6 + (match.score?.balls ?? 0);
  const ballsRemaining = Math.max(0, match.oversLimit * 6 - ballsBowled);
  const rrr = ballsRemaining > 0 ? ((runsNeeded / ballsRemaining) * 6).toFixed(2) : '0.00';
  return `Need ${runsNeeded} run${runsNeeded === 1 ? '' : 's'} in ${ballsRemaining} ball${
    ballsRemaining === 1 ? '' : 's'
  } · RRR ${rrr}`;
}

export function Scoreboard({ match, lastSeq, onSwitchFormat, switchingFormat }) {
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
  const priorInnings = Array.isArray(match.inningsScores)
    ? match.inningsScores.filter((inn) => inn.innings !== match.innings || match.status === 'completed')
    : [];
  const chaseEquation = buildChaseEquation(match);

  return (
    <section className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm px-4 py-3">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getFormatBadgeClass(
              match.format || 'T20'
            )}`}
          >
            {match.format || 'T20'}
          </span>
          <p className="text-xs font-medium text-gray-500 truncate">{match.title}</p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {match.format === 'TEST' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
              Day {match.currentDay || 1}
              {match.currentSession ? ` · ${match.currentSession}` : ''}
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-krik-green border border-emerald-200">
            Inn {match.innings || 1}
          </span>
        </div>
      </div>

      {priorInnings.length > 0 && (
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500">
          {priorInnings.map((inn) => (
            <span key={`prior-${inn.innings}`} className="tabular-nums">
              <strong className="text-gray-700">{inn.team}</strong> {inn.runs}/{inn.wickets} (
              {inn.overs}.{inn.balls})
            </span>
          ))}
        </div>
      )}

      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-sm font-bold uppercase tracking-wide text-gray-700">
            {match.battingTeam}
          </span>
          <span className="text-3xl font-extrabold tracking-tight text-gray-900 tabular-nums">
            {runs}/{wickets}
          </span>
          <span className="text-xs sm:text-sm font-medium text-gray-500 tabular-nums">
            ({overs}.{balls}
            {match.oversLimit ? ` / ${match.oversLimit}` : ''} ov)
          </span>
        </div>

        <div className="text-right shrink-0">
          <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
            CRR
          </span>
          <span className="text-sm font-bold text-gray-800 tabular-nums">{crr}</span>
        </div>
      </div>

      {chaseEquation && (
        <p className="mt-1.5 text-xs font-semibold text-krik-dark bg-emerald-50/70 border border-emerald-200 rounded-md px-2.5 py-1">
          {chaseEquation}
        </p>
      )}

      {match.status === 'completed' && match.resultSummary && (
        <p className="mt-1.5 text-xs font-bold text-white bg-krik-green rounded-md px-2.5 py-1">
          {match.resultSummary}
        </p>
      )}

      <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mr-0.5 shrink-0">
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

        <div className="flex items-center gap-1.5 shrink-0">
          {match.matchId === 'demo' && onSwitchFormat && (
            <div className="inline-flex rounded-full bg-gray-100 p-0.5 border border-gray-200">
              {DEMO_FORMATS.map((fmt) => {
                const active = (match.format || 'T20') === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    disabled={switchingFormat || active}
                    onClick={() => onSwitchFormat(fmt)}
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition ${
                      active
                        ? 'bg-krik-green text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
