import { useEffect, useState } from 'react';
import { API_URL, getOutcomeBadgeClass, getTeamBadgeColor } from '../../config.js';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function PlayerMatchPerformanceModal({
  playerName,
  matchId,
  onClose,
  onOpenFullProfile,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('batting');

  useEffect(() => {
    if (!playerName || !matchId) return;
    let cancelled = false;
    setLoading(true);
    fetch(
      `${API_URL}/api/players/${encodeURIComponent(playerName)}/match/${encodeURIComponent(
        matchId
      )}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!cancelled && payload) {
          setData(payload);
          if (!payload.batting && payload.bowling) setMode('bowling');
          else setMode('batting');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [playerName, matchId]);

  useEffect(() => {
    if (!playerName) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playerName, onClose]);

  if (!playerName || !matchId) return null;

  const player = data?.player;
  const batting = data?.batting;
  const bowling = data?.bowling;
  const breakdown = data?.battingBreakdown || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3 bg-gray-50">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#009270] text-white text-xs font-black shrink-0">
              {getInitials(player?.name || playerName)}
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-gray-900 truncate">
                {player?.name || playerName}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-gray-500">
                {player?.teamCode && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${getTeamBadgeColor(
                      player.teamCode
                    )}`}
                  >
                    {player.teamCode}
                  </span>
                )}
                <span className="truncate">{data?.match?.title || 'Match Performance'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close performance modal"
            className="rounded-md px-2 py-1 text-sm text-gray-500 hover:bg-gray-200"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-gray-400">
            Loading match performance...
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {/* Batting | Bowling toggle */}
            <div className="flex items-center gap-4 border-b border-gray-200">
              <button
                type="button"
                onClick={() => setMode('batting')}
                className={`pb-2 text-xs font-bold border-b-2 transition ${
                  mode === 'batting'
                    ? 'border-[#009270] text-[#009270]'
                    : 'border-transparent text-gray-500'
                }`}
              >
                Batting
              </button>
              <button
                type="button"
                onClick={() => setMode('bowling')}
                className={`pb-2 text-xs font-bold border-b-2 transition ${
                  mode === 'bowling'
                    ? 'border-[#009270] text-[#009270]'
                    : 'border-transparent text-gray-500'
                }`}
              >
                Bowling
              </button>
            </div>

            {mode === 'batting' && (
              <div className="space-y-3">
                {batting ? (
                  <>
                    <div className="rounded-lg border border-gray-200 p-3 grid grid-cols-4 sm:grid-cols-7 gap-2 text-center bg-gray-50/70">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">Runs</p>
                        <p className="text-sm font-extrabold text-gray-900 tabular-nums">
                          {batting.runs} ({batting.balls})
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">SR</p>
                        <p className="text-sm font-bold text-gray-800 tabular-nums">
                          {Number(batting.sr || 0).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">6s</p>
                        <p className="text-sm font-bold text-gray-800 tabular-nums">
                          {batting.sixes ?? breakdown.sixes ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">4s</p>
                        <p className="text-sm font-bold text-gray-800 tabular-nums">
                          {batting.fours ?? breakdown.fours ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">2s</p>
                        <p className="text-sm font-bold text-gray-800 tabular-nums">
                          {breakdown.twos ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">1s</p>
                        <p className="text-sm font-bold text-gray-800 tabular-nums">
                          {breakdown.ones ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold">Dots</p>
                        <p className="text-sm font-bold text-gray-800 tabular-nums">
                          {breakdown.dots ?? 0}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600">
                      <strong>Status:</strong> {batting.dismissal}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    Did not bat in this match yet.
                  </p>
                )}
              </div>
            )}

            {mode === 'bowling' && (
              <div>
                {bowling ? (
                  <div className="rounded-lg border border-gray-200 p-3 grid grid-cols-5 gap-2 text-center bg-gray-50/70">
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold">Overs</p>
                      <p className="text-sm font-extrabold text-gray-900 tabular-nums">
                        {bowling.overs}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold">Maidens</p>
                      <p className="text-sm font-bold text-gray-800 tabular-nums">
                        {bowling.maidens}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold">Runs</p>
                      <p className="text-sm font-bold text-gray-800 tabular-nums">
                        {bowling.runs}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold">Wickets</p>
                      <p className="text-sm font-extrabold text-[#009270] tabular-nums">
                        {bowling.wickets}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold">Econ</p>
                      <p className="text-sm font-bold text-gray-800 tabular-nums">
                        {Number(bowling.econ || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    Did not bowl in this match yet.
                  </p>
                )}
              </div>
            )}

            {/* Ball-by-Ball Highlights */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-2">
                Ball-by-Ball Log ({data?.balls?.length || 0})
              </h3>
              {!data?.balls || data.balls.length === 0 ? (
                <p className="text-xs text-gray-400">No deliveries recorded yet.</p>
              ) : (
                <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 rounded-lg border border-gray-200">
                  {data.balls.slice(0, 15).map((b) => (
                    <div key={b.seq} className="p-2.5 flex items-start gap-2.5 text-xs">
                      <span className="font-mono font-bold text-gray-500 tabular-nums pt-0.5">
                        {b.over}.{b.ballInOver}
                      </span>
                      <span
                        className={`inline-flex h-6 min-w-6 px-1 items-center justify-center rounded-full text-[10px] font-bold shrink-0 ${getOutcomeBadgeClass(
                          b.outcome
                        )}`}
                      >
                        {b.outcome}
                      </span>
                      <p className="text-gray-700 leading-snug">{b.commentary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullProfile(player?.playerId || playerName);
                }}
                className="rounded-lg bg-[#009270] hover:bg-[#007358] px-4 py-2 text-xs font-bold text-white transition"
              >
                View Full Career Profile →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
