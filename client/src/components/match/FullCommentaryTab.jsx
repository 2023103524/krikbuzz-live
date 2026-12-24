import { useEffect, useState } from 'react';
import { API_URL } from '../../config.js';
import { BallFeed } from '../BallFeed.jsx';

export function FullCommentaryTab({ match, liveBalls, isLoadingBalls, lastUpdated, lastSeq }) {
  const [subMode, setSubMode] = useState('preview');
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);

  const isDemo = match.matchId === 'demo';
  const homeCode = match.teams?.home || 'HOME';
  const awayCode = match.teams?.away || 'AWAY';
  const totalInn = Math.max(match.innings || 1, (match.inningsScores || []).length, 2);

  const inningsPills = [];
  for (let i = 1; i <= totalInn; i += 1) {
    const code = i % 2 === 1 ? homeCode : awayCode;
    inningsPills.push({ id: `inn-${i}`, innings: i, label: `${code} Innings${totalInn > 2 ? ` (${i})` : ''}` });
  }

  const selectedInnings = subMode.startsWith('inn-') ? Number(subMode.slice(4)) : 1;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(
      `${API_URL}/api/matches/${encodeURIComponent(
        match.matchId
      )}/commentary?innings=${selectedInnings}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setPayload(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [match.matchId, selectedInnings, isDemo ? lastSeq : 0]);

  function renderPlayerChip(p, idx, arr) {
    const suffix =
      p.isCaptain && p.isKeeper
        ? '(w/c)'
        : p.isCaptain
        ? '(c)'
        : p.isKeeper
        ? '(w)'
        : '';
    return (
      <span key={`${p.name}-${idx}`}>
        {p.name}
        {suffix}
        {p.isImpactPlayer && (
          <span className="ml-1 inline-block rounded bg-amber-100 border border-amber-300 px-1 py-0.2 text-[9px] font-extrabold uppercase text-amber-800">
            IMPACT PLAYER
          </span>
        )}
        {p.isSubbedOut && (
          <span className="ml-1 text-[10px] font-semibold text-gray-400">(Subbed out)</span>
        )}
        {idx < arr.length - 1 ? ', ' : ''}
      </span>
    );
  }

  const activeBalls =
    isDemo && selectedInnings === (match.innings || 1)
      ? liveBalls
      : payload?.balls || [];

  return (
    <div className="p-3 sm:p-4 space-y-4">
      {/* Sub-pills: Preview | Home Innings | Away Innings */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubMode('preview')}
          className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
            subMode === 'preview'
              ? 'bg-[#009270] text-white'
              : 'bg-[#e1ece8] text-gray-800 hover:bg-[#d3e4de]'
          }`}
        >
          Preview
        </button>
        {inningsPills.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setSubMode(pill.id)}
            className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
              subMode === pill.id
                ? 'bg-[#009270] text-white'
                : 'bg-[#e1ece8] text-gray-800 hover:bg-[#d3e4de]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {subMode === 'preview' ? (
        loading && !payload ? (
          <div className="p-6 text-xs text-gray-400 text-center">Loading match preview...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            {/* Left Compact MATCH INFO Card */}
            <aside className="md:col-span-4 rounded-lg border border-gray-200 overflow-hidden bg-white">
              <div className="px-3.5 py-2.5 bg-[#e6f2ef] border-b border-gray-200 text-xs font-extrabold uppercase tracking-wider text-gray-700">
                MATCH INFO
              </div>
              <dl className="divide-y divide-gray-100 text-xs">
                <div className="px-3.5 py-2.5 grid grid-cols-3 gap-2">
                  <dt className="font-bold text-gray-500">Match</dt>
                  <dd className="col-span-2 text-gray-800 font-medium">
                    {payload?.matchInfo?.title || match.title}
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 grid grid-cols-3 gap-2">
                  <dt className="font-bold text-gray-500">Toss</dt>
                  <dd className="col-span-2 text-gray-800">
                    {payload?.matchInfo?.toss || 'TBD'}
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 grid grid-cols-3 gap-2">
                  <dt className="font-bold text-gray-500">Date</dt>
                  <dd className="col-span-2 text-gray-800">
                    {match.startTime
                      ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
                          new Date(match.startTime)
                        )
                      : payload?.matchInfo?.date}
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 grid grid-cols-3 gap-2">
                  <dt className="font-bold text-gray-500">Time</dt>
                  <dd className="col-span-2 text-gray-800">
                    {match.startTime
                      ? `${new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(
                          new Date(match.startTime)
                        )} Local`
                      : payload?.matchInfo?.time}
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 grid grid-cols-3 gap-2">
                  <dt className="font-bold text-gray-500">Venue</dt>
                  <dd className="col-span-2 text-gray-800">{payload?.matchInfo?.venue}</dd>
                </div>
              </dl>
            </aside>

            {/* Right Narrative + Teams + Captain Quotes */}
            <div className="md:col-span-8 space-y-4 text-xs sm:text-sm text-gray-800 leading-relaxed">
              <div className="space-y-2.5">
                {String(payload?.preview || '')
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
              </div>

              <div className="space-y-2 pt-1">
                <h3 className="font-extrabold text-gray-900">Teams:</h3>
                <p>
                  <strong>{homeCode} (Playing XI): </strong>
                  {Array.isArray(payload?.playingXI?.home) && payload.playingXI.home.length > 0
                    ? payload.playingXI.home.map(renderPlayerChip)
                    : 'To be announced'}
                </p>
                <p>
                  <strong>{awayCode} (Playing XI): </strong>
                  {Array.isArray(payload?.playingXI?.away) && payload.playingXI.away.length > 0
                    ? payload.playingXI.away.map(renderPlayerChip)
                    : 'To be announced'}
                </p>
              </div>

              {(payload?.impactPlayers?.home?.applied || payload?.impactPlayers?.away?.applied) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-xs">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
                    Impact Player Substitutions (12th Man)
                  </p>
                  {payload.impactPlayers?.home?.applied && (
                    <p className="text-gray-800">
                      <strong>{homeCode}:</strong>{' '}
                      <span className="font-bold text-emerald-700">
                        IN: {payload.impactPlayers.home.in?.name}
                      </span>{' '}
                      <span className="inline-block rounded bg-amber-100 border border-amber-300 px-1 py-0.2 text-[9px] font-extrabold uppercase text-amber-800">
                        IMPACT PLAYER
                      </span>{' '}
                      · <span className="text-gray-600">OUT: {payload.impactPlayers.home.out?.name} (Subbed out)</span>
                    </p>
                  )}
                  {payload.impactPlayers?.away?.applied && (
                    <p className="text-gray-800">
                      <strong>{awayCode}:</strong>{' '}
                      <span className="font-bold text-emerald-700">
                        IN: {payload.impactPlayers.away.in?.name}
                      </span>{' '}
                      <span className="inline-block rounded bg-amber-100 border border-amber-300 px-1 py-0.2 text-[9px] font-extrabold uppercase text-amber-800">
                        IMPACT PLAYER
                      </span>{' '}
                      · <span className="text-gray-600">OUT: {payload.impactPlayers.away.out?.name} (Subbed out)</span>
                    </p>
                  )}
                </div>
              )}

              {Array.isArray(payload?.captainQuotes) && payload.captainQuotes.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-gray-200">
                  {payload.captainQuotes.map((cq) => (
                    <p key={cq.captain}>
                      <strong className="text-gray-900">
                        {cq.captain} ({cq.team}):{' '}
                      </strong>
                      {cq.quote}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        <BallFeed
          balls={activeBalls}
          isLoading={isDemo ? isLoadingBalls : loading}
          lastUpdated={lastUpdated}
        />
      )}
    </div>
  );
}
