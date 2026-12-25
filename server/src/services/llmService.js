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
  let legalCount = 0;
  const batterMap = new Map();
  const bowlerMap = new Map();

  for (const b of sourceBalls) {
    const isWide = b.outcome === 'WD';
    const isNoBall = b.outcome === 'NB';
    if (!isWide && !isNoBall) legalCount += 1;
    if (b.outcome === '4') fours += 1;
    if (b.outcome === '6') sixes += 1;
    if (b.outcome === '0') dots += 1;
    extras += b.extras || 0;

    if (b.batter) {
      const prev = batterMap.get(b.batter) || { name: b.batter, runs: 0, balls: 0, fours: 0, sixes: 0 };
      if (!isWide) prev.balls += 1;
      if (!isWide && !isNoBall) {
        prev.runs += b.runs || 0;
        if (b.outcome === '4') prev.fours += 1;
        if (b.outcome === '6') prev.sixes += 1;
      }
      batterMap.set(b.batter, prev);
    }

    if (b.bowler) {
      const prev = bowlerMap.get(b.bowler) || { name: b.bowler, runs: 0, wickets: 0, legalBalls: 0 };
      prev.runs += b.runs || 0;
      if (b.isWicket) prev.wickets += 1;
      if (!isWide && !isNoBall) prev.legalBalls += 1;
      bowlerMap.set(b.bowler, prev);
    }
  }

  const topBatter =
    [...batterMap.values()].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0] || null;
  const topBowler =
    [...bowlerMap.values()].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0] || null;
  const lastBoundary = [...ordered].reverse().find((b) => b.outcome === '4' || b.outcome === '6') || null;
  const lastWicket = [...ordered].reverse().find((b) => b.isWicket || b.outcome === 'W') || null;

  return {
    ordered,
    inningsBalls: sourceBalls,
    legalCount,
    fours,
    sixes,
    dots,
    extras,
    topBatter,
    topBowler,
    lastBoundary,
    lastWicket,
  };
}

function buildMatchContext(match, orderedBalls, facts) {
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';

  const header = [
    `Match: ${match.title} (${match.format || 'T20'})`,
    `Teams: ${match.teams?.home || 'HOME'} vs ${match.teams?.away || 'AWAY'}`,
    `Status: ${match.status}, Innings: ${match.innings}`,
    `Batting Team: ${match.battingTeam}`,
    `Score: ${runs}/${wickets} in ${overs}.${balls} overs (CRR: ${crr})`,
    `Target: ${match.target ?? 'None'}`,
    `Innings Totals Computed From Stored Balls: Fours=${facts.fours}, Sixes=${facts.sixes}, Dots=${facts.dots}, Extras=${facts.extras}, DeliveriesRecorded=${facts.inningsBalls.length}`,
    facts.topBatter
      ? `Top In-Match Batter: ${facts.topBatter.name} (${facts.topBatter.runs} runs off ${facts.topBatter.balls} balls, ${facts.topBatter.fours}x4, ${facts.topBatter.sixes}x6)`
      : 'Top In-Match Batter: None yet',
    facts.topBowler
      ? `Top In-Match Bowler: ${facts.topBowler.name} (${facts.topBowler.wickets} wkts for ${facts.topBowler.runs} runs in ${Math.floor(facts.topBowler.legalBalls / 6)}.${facts.topBowler.legalBalls % 6} ov)`
      : 'Top In-Match Bowler: None yet',
    `Last 6 balls: ${(match.lastSixBalls || []).join(', ') || 'None'}`,
    `Latest seq: ${match.lastSeq}`,
  ].join('\n');

  const lines = orderedBalls.map(
    (b) =>
      `seq #${b.seq} (${b.over}.${b.ballInOver}): ${b.bowler} to ${b.batter} -> ${b.outcome} (${b.runs} runs) | ${b.commentary}`
  );

  return `${header}\n\nRecent Deliveries (oldest to newest):\n${
    lines.length > 0 ? lines.join('\n') : 'No deliveries recorded yet.'
  }`;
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

function buildFallbackAnswer({ match, orderedBalls, facts, question }) {
  const q = question.toLowerCase();
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';
  const latestBall = orderedBalls[orderedBalls.length - 1];

  if (isOutOfScopeQuestion(q)) {
    return `I cannot answer that because that information is not available in the stored live match data. Currently, ${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs (CRR ${crr}).`;
  }

  if (q.includes('top scorer') || q.includes('highest scorer') || q.includes('most runs') || q.includes('top batter')) {
    if (!facts.topBatter) {
      return `No batter statistics are recorded in the stored deliveries yet for ${match.title}.`;
    }
    return `Based on stored deliveries, ${facts.topBatter.name} is the leading scorer in this innings with ${facts.topBatter.runs} runs off ${facts.topBatter.balls} balls (${facts.topBatter.fours} fours, ${facts.topBatter.sixes} sixes).`;
  }

  if (q.includes('most wickets') || q.includes('top bowler') || q.includes('best bowler')) {
    if (!facts.topBowler) {
      return `No bowler statistics are recorded in the stored deliveries yet for ${match.title}.`;
    }
    return `Based on stored deliveries, ${facts.topBowler.name} leads the bowling with ${facts.topBowler.wickets} wicket(s) for ${facts.topBowler.runs} runs.`;
  }

  if (q.includes('extra') || q.includes('wide') || q.includes('no ball')) {
    return `${facts.extras} extra run(s) have been conceded across the ${facts.inningsBalls.length} stored deliveries in this innings (${match.battingTeam} ${runs}/${wickets}).`;
  }

  if (q.includes('how many four') || q.includes('how many six') || q.includes('how many boundar')) {
    return `From the stored deliveries in this innings, ${match.battingTeam} has hit ${facts.fours} four(s) and ${facts.sixes} six(es).`;
  }

  if (q.includes('boundary') || q.includes('four') || q.includes('six')) {
    if (!facts.lastBoundary) {
      return `No boundaries (4 or 6) appear in the stored deliveries so far. Current score: ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls}).`;
    }
    return `The last boundary was a ${facts.lastBoundary.outcome === '6' ? 'SIX' : 'FOUR'} hit by ${facts.lastBoundary.batter} off ${facts.lastBoundary.bowler} on ball ${facts.lastBoundary.over}.${facts.lastBoundary.ballInOver} (seq #${facts.lastBoundary.seq}).`;
  }

  if (q.includes('wicket') || q.includes('out')) {
    if (!facts.lastWicket) {
      return `No wickets have fallen in the stored deliveries so far. ${match.battingTeam} is ${runs}/${wickets} (${overs}.${balls}).`;
    }
    return `The last wicket fell on ball ${facts.lastWicket.over}.${facts.lastWicket.ballInOver} (seq #${facts.lastWicket.seq}): ${facts.lastWicket.batter} dismissed off ${facts.lastWicket.bowler}.`;
  }

  if (q.includes('last over') || q.includes('recent')) {
    const tail = orderedBalls.slice(-6);
    if (tail.length === 0) {
      return `No deliveries have been bowled yet in ${match.title}.`;
    }
    const summary = tail.map((b) => `${b.over}.${b.ballInOver}: ${b.outcome}`).join(', ');
    return `Recent deliveries: ${summary}. Score is ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls}, CRR ${crr}).`;
  }

  if (!latestBall) {
    return `${match.battingTeam} is ${runs}/${wickets} (${overs}.${balls} overs, CRR ${crr}). No deliveries recorded yet.`;
  }

  return `${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs (CRR ${crr}). Last ball (${latestBall.over}.${latestBall.ballInOver}, seq #${latestBall.seq}): ${latestBall.bowler} to ${latestBall.batter} — ${latestBall.outcome}.`;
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

  const context = buildMatchContext(match, orderedRecent.slice(-25), facts);

  const llmAnswer = await callLLM({
    systemPrompt:
      'You are Krikbuzz Live Match AI. Answer strictly from the provided stored live match facts and deliveries in 1 to 3 concise sentences. NEVER invent any numbers, averages, weather, historical records, or future predictions. If the stored data cannot answer the question, explicitly say you do not have that information in the stored live match data.',
    userPrompt: `LIVE MATCH CONTEXT:\n${context}\n\nUSER QUESTION: ${question}`,
    temperature: 0.1,
    maxOutputTokens: 180,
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
