import {
  buildCompactLiveMatchStats,
  callLLM,
  computeStructuredMatchFacts,
} from './aiService.js';

const BLOCKED_TERMS_RE =
  /\b(fuck|shit|bitch|asshole|bastard|dick|cunt|slut|whore|faggot|nigger|retard|kys|kill yourself)\b/i;
const REPEATED_CHAR_RE = /(.)\1{14,}/;
const MULTI_URL_RE = /(https?:\/\/\S+.*){2,}/i;

function extractAuthoritativeBallStats(match, ball, authoritativeStats = null) {
  const totalRuns = authoritativeStats?.totalRuns ?? ball.totalRuns ?? match.score?.runs ?? 0;
  const totalWickets = authoritativeStats?.totalWickets ?? ball.totalWickets ?? match.score?.wickets ?? 0;
  const oversStr = `${match.score?.overs ?? 0}.${match.score?.balls ?? 0}`;
  const batterRuns = authoritativeStats?.batterRuns ?? ball.batterRuns ?? null;
  const batterBalls = authoritativeStats?.batterBalls ?? ball.batterBalls ?? null;
  const bowlerFigures = authoritativeStats?.bowlerFigures ?? ball.bowlerFigures ?? '';
  const dismissalText = authoritativeStats?.dismissalText ?? ball.dismissalText ?? '';
  const extras = authoritativeStats?.extras ?? ball.extras ?? 0;

  return {
    totalRuns,
    totalWickets,
    oversStr,
    batterRuns,
    batterBalls,
    bowlerFigures,
    dismissalText,
    extras,
  };
}

const ORDINAL_WICKET_MAP = [
  { num: 1, rx: /\b(first|1st)\s+wicket\b/i },
  { num: 2, rx: /\b(second|2nd)\s+wicket\b/i },
  { num: 3, rx: /\b(third|3rd)\s+wicket\b/i },
  { num: 4, rx: /\b(fourth|4th)\s+wicket\b/i },
  { num: 5, rx: /\b(fifth|5th)\s+wicket\b/i },
  { num: 6, rx: /\b(sixth|6th)\s+wicket\b/i },
  { num: 7, rx: /\b(seventh|7th)\s+wicket\b/i },
  { num: 8, rx: /\b(eighth|8th)\s+wicket\b/i },
  { num: 9, rx: /\b(ninth|9th)\s+wicket\b/i },
  { num: 10, rx: /\b(tenth|10th)\s+wicket\b/i },
];

export function validateLLMCommentaryAgainstBall(text, { match, ball, authoritativeStats = null }) {
  const clean = String(text || '').trim();
  if (!clean) return false;
  const stats = extractAuthoritativeBallStats(match, ball, authoritativeStats);

  // Guard 1: Check wicket ordinal accuracy (e.g. never say "second wicket" when totalWickets === 1)
  for (const item of ORDINAL_WICKET_MAP) {
    if (item.rx.test(clean) && stats.totalWickets > 0 && item.num !== stats.totalWickets) {
      return false;
    }
  }

  // Guard 2: Never claim batter is out for zero / duck when they scored runs
  if (typeof stats.batterRuns === 'number' && stats.batterRuns > 0) {
    if (/\b(for zero|for 0|for a duck|on a duck|golden duck|without scoring|failed to score|nought)\b/i.test(clean)) {
      return false;
    }
  }

  // Guard 3: Never contradict the dismissal mode in dismissalText
  if (ball.isWicket || ball.outcome === 'W') {
    const dis = String(stats.dismissalText || '').toLowerCase();
    if (dis.startsWith('b ')) {
      if (/\b(caught|caught behind|stumped|lbw|leg before|run out)\b/i.test(clean)) {
        return false;
      }
    } else if (dis.startsWith('lbw')) {
      if (/\b(caught|caught behind|clean bowled|stumped|run out)\b/i.test(clean)) {
        return false;
      }
    } else if (dis.startsWith('c ')) {
      if (/\b(clean bowled|stumps shattered|off stump|leg stump|lbw|stumped|run out)\b/i.test(clean)) {
        return false;
      }
    }
  }

  return true;
}

function buildBallPromptDetails(match, ball, stats) {
  const overTag =
    ball.outcome === 'WD' || ball.outcome === 'NB'
      ? `${ball.over}.${ball.ballInOver} (${ball.outcome})`
      : `${ball.over}.${ball.ballInOver}`;
  const parts = [
    `Match: ${match.title}.`,
    `Score: ${match.battingTeam} ${stats.totalRuns}/${stats.totalWickets} (${stats.oversStr} ov).`,
    `Delivery ${overTag}: Bowler ${ball.bowler}${stats.bowlerFigures ? ` (${stats.bowlerFigures})` : ''} to Batter ${ball.batter}${
      typeof stats.batterRuns === 'number'
        ? ` (${stats.batterRuns} off ${stats.batterBalls ?? 0} balls)`
        : ''
    }.`,
    `Outcome: ${ball.outcome} (runs=${ball.runs}, extras=${stats.extras}, isWicket=${Boolean(ball.isWicket)}).`,
  ];
  if (ball.isWicket || ball.outcome === 'W') {
    parts.push(
      `Authoritative Dismissal: ${stats.dismissalText || `b ${ball.bowler}`}. This is wicket #${stats.totalWickets}.`
    );
  }
  return parts.join(' ');
}

export async function generateCommentary({ match, ball, authoritativeStats = null }) {
  const isKeyMoment =
    ball.outcome === '4' ||
    ball.outcome === '6' ||
    ball.outcome === 'W' ||
    ball.ballInOver === 6;

  if (!isKeyMoment) {
    return ball.commentary;
  }

  const stats = extractAuthoritativeBallStats(match, ball, authoritativeStats);
  const text = await callLLM({
    systemPrompt:
      'You are a live cricket TV commentator. Write 1 short, energetic broadcast sentence (max 22 words) grounded strictly in the provided authoritative delivery JSON/facts. NEVER invent a different wicket ordinal (e.g. only say 1st/2nd wicket if wicket # matches), NEVER claim a batter is out for zero/duck if batter runs > 0, and NEVER invent a dismissal mode different from Authoritative Dismissal.',
    userPrompt: buildBallPromptDetails(match, ball, stats),
    temperature: 0.3,
    maxOutputTokens: 65,
  });

  if (!text) {
    return ball.commentary;
  }

  const cleaned = text.replace(/^["']|["']$/g, '').trim();
  if (!validateLLMCommentaryAgainstBall(cleaned, { match, ball, authoritativeStats: stats })) {
    return ball.commentary;
  }
  return cleaned;
}

function buildFallbackAINote(match, ball, stats) {
  const scoreStr = `${stats.totalRuns}/${stats.totalWickets}`;
  const isExtra = ball.outcome === 'WD' || ball.outcome === 'NB';
  const overStr = isExtra
    ? `${ball.over}.${ball.ballInOver} (${ball.outcome})`
    : `${ball.over}.${ball.ballInOver}`;

  if (ball.isWicket || ball.outcome === 'W') {
    const batNote =
      typeof stats.batterRuns === 'number'
        ? ` (${stats.batterRuns}${stats.batterBalls != null ? ` off ${stats.batterBalls}b` : ''})`
        : '';
    return `Wicket #${stats.totalWickets} at ${overStr}: ${ball.bowler} removes ${ball.batter}${batNote}; ${match.battingTeam} ${scoreStr}.`;
  }
  if (ball.outcome === '6') {
    return `Maximum momentum at ${overStr}: ${ball.batter} clears the ropes off ${ball.bowler} (${scoreStr}).`;
  }
  if (ball.outcome === '4') {
    return `Crisp boundary at ${overStr}: ${ball.batter} punishes ${ball.bowler} for 4 (${scoreStr}).`;
  }
  if (isExtra) {
    return `Extra (${ball.outcome}) at ${overStr}: ${ball.bowler} concedes +${stats.extras || 1} (${scoreStr}).`;
  }
  if (ball.outcome === '0') {
    return `Tight control at ${overStr}: ${ball.bowler} builds pressure with a dot to ${ball.batter}.`;
  }
  return `Ticking over at ${overStr}: ${ball.batter} adds ${ball.runs} off ${ball.bowler} (${scoreStr}).`;
}

export async function generateOneLineAINote({ match, ball, authoritativeStats = null }) {
  const stats = extractAuthoritativeBallStats(match, ball, authoritativeStats);
  const isKeyMoment =
    ball.outcome === '4' ||
    ball.outcome === '6' ||
    ball.outcome === 'W' ||
    ball.ballInOver === 6;

  if (isKeyMoment) {
    const llmText = await callLLM({
      systemPrompt:
        'Write exactly 1 crisp commentary line (max 18 words) summarizing this cricket delivery using ONLY the exact names, score, wicket number, dismissal, and batter runs provided. Never say duck/zero if batter runs > 0.',
      userPrompt: buildBallPromptDetails(match, ball, stats),
      temperature: 0.25,
      maxOutputTokens: 55,
    });
    if (llmText) {
      const cleaned = llmText.replace(/^["']|["']$/g, '').trim();
      if (validateLLMCommentaryAgainstBall(cleaned, { match, ball, authoritativeStats: stats })) {
        return cleaned;
      }
    }
  }

  return buildFallbackAINote(match, ball, stats);
}

// Scorecard and compact LIVE_MATCH_STATS aggregation live in ./aiService.js

const OUT_OF_SCOPE_RE =
  /\b(world cup|2011|2019|2023|career|ipl salary|auction price|net worth|weather|rain|temperature|humidity|pitch report|pitch curator|upcoming schedule|off-field|ticket|umpire name|referee|coach|head to head history|breakfast|lunch|dinner|food|eat|ate|family|wife|salary|favorite|favourite)\b/i;

function isOutOfScopeQuestion(q) {
  return OUT_OF_SCOPE_RE.test(q);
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

function buildFallbackAnswer({ match, orderedBalls, facts, liveMatchStats, question }) {
  const q = question.toLowerCase().trim();
  const runs = match.score?.runs ?? 0;
  const wickets = match.score?.wickets ?? 0;
  const overs = match.score?.overs ?? 0;
  const balls = match.score?.balls ?? 0;
  const totalOvers = overs + balls / 6;
  const crr = totalOvers > 0 ? (runs / totalOvers).toFixed(2) : '0.00';
  const latestBall = orderedBalls[orderedBalls.length - 1];

  // 8. Greetings (checked early only on pure greeting phrasing)
  if (/^(hi|hello|hey|yo|hola|namaste|good morning|good evening|good afternoon)\b/.test(q)) {
    return `Hello! I'm Krikbuzz Live's Match AI. Currently ${match.battingTeam} is ${runs}/${wickets} (${overs}.${balls} ov, CRR ${crr}). Ask me about Player of the Match contenders, wickets fallen, top batters, best bowling figures, sixes/fours, run rate, or the last over!`;
  }

  // 9a. Explicit Out-of-Scope Refusal (never matches POTM or match stats)
  if (isOutOfScopeQuestion(q)) {
    return `That information isn't available in the live match data (currently ${match.battingTeam} ${runs}/${wickets} in ${overs}.${balls} ov, CRR ${crr}). I can answer questions about Player of the Match contenders, live score, player form, projections, commentary highlights, bowling figures, boundaries, and recent overs.`;
  }

  // 1. Player of the Match / Man of the Match / MVP (HIGHEST SPECIFIC DOMAIN INTENT)
  const isPotmQuery =
    /\b(player of the match|man of the match|potm|motm|mvp|best player|top performer)\b/.test(q) ||
    q.includes('who should win the award') ||
    q.includes('award winner');

  if (isPotmQuery) {
    if (match.status === 'completed' && match.playerOfTheMatch?.name) {
      const potm = match.playerOfTheMatch;
      const runner = (facts.potmCandidates || []).find((c) => c.name !== potm.name);
      return `${potm.name} is the Player of the Match (${potm.summary || 'match-winning impact'})${
        runner ? `, edging out ${runner.name} (${runner.statsSummary})` : ''
      }.`;
    }
    const candidates = liveMatchStats.potmCandidates || [];
    if (candidates.length === 0) {
      return `No deliveries are recorded yet to project a Player of the Match contender for ${match.title}.`;
    }
    const lead = candidates[0];
    const runner = candidates[1];
    return `Live projection based on performance so far: ${lead.name} is the current Player of the Match frontrunner with ${lead.statsSummary} (impact score ${lead.impactScore})${
      runner
        ? `; close behind is ${runner.name} (${runner.statsSummary}, impact ${runner.impactScore})`
        : ''
    }.`;
  }

  // 2. Individual Player Lookup
  const matchedBowler = findMatchingPlayerByName(q, facts.bowlingFigures, 'bowler');
  const matchedBatter = findMatchingPlayerByName(q, facts.battingScorecard, 'batter');
  const mom = liveMatchStats.momentum || {};
  const wktsInHand = mom.wicketsInHand ?? Math.max(0, 10 - wickets);
  const remOvers = mom.oversRemaining ?? '0.0';

  if (
    matchedBowler &&
    (q.includes('bowl') ||
      q.includes('wicket') ||
      q.includes('over') ||
      q.includes('econ') ||
      q.includes('figure'))
  ) {
    return `${matchedBowler.bowler} has bowled ${matchedBowler.overs} overs, conceding ${matchedBowler.runs} run(s) for ${matchedBowler.wickets} wicket(s) (economy ${matchedBowler.econ}, last 2 ov econ ${matchedBowler.recent2OversEcon}).`;
  }

  if (matchedBatter) {
    if (
      q.includes('fifty') ||
      q.includes('50') ||
      q.includes('century') ||
      q.includes('hundred') ||
      q.includes('reach')
    ) {
      const milestone =
        q.includes('century') || q.includes('hundred') || q.includes('100') ? 100 : 50;
      const runsShort = Math.max(0, milestone - matchedBatter.runs);
      const recentSr = matchedBatter.last12BallsSr || matchedBatter.sr;
      return `Projection based on current form: ${matchedBatter.batter} is on ${matchedBatter.runs} (${matchedBatter.balls}b, SR ${matchedBatter.sr}, last-12b SR ${recentSr})${
        matchedBatter.isOut
          ? ` — already dismissed (${matchedBatter.dismissal}).`
          : runsShort === 0
          ? ` — already past ${milestone}!`
          : `, needing ${runsShort} more run(s) with ${remOvers} overs left and ${wktsInHand} wicket(s) in hand.`
      }`;
    }

    if (
      q.includes('commentary') ||
      q.includes('describe') ||
      q.includes('saying') ||
      q.includes('playing') ||
      q.includes('shot') ||
      q.includes('how is')
    ) {
      const playerComm = (liveMatchStats.recentCommentary || [])
        .filter(
          (c) =>
            c.batter === matchedBatter.batter ||
            c.text.toLowerCase().includes(matchedBatter.batter.toLowerCase())
        )
        .slice(-2)
        .map((c) => `${c.over}: ${c.text}`)
        .join(' | ');
      return `${matchedBatter.batter} has ${matchedBatter.runs} (${matchedBatter.balls}b, ${matchedBatter.fours}x4, ${matchedBatter.sixes}x6, SR ${matchedBatter.sr}, ${
        matchedBatter.isOut ? matchedBatter.dismissal : 'not out'
      })${playerComm ? `. Commentary highlights — ${playerComm}` : ''}.`;
    }

    return `${matchedBatter.batter} has scored ${matchedBatter.runs} run(s) off ${matchedBatter.balls} ball(s) (${matchedBatter.fours}x4, ${matchedBatter.sixes}x6, SR ${matchedBatter.sr}) — currently ${
      matchedBatter.isOut ? matchedBatter.dismissal : 'not out'
    }.`;
  }

  // 3a. Best Bowler / Economy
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

  // 3b. Fall of Wickets / Last Wicket / Dismissed
  if (
    q.includes('wicket') ||
    q.includes('dismiss') ||
    q.includes('fell') ||
    /\bfow\b/.test(q) ||
    /\bgot out\b/.test(q) ||
    (/\bout\b/.test(q) && !/\bcommentary\b/.test(q))
  ) {
    if (q.includes('last wicket') || q.includes('latest wicket')) {
      if (!facts.lastWicket) {
        return `No wickets have fallen yet in this innings (${match.battingTeam} ${runs}/0 in ${overs}.${balls} overs).`;
      }
      return `The last wicket fell on ball ${facts.lastWicket.over}.${facts.lastWicket.ballInOver}: ${facts.lastWicket.batter} ${
        facts.lastWicket.dismissalText || `b ${facts.lastWicket.bowler}`
      }.`;
    }
    if (facts.fallOfWickets.length === 0) {
      return `No wickets have fallen yet; ${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs.`;
    }
    const listStr = facts.fallOfWickets
      .map((f) => `${f.batter} (${f.dismissal} at ${f.score}/${f.wicket}, ${f.overBall})`)
      .join('; ');
    return `${wickets} wicket(s) have fallen in this innings: ${listStr}.`;
  }

  // 3c. Boundaries & Extras
  const isCountQuery =
    q.includes('how many') ||
    q.includes('count') ||
    q.includes('total') ||
    q.includes('were hit') ||
    q.includes('have been hit') ||
    q.includes('scored') ||
    /\b(sixes|fours|boundaries|dots)\b/.test(q);

  if (
    isCountQuery &&
    (q.includes('six') || q.includes('four') || q.includes('boundar') || q.includes('dot'))
  ) {
    if (q.includes('dot')) {
      return `There have been ${facts.dots} dot ball(s) bowled across ${facts.inningsBalls.length} stored deliveries in this innings.`;
    }
    if (q.includes('six') && !q.includes('four') && !q.includes('boundar')) {
      return `${facts.sixes} six(es) have been hit so far in this innings by ${match.battingTeam}.`;
    }
    if (q.includes('four') && !q.includes('six') && !q.includes('boundar')) {
      return `${facts.fours} four(s) have been hit so far in this innings by ${match.battingTeam}.`;
    }
    return `In this innings so far, ${match.battingTeam} has hit ${facts.sixes} six(es) and ${facts.fours} four(s) (${
      facts.fours + facts.sixes
    } total boundaries).`;
  }

  if (q.includes('boundary') || q.includes('four') || q.includes('six')) {
    if (!facts.lastBoundary) {
      return `No boundaries (4 or 6) have been scored in this innings yet (${match.battingTeam} ${runs}/${wickets}).`;
    }
    return `The last boundary was a ${facts.lastBoundary.outcome === '6' ? 'SIX' : 'FOUR'} hit by ${facts.lastBoundary.batter} off ${facts.lastBoundary.bowler} on ball ${facts.lastBoundary.over}.${facts.lastBoundary.ballInOver}.`;
  }

  if (q.includes('extra') || q.includes('wide') || q.includes('no ball')) {
    return `${facts.extras} extra run(s) have been conceded in this innings (${facts.wides} wide(s), ${facts.noBalls} no-ball(s)).`;
  }

  // 3d. Top Scorer / Leading Batter / Strike Rate / Scorecard
  if (
    q.includes('top scorer') ||
    q.includes('highest') ||
    q.includes('leading scorer') ||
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
    const top = facts.topBatter;
    const runners = [...facts.battingScorecard]
      .sort((a, b) => b.runs - a.runs)
      .slice(1, 3)
      .map((b) => `${b.batter} ${b.runs}(${b.balls}, SR ${b.sr})`);
    const extraLine = runners.length > 0 ? ` Next: ${runners.join(', ')}.` : '';
    return `${top.batter} is the top scorer with ${top.runs} run(s) off ${top.balls} ball(s) (SR ${top.sr}).${extraLine}`;
  }

  // 4. Last Over / Last Ball / Recent Commentary
  if (q.includes('last over') || q.includes('previous over')) {
    if (liveMatchStats.lastOver) {
      const lo = liveMatchStats.lastOver;
      return `Over ${lo.over} yielded ${lo.runs} run(s) and ${lo.wickets} wicket(s) [${lo.balls.join(', ')}]. ${match.battingTeam} stand at ${runs}/${wickets} (${overs}.${balls} ov, CRR ${crr}).`;
    }
    return `No completed or active over deliveries are stored yet for ${match.title}.`;
  }

  if (q.includes('last ball')) {
    if (liveMatchStats.lastBall) {
      return `Last ball — ${liveMatchStats.lastBall}. Score is ${match.battingTeam} ${runs}/${wickets} (${overs}.${balls}, CRR ${crr}).`;
    }
    return `No deliveries have been bowled yet in ${match.title}.`;
  }

  if (
    q.includes('commentary') ||
    q.includes('describe') ||
    q.includes('saying') ||
    q.includes('what happened') ||
    q.includes('playing') ||
    q.includes('shot')
  ) {
    const commentaryPool = liveMatchStats.recentCommentary || [];
    const chosen = commentaryPool.slice(-3);
    if (chosen.length === 0) {
      return `No delivery commentary notes are stored yet for ${match.title}.`;
    }
    const digest = chosen.map((c) => `${c.over}: ${c.text}`).join(' | ');
    return `Recent commentary highlights — ${digest}`;
  }

  if (q.includes('recent') || q.includes('overs')) {
    if (facts.last3OversSummary.length > 0 && q.includes('overs')) {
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

  // 5. Win Prediction / Who Will Win (strictly requires win/probability/chase wording — NEVER bare "will")
  const isWinPrediction =
    /\b(who will win|win probability|chance of winning|likely to win|who wins|win this match|win the match)\b/.test(
      q
    ) ||
    (/\bcan\b/.test(q) && /\bwin\b/.test(q)) ||
    (/\bchase\b/.test(q) && /\b(win|make|pull|get|complete)\b/.test(q));

  if (isWinPrediction) {
    if (match.target) {
      const need = Math.max(0, match.target - runs);
      const rrrNum = liveMatchStats.rrr ?? Number(crr);
      const crrNum = Number(crr);
      const advantage =
        wktsInHand >= 5 && crrNum >= rrrNum - 1
          ? `${match.battingTeam} hold the edge`
          : wktsInHand <= 3 || rrrNum - crrNum > 3
          ? 'the bowling side holds the upper hand'
          : 'the chase is evenly poised';
      return `Projection based on current form: ${advantage} — ${match.battingTeam} need ${need} off ${remOvers} overs (RRR ${rrrNum} vs CRR ${crr}, last 3 ov RR ${mom.last3OversRR}) with ${wktsInHand} wicket(s) in hand.`;
    }
    const projCrr = mom.projectedScoreAtCRR ?? Math.round(runs + 5 * Number(crr));
    const battingEdge =
      Number(crr) >= 8.5 && wktsInHand >= 6
        ? `${match.battingTeam} have strong batting momentum`
        : wktsInHand <= 4
        ? 'the bowling side has built strong control with early breakthroughs'
        : 'the contest is evenly balanced';
    return `Projection based on current form: ${battingEdge} in Innings ${
      match.innings || 1
    } (${match.battingTeam} ${runs}/${wickets} in ${overs}.${balls} ov, CRR ${crr}, projecting ~${projCrr} with ${wktsInHand} wicket(s) in hand).`;
  }

  // 6. Score Projection / Final Total (strictly requires total/projected/score wording — NEVER bare "will")
  const isScoreProjection =
    /\b(projected score|final score|projected total|final total|on pace|how many runs will|total do you predict)\b/.test(
      q
    ) ||
    (/\b(predict|proj|forecast)\b/.test(q) && /\b(score|total|runs)\b/.test(q));

  if (isScoreProjection) {
    const projCrr = mom.projectedScoreAtCRR ?? Math.round(runs + 5 * Number(crr));
    const projRecent = mom.projectedScoreAtRecentRR ?? projCrr;
    const lowProj = Math.min(projCrr, projRecent);
    const highProj = Math.max(projCrr, projRecent);
    return `Projection based on current form: ${match.battingTeam} (${runs}/${wickets} in ${overs}.${balls} ov, CRR ${crr}, last 3 ov RR ${mom.last3OversRR}) are on pace for ${
      lowProj === highProj ? `around ${projCrr}` : `${lowProj}–${highProj}`
    } with ${wktsInHand} wicket(s) in hand and ${remOvers} overs remaining.`;
  }

  // 7. Current Score / CRR / Target / RRR / Toss / Venue
  if (
    q.includes('target') ||
    q.includes('chase') ||
    q.includes('need') ||
    q.includes('required') ||
    q.includes('rrr')
  ) {
    if (match.target) {
      const need = Math.max(0, match.target - runs);
      const ballsRem = match.oversLimit
        ? Math.max(0, match.oversLimit * 6 - (overs * 6 + balls))
        : null;
      const rrr = ballsRem ? ((need / ballsRem) * 6).toFixed(2) : '—';
      return `${match.battingTeam} are chasing ${match.target}: need ${need} more run(s)${
        ballsRem !== null ? ` in ${ballsRem} ball(s) (RRR ${rrr})` : ''
      }.`;
    }
    return `This is Innings ${match.innings || 1} — no chase target is set yet (${match.battingTeam} ${runs}/${wickets}, CRR ${crr}).`;
  }

  if (q.includes('run rate') || q.includes('crr')) {
    const projected = match.oversLimit
      ? `, projected ${match.oversLimit}-over total ~${Math.round(Number(crr) * match.oversLimit)}`
      : '';
    return `${match.battingTeam}'s current run rate is ${crr} at ${runs}/${wickets} in ${overs}.${balls} overs${projected}.`;
  }

  if (q.includes('toss') || q.includes('venue') || q.includes('stadium') || q.includes('where')) {
    const tossInfo = match.toss?.winner
      ? `Toss: ${match.toss.winner} opted for ${match.toss.decision}. `
      : '';
    return `${tossInfo}${match.title} (${match.format || 'T20'}) is being played at ${
      match.venue || 'the match venue'
    }.`;
  }

  if (q.includes('score') || q.includes('status') || q.includes('summary') || q.includes('happening')) {
    return `${match.battingTeam} is ${runs}/${wickets} in ${overs}.${balls} overs (CRR ${crr})${
      facts.topBatter ? `, led by ${facts.topBatter.batter} ${facts.topBatter.runs}(${facts.topBatter.balls})` : ''
    }${latestBall ? `. Last ball (${latestBall.over}.${latestBall.ballInOver}): ${latestBall.bowler} to ${latestBall.batter} — ${latestBall.outcome}` : ''}.`;
  }

  // 9b. Generic Unmatched Prompt
  return `I can only answer questions using the stored live match data (${match.battingTeam} ${runs}/${wickets} in ${overs}.${balls} ov, CRR ${crr}, ${facts.fours} fours, ${facts.sixes} sixes). Try asking about Player of the Match contenders, wickets fallen, top batters, bowling figures, boundaries, or the last over!`;
}

export async function answerMatchQuestion({
  match,
  recentBalls,
  allBalls = null,
  question,
  fetchImpl = fetch,
}) {
  const orderedRecent = [...recentBalls].sort((a, b) => a.seq - b.seq);
  const fullPool = Array.isArray(allBalls) && allBalls.length > 0 ? allBalls : orderedRecent;
  const { liveMatchStats, facts } = buildCompactLiveMatchStats(match, fullPool);

  if (isOutOfScopeQuestion(question.toLowerCase())) {
    return {
      answer: buildFallbackAnswer({
        match,
        orderedBalls: orderedRecent,
        facts,
        liveMatchStats,
        question,
      }),
      source: 'fallback',
      groundedDeliveries: fullPool.length,
      contextBallCount: fullPool.length,
    };
  }

  const llmAnswer = await callLLM({
    systemPrompt:
      "You are Krikbuzz Live's AI match analyst. Read the user's EXACT intent carefully. If they ask for Player of the Match / Man of the Match / MVP, name the top candidate(s) from potmCandidates with their exact live stats — do NOT answer with win probability or projected team total. Use ONLY the provided LIVE_MATCH_STATS JSON (including potmCandidates, player form metrics, momentum trends, and recentCommentary) to answer the fan's question in 1–3 crisp sentences.\n- Stat questions: Cite exact numbers from the JSON.\n- Prediction questions (e.g., 'who will win?', 'projected score?', 'will Kohli reach 50?'): Make a reasoned projection clearly grounded in current run rate, wickets in hand, recent player form, and momentum—label it clearly as a projection based on current form.\n- Commentary questions (e.g., 'how is Kohli batting?', 'what did the commentary say about the last wicket?'): Synthesize tone, shot selection, and key moments directly from recentCommentary.\n- Off-topic questions (weather, off-field news, unrelated topics): Politely decline and mention what match data you can analyze.\nNever invent past statistics or player names not present in the JSON.",
    userPrompt: `LIVE_MATCH_STATS:\n${JSON.stringify(liveMatchStats)}\n\nQUESTION: ${question}`,
    temperature: 0.2,
    maxOutputTokens: 120,
    fetchImpl,
  });

  if (llmAnswer) {
    return {
      answer: llmAnswer,
      source: 'llm',
      groundedDeliveries: fullPool.length,
      contextBallCount: fullPool.length,
    };
  }

  return {
    answer: buildFallbackAnswer({
      match,
      orderedBalls: orderedRecent,
      facts,
      liveMatchStats,
      question,
    }),
    source: 'fallback',
    groundedDeliveries: fullPool.length,
    contextBallCount: fullPool.length,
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
