import { Router } from 'express';
import { NewsArticle } from '../models/NewsArticle.js';
import { VideoItem } from '../models/VideoItem.js';
import { RankingEntry } from '../models/RankingEntry.js';
import { Match } from '../models/Match.js';

const router = Router();

const VALID_NEWS_CATEGORIES = new Set([
  'Latest',
  'Match Report',
  'Editorials',
  'IPL',
  'International',
  'Women',
]);
const VALID_RANKING_FORMATS = new Set(['TEST', 'ODI', 'T20']);
const VALID_RANKING_CATEGORIES = new Set(['Teams', 'Batters', 'Bowlers', 'All-rounders']);
const VALID_GENDERS = new Set(['Men', 'Women']);

const TEAM_LABELS = {
  IND: 'India',
  AUS: 'Australia',
  ENG: 'England',
  SA: 'South Africa',
  NZ: 'New Zealand',
  SL: 'Sri Lanka',
  PAK: 'Pakistan',
  WI: 'West Indies',
  MI: 'Mumbai Indians',
  CSK: 'Chennai Super Kings',
  RCB: 'Royal Challengers Bengaluru',
  KKR: 'Kolkata Knight Riders',
  MUM: 'Mumbai',
  DEL: 'Delhi',
  INDW: 'India Women',
  AUSW: 'Australia Women',
  ENGW: 'England Women',
  SAW: 'South Africa Women',
  NZW: 'New Zealand Women',
};

function deriveSeriesName(match) {
  if (match.series) {
    return match.series;
  }
  if (match.matchId === 'demo') {
    return 'IND vs AUS Live Showcase 2026';
  }
  if (match.matchId.includes('t20-1') && match.teams?.home === 'MI') {
    return 'Indian T20 League Classics';
  }
  if (match.matchId === 'upcoming-t20-2') {
    return 'Indian T20 League Classics';
  }
  if (match.matchId === 'completed-odi-1') {
    return 'England Tour of India 2026';
  }
  if (match.matchId === 'completed-test-1') {
    return 'Border-Gavaskar Trophy 2026';
  }
  if (match.matchId === 'upcoming-t20-1') {
    return 'South Africa Tour of India 2026';
  }
  if (match.matchId === 'upcoming-odi-1') {
    return 'New Zealand Tour of Australia 2026';
  }
  if (match.matchId === 'upcoming-test-1') {
    return 'India Tour of England 2026';
  }
  return `${match.teams?.home || ''} vs ${match.teams?.away || ''} (${match.format})`;
}

router.get('/news', async (req, res) => {
  try {
    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 50) : 10;

    const filter = {};
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    if (category && category !== 'All') {
      if (!VALID_NEWS_CATEGORIES.has(category)) {
        return res.status(400).json({ error: 'Invalid news category' });
      }
      filter.category = category;
    }

    const [articles, featuredDoc] = await Promise.all([
      NewsArticle.find(filter).select('-__v').sort({ publishedAt: -1 }).limit(limit).lean(),
      NewsArticle.findOne({ isFeatured: true }).select('-__v').sort({ publishedAt: -1 }).lean(),
    ]);

    return res.status(200).json({
      featured: featuredDoc || articles[0] || null,
      articles,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load news' });
  }
});

router.get('/news/:articleId', async (req, res) => {
  try {
    const article = await NewsArticle.findOne({ articleId: req.params.articleId })
      .select('-__v')
      .lean();
    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }
    return res.status(200).json(article);
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load article' });
  }
});

router.get('/videos', async (req, res) => {
  try {
    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 24) : 6;

    const videos = await VideoItem.find({})
      .select('-__v')
      .sort({ publishedAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({ videos });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load videos' });
  }
});

router.get('/rankings', async (req, res) => {
  try {
    const format = String(req.query.format || 'T20').toUpperCase();
    const category = String(req.query.category || 'Teams');
    const gender = String(req.query.gender || 'Men');

    if (!VALID_RANKING_FORMATS.has(format)) {
      return res.status(400).json({ error: 'Invalid ranking format' });
    }
    if (!VALID_RANKING_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Invalid ranking category' });
    }
    if (!VALID_GENDERS.has(gender)) {
      return res.status(400).json({ error: 'Invalid gender filter' });
    }

    const rankings = await RankingEntry.find({ format, category, gender })
      .select('-__v')
      .sort({ rank: 1 })
      .limit(10)
      .lean();

    return res.status(200).json({
      format,
      category,
      gender,
      rankings,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load rankings' });
  }
});

router.get('/series', async (_req, res) => {
  try {
    const matches = await Match.find({}).select('-__v').sort({ startTime: -1 }).lean();
    const grouped = new Map();

    for (const match of matches) {
      const seriesName = deriveSeriesName(match);
      if (!grouped.has(seriesName)) {
        grouped.set(seriesName, {
          seriesId: seriesName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: seriesName,
          format: match.format || 'T20',
          status: match.status,
          matches: [],
        });
      }
      const bucket = grouped.get(seriesName);
      bucket.matches.push(match);
      if (match.status === 'live') {
        bucket.status = 'live';
      } else if (match.status === 'upcoming' && bucket.status === 'completed') {
        bucket.status = 'upcoming';
      }
    }

    const series = Array.from(grouped.values()).map((item) => ({
      ...item,
      matchCount: item.matches.length,
    }));

    return res.status(200).json({ series });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load series' });
  }
});

router.get('/teams', async (_req, res) => {
  try {
    const [matches, teamRankings] = await Promise.all([
      Match.find({}).select('-__v').sort({ startTime: -1 }).lean(),
      RankingEntry.find({ category: 'Teams' }).select('-__v').lean(),
    ]);

    const teamMap = new Map();

    function ensureTeam(code, gender = 'Men', explicitName = '') {
      if (!code) {
        return null;
      }
      const key = `${gender}:${code}`;
      if (!teamMap.has(key)) {
        teamMap.set(key, {
          code,
          name: explicitName || TEAM_LABELS[code] || code,
          gender,
          formats: new Set(),
          recentResult: '',
          upcomingMatch: '',
          bestRank: null,
        });
      }
      return teamMap.get(key);
    }

    for (const match of matches) {
      const home = ensureTeam(match.teams?.home, 'Men');
      const away = ensureTeam(match.teams?.away, 'Men');
      for (const t of [home, away]) {
        if (!t) {
          continue;
        }
        t.formats.add(match.format || 'T20');
        if (match.status === 'completed' && match.resultSummary && !t.recentResult) {
          t.recentResult = `${match.title}: ${match.resultSummary}`;
        }
        if (match.status === 'upcoming' && !t.upcomingMatch) {
          t.upcomingMatch = match.title;
        }
      }
    }

    for (const r of teamRankings) {
      const t = ensureTeam(r.team, r.gender, r.name);
      if (!t) {
        continue;
      }
      t.formats.add(r.format);
      if (!t.bestRank || r.rank < t.bestRank.rank) {
        t.bestRank = { format: r.format, rank: r.rank, rating: r.rating };
      }
    }

    const teams = Array.from(teamMap.values()).map((t) => ({
      code: t.code,
      name: t.name,
      gender: t.gender,
      formats: Array.from(t.formats),
      recentResult: t.recentResult,
      upcomingMatch: t.upcomingMatch,
      bestRank: t.bestRank,
    }));

    return res.status(200).json({ teams });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load teams' });
  }
});

export default router;
