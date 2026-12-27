import { getOutcomeBadgeClass } from '../config.js';

export function BallFeedItem({ ball, isHighlighted, showOverDivider = false }) {
  if (ball.isDivider) {
    return (
      <div className="my-2 flex items-center gap-3 px-1">
        <div className="h-px flex-1 bg-emerald-200" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#009270] bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
          {ball.message}
        </span>
        <div className="h-px flex-1 bg-emerald-200" />
      </div>
    );
  }

  const isExtra = ball.outcome === 'WD' || ball.outcome === 'NB';

  return (
    <div className="space-y-2">
      {showOverDivider && (
        <div className="flex items-center gap-2 px-1 pt-1">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            End of Over {ball.over + 1}
          </span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>
      )}

      <article
        data-seq={ball.seq}
        className={`rounded-lg border px-3.5 py-3 transition-colors duration-500 ${
          isHighlighted
            ? 'bg-emerald-50/80 border-[#009270] shadow-sm'
            : 'bg-white border-gray-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5 min-w-[2.5rem]">
            <span className="text-xs font-bold text-gray-700 font-mono tabular-nums whitespace-nowrap">
              {ball.over}.{ball.ballInOver}
              {isExtra && (
                <span className="ml-0.5 text-[10px] font-extrabold text-amber-700">
                  ({ball.outcome})
                </span>
              )}
            </span>
            <span
              className={`inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-full text-xs font-bold ${getOutcomeBadgeClass(
                ball.outcome
              )}`}
            >
              {ball.outcome}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold text-gray-800 truncate">
              {ball.bowler} to {ball.batter}
            </p>
            {ball.aiNote && (
              <p className="text-[11px] font-semibold text-[#007358] bg-emerald-50/70 border border-emerald-100 rounded px-2 py-0.5">
                AI Note: {ball.aiNote}
              </p>
            )}
            <p className="text-xs sm:text-sm text-gray-700 leading-snug">{ball.commentary}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
