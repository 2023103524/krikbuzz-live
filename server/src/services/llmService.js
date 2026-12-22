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

function buildMatchContext(match, orderedBalls) {
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';

  const header = [
    `Match: ${match.title}`,
    `Teams: ${match.teams?.home || 'HOME'} vs ${match.teams?.away || 'AWAY'}`,
    `Status: ${match.status}, Innings: ${match.innings}`,
    `Batting Team: ${match.battingTeam}`,
    `Score: ${runs}/${wickets} in ${overs}.${balls} overs (CRR: ${crr})`,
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

function buildFallbackAnswer({ match, orderedBalls, question }) {
  const q = question.toLowerCase();
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';
  const latestBall = orderedBalls[orderedBalls.length - 1];

  const outOfScopeKeywords = [
    'world cup',
    '2011',
    '2019',
    '2023',
    'career',
    'ipl',
    'who will win',
    'predict',
    'weather',
    'stadium',
    'umpire',
    'captain',
  ];
  if (outOfScopeKeywords.some((kw) => q.includes(kw))) {
    return `That information is not available in the current live match feed. Currently, ${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs (seq #${match.lastSeq}).`;
  }

  if (q.includes('boundary') || q.includes('four') || q.includes('six')) {
    const lastBoundary = [...orderedBalls]
      .reverse()
      .find((b) => b.outcome === '4' || b.outcome === '6');
    if (!lastBoundary) {
      return `No boundaries (4 or 6) appear in the last ${orderedBalls.length} deliveries. Current score: ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls}).`;
    }
    return `The last boundary was a ${lastBoundary.outcome === '6' ? 'SIX' : 'FOUR'} hit by ${lastBoundary.batter} off ${lastBoundary.bowler} on ball ${lastBoundary.over}.${lastBoundary.ballInOver} (seq #${lastBoundary.seq}).`;
  }

  if (q.includes('wicket') || q.includes('out')) {
    const lastWicket = [...orderedBalls].reverse().find((b) => b.isWicket || b.outcome === 'W');
    if (!lastWicket) {
      return `No wickets fell in the last ${orderedBalls.length} deliveries. ${match.battingTeam} is ${runs}/${wickets} (${overs}.${balls}).`;
    }
    return `The last wicket fell on ball ${lastWicket.over}.${lastWicket.ballInOver} (seq #${lastWicket.seq}): ${lastWicket.batter} dismissed off ${lastWicket.bowler}.`;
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

export async function answerMatchQuestion({ match, recentBalls, question }) {
  const orderedBalls = [...recentBalls].sort((a, b) => a.seq - b.seq);
  const context = buildMatchContext(match, orderedBalls);

  const llmAnswer = await callLLM({
    systemPrompt:
      'You are Krikbuzz Live Match AI. Answer strictly from the provided live match context in 1 to 3 concise, factual sentences. Never guess or fabricate facts. If the user asks about anything not present in the context (such as future outcomes, historical tournaments, or career stats), explicitly say that information is not available in the current live match feed.',
    userPrompt: `LIVE MATCH CONTEXT:\n${context}\n\nUSER QUESTION: ${question}`,
    temperature: 0.2,
    maxOutputTokens: 180,
  });

  if (llmAnswer) {
    return {
      answer: llmAnswer,
      source: 'llm',
      contextBallCount: recentBalls.length,
    };
  }

  return {
    answer: buildFallbackAnswer({ match, orderedBalls, question }),
    source: 'fallback',
    contextBallCount: recentBalls.length,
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
