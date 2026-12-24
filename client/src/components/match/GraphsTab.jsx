import { useEffect, useState } from 'react';
import { API_URL, getSquareBallTileClass, getTeamBadgeColor } from '../../config.js';
import { PlayerAvatar } from '../player/PlayerAvatar.jsx';

const GRAPH_SUBVIEWS = [
  { id: 'ball_map', label: 'Ball Map' },
  { id: 'win_prob', label: 'Win Probability' },
  { id: 'partnerships', label: 'Partnerships' },
  { id: 'overs', label: 'Overs' },
  { id: 'run_rate', label: 'Run Rate' },
  { id: 'worm', label: 'Worm' },
];

function getOrdinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function GraphsTab({ match, lastSeq, onPlayerClick }) {
  const [subView, setSubView] = useState('ball_map');
  const [selectedInnings, setSelectedInnings] = useState(match.innings || 1);
  const [teamFilter, setTeamFilter] = useState('Both');
  const [probStyle, setProbStyle] = useState('area');
  const [showProbTable, setShowProbTable] = useState(false);
  const [selectedBowler, setSelectedBowler] = useState('All');
  const [selectedBatter, setSelectedBatter] = useState('All');
  const [data, setData] = useState({
    summary: { team: '', runs: 0, wickets: 0, overs: '0' },
    ballMap: [],
    bowlers: [],
    batters: [],
    runRate: [],
    worm: [],
    oversBar: [],
    avgRunRate: 0,
    partnerships: [],
    winProbability: [],
  });
  const [loading, setLoading] = useState(true);

  const homeShort = match.teams?.home || 'HOME';
  const awayShort = match.teams?.away || 'AWAY';

  const inningsChoices = [];
  const totalInn = Math.max(match.innings || 1, (match.inningsScores || []).length, 1);
  for (let i = 1; i <= totalInn; i += 1) {
    const team = i % 2 === 1 ? homeShort : awayShort;
    inningsChoices.push({ innings: i, label: `${team} (${getOrdinal(i)} Inn)` });
  }

  useEffect(() => {
    if (selectedInnings > totalInn) {
      setSelectedInnings(1);
    }
  }, [selectedInnings, totalInn]);

  useEffect(() => {
    setSelectedBowler('All');
    setSelectedBatter('All');
  }, [selectedInnings, match.matchId]);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `${API_URL}/api/matches/${encodeURIComponent(
        match.matchId
      )}/graphs?innings=${selectedInnings}&bowler=${encodeURIComponent(
        selectedBowler
      )}&batter=${encodeURIComponent(selectedBatter)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!cancelled && payload) {
          setData({
            summary: payload.summary || { team: '', runs: 0, wickets: 0, overs: '0' },
            ballMap: Array.isArray(payload.ballMap) ? payload.ballMap : [],
            bowlers: Array.isArray(payload.bowlers) ? payload.bowlers : [],
            batters: Array.isArray(payload.batters) ? payload.batters : [],
            runRate: Array.isArray(payload.runRate) ? payload.runRate : [],
            worm: Array.isArray(payload.worm) ? payload.worm : [],
            oversBar: Array.isArray(payload.oversBar) ? payload.oversBar : [],
            avgRunRate: payload.avgRunRate || 0,
            partnerships: Array.isArray(payload.partnerships) ? payload.partnerships : [],
            winProbability: Array.isArray(payload.winProbability) ? payload.winProbability : [],
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    match.matchId,
    selectedInnings,
    selectedBowler,
    selectedBatter,
    match.matchId === 'demo' ? lastSeq : 0,
  ]);

  if (loading && data.oversBar.length === 0) {
    return <div className="p-6 text-xs text-gray-400 text-center">Loading match graphs...</div>;
  }

  const activePartnershipGroup =
    data.partnerships.find((p) => p.innings === selectedInnings) || data.partnerships[0];

  return (
    <div className="p-3 sm:p-4 space-y-4">
      {/* Sub-view Pill Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {GRAPH_SUBVIEWS.map((view) => {
          const active = subView === view.id;
          return (
            <button
              key={view.id}
              type="button"
              onClick={() => setSubView(view.id)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                active
                  ? 'bg-[#009270] text-white'
                  : 'bg-[#e1ece8] text-gray-800 hover:bg-[#d3e4de]'
              }`}
            >
              {view.label}
            </button>
          );
        })}
      </div>

      {/* BALL MAP */}
      {subView === 'ball_map' && (
        <>
          <div className="rounded-lg border border-gray-200 bg-white p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-gray-900">Filters</h3>
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-gray-50 p-1 border border-gray-200">
                {inningsChoices.map((choice) => (
                  <button
                    key={`gr-inn-${choice.innings}`}
                    type="button"
                    onClick={() => setSelectedInnings(choice.innings)}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                      choice.innings === selectedInnings
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500'
                    }`}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  BOWLERS
                </label>
                <select
                  aria-label="Filter by bowler"
                  value={selectedBowler}
                  onChange={(e) => setSelectedBowler(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-[#009270] focus:outline-none"
                >
                  <option value="All">All</option>
                  {data.bowlers.map((bw) => (
                    <option key={bw} value={bw}>
                      {bw}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  BATTERS
                </label>
                <select
                  aria-label="Filter by batter"
                  value={selectedBatter}
                  onChange={(e) => setSelectedBatter(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800 focus:border-[#009270] focus:outline-none"
                >
                  <option value="All">All</option>
                  {data.batters.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 border border-gray-100 px-3 py-2 flex items-center justify-center gap-4 text-xs">
              <span className="text-gray-500 font-semibold">{data.summary.team}</span>
              <strong className="text-sm text-gray-900 tabular-nums">
                {data.summary.runs}-{data.summary.wickets}
              </strong>
              <span className="text-gray-600 tabular-nums">{data.summary.overs} overs</span>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-3.5 overflow-x-auto">
            {data.ballMap.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-6">
                No deliveries match the selected bowler/batter filter.
              </p>
            ) : (
              <div className="space-y-2 min-w-[340px]">
                {data.ballMap.map((row) => {
                  const emptySlots = Math.max(0, 10 - row.balls.length);
                  return (
                    <div key={`bm-ov-${row.over}`} className="flex items-center gap-2.5">
                      <span className="w-5 text-xs font-bold text-gray-600 underline text-right shrink-0 tabular-nums">
                        {row.over}
                      </span>
                      <div className="flex items-center gap-1.5 flex-1">
                        {row.balls.map((b, idx) => (
                          <span
                            key={`${row.over}-${idx}-${b.ballInOver}`}
                            title={`Ov ${row.over}.${b.ballInOver}: ${b.bowler} to ${b.batter} (${b.outcome})`}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded text-[11px] font-bold shrink-0 cursor-default ${getSquareBallTileClass(
                              b.outcome
                            )}`}
                          >
                            {b.outcome === '0' ? '•' : b.outcome}
                          </span>
                        ))}
                        {Array.from({ length: emptySlots }).map((_, idx) => (
                          <span
                            key={`empty-${row.over}-${idx}`}
                            className="inline-flex h-7 w-7 rounded bg-gray-100/70 shrink-0"
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* WIN PROBABILITY */}
      {subView === 'win_prob' && (
        <div className="space-y-3">
          <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TeamFilterPills
                home={homeShort}
                away={awayShort}
                value={teamFilter}
                onChange={setTeamFilter}
              />
              <div className="inline-flex rounded-lg bg-gray-100 p-0.5 border border-gray-200 text-xs font-bold">
                {['area', 'line'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProbStyle(st)}
                    className={`px-2.5 py-1 rounded-md capitalize transition ${
                      probStyle === st ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <WinProbabilityChart
              points={data.winProbability}
              homeShort={homeShort}
              awayShort={awayShort}
              teamFilter={teamFilter}
              chartStyle={probStyle}
            />
          </div>

          <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setShowProbTable((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-extrabold text-gray-900 hover:bg-gray-50"
            >
              <span>Over-by-over</span>
              <span>{showProbTable ? '▲' : '▼'}</span>
            </button>
            {showProbTable && (
              <div className="border-t border-gray-100 max-h-48 overflow-y-auto divide-y divide-gray-100 text-xs">
                {data.winProbability.map((pt, idx) => (
                  <div
                    key={`${pt.innings}-${pt.over}-${idx}`}
                    className="px-4 py-2 flex items-center justify-between tabular-nums"
                  >
                    <span className="font-semibold text-gray-600">
                      Inn {pt.innings} · Ov {pt.over}
                    </span>
                    <span className="font-bold text-gray-800">
                      {homeShort} {pt.homeWinPct}% · {awayShort} {pt.awayWinPct}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="text-[11px] text-gray-400">
            • This graph shows how both teams&apos; win probabilities changed during the match.
          </p>
        </div>
      )}

      {/* PARTNERSHIPS */}
      {subView === 'partnerships' && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-200 pb-2.5">
            {inningsChoices.map((choice) => (
              <button
                key={`part-inn-${choice.innings}`}
                type="button"
                onClick={() => setSelectedInnings(choice.innings)}
                className={`px-3 py-1 rounded-md text-xs font-bold border transition ${
                  choice.innings === selectedInnings
                    ? 'bg-white border-gray-300 text-gray-900 shadow-sm'
                    : 'bg-gray-50 border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                {choice.label}
              </button>
            ))}
          </div>

          {!activePartnershipGroup || activePartnershipGroup.list.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-6">
              No partnerships recorded yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {activePartnershipGroup.list.map((p, idx) => {
                const sum = Math.max(1, p.batter1Runs + p.batter2Runs);
                const leftPct = Math.round((p.batter1Runs / sum) * 100);
                const rightPct = 100 - leftPct;
                return (
                  <div
                    key={`part-row-${idx}`}
                    className="grid grid-cols-12 items-center gap-2 text-xs"
                  >
                    {/* Left Batter */}
                    <div className="col-span-4 flex items-center gap-2 min-w-0">
                      <PlayerAvatar
                        name={p.batter1}
                        avatarUrl={p.batter1Avatar}
                        size="sm"
                        fallbackClass={getTeamBadgeColor(activePartnershipGroup.team)}
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={(e) => onPlayerClick && onPlayerClick(p.batter1, e)}
                          className="block font-semibold text-[#1D4ED8] hover:underline truncate text-left"
                        >
                          {p.batter1}
                        </button>
                        <span className="text-[11px] text-gray-500 tabular-nums">
                          {p.batter1Runs} ({p.batter1Balls})
                        </span>
                      </div>
                    </div>

                    {/* Center Split Bar */}
                    <div className="col-span-4 text-center space-y-1">
                      <p className="font-extrabold text-gray-900 tabular-nums">
                        {p.totalRuns} ({p.totalBalls})
                      </p>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden flex">
                        <div className="bg-blue-600 h-full" style={{ width: `${leftPct}%` }} />
                        <div className="bg-indigo-300 h-full" style={{ width: `${rightPct}%` }} />
                      </div>
                    </div>

                    {/* Right Batter */}
                    <div className="col-span-4 flex items-center justify-end gap-2 min-w-0 text-right">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={(e) => onPlayerClick && onPlayerClick(p.batter2, e)}
                          className="block font-semibold text-[#1D4ED8] hover:underline truncate ml-auto text-right"
                        >
                          {p.batter2}
                        </button>
                        <span className="text-[11px] text-gray-500 tabular-nums">
                          {p.batter2Runs} ({p.batter2Balls})
                        </span>
                      </div>
                      <PlayerAvatar
                        name={p.batter2}
                        avatarUrl={p.batter2Avatar}
                        size="sm"
                        fallbackClass={getTeamBadgeColor(activePartnershipGroup.team)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* OVERS */}
      {subView === 'overs' && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
          <TeamFilterPills
            home={homeShort}
            away={awayShort}
            value={teamFilter}
            onChange={setTeamFilter}
          />
          <DualOversBarChart
            oversBar={data.oversBar}
            avgRunRate={data.avgRunRate}
            homeShort={homeShort}
            awayShort={awayShort}
            teamFilter={teamFilter}
          />
        </div>
      )}

      {/* RUN RATE */}
      {subView === 'run_rate' && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
          <TeamFilterPills
            home={homeShort}
            away={awayShort}
            value={teamFilter}
            onChange={setTeamFilter}
          />
          <DualLineChart
            series={data.runRate}
            valueKey="runRate"
            yLabel="Run Rate"
            homeShort={homeShort}
            awayShort={awayShort}
            teamFilter={teamFilter}
          />
        </div>
      )}

      {/* WORM */}
      {subView === 'worm' && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
          <TeamFilterPills
            home={homeShort}
            away={awayShort}
            value={teamFilter}
            onChange={setTeamFilter}
          />
          <DualLineChart
            series={data.worm}
            valueKey="cumulativeRuns"
            yLabel="Runs"
            homeShort={homeShort}
            awayShort={awayShort}
            teamFilter={teamFilter}
          />
        </div>
      )}
    </div>
  );
}

function TeamFilterPills({ home, away, value, onChange }) {
  return (
    <div className="inline-flex rounded-lg bg-gray-100 p-0.5 border border-gray-200 text-xs font-bold">
      {['Both', home, away].map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`px-3 py-1 rounded-md transition ${
            value === opt ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function WinProbabilityChart({ points, homeShort, awayShort, teamFilter, chartStyle }) {
  if (!points || points.length === 0) {
    return <p className="text-xs text-gray-400 py-8 text-center">No probability data yet.</p>;
  }

  const w = 520;
  const h = 210;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const coords = points.map((pt, idx) => {
    const x = points.length === 1 ? padL + innerW / 2 : padL + (idx / (points.length - 1)) * innerW;
    const yHome = padT + innerH - (pt.homeWinPct / 100) * innerH;
    const yAway = padT + innerH - (pt.awayWinPct / 100) * innerH;
    return { ...pt, x, yHome, yAway };
  });

  const homePath = coords.map((c) => `${c.x.toFixed(1)},${c.yHome.toFixed(1)}`).join(' ');
  const awayPath = coords.map((c) => `${c.x.toFixed(1)},${c.yAway.toFixed(1)}`).join(' ');
  const baselineY = padT + innerH;
  const homeArea = `${padL},${baselineY} ${homePath} ${coords[coords.length - 1].x.toFixed(1)},${baselineY}`;

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52">
        {[0, 25, 50, 75, 100].map((pct) => {
          const y = padT + innerH - (pct / 100) * innerH;
          return (
            <g key={pct}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#f1f5f9" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                {pct}
              </text>
            </g>
          );
        })}

        {chartStyle === 'area' && (teamFilter === 'Both' || teamFilter === homeShort) && (
          <polygon points={homeArea} fill="rgba(56, 189, 248, 0.35)" />
        )}
        {(teamFilter === 'Both' || teamFilter === homeShort) && (
          <polyline fill="none" stroke="#0284c7" strokeWidth="2" points={homePath} />
        )}
        {(teamFilter === 'Both' || teamFilter === awayShort) && (
          <polyline fill="none" stroke="#1e40af" strokeWidth="2" points={awayPath} />
        )}

        {coords
          .filter((c) => c.isWicket)
          .map((c, idx) => (
            <circle
              key={`wk-${idx}`}
              cx={c.x}
              cy={c.yHome}
              r="3.5"
              fill="#0284c7"
              stroke="#ffffff"
              strokeWidth="1"
            >
              <title>{`Inn ${c.innings} Ov ${c.over}: Wicket (${homeShort} ${c.homeWinPct}%)`}</title>
            </circle>
          ))}

        <text x={padL + innerW * 0.25} y={h - 6} textAnchor="middle" fontSize="10" fill="#64748b">
          1st Inn ({homeShort})
        </text>
        <text x={padL + innerW * 0.75} y={h - 6} textAnchor="middle" fontSize="10" fill="#64748b">
          2nd Inn ({awayShort})
        </text>
      </svg>

      <div className="flex items-center gap-4 text-xs font-semibold text-gray-700">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> {homeShort}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-800" /> {awayShort}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-900" /> Wickets
        </span>
      </div>
    </div>
  );
}

function DualOversBarChart({ oversBar, avgRunRate, homeShort, awayShort, teamFilter }) {
  const maxOver = Math.max(1, ...oversBar.map((o) => o.over));
  const maxRuns = Math.max(12, ...oversBar.map((o) => o.runs));

  const overNumbers = Array.from({ length: maxOver }, (_, i) => i + 1);
  const groupW = 34;
  const chartW = Math.max(460, overNumbers.length * groupW + 50);
  const chartH = 210;
  const padL = 32;
  const padT = 18;
  const padB = 26;
  const innerH = chartH - padT - padB;
  const avgY = padT + innerH - Math.min(1, avgRunRate / maxRuns) * innerH;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <svg width={chartW} height={chartH} className="block">
          {[0, Math.round(maxRuns * 0.5), maxRuns].map((val) => {
            const y = padT + innerH - (val / maxRuns) * innerH;
            return (
              <g key={val}>
                <line x1={padL} y1={y} x2={chartW - 10} y2={y} stroke="#f1f5f9" />
                <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                  {val}
                </text>
              </g>
            );
          })}

          {avgRunRate > 0 && (
            <line
              x1={padL}
              y1={avgY}
              x2={chartW - 10}
              y2={avgY}
              stroke="#0284c7"
              strokeDasharray="4 4"
            />
          )}

          {overNumbers.map((ov, idx) => {
            const homeItem = oversBar.find((o) => o.innings === 1 && o.over === ov);
            const awayItem = oversBar.find((o) => o.innings === 2 && o.over === ov);
            const gx = padL + idx * groupW + 6;
            const showHome = homeItem && (teamFilter === 'Both' || teamFilter === homeShort);
            const showAway = awayItem && (teamFilter === 'Both' || teamFilter === awayShort);

            return (
              <g key={`ov-grp-${ov}`}>
                {showHome && (
                  <>
                    <rect
                      x={gx}
                      y={padT + innerH - (homeItem.runs / maxRuns) * innerH}
                      width="10"
                      height={Math.max(2, (homeItem.runs / maxRuns) * innerH)}
                      rx="2"
                      fill="#1d4ed8"
                    >
                      <title>{`${homeShort} Ov ${ov}: ${homeItem.runs} runs`}</title>
                    </rect>
                    {homeItem.isWicket && (
                      <circle
                        cx={gx + 5}
                        cy={Math.max(8, padT + innerH - (homeItem.runs / maxRuns) * innerH - 6)}
                        r="3"
                        fill="#1d4ed8"
                      />
                    )}
                  </>
                )}

                {showAway && (
                  <>
                    <rect
                      x={showHome ? gx + 12 : gx + 4}
                      y={padT + innerH - (awayItem.runs / maxRuns) * innerH}
                      width="10"
                      height={Math.max(2, (awayItem.runs / maxRuns) * innerH)}
                      rx="2"
                      fill="#0ea5e9"
                    >
                      <title>{`${awayShort} Ov ${ov}: ${awayItem.runs} runs`}</title>
                    </rect>
                    {awayItem.isWicket && (
                      <circle
                        cx={(showHome ? gx + 12 : gx + 4) + 5}
                        cy={Math.max(8, padT + innerH - (awayItem.runs / maxRuns) * innerH - 6)}
                        r="3"
                        fill="#0ea5e9"
                      />
                    )}
                  </>
                )}

                <text x={gx + 10} y={chartH - 6} textAnchor="middle" fontSize="9" fill="#64748b">
                  {ov}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-700">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-700" /> {homeShort}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> {awayShort}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-900" /> Wickets
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-sky-600" /> Avg RR ({avgRunRate})
        </span>
      </div>
    </div>
  );
}

function DualLineChart({ series, valueKey, yLabel, homeShort, awayShort, teamFilter }) {
  const homePts = series.filter((s) => s.innings === 1);
  const awayPts = series.filter((s) => s.innings === 2);

  if (homePts.length === 0 && awayPts.length === 0) {
    return <p className="text-xs text-gray-400 py-8 text-center">No data available yet.</p>;
  }

  const maxOver = Math.max(1, ...series.map((s) => s.over));
  const maxVal = Math.max(10, ...series.map((s) => Number(s[valueKey]) || 0));

  const w = 520;
  const h = 210;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const toCoords = (pts) =>
    pts.map((pt) => {
      const x = padL + (pt.over / maxOver) * innerW;
      const y = padT + innerH - ((Number(pt[valueKey]) || 0) / maxVal) * innerH;
      return { ...pt, x, y };
    });

  const homeCoords = toCoords(homePts);
  const awayCoords = toCoords(awayPts);

  const renderPath = (coords, color) => {
    if (coords.length === 0) return null;
    const ptsAttr = `M ${padL},${padT + innerH} ` + coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    return (
      <>
        <path d={ptsAttr} fill="none" stroke={color} strokeWidth="2" />
        {coords
          .filter((c) => c.isWicket)
          .map((c, idx) => (
            <circle key={idx} cx={c.x} cy={c.y} r="3.5" fill={color} stroke="#fff" strokeWidth="1">
              <title>{`Ov ${c.over}: ${c[valueKey]} (Wicket)`}</title>
            </circle>
          ))}
      </>
    );
  };

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52">
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const val = Math.round(maxVal * frac);
          const y = padT + innerH - frac * innerH;
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#f1f5f9" strokeDasharray="3 3" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                {val}
              </text>
            </g>
          );
        })}

        <text x={padL} y={12} fontSize="9" fill="#64748b">
          {yLabel}
        </text>
        <text x={w - padR} y={h - 6} textAnchor="end" fontSize="9" fill="#64748b">
          Ovs ({maxOver})
        </text>

        {(teamFilter === 'Both' || teamFilter === homeShort) && renderPath(homeCoords, '#1d4ed8')}
        {(teamFilter === 'Both' || teamFilter === awayShort) && renderPath(awayCoords, '#0ea5e9')}
      </svg>

      <div className="flex items-center gap-4 text-xs font-semibold text-gray-700">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-700" /> {homeShort}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> {awayShort}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-900" /> Wickets
        </span>
      </div>
    </div>
  );
}
