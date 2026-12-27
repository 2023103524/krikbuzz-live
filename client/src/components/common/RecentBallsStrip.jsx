import { Fragment } from 'react';
import { getOutcomeBadgeClass } from '../../config.js';

export function formatOverBallLabel(ball) {
  if (!ball || typeof ball !== 'object') return '';
  const suffix = ball.outcome === 'WD' ? 'w' : ball.outcome === 'NB' ? 'nb' : '';
  if (ball.overBall != null && ball.overBall !== '') return `${ball.overBall}${suffix}`;
  if (ball.over != null && ball.ballInOver != null) {
    return `${ball.over}.${ball.ballInOver}${suffix}`;
  }
  if (ball.over != null) return `${ball.over}${suffix}`;
  return '';
}

function buildFallbackBalls(lastSixBalls = [], score = null) {
  if (!Array.isArray(lastSixBalls) || lastSixBalls.length === 0) return [];

  let ov = Number(score?.overs ?? 0);
  let ballInOver = Number(score?.balls ?? 0);
  if (ov === 0 && ballInOver === 0) {
    ballInOver = lastSixBalls.length;
  }

  const derived = [];
  for (let i = lastSixBalls.length - 1; i >= 0; i -= 1) {
    const outcome = lastSixBalls[i];
    if (ballInOver <= 0) {
      ov = Math.max(0, ov - 1);
      ballInOver = 6;
    }
    derived.unshift({
      seq: `fallback-${i}`,
      over: ov,
      ballInOver,
      outcome,
    });
    if (outcome !== 'WD' && outcome !== 'NB') {
      ballInOver -= 1;
    }
  }
  return derived;
}

export function RecentBallsStrip({
  balls = [],
  match = null,
  maxBalls = 8,
  label = 'Recent',
}) {
  const nonDividers = (Array.isArray(balls) ? balls : []).filter((b) => b && !b.isDivider);
  const currentInningsBalls =
    match?.innings != null
      ? nonDividers.filter((b) => b.innings == null || b.innings === match.innings)
      : nonDividers;
  const sourceBalls = currentInningsBalls.length > 0 ? currentInningsBalls : nonDividers;

  const recentDetailedBalls = sourceBalls.slice(0, maxBalls).reverse();
  const displayBalls =
    recentDetailedBalls.length > 0
      ? recentDetailedBalls
      : buildFallbackBalls(match?.lastSixBalls, match?.score);

  if (displayBalls.length === 0) {
    return null;
  }

  return (
    <div
      className="w-full min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-1"
      aria-label="Recent deliveries"
    >
      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 shrink-0 mr-1">
        {label}
      </span>

      {displayBalls.map((b, idx) => {
        const prev = idx > 0 ? displayBalls[idx - 1] : null;
        const newOverStarted =
          prev != null && prev.over != null && b.over != null && prev.over !== b.over;
        const overLabel = formatOverBallLabel(b);

        return (
          <Fragment key={b.seq ?? `${idx}-${b.outcome}`}>
            {newOverStarted && (
              <span
                aria-hidden="true"
                className="self-stretch w-[2px] bg-emerald-500/75 rounded-full mx-0.5 shrink-0"
              />
            )}
            <div
              title={overLabel ? `Over ${overLabel}` : undefined}
              data-seq={typeof b.seq === 'number' ? b.seq : undefined}
              className="flex flex-col items-center shrink-0"
            >
              <span
                className={`inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${getOutcomeBadgeClass(
                  b.outcome
                )}`}
              >
                {b.outcome}
              </span>
              {overLabel && (
                <span className="text-[11px] leading-none text-slate-500 mt-1 tabular-nums whitespace-nowrap">
                  {overLabel}
                </span>
              )}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
