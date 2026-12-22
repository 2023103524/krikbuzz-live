import { getOutcomeBadgeClass } from '../config.js';

export function BallFeedItem({ ball, isHighlighted }) {
  if (ball.isDivider) {
    return (
      <div className="my-2 flex items-center gap-3 px-1">
        <div className="h-px flex-1 bg-emerald-200" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-krik-green bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
          {ball.message}
        </span>
        <div className="h-px flex-1 bg-emerald-200" />
      </div>
    );
  }

  return (
    <article
      className={`rounded-lg border px-3.5 py-3 transition-colors duration-500 ${
        isHighlighted
          ? 'bg-emerald-50/80 border-krik-green shadow-sm'
          : 'bg-white border-gray-200'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
          <span className="text-xs font-bold text-gray-600 font-mono tabular-nums">
            {ball.over}.{ball.ballInOver}
          </span>
          <span
            className={`inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-full text-xs font-bold ${getOutcomeBadgeClass(
              ball.outcome
            )}`}
          >
            {ball.outcome}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-xs font-semibold text-gray-800 truncate">
              {ball.bowler} to {ball.batter}
            </p>
            <span className="text-[11px] font-mono text-gray-400 shrink-0 tabular-nums">
              #{ball.seq}
            </span>
          </div>
          <p className="text-sm text-gray-700 leading-snug">{ball.commentary}</p>
        </div>
      </div>
    </article>
  );
}
