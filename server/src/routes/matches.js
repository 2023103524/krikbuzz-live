import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { VALID_FORMATS } from '../services/formatRules.js';
import { switchDemoFormat } from '../services/ballSimulator.js';
import {
  buildAvatarLookup,
  buildLiveScorecard,
  buildLiveTabSummary,
  buildOversSummary,
  buildMatchGraphs,
  buildHighlightsForInnings,
  buildFullCommentary,
} from '../services/matchDetailService.js';

const router = Router();
const VALID_STATUSES = new Set(['upcoming', 'live', 'innings_break', 'completed']);

router.get('/', async (req, res) => {
  try {
    const filter = {};
    const { status, format } = req.query;

    if (status !== undefined) {
      if (!VALID_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid status filter' });
      }
      filter.status = status;
    }

    if (format !== undefined) {
      const upperFormat = String(format).toUpperCase();
      if (!VALID_FORMATS.includes(upperFormat)) {
        return res.status(400).json({ error: 'Invalid format filter' });
      }
      filter.format = upperFormat;
    }

    let sort = { startTime: -1, createdAt: -1 };
    if (filter.status === 'upcoming') {
      sort = { startTime: 1 };
    } else if (filter.status === 'completed') {
      sort = { startTime: -1 };
    }

    const matches = await Match.find(filter).select('-__v').sort(sort).lean();
    return res.status(200).json(matches);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch matches' });
  }
});

router.post('/demo/format', async (req, res) => {
  try {
    const rawFormat = req.body?.format;
    const format = typeof rawFormat === 'string' ? rawFormat.trim().toUpperCase() : '';
    if (!VALID_FORMATS.includes(format)) {
      return res.status(400).json({ error: 'format must be one of: T20, ODI, TEST' });
    }

    const match = await switchDemoFormat(format);
    return res.status(200).json(match);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to switch demo format' });
  }
});

router.get('/:matchId', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId })
      .select('-__v')
      .lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (match.playerOfTheMatch?.name && !match.playerOfTheMatch.avatarUrl) {
      const avatarMap = await buildAvatarLookup([match.playerOfTheMatch.name]);
      const avatarUrl = avatarMap.get(match.playerOfTheMatch.name) || '';
      if (avatarUrl) {
        match.playerOfTheMatch = { ...match.playerOfTheMatch, avatarUrl };
      }
    }
    return res.status(200).json(match);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch match' });
  }
});

router.get('/:matchId/balls', async (req, res) => {
  try {
    const { matchId } = req.params;
    const match = await Match.findOne({ matchId }).select('lastSeq').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (req.query.afterSeq !== undefined) {
      const afterSeq = Number(req.query.afterSeq);
      if (!Number.isFinite(afterSeq) || afterSeq < 0) {
        return res.status(400).json({ error: 'afterSeq must be a non-negative number' });
      }

      const balls = await Ball.find({ matchId, seq: { $gt: afterSeq } })
        .select('-__v')
        .sort({ seq: 1 })
        .lean();

      return res.status(200).json({
        matchId,
        balls,
        lastSeq: match.lastSeq,
      });
    }

    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 30;

    const balls = await Ball.find({ matchId })
      .select('-__v')
      .sort({ seq: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      matchId,
      balls,
      lastSeq: match.lastSeq,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch match balls' });
  }
});

router.get('/:matchId/scorecard', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const innings = await buildLiveScorecard(match);
    return res.status(200).json({
      matchId: match.matchId,
      resultSummary: match.resultSummary || '',
      innings,
      scorecard: innings,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load scorecard' });
  }
});

router.get('/:matchId/live-summary', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const summary = await buildLiveTabSummary(match);
    return res.status(200).json({
      matchId: match.matchId,
      ...summary,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load live summary' });
  }
});

router.get('/:matchId/squads', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId })
      .select('matchId teams squads')
      .lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const home = match.squads?.home || [];
    const away = match.squads?.away || [];
    const avatarMap = await buildAvatarLookup([
      ...home.map((p) => p.name),
      ...away.map((p) => p.name),
    ]);
    return res.status(200).json({
      matchId: match.matchId,
      teams: match.teams,
      squads: {
        home: home.map((p) => ({ ...p, avatarUrl: p.avatarUrl || avatarMap.get(p.name) || '' })),
        away: away.map((p) => ({ ...p, avatarUrl: p.avatarUrl || avatarMap.get(p.name) || '' })),
      },
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load squads' });
  }
});

router.get('/:matchId/overs', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const innings = Number(req.query.innings) || match.innings || 1;
    const overs = await buildOversSummary(match, innings);
    return res.status(200).json({ matchId: match.matchId, innings, overs });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load overs summary' });
  }
});

router.get('/:matchId/graphs', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const innings = Number(req.query.innings) || match.innings || 1;
    const bowler = typeof req.query.bowler === 'string' ? req.query.bowler : 'All';
    const batter = typeof req.query.batter === 'string' ? req.query.batter : 'All';
    const graphs = await buildMatchGraphs(match, { innings, bowler, batter });
    return res.status(200).json({ matchId: match.matchId, innings, ...graphs });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load match graphs' });
  }
});

router.get('/:matchId/highlights', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const innings = Number(req.query.innings) || match.innings || 1;
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'All';
    const highlights = await buildHighlightsForInnings(match, { innings, filter });
    return res.status(200).json({ matchId: match.matchId, innings, filter, highlights });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load match highlights' });
  }
});

router.get('/:matchId/commentary', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).select('-__v').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const innings = Number(req.query.innings) || match.innings || 1;
    const payload = await buildFullCommentary(match, { innings });
    return res.status(200).json({ matchId: match.matchId, innings, ...payload });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load full commentary' });
  }
});

export default router;
