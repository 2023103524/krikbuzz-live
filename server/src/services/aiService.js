const DEFAULT_TIMEOUT_MS = 6000;
const DEFAULT_NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

function isRealKey(key) {
  const clean = String(key || '').trim();
  if (!clean) return false;
  if (
    clean === 'your_gemini_or_groq_api_key' ||
    clean.startsWith('your_') ||
    clean.startsWith('replace_with_') ||
    clean.startsWith('paste_')
  ) {
    return false;
  }
  return true;
}

/**
 * Resolve active LLM provider config strictly from server environment variables.
 */
export function getAIConfig() {
  const provider = (process.env.LLM_PROVIDER || 'gemini').trim().toLowerCase();
  const rawTimeout = Number(process.env.AI_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : DEFAULT_TIMEOUT_MS;

  if (provider === 'nemotron') {
    const apiKey = (process.env.NVIDIA_API_KEY || process.env.LLM_API_KEY || '').trim();
    const baseUrl = (process.env.NVIDIA_BASE_URL || DEFAULT_NVIDIA_BASE_URL)
      .trim()
      .replace(/\/+$/, '');
    const model = (
      process.env.NVIDIA_MODEL ||
      process.env.LLM_MODEL ||
      'nvidia/llama-3.1-nemotron-70b-instruct'
    ).trim();

    return {
      provider: 'nemotron',
      apiKey,
      baseUrl,
      model,
      timeoutMs,
      isConfigured: isRealKey(apiKey),
    };
  }

  if (provider === 'groq') {
    const apiKey = (process.env.LLM_API_KEY || '').trim();
    const model = (process.env.LLM_MODEL || 'llama-3.1-8b-instant').trim();
    return {
      provider: 'groq',
      apiKey,
      baseUrl: 'https://api.groq.com/openai/v1',
      model,
      timeoutMs,
      isConfigured: isRealKey(apiKey),
    };
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.LLM_API_KEY || '').trim();
  const model = (
    process.env.GEMINI_MODEL ||
    process.env.LLM_MODEL ||
    'gemini-3.5-flash-lite'
  ).trim();

  return {
    provider: 'gemini',
    apiKey,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model,
    timeoutMs,
    isConfigured: isRealKey(apiKey),
  };
}

/**
 * Invoke Gemini Flash-Lite or OpenAI-compatible NVIDIA Nemotron / Groq endpoints
 * with strict timeout and token limits. Returns null on error so callers fall back cleanly.
 */
export async function callLLM({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
  maxOutputTokens = 120,
  jsonMode = false,
  fetchImpl = fetch,
}) {
  const { provider, apiKey, baseUrl, model, timeoutMs, isConfigured } = getAIConfig();
  if (!isConfigured) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === 'nemotron' || provider === 'groq') {
      const response = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature,
          max_tokens: maxOutputTokens,
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      return data?.choices?.[0]?.message?.content?.trim() || null;
    }

    const endpoint = `${baseUrl}/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) {
      return null;
    }
    const text = parts
      .map((p) => p.text || '')
      .join('')
      .trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function computeStructuredMatchFacts(match, allBalls) {
  const ordered = [...allBalls].sort((a, b) => a.seq - b.seq);
  const currentInnings = match.innings || 1;
  const inningsBalls = ordered.filter((b) => (b.innings || 1) === currentInnings);
  const sourceBalls = inningsBalls.length > 0 ? inningsBalls : ordered;

  let fours = 0;
  let sixes = 0;
  let dots = 0;
  let extras = 0;
  let wides = 0;
  let noBalls = 0;
  let legalCount = 0;
  const batterMap = new Map();
  const bowlerMap = new Map();
  const overMap = new Map();
  const fallOfWickets = [];
  let runningTotal = 0;
  let runningWickets = 0;

  for (const b of sourceBalls) {
    const isWide = b.outcome === 'WD';
    const isNoBall = b.outcome === 'NB';
    if (!isWide && !isNoBall) legalCount += 1;
    if (b.outcome === '4') fours += 1;
    if (b.outcome === '6') sixes += 1;
    if (b.outcome === '0') dots += 1;
    if (isWide) wides += 1;
    if (isNoBall) noBalls += 1;
    extras += b.extras || 0;
    runningTotal += b.runs || 0;

    if (b.batter) {
      const prev = batterMap.get(b.batter) || {
        batter: b.batter,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissal: 'not out',
        ballHistory: [],
      };
      if (!isWide) prev.balls += 1;
      if (!isWide && !isNoBall) {
        prev.runs += b.runs || 0;
        if (b.outcome === '4') prev.fours += 1;
        if (b.outcome === '6') prev.sixes += 1;
        prev.ballHistory.push(b.runs || 0);
      } else if (isNoBall) {
        prev.ballHistory.push(Math.max(0, (b.runs || 1) - 1));
      }
      if (b.isWicket) {
        prev.isOut = true;
        prev.dismissal = b.dismissalText || `b ${b.bowler}`;
      }
      batterMap.set(b.batter, prev);
    }

    if (b.bowler) {
      const prev = bowlerMap.get(b.bowler) || {
        bowler: b.bowler,
        runs: 0,
        wickets: 0,
        dots: 0,
        legalBalls: 0,
        perOver: new Map(),
      };
      prev.runs += b.runs || 0;
      if (b.isWicket) prev.wickets += 1;
      if (b.outcome === '0') prev.dots += 1;
      if (!isWide && !isNoBall) prev.legalBalls += 1;
      const ovEntry = prev.perOver.get(b.over) || { over: b.over, legal: 0, runs: 0, wickets: 0 };
      if (!isWide && !isNoBall) ovEntry.legal += 1;
      ovEntry.runs += b.runs || 0;
      if (b.isWicket) ovEntry.wickets += 1;
      prev.perOver.set(b.over, ovEntry);
      bowlerMap.set(b.bowler, prev);
    }

    const overEntry = overMap.get(b.over) || {
      over: b.over + 1,
      runs: 0,
      wickets: 0,
      balls: [],
      rawOutcomes: [],
    };
    overEntry.runs += b.runs || 0;
    if (b.isWicket) overEntry.wickets += 1;
    overEntry.balls.push(`${b.over}.${b.ballInOver}:${b.outcome}`);
    overEntry.rawOutcomes.push(b.outcome);
    overMap.set(b.over, overEntry);

    if (b.isWicket) {
      runningWickets += 1;
      fallOfWickets.push({
        wicket: runningWickets,
        score: runningTotal,
        overBall: `${b.over}.${b.ballInOver}`,
        batter: b.batter,
        bowler: b.bowler,
        dismissal: b.dismissalText || `b ${b.bowler}`,
      });
    }
  }

  const battingScorecard = [...batterMap.values()].map((bat) => {
    const recent12 = bat.ballHistory.slice(-12);
    const recent12Runs = recent12.reduce((sum, r) => sum + r, 0);
    const recent12Sr =
      recent12.length > 0 ? Number(((recent12Runs / recent12.length) * 100).toFixed(1)) : 0;
    return {
      name: bat.batter,
      batter: bat.batter,
      runs: bat.runs,
      balls: bat.balls,
      fours: bat.fours,
      sixes: bat.sixes,
      sr: bat.balls > 0 ? Number(((bat.runs / bat.balls) * 100).toFixed(2)) : 0,
      last12BallsRuns: recent12Runs,
      last12BallsCount: recent12.length,
      last12BallsSr: recent12Sr,
      isOut: bat.isOut,
      dismissal: bat.dismissal,
    };
  });

  const bowlingFigures = [...bowlerMap.values()]
    .map((bw) => {
      let maidens = 0;
      for (const ov of bw.perOver.values()) {
        if (ov.legal === 6 && ov.runs === 0) maidens += 1;
      }
      const recent2Overs = [...bw.perOver.values()]
        .sort((a, b) => a.over - b.over)
        .slice(-2);
      const recent2Runs = recent2Overs.reduce((sum, o) => sum + o.runs, 0);
      const recent2Legal = recent2Overs.reduce((sum, o) => sum + o.legal, 0);
      const recent2Wickets = recent2Overs.reduce((sum, o) => sum + (o.wickets || 0), 0);
      const recent2Econ =
        recent2Legal > 0 ? Number(((recent2Runs / recent2Legal) * 6).toFixed(2)) : 0;
      const totalOvers = bw.legalBalls / 6;
      return {
        name: bw.bowler,
        bowler: bw.bowler,
        overs: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
        maidens,
        runs: bw.runs,
        wickets: bw.wickets,
        dots: bw.dots || 0,
        econ: totalOvers > 0 ? Number((bw.runs / totalOvers).toFixed(2)) : 0,
        recent2OversEcon: recent2Econ,
        recent2OversWickets: recent2Wickets,
        legalBalls: bw.legalBalls,
      };
    })
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs || a.econ - b.econ);

  const dismissedBatters = battingScorecard.filter((b) => b.isOut);
  const topBatter =
    [...battingScorecard].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0] || null;
  const topBowler = bowlingFigures[0] || null;
  const mostEconomicalBowler =
    [...bowlingFigures].sort((a, b) => a.econ - b.econ || b.legalBalls - a.legalBalls)[0] || null;
  const lastBoundary =
    [...sourceBalls].reverse().find((b) => b.outcome === '4' || b.outcome === '6') || null;
  const lastWicket =
    [...sourceBalls].reverse().find((b) => b.isWicket || b.outcome === 'W') || null;
  const sortedOvers = [...overMap.values()].sort((a, b) => a.over - b.over);
  const lastOver = sortedOvers[sortedOvers.length - 1] || null;
  const last3OversSummary = sortedOvers.slice(-3).map((o) => ({
    over: o.over,
    runs: o.runs,
    wickets: o.wickets,
    deliveries: o.balls.join(' '),
  }));

  const potmCandidates = computePotmCandidates(match, ordered);

  return {
    ordered,
    inningsBalls: sourceBalls,
    legalCount,
    fours,
    sixes,
    dots,
    extras,
    wides,
    noBalls,
    battingScorecard,
    bowlingFigures,
    dismissedBatters,
    fallOfWickets,
    lastOver,
    last3OversSummary,
    potmCandidates,
    topBatter,
    topBowler,
    mostEconomicalBowler,
    lastBoundary,
    lastWicket,
  };
}

function computePotmCandidates(match, allOrderedBalls = []) {
  const playerMap = new Map();
  const ensurePlayer = (name) => {
    if (!playerMap.has(name)) {
      playerMap.set(name, {
        name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        wickets: 0,
        runsConceded: 0,
        bowlingBalls: 0,
        dots: 0,
      });
    }
    return playerMap.get(name);
  };

  if (allOrderedBalls.length > 0) {
    for (const b of allOrderedBalls) {
      const isWide = b.outcome === 'WD';
      const isNoBall = b.outcome === 'NB';
      if (b.batter) {
        const bat = ensurePlayer(b.batter);
        if (!isWide) bat.balls += 1;
        if (!isWide && !isNoBall) {
          bat.runs += b.runs || 0;
          if (b.outcome === '4') bat.fours += 1;
          if (b.outcome === '6') bat.sixes += 1;
        }
      }
      if (b.bowler) {
        const bowl = ensurePlayer(b.bowler);
        bowl.runsConceded += b.runs || 0;
        if (b.isWicket) bowl.wickets += 1;
        if (b.outcome === '0') bowl.dots += 1;
        if (!isWide && !isNoBall) bowl.bowlingBalls += 1;
      }
    }
  } else if (Array.isArray(match?.scorecard) && match.scorecard.length > 0) {
    for (const inn of match.scorecard) {
      for (const b of inn.batting || []) {
        if (!b?.name) continue;
        const p = ensurePlayer(b.name);
        p.runs += b.runs || 0;
        p.balls += b.balls || 0;
        p.fours += b.fours || 0;
        p.sixes += b.sixes || 0;
      }
      for (const bw of inn.bowling || []) {
        if (!bw?.name) continue;
        const p = ensurePlayer(bw.name);
        p.wickets += bw.wickets || 0;
        p.runsConceded += bw.runs || 0;
        const parts = String(bw.overs || '0').split('.');
        p.bowlingBalls += Number(parts[0] || 0) * 6 + Number(parts[1] || 0);
      }
    }
  }

  const ranked = [...playerMap.values()]
    .map((p) => {
      const sr = p.balls > 0 ? Number(((p.runs / p.balls) * 100).toFixed(1)) : 0;
      const strikeRateBonus =
        p.balls >= 6 ? (sr >= 180 ? 12 : sr >= 150 ? 8 : sr >= 130 ? 4 : 0) : 0;
      const battingImpact = p.runs * 1.0 + p.fours * 1.5 + p.sixes * 2.5 + strikeRateBonus;

      const bowlingOversFloat = p.bowlingBalls / 6;
      const econ =
        bowlingOversFloat > 0 ? Number((p.runsConceded / bowlingOversFloat).toFixed(2)) : 0;
      const economyBonus =
        p.bowlingBalls >= 6 ? (econ <= 6.0 ? 10 : econ <= 7.5 ? 6 : econ <= 9.0 ? 3 : 0) : 0;
      const dotBallBonus = p.dots * 1.0;
      const bowlingImpact =
        p.bowlingBalls > 0 ? p.wickets * 25 + economyBonus + dotBallBonus : 0;

      const impactScore = Number((battingImpact + bowlingImpact).toFixed(1));
      const parts = [];
      if (p.balls > 0 || p.runs > 0) {
        parts.push(`${p.runs}(${p.balls}b, SR ${sr})`);
      }
      if (p.bowlingBalls > 0) {
        const ovStr = `${Math.floor(p.bowlingBalls / 6)}.${p.bowlingBalls % 6}`;
        parts.push(`${p.wickets}/${p.runsConceded} (${ovStr} ov, Econ ${econ})`);
      }

      return {
        name: p.name,
        impactScore,
        statsSummary: parts.join(' & ') || '0(0)',
        runs: p.runs,
        balls: p.balls,
        sr,
        wickets: p.wickets,
        runsConceded: p.runsConceded,
        overs: `${Math.floor(p.bowlingBalls / 6)}.${p.bowlingBalls % 6}`,
        econ,
      };
    })
    .filter((p) => p.impactScore > 0)
    .sort((a, b) => b.impactScore - a.impactScore || b.runs - a.runs || b.wickets - a.wickets);

  return ranked.slice(0, 3);
}

function describeBallOutcome(ball) {
  if (ball.isWicket || ball.outcome === 'W') return 'wicket';
  if (ball.outcome === '0') return 'dot ball';
  if (ball.outcome === 'WD') return 'wide';
  if (ball.outcome === 'NB') return 'no-ball';
  if (ball.runs === 1) return '1 run';
  return `${ball.runs} runs`;
}

/**
 * Build the compact LIVE_MATCH_STATS JSON snapshot (~200-350 tokens) from aggregated
 * MongoDB deliveries—never forwarding raw ball-by-ball history to the LLM.
 */
export function buildCompactLiveMatchStats(match, allBalls) {
  const facts = computeStructuredMatchFacts(match, allBalls);
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? Number((runs / totalOvers).toFixed(2)) : 0;

  let requiredRuns = null;
  let rrr = null;
  if (match.target) {
    requiredRuns = Math.max(0, match.target - runs);
    const ballsBowled = overs * 6 + balls;
    const ballsRemaining = match.oversLimit
      ? Math.max(0, match.oversLimit * 6 - ballsBowled)
      : null;
    if (ballsRemaining !== null && ballsRemaining > 0) {
      rrr = Number(((requiredRuns / ballsRemaining) * 6).toFixed(2));
    }
  }

  const latestBall = facts.inningsBalls[facts.inningsBalls.length - 1] || null;
  const home = match.teams?.home || 'HOME';
  const away = match.teams?.away || 'AWAY';
  const oversLimit = match.oversLimit ?? null;
  const ballsBowled = overs * 6 + balls;
  const ballsRemaining = oversLimit ? Math.max(0, oversLimit * 6 - ballsBowled) : null;
  const oversRemaining =
    ballsRemaining !== null
      ? `${Math.floor(ballsRemaining / 6)}.${ballsRemaining % 6}`
      : null;

  const last3Overs = facts.last3OversSummary || [];
  const last3Runs = last3Overs.reduce((sum, o) => sum + o.runs, 0);
  const last3RR = last3Overs.length > 0 ? Number((last3Runs / last3Overs.length).toFixed(2)) : crr;
  const rrDelta = Number((last3RR - crr).toFixed(2));
  const runRateTrend =
    rrDelta >= 0.4
      ? `+${rrDelta} above CRR (accelerating)`
      : rrDelta <= -0.4
      ? `${rrDelta} below CRR (slowing)`
      : 'steady around CRR';

  const projectedScoreAtCRR =
    ballsRemaining !== null ? Math.round(runs + (ballsRemaining / 6) * crr) : null;
  const projectedScoreAtRecentRR =
    ballsRemaining !== null ? Math.round(runs + (ballsRemaining / 6) * last3RR) : null;

  const recentTail = facts.inningsBalls.slice(-10);
  const seenSeqs = new Set(recentTail.map((b) => b.seq));
  const keyHighlights = facts.inningsBalls
    .filter((b) => !seenSeqs.has(b.seq) && (b.isWicket || b.outcome === '4' || b.outcome === '6'))
    .slice(-3);
  const recentCommentary = [...keyHighlights, ...recentTail].map((b) => ({
    over: `${b.over}.${b.ballInOver}`,
    batter: b.batter,
    bowler: b.bowler,
    outcome: b.outcome,
    text: String(b.aiNote || b.commentary || '').slice(0, 220),
  }));

  const liveMatchStats = {
    match: `${home} vs ${away} (${match.format || 'T20'})`,
    status: String(match.status || 'live').toUpperCase(),
    innings: match.innings || 1,
    score: `${runs}/${wickets}`,
    overs: `${overs}.${balls}`,
    crr,
    target: match.target ?? null,
    requiredRuns,
    rrr,
    momentum: {
      wicketsInHand: Math.max(0, 10 - wickets),
      oversRemaining,
      last3OversRR: last3RR,
      runRateTrend,
      projectedScoreAtCRR,
      projectedScoreAtRecentRR,
    },
    batters: facts.battingScorecard.map((b) => ({
      name: b.batter,
      runs: b.runs,
      balls: b.balls,
      fours: b.fours,
      sixes: b.sixes,
      sr: b.sr,
      last12Balls: `${b.last12BallsRuns}(${b.last12BallsCount}b, SR ${b.last12BallsSr})`,
      out: Boolean(b.isOut),
    })),
    bowlers: facts.bowlingFigures.map((bw) => ({
      name: bw.bowler,
      overs: bw.overs,
      runs: bw.runs,
      wickets: bw.wickets,
      econ: bw.econ,
      last2OversEcon: bw.recent2OversEcon,
      last2OversWkts: bw.recent2OversWickets,
    })),
    topScorer: facts.topBatter
      ? {
          name: facts.topBatter.batter,
          runs: facts.topBatter.runs,
          balls: facts.topBatter.balls,
          sr: facts.topBatter.sr,
          last12BallsSr: facts.topBatter.last12BallsSr,
        }
      : null,
    bestBowler: facts.topBowler
      ? {
          name: facts.topBowler.bowler,
          wickets: facts.topBowler.wickets,
          runs: facts.topBowler.runs,
          overs: facts.topBowler.overs,
          last2OversEcon: facts.topBowler.recent2OversEcon,
        }
      : null,
    potmCandidates: facts.potmCandidates || [],
    fallOfWickets: facts.fallOfWickets.map(
      (f) => `${f.score}/${f.wicket} (${f.batter}, ${f.overBall})`
    ),
    boundaries: {
      fours: facts.fours,
      sixes: facts.sixes,
      lastBoundary: facts.lastBoundary
        ? `${facts.lastBoundary.batter} hit ${facts.lastBoundary.outcome} off ${facts.lastBoundary.bowler} at ${facts.lastBoundary.over}.${facts.lastBoundary.ballInOver}`
        : null,
    },
    lastOver: facts.lastOver
      ? {
          over: facts.lastOver.over,
          runs: facts.lastOver.runs,
          wickets: facts.lastOver.wickets,
          balls: facts.lastOver.rawOutcomes,
        }
      : null,
    lastBall: latestBall
      ? `${latestBall.over}.${latestBall.ballInOver}: ${latestBall.bowler} to ${latestBall.batter} — ${describeBallOutcome(latestBall)}`
      : null,
    recentCommentary,
  };

  return { liveMatchStats, facts };
}
