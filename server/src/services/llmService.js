const DEFAULT_TIMEOUT_MS = 6000;

const BLOCKED_TERMS_RE =
  /\b(fuck|shit|bitch|asshole|bastard|dick|cunt|slut|whore|faggot|nigger|retard|kys|kill yourself)\b/i;
const REPEATED_CHAR_RE = /(.)\1{14,}/;
const MULTI_URL_RE = /(https?:\/\/\S+.*){2,}/i;

function getAIConfig() {
  const provider = (process.env.LLM_PROVIDER || 'gemini').trim().toLowerCase();
  const apiKey = (process.env.LLM_API_KEY || '').trim();
  const defaultModel = provider === 'groq' ? 'llama-3.1-8b-instant' : 'gemini-2.5-flash';
  const model = (process.env.LLM_MODEL || defaultModel).trim();
  const rawTimeout = Number(process.env.AI_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : DEFAULT_TIMEOUT_MS;

  const isConfigured =
    Boolean(apiKey) &&
    apiKey !== 'your_gemini_or_groq_api_key' &&
    !apiKey.startsWith('your_');

  return { provider, apiKey, model, timeoutMs, isConfigured };
}

async function callLLM({
  systemPrompt,
  userPrompt,
  temperature = 0.4,
  maxOutputTokens = 200,
  jsonMode = false,
}) {
  const { provider, apiKey, model, timeoutMs, isConfigured } = getAIConfig();
  if (!isConfigured) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === 'groq') {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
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

export async function generateCommentary({ match, ball }) {
  const isKeyMoment =
    ball.outcome === '4' ||
    ball.outcome === '6' ||
    ball.outcome === 'W' ||
    ball.ballInOver === 6;

  if (!isKeyMoment) {
    return ball.commentary;
  }

  const scoreStr = `${match.score?.runs ?? 0}/${match.score?.wickets ?? 0}`;
  const oversStr = `${match.score?.overs ?? 0}.${match.score?.balls ?? 0}`;

  const text = await callLLM({
    systemPrompt:
      'You are a live cricket TV commentator. Write 1 short, energetic broadcast sentence (max 20 words) grounded strictly in the provided delivery details. Do not invent fielders, venues, or extra stats.',
    userPrompt: `Match: ${match.title}. Batting: ${match.battingTeam} ${scoreStr} (${oversStr} ov). Bowler: ${ball.bowler}. Batter: ${ball.batter}. Delivery ${ball.over}.${ball.ballInOver}: outcome ${ball.outcome} (${ball.runs} runs).`,
    temperature: 0.6,
    maxOutputTokens: 60,
  });

  if (!text) {
    return ball.commentary;
  }

  return text.replace(/^["']|["']$/g, '').trim();
}

function buildFallbackAINote(match, ball) {
  const scoreStr = `${match.score?.runs ?? 0}/${match.score?.wickets ?? 0}`;
  const overStr = `${ball.over}.${ball.ballInOver}`;
  if (ball.isWicket || ball.outcome === 'W') {
    return `Breakthrough at ${overStr}: ${ball.bowler} removes ${ball.batter}; ${match.battingTeam} move to ${scoreStr}.`;
  }
  if (ball.outcome === '6') {
    return `Maximum momentum at ${overStr}: ${ball.batter} clears the ropes off ${ball.bowler} (${scoreStr}).`;
  }
  if (ball.outcome === '4') {
    return `Crisp boundary at ${overStr}: ${ball.batter} punishes ${ball.bowler} for 4 (${scoreStr}).`;
  }
  if (ball.outcome === 'WD' || ball.outcome === 'NB') {
    return `Extra conceded at ${overStr}: ${ball.bowler} slips up under pressure (${scoreStr}).`;
  }
  if (ball.outcome === '0') {
    return `Tight control at ${overStr}: ${ball.bowler} builds pressure with a dot to ${ball.batter}.`;
  }
  return `Ticking over at ${overStr}: ${ball.batter} adds ${ball.runs} off ${ball.bowler} (${scoreStr}).`;
}

export async function generateOneLineAINote({ match, ball }) {
  const isKeyMoment =
    ball.outcome === '4' ||
    ball.outcome === '6' ||
    ball.outcome === 'W' ||
    ball.ballInOver === 6;

  if (isKeyMoment) {
    const scoreStr = `${match.score?.runs ?? 0}/${match.score?.wickets ?? 0}`;
    const oversStr = `${match.score?.overs ?? 0}.${match.score?.balls ?? 0}`;
    const llmText = await callLLM({
      systemPrompt:
        'Write exactly 1 crisp commentary line (max 18 words) summarizing this cricket delivery. Use only provided names and numbers.',
      userPrompt: `Team: ${match.battingTeam} ${scoreStr} (${oversStr} ov). Delivery ${ball.over}.${ball.ballInOver}: ${ball.bowler} to ${ball.batter}, outcome ${ball.outcome} (${ball.runs} runs).`,
      temperature: 0.4,
      maxOutputTokens: 50,
    });
    if (llmText) {
      return llmText.replace(/^["']|["']$/g, '').trim();
    }
  }

  return buildFallbackAINote(match, ball);
}

function computeStructuredMatchFacts(match, allBalls) {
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
      };
      if (!isWide) prev.balls += 1;
      if (!isWide && !isNoBall) {
        prev.runs += b.runs || 0;
        if (b.outcome === '4') prev.fours += 1;
        if (b.outcome === '6') prev.sixes += 1;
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
        legalBalls: 0,
        perOver: new Map(),
      };
      prev.runs += b.runs || 0;
      if (b.isWicket) prev.wickets += 1;
      if (!isWide && !isNoBall) prev.legalBalls += 1;
      const ovEntry = prev.perOver.get(b.over) || { legal: 0, runs: 0 };
      if (!isWide && !isNoBall) ovEntry.legal += 1;
      ovEntry.runs += b.runs || 0;
      prev.perOver.set(b.over, ovEntry);
      bowlerMap.set(b.bowler, prev);
    }

    const overEntry = overMap.get(b.over) || { over: b.over + 1, runs: 0, wickets: 0, balls: [] };
    overEntry.runs += b.runs || 0;
    if (b.isWicket) overEntry.wickets += 1;
    overEntry.balls.push(`${b.over}.${b.ballInOver}:${b.outcome}`);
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

  const battingScorecard = [...batterMap.values()].map((bat) => ({
    name: bat.batter,
    batter: bat.batter,
    runs: bat.runs,
    balls: bat.balls,
    fours: bat.fours,
    sixes: bat.sixes,
    sr: bat.balls > 0 ? Number(((bat.runs / bat.balls) * 100).toFixed(1)) : 0,
    isOut: bat.isOut,
    dismissal: bat.dismissal,
  }));

  const bowlingFigures = [...bowlerMap.values()]
    .map((bw) => {
      let maidens = 0;
      for (const ov of bw.perOver.values()) {
        if (ov.legal === 6 && ov.runs === 0) maidens += 1;
      }
      const totalOvers = bw.legalBalls / 6;
      return {
        name: bw.bowler,
        bowler: bw.bowler,
        overs: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
        maidens,
        runs: bw.runs,
        wickets: bw.wickets,
        econ: totalOvers > 0 ? Number((bw.runs / totalOvers).toFixed(2)) : 0,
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
  const lastBoundary = [...sourceBalls].reverse().find((b) => b.outcome === '4' || b.outcome === '6') || null;
  const lastWicket = [...sourceBalls].reverse().find((b) => b.isWicket || b.outcome === 'W') || null;
  const last3OversSummary = [...overMap.values()]
    .sort((a, b) => a.over - b.over)
    .slice(-3)
    .map((o) => ({
      over: o.over,
      runs: o.runs,
      wickets: o.wickets,
      deliveries: o.balls.join(' '),
    }));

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
    last3OversSummary,
    topBatter,
    topBowler,
    mostEconomicalBowler,
    lastBoundary,
    lastWicket,
  };
}

function buildStructuredMatchJson(match, orderedRecent, facts) {
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? Number((runs / totalOvers).toFixed(2)) : 0;

  let chase = null;
  if (match.target) {
    const runsNeeded = Math.max(0, match.target - runs);
    const ballsBowled = overs * 6 + balls;
    const ballsRemaining = match.oversLimit ? Math.max(0, match.oversLimit * 6 - ballsBowled) : null;
    const reqRate =
      ballsRemaining !== null && ballsRemaining > 0
        ? Number(((runsNeeded / ballsRemaining) * 6).toFixed(2))
        : null;
    chase = { target: match.target, runsNeeded, ballsRemaining, requiredRunRate: reqRate };
  }

  return {
    matchOverview: {
      title: match.title,
      format: match.format || 'T20',
      status: match.status,
      venue: match.venue || '',
      teams: match.teams || {},
      innings: match.innings || 1,
      battingTeam: match.battingTeam,
      score: `${runs}/${wickets}`,
      overs: `${overs}.${balls}`,
      oversLimit: match.oversLimit ?? null,
      crr,
      chase,
      resultSummary: match.resultSummary || '',
      toss: match.toss?.winner ? `${match.toss.winner} elected to ${match.toss.decision}` : '',
      lastSixBalls: match.lastSixBalls || [],
      priorInningsScores: match.inningsScores || [],
    },
    boundaries: {
      fours: facts.fours,
      sixes: facts.sixes,
      dots: facts.dots,
      extras: facts.extras,
      wides: facts.wides,
      noBalls: facts.noBalls,
      lastBoundary: facts.lastBoundary
        ? {
            overBall: `${facts.lastBoundary.over}.${facts.lastBoundary.ballInOver}`,
            outcome: facts.lastBoundary.outcome,
            batter: facts.lastBoundary.batter,
            bowler: facts.lastBoundary.bowler,
          }
        : null,
    },
    topBatter: facts.topBatter,
    bestBowler: facts.topBowler,
    battingScorecard: facts.battingScorecard,
    bowlingFigures: facts.bowlingFigures.map(({ legalBalls: _lb, ...rest }) => rest),
    fallOfWickets: facts.fallOfWickets,
    last3OversSummary: facts.last3OversSummary,
    recentBalls: orderedRecent.map((b) => ({
      seq: b.seq,
      overBall: `${b.over}.${b.ballInOver}`,
      batter: b.batter,
      bowler: b.bowler,
      outcome: b.outcome,
      runs: b.runs,
      isWicket: Boolean(b.isWicket),
      commentary: b.commentary,
    })),
  };
}

function isOutOfScopeQuestion(q) {
  const outOfScopeKeywords = [
    'world cup',
    '2011',
    '2019',
    '2023',
    'career',
    'ipl salary',
    'auction price',
    'net worth',
    'who will win',
    'predict the winner',
    'final score prediction',
    'weather',
    'rain',
    'temperature',
    'humidity',
    'pitch curator',
    'umpire name',
    'referee',
    'coach',
    'head to head history',
  ];
  return outOfScopeKeywords.some((kw) => q.includes(kw));
}

function findMatchingPlayerByName(q, list, key) {
  for (const item of list) {
    const full = String(item[key] || '').toLowerCase();
    if (!full) continue;
    if (q.includes(full)) return item;
    const parts = full.split(/[\s.]+/).filter((p) => p.length >= 3);
    if (parts.some((p) => q.includes(p))) return item;
  }
  return null;
}

function buildFallbackAnswer({ match, orderedBalls, facts, question }) {
  const q = question.toLowerCase().trim();
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';
  const latestBall = orderedBalls[orderedBalls.length - 1];

  if (/^(hi|hello|hey|yo|hola|namaste|good morning|good evening|good afternoon)\b/.test(q)) {
    return `Hello! I'm Krikbuzz Live's Match AI. Currently ${match.battingTeam} is ${runs}/${wickets} (${overs}.${balls} ov, CRR ${crr}). Ask me about wickets fallen, top batters, best bowling figures, sixes/fours, run rate, or recent overs!`;
  }

  if (isOutOfScopeQuestion(q)) {
    return `I don't have that information in the stored live match data (only in-match deliveries, score, batting scorecard, bowling figures, and fall of wickets are tracked). Currently, ${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs (CRR ${crr}).`;
  }

  // Specific player lookup (batter or bowler)
  const matchedBowler = findMatchingPlayerByName(q, facts.bowlingFigures, 'bowler');
  if (matchedBowler && (q.includes('bowl') || q.includes('wicket') || q.includes('over') || q.includes('econ') || q.includes('figure'))) {
    return `${matchedBowler.bowler} has bowled ${matchedBowler.overs} overs, conceding ${matchedBowler.runs} run(s) for ${matchedBowler.wickets} wicket(s) (economy ${matchedBowler.econ}).`;
  }

  const matchedBatter = findMatchingPlayerByName(q, facts.battingScorecard, 'batter');
  if (matchedBatter) {
    return `${matchedBatter.batter} has scored ${matchedBatter.runs} run(s) off ${matchedBatter.balls} ball(s) (${matchedBatter.fours}x4, ${matchedBatter.sixes}x6, SR ${matchedBatter.sr}) — currently ${matchedBatter.isOut ? matchedBatter.dismissal : 'not out'}.`;
  }

  // Bowling figures / best bowler / economy
  if (
    q.includes('bowler') ||
    q.includes('bowling') ||
    q.includes('figure') ||
    q.includes('economy') ||
    q.includes('econ') ||
    q.includes('most wicket') ||
    q.includes('who took')
  ) {
    if (!facts.topBowler) {
      return `No bowling figures have been recorded in stored deliveries yet for ${match.title}.`;
    }
    const best = facts.topBowler;
    const second = facts.bowlingFigures[1];
    const extraLine = second
      ? ` Next best: ${second.bowler} (${second.wickets}/${second.runs} in ${second.overs} ov).`
      : '';
    return `${best.bowler} has the best bowling figures with ${best.wickets}/${best.runs} in ${best.overs} overs (economy ${best.econ}).${extraLine}`;
  }

  // Wickets count / dismissed batters / last wicket
  if (q.includes('wicket') || q.includes('dismiss') || q.includes('fell') || q.includes('fow') || q.includes('got out') || q.includes('out')) {
    if (q.includes('last wicket') || q.includes('latest wicket')) {
      if (!facts.lastWicket) {
        return `No wickets have fallen yet in this innings (${match.battingTeam} ${runs}/0 in ${overs}.${balls} overs).`;
      }
      return `The last wicket fell on ball ${facts.lastWicket.over}.${facts.lastWicket.ballInOver}: ${facts.lastWicket.batter} ${facts.lastWicket.dismissalText || `b ${facts.lastWicket.bowler}`}.`;
    }
    if (facts.fallOfWickets.length === 0) {
      return `No wickets have fallen yet; ${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs.`;
    }
    const listStr = facts.fallOfWickets
      .map((f) => `${f.batter} (${f.dismissal} at ${f.score}/${f.wicket}, ${f.overBall})`)
      .join('; ');
    return `${wickets} wicket(s) have fallen in this innings: ${listStr}.`;
  }

  // Boundary counts vs last boundary
  const isCountQuery =
    q.includes('how many') ||
    q.includes('count') ||
    q.includes('total') ||
    q.includes('were hit') ||
    q.includes('scored') ||
    /\b(sixes|fours|boundaries|dots)\b/.test(q);

  if (isCountQuery && (q.includes('six') || q.includes('four') || q.includes('boundar') || q.includes('dot'))) {
    if (q.includes('dot')) {
      return `There have been ${facts.dots} dot ball(s) bowled across ${facts.inningsBalls.length} stored deliveries in this innings.`;
    }
    if (q.includes('six') && !q.includes('four') && !q.includes('boundar')) {
      return `${facts.sixes} six(es) have been hit so far in this innings by ${match.battingTeam}.`;
    }
    if (q.includes('four') && !q.includes('six') && !q.includes('boundar')) {
      return `${facts.fours} four(s) have been hit so far in this innings by ${match.battingTeam}.`;
    }
    return `In this innings so far, ${match.battingTeam} has hit ${facts.fours} four(s) and ${facts.sixes} six(es) (${facts.fours + facts.sixes} total boundaries).`;
  }

  if (q.includes('boundary') || q.includes('four') || q.includes('six')) {
    if (!facts.lastBoundary) {
      return `No boundaries (4 or 6) have been scored in this innings yet (${match.battingTeam} ${runs}/${wickets}).`;
    }
    return `The last boundary was a ${facts.lastBoundary.outcome === '6' ? 'SIX' : 'FOUR'} hit by ${facts.lastBoundary.batter} off ${facts.lastBoundary.bowler} on ball ${facts.lastBoundary.over}.${facts.lastBoundary.ballInOver}.`;
  }

  // Batting / top scorer / strike rate / scorecard
  if (
    q.includes('top scorer') ||
    q.includes('highest') ||
    q.includes('most runs') ||
    q.includes('batter') ||
    q.includes('batsman') ||
    q.includes('batting') ||
    q.includes('strike rate') ||
    q.includes('scorecard')
  ) {
    if (!facts.topBatter) {
      return `No batter stats are recorded yet in stored deliveries for ${match.title}.`;
    }
    const leaders = [...facts.battingScorecard]
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 3)
      .map((b) => `${b.batter} ${b.runs}(${b.balls}, SR ${b.sr})`)
      .join(', ');
    return `Leading batters in this innings: ${leaders}. Current score: ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls} ov).`;
  }

  // Extras
  if (q.includes('extra') || q.includes('wide') || q.includes('no ball')) {
    return `${facts.extras} extra run(s) have been conceded in this innings (${facts.wides} wide(s), ${facts.noBalls} no-ball(s)).`;
  }

  // Chase / Target / Required Run Rate
  if (q.includes('target') || q.includes('chase') || q.includes('need') || q.includes('required') || q.includes('rrr')) {
    if (match.target) {
      const need = Math.max(0, match.target - runs);
      const ballsRem = match.oversLimit ? Math.max(0, match.oversLimit * 6 - (overs * 6 + balls)) : null;
      const rrr = ballsRem ? ((need / ballsRem) * 6).toFixed(2) : '—';
      return `${match.battingTeam} are chasing ${match.target}: need ${need} more run(s)${
        ballsRem !== null ? ` in ${ballsRem} ball(s) (RRR ${rrr})` : ''
      }.`;
    }
    return `This is Innings ${match.innings || 1} — no chase target is set yet (${match.battingTeam} ${runs}/${wickets}, CRR ${crr}).`;
  }

  // Run rate / CRR
  if (q.includes('run rate') || q.includes('crr') || q.includes('projected')) {
    const projected = match.oversLimit ? `, projected ${match.oversLimit}-over total ~${Math.round(Number(crr) * match.oversLimit)}` : '';
    return `${match.battingTeam}'s current run rate is ${crr} at ${runs}/${wickets} in ${overs}.${balls} overs${projected}.`;
  }

  // Toss / Venue / Format / Teams
  if (q.includes('toss') || q.includes('venue') || q.includes('stadium') || q.includes('where')) {
    const tossInfo = match.toss?.winner ? `Toss: ${match.toss.winner} opted for ${match.toss.decision}. ` : '';
    return `${tossInfo}${match.title} (${match.format || 'T20'}) is being played at ${match.venue || 'the match venue'}.`;
  }

  // Overs / last ball / recent
  if (q.includes('last over') || q.includes('recent') || q.includes('overs') || q.includes('last ball')) {
    if (facts.last3OversSummary.length > 0 && (q.includes('overs') || q.includes('last over'))) {
      const oversLine = facts.last3OversSummary
        .map((o) => `Over ${o.over}: ${o.runs}/${o.wickets} (${o.deliveries})`)
        .join(' | ');
      return `Recent overs — ${oversLine}. Current score: ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls}, CRR ${crr}).`;
    }
    const tail = orderedBalls.slice(-6);
    if (tail.length === 0) {
      return `No deliveries have been bowled yet in ${match.title}.`;
    }
    const summary = tail.map((b) => `${b.over}.${b.ballInOver}: ${b.outcome}`).join(', ');
    return `Recent deliveries: ${summary}. Score is ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls}, CRR ${crr}).`;
  }

  if (q.includes('score') || q.includes('status') || q.includes('summary') || q.includes('happening')) {
    return `${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs (CRR ${crr})${
      facts.topBatter ? `, led by ${facts.topBatter.batter} ${facts.topBatter.runs}(${facts.topBatter.balls})` : ''
    }${latestBall ? `. Last ball (${latestBall.over}.${latestBall.ballInOver}): ${latestBall.bowler} to ${latestBall.batter} — ${latestBall.outcome}` : ''}.`;
  }

  return `I can only answer questions using the stored live match data (${match.battingTeam} ${runs}/${wickets} in ${overs}.${balls} ov, CRR ${crr}, ${facts.fours} fours, ${facts.sixes} sixes). Try asking about wickets fallen, top batters, bowling figures, boundaries, or recent overs!`;
}

export async function answerMatchQuestion({ match, recentBalls, allBalls = null, question }) {
  const orderedRecent = [...recentBalls].sort((a, b) => a.seq - b.seq);
  const fullPool = Array.isArray(allBalls) && allBalls.length > 0 ? allBalls : orderedRecent;
  const facts = computeStructuredMatchFacts(match, fullPool);

  if (isOutOfScopeQuestion(question.toLowerCase())) {
    return {
      answer: buildFallbackAnswer({ match, orderedBalls: orderedRecent, facts, question }),
      source: 'fallback',
      contextBallCount: orderedRecent.length,
    };
  }

  const contextJson = buildStructuredMatchJson(match, orderedRecent.slice(-25), facts);

  const llmAnswer = await callLLM({
    systemPrompt:
      "You are Krikbuzz Live's match analyst. Answer the user's question concisely using ONLY the provided match JSON data. Do not invent any numbers or facts. If the data cannot answer the question (e.g. weather, off-field news, future predictions), politely refuse and say what data is available.",
    userPrompt: `MATCH JSON DATA:\n${JSON.stringify(contextJson)}\n\nUSER QUESTION: ${question}`,
    temperature: 0.1,
    maxOutputTokens: 200,
  });

  if (llmAnswer) {
    return {
      answer: llmAnswer,
      source: 'llm',
      contextBallCount: orderedRecent.length,
    };
  }

  return {
    answer: buildFallbackAnswer({ match, orderedBalls: orderedRecent, facts, question }),
    source: 'fallback',
    contextBallCount: orderedRecent.length,
  };
}

export async function generateInningsSummary({ match, innings, team, scoreObj, inningsBalls }) {
  const runs = scoreObj?.runs ?? 0;
  const wickets = scoreObj?.wickets ?? 0;
  const overs = scoreObj?.overs ?? 0;
  const balls = scoreObj?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';
  const scoreText = `${team} ${runs}/${wickets} (${overs}.${balls} ov)`;

  const ordered = [...(inningsBalls || [])].sort((a, b) => a.seq - b.seq);
  const fakeMatch = { ...match, innings };
  const facts = computeStructuredMatchFacts(fakeMatch, ordered);

  const overTotals = new Map();
  for (const b of ordered) {
    overTotals.set(b.over, (overTotals.get(b.over) || 0) + (b.runs || 0));
  }
  const bestOver = [...overTotals.entries()].sort((a, b) => b[1] - a[1])[0] || null;

  const fallbackHighlights = [
    facts.topBatter
      ? `${facts.topBatter.name} top-scored with ${facts.topBatter.runs} (${facts.topBatter.balls}b, ${facts.topBatter.fours}x4, ${facts.topBatter.sixes}x6).`
      : `${team} closed Innings ${innings} at ${scoreText} (run rate ${crr}).`,
    facts.topBowler
      ? `${facts.topBowler.name} led the attack with ${facts.topBowler.wickets}/${facts.topBowler.runs} in ${Math.floor(facts.topBowler.legalBalls / 6)}.${facts.topBowler.legalBalls % 6} overs.`
      : `Bowling unit conceded ${facts.extras} extras across ${facts.inningsBalls.length} deliveries.`,
    bestOver
      ? `Peak momentum came in Over ${bestOver[0] + 1} yielding ${bestOver[1]} runs (${facts.fours} fours, ${facts.sixes} sixes overall).`
      : `Innings boundary tally: ${facts.fours} fours and ${facts.sixes} sixes (CRR ${crr}).`,
  ];

  const fallbackSummary = `Innings ${innings} complete: ${scoreText} at ${crr} RPO, featuring ${facts.fours} fours and ${facts.sixes} sixes.`;

  const raw = await callLLM({
    systemPrompt:
      'Summarize a completed cricket innings in strict JSON: {"summary": string, "highlights": [string, string, string]}. Provide exactly 3 concise factual highlights grounded strictly in the numbers provided. Do not invent stats.',
    userPrompt: `Match: ${match.title}. Innings ${innings} (${team}): ${scoreText}, CRR ${crr}, ${facts.fours} fours, ${facts.sixes} sixes, ${facts.extras} extras. ${
      facts.topBatter ? `Top batter: ${facts.topBatter.name} ${facts.topBatter.runs}(${facts.topBatter.balls}).` : ''
    } ${
      facts.topBowler ? `Top bowler: ${facts.topBowler.name} ${facts.topBowler.wickets}/${facts.topBowler.runs}.` : ''
    } ${bestOver ? `Biggest over: Over ${bestOver[0] + 1} (${bestOver[1]} runs).` : ''}`,
    temperature: 0.2,
    maxOutputTokens: 220,
    jsonMode: true,
  });

  if (raw) {
    try {
      const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (
        typeof parsed?.summary === 'string' &&
        Array.isArray(parsed?.highlights) &&
        parsed.highlights.length >= 3
      ) {
        return {
          innings,
          team,
          scoreText,
          summary: parsed.summary.trim(),
          highlights: parsed.highlights.slice(0, 3).map((h) => String(h).trim()),
          source: 'llm',
          createdAt: new Date().toISOString(),
        };
      }
    } catch {
      // Fall back deterministically if LLM response is invalid JSON
    }
  }

  return {
    innings,
    team,
    scoreText,
    summary: fallbackSummary,
    highlights: fallbackHighlights,
    source: 'fallback',
    createdAt: new Date().toISOString(),
  };
}

function runLocalModeration(text) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) {
    return { allowed: false, reason: 'Message cannot be empty' };
  }
  if (REPEATED_CHAR_RE.test(trimmed) || MULTI_URL_RE.test(trimmed)) {
    return { allowed: false, reason: 'Spam or repeated promotional links are not allowed' };
  }
  if (BLOCKED_TERMS_RE.test(trimmed)) {
    return { allowed: false, reason: 'Abusive or profane language is not allowed' };
  }
  return { allowed: true, reason: '' };
}

export async function moderateChatMessage(text) {
  const localResult = runLocalModeration(text);
  if (!localResult.allowed) {
    return localResult;
  }

  const raw = await callLLM({
    systemPrompt:
      'You moderate live cricket fan chat. Reply ONLY with JSON: {"allowed": boolean, "reason": "short reason if blocked, else empty string"}. Block hate speech, slurs, harassment, threats, explicit content, or spam. Allow normal sports banter.',
    userPrompt: `Message: ${JSON.stringify(text.trim())}`,
    temperature: 0,
    maxOutputTokens: 80,
    jsonMode: true,
  });

  if (!raw) {
    return localResult;
  }

  try {
    const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (typeof parsed?.allowed === 'boolean') {
      return {
        allowed: parsed.allowed,
        reason: parsed.allowed
          ? ''
          : String(parsed.reason || 'Blocked by AI moderation').slice(0, 120),
      };
    }
  } catch {
    // Fail open using local pre-check if LLM JSON is malformed
  }

  return localResult;
}
