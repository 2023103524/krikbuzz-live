import { Router } from 'express';
import { Player } from '../models/Player.js';
import { Match } from '../models/Match.js';
import { slugifyPlayerName } from '../config/seedPlayers.js';
import {
  buildLiveScorecard,
  getBallsForMatchInnings,
} from '../services/matchDetailService.js';

const router = Router();

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolvePlayer(identifier) {
  const raw = decodeURIComponent(String(identifier || '')).trim();
  const slug = slugifyPlayerName(raw);

  let player = await Player.findOne({ playerId: slug }).select('-__v').lean();
  if (player) return player;

  const rx = new RegExp(`^${escapeRegex(raw)}$`, 'i');
  player = await Player.findOne({
    $or: [{ shortName: rx }, { name: rx }],
  })
    .select('-__v')
    .lean();
  if (player) return player;

  const partialRx = new RegExp(escapeRegex(raw.split(/\s+/).pop() || raw), 'i');
  return Player.findOne({
    $or: [{ name: partialRx }, { shortName: partialRx }],
  })
    .select('-__v')
    .lean();
}

router.get('/', async (req, res) => {
  try {
    const filter = {};
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const team = typeof req.query.team === 'string' ? req.query.team.trim().toUpperCase() : '';
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { shortName: rx }, { country: rx }];
    }
    if (team) {
      filter.teamCode = team;
    }
    if (role) {
      filter.role = role;
    }

    const players = await Player.find(filter).select('-__v').sort({ name: 1 }).limit(100).lean();
    return res.status(200).json({ players });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load players' });
  }
});

router.get('/by-name/:name', async (req, res) => {
  try {
    const player = await resolvePlayer(req.params.name);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }
    return res.status(200).json({ player });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to lookup player' });
  }
});

router.get('/:playerId', async (req, res) => {
  try {
    const player = await resolvePlayer(req.params.playerId);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }
    return res.status(200).json({ player });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load player profile' });
  }
});

router.get('/:playerId/match/:matchId', async (req, res) => {
  try {
    const { playerId, matchId } = req.params;
    const [player, match] = await Promise.all([
      resolvePlayer(playerId),
      Match.findOne({ matchId }).select('-__v').lean(),
    ]);

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const candidateNames = new Set(
      [player?.name, player?.shortName, decodeURIComponent(playerId)]
        .filter(Boolean)
        .map((n) => n.toLowerCase())
    );
    const matchesPlayer = (n) => {
      if (!n) return false;
      const lower = n.toLowerCase();
      if (candidateNames.has(lower)) return true;
      const last = lower.split(/\s+/).pop();
      return Array.from(candidateNames).some((c) => c.endsWith(last));
    };

    const scorecard = await buildLiveScorecard(match);
    let batting = null;
    let bowling = null;

    for (const inn of scorecard) {
      if (!batting) {
        const foundBat = (inn.batting || []).find((b) => matchesPlayer(b.name));
        if (foundBat) batting = { ...foundBat, team: inn.shortName || inn.team, innings: inn.innings };
      }
      if (!bowling) {
        const foundBowl = (inn.bowling || []).find((bw) => matchesPlayer(bw.name));
        if (foundBowl) bowling = { ...foundBowl, team: inn.shortName || inn.team, innings: inn.innings };
      }
    }

    const totalInn = Math.max(match.innings || 1, (match.inningsScores || []).length, 2);
    const allInningsBalls = [];
    for (let i = 1; i <= totalInn; i += 1) {
      const innBalls = await getBallsForMatchInnings(match, i);
      allInningsBalls.push(...innBalls);
    }

    const playerBalls = allInningsBalls
      .filter((b) => matchesPlayer(b.batter) || matchesPlayer(b.bowler))
      .sort((a, b) => b.seq - a.seq);

    const facedBalls = playerBalls.filter((b) => matchesPlayer(b.batter));
    const bowledBalls = playerBalls.filter((b) => matchesPlayer(b.bowler));

    const battingBreakdown = {
      sixes: facedBalls.filter((b) => b.outcome === '6').length,
      fours: facedBalls.filter((b) => b.outcome === '4').length,
      twos: facedBalls.filter((b) => b.outcome === '2').length,
      ones: facedBalls.filter((b) => b.outcome === '1').length,
      dots: facedBalls.filter((b) => b.outcome === '0').length,
    };

    const fallbackPlayer = player || {
      playerId: slugifyPlayerName(playerId),
      name: decodeURIComponent(playerId),
      shortName: decodeURIComponent(playerId),
      country: 'International',
      teamCode: batting?.team || bowling?.team || '',
      role: bowling && !batting ? 'Bowler' : 'Batter',
    };

    return res.status(200).json({
      player: fallbackPlayer,
      match: {
        matchId: match.matchId,
        title: match.title,
        series: match.series,
        format: match.format,
        status: match.status,
        resultSummary: match.resultSummary,
      },
      batting,
      bowling,
      battingBreakdown,
      facedCount: facedBalls.length,
      bowledCount: bowledBalls.length,
      balls: playerBalls.slice(0, 40),
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load player match performance' });
  }
});

export default router;
