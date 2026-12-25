import { useEffect, useState } from 'react';
import { BallFeedItem } from './BallFeedItem.jsx';

export function BallFeed({ balls, isLoading, lastUpdated }) {
  const [highlightedSeq, setHighlightedSeq] = useState(null);

  useEffect(() => {
    if (!lastUpdated || balls.length === 0) {
      return;
    }
    const newest = balls.find((item) => !item.isDivider);
    if (!newest) {
      return;
    }

    setHighlightedSeq(newest.seq);
    const timer = setTimeout(() => {
      setHighlightedSeq((current) => (current === newest.seq ? null : current));
    }, 1500);

    return () => clearTimeout(timer);
  }, [balls, lastUpdated]);

  if (isLoading && balls.length === 0) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="rounded-lg border border-gray-200 bg-white px-3.5 py-3 animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-gray-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 bg-gray-200 rounded" />
                <div className="h-3.5 w-full bg-gray-100 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white px-4 py-8 text-center">
        <p className="text-sm font-medium text-gray-600">No deliveries recorded yet.</p>
        <p className="text-xs text-gray-400 mt-1">
          Live ball-by-ball commentary will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {balls.map((ball, idx) => {
        const prev = idx > 0 ? balls[idx - 1] : null;
        const showOverDivider =
          !ball.isDivider &&
          prev &&
          !prev.isDivider &&
          prev.over !== ball.over;
        return (
          <BallFeedItem
            key={ball.isDivider ? `divider-${ball.seq}` : ball.seq}
            ball={ball}
            isHighlighted={!ball.isDivider && ball.seq === highlightedSeq}
            showOverDivider={Boolean(showOverDivider)}
          />
        );
      })}
    </div>
  );
}
