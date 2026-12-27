import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { OverPrediction } from '../models/OverPrediction.js';
import { User } from '../models/User.js';
import { VALID_FORMATS } from '../services/formatRules.js';
import { resetDemoMatch, simulateNextBall, switchDemoFormat } from '../services/ballSimulator.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { processAndBroadcastChat } from '../services/chatHelper.js';
import { handleAskMatch } from '../services/askHelper.js';
import { getTopLeaderboard } from './leaderboard.js';
import { annotateMatchesWithSeriesMeta } from '../utils/seriesClassifier.js';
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
const VALID_OVER_BUCKETS = new Set(['0-5', '6-10', '11+']);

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

    const [matches, allSeriesContext] = await Promise.all([
      Match.find(filter).select('-__v').sort(sort).lean(),
      Object.keys(filter).length > 0
        ? Match.find({}).select('series title category teams matchId format').lean()
        : Promise.resolve(null),
    ]);
    const annotated = annotateMatchesWithSeriesMeta(
      matches,
      allSeriesContext || matches
    );
    return res.status(200).json(annotated);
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
    const match = await Match.findOne({ matchId }).select('lastSeq runId').lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const runFilter = match.runId ? { runId: match.runId } : {};

    const rawSince = req.query.since !== undefined ? req.query.since : req.query.afterSeq;
    if (rawSince !== undefined) {
      const since = Number(rawSince);
      if (!Number.isFinite(since) || since < 0) {
        return res.status(400).json({ error: 'since must be a non-negative number' });
      }

      const balls = await Ball.find({ matchId, ...runFilter, seq: { $gt: since } })
        .select('-__v')
        .sort({ seq: 1 })
        .lean();

      return res.status(200).json({
        matchId,
        runId: match.runId || '',
        balls,
        lastSeq: match.lastSeq,
      });
    }

    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 30;

    const balls = await Ball.find({ matchId, ...runFilter })
      .select('-__v')
      .sort({ seq: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      matchId,
      runId: match.runId || '',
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

router.post('/:matchId/predictions', requireAuth, async (req, res) => {
  try {
    const { matchId } = req.params;
    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (match.status !== 'live') {
      return res.status(409).json({ error: 'Predictions are only open during a live match' });
    }

    const rawInnings = req.body?.innings !== undefined ? Number(req.body.innings) : match.innings || 1;
    const rawOver = Number(req.body?.over);
    const bucket = typeof req.body?.bucket === 'string' ? req.body.bucket.trim() : '';

    if (!Number.isInteger(rawInnings) || rawInnings < 1) {
      return res.status(400).json({ error: 'innings must be a positive integer' });
    }
    if (!Number.isInteger(rawOver) || rawOver < 1) {
      return res.status(400).json({ error: 'over must be a positive integer (1-based)' });
    }
    if (!VALID_OVER_BUCKETS.has(bucket)) {
      return res.status(400).json({ error: 'bucket must be one of: 0-5, 6-10, 11+' });
    }
    if (match.oversLimit && rawOver > match.oversLimit) {
      return res.status(400).json({ error: `over cannot exceed format limit (${match.oversLimit})` });
    }

    if (rawInnings < (match.innings || 1)) {
      return res.status(409).json({ error: `Innings ${rawInnings} has already completed` });
    }

    if (rawInnings === (match.innings || 1)) {
      const overIndex = rawOver - 1;
      const currentOvers = match.score?.overs ?? 0;
      const currentBalls = match.score?.balls ?? 0;
      const overAlreadyStarted =
        currentOvers > overIndex ||
        (currentOvers === overIndex && currentBalls > 0) ||
        Boolean(await Ball.exists({ matchId, innings: rawInnings, over: overIndex }));

      if (overAlreadyStarted) {
        return res.status(409).json({
          error: `Predictions locked: Over ${rawOver} has already started`,
        });
      }
    }

    const created = await OverPrediction.create({
      matchId,
      userId: req.user.id,
      innings: rawInnings,
      over: rawOver,
      bucket,
    });

    const saved = created.toObject();
    delete saved.__v;
    return res.status(201).json(saved);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Already predicted for this over' });
    }
    return res.status(500).json({ error: 'Failed to submit over prediction' });
  }
});

router.get('/:matchId/predictions/me', requireAuth, async (req, res) => {
  try {
    const { matchId } = req.params;
    const [predictions, user, pendingCount, wonCount, lostCount] = await Promise.all([
      OverPrediction.find({ matchId, userId: req.user.id })
        .select('-__v')
        .sort({ innings: -1, over: -1 })
        .limit(30)
        .lean(),
      User.findById(req.user.id).select('points').lean(),
      OverPrediction.countDocuments({ matchId, userId: req.user.id, status: 'pending' }),
      OverPrediction.countDocuments({ matchId, userId: req.user.id, status: 'won' }),
      OverPrediction.countDocuments({ matchId, userId: req.user.id, status: 'lost' }),
    ]);

    return res.status(200).json({
      matchId,
      predictions,
      totalPoints: user?.points ?? 0,
      pendingCount,
      wonCount,
      lostCount,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load over predictions' });
  }
});

router.get('/:matchId/leaderboard', async (req, res) => {
  try {
    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 50) : 10;
    const leaderboard = await getTopLeaderboard(limit);
    return res.status(200).json({ matchId: req.params.matchId, leaderboard });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

router.post('/:matchId/chat', requireAuth, async (req, res) => {
  try {
    const result = await processAndBroadcastChat({
      matchId: req.params.matchId,
      user: req.user,
      rawBody: req.body,
    });
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) {
        res.setHeader(k, v);
      }
    }
    return res.status(result.status).json(result.body);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to send chat message' });
  }
});

router.post('/:matchId/ask', async (req, res) => {
  try {
    const result = await handleAskMatch({
      matchId: req.params.matchId,
      rawQuestion: req.body?.question,
    });
    return res.status(result.status).json(result.body);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to answer match question' });
  }
});

router.post('/:matchId/reset', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (req.params.matchId !== 'demo') {
      return res.status(400).json({ error: 'Only the demo match supports live simulator reset' });
    }
    const match = await resetDemoMatch({ emitReset: true });
    if (!match) {
      return res.status(404).json({ error: 'Demo match not found' });
    }
    return res.status(200).json(match);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to reset demo match' });
  }
});

router.post('/:matchId/simulate', requireAuth, requireAdmin, async (req, res) => {
  try {
    const outcome = await simulateNextBall(req.params.matchId);
    if (!outcome) {
      return res.status(404).json({ error: 'Match not found or simulator busy' });
    }
    if (outcome.error) {
      return res.status(409).json({ error: outcome.error });
    }
    return res.status(200).json(outcome);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to simulate delivery' });
  }
});

export default router;
