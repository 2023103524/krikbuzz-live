import { Router } from 'express';
import { NewsArticle } from '../models/NewsArticle.js';
import { VideoItem } from '../models/VideoItem.js';
import { RankingEntry } from '../models/RankingEntry.js';
import { Match } from '../models/Match.js';
import { Player } from '../models/Player.js';

const router = Router();

const NEWS_CATEGORY_BY_SLUG = new Map([
  ['all-stories', 'All Stories'],
  ['all', 'All Stories'],
  ['premium-editorials', 'Premium Editorials'],
  ['latest-news', 'Latest News'],
  ['topics', 'Topics'],
  ['spotlight', 'Spotlight'],
  ['opinions', 'Opinions'],
  ['specials', 'Specials'],
  ['stats-analysis', 'Stats & Analysis'],
  ['stats-&-analysis', 'Stats & Analysis'],
  ['interviews', 'Interviews'],
  ['live-blogs', 'Live Blogs'],
  ['harsha-bhogle', 'Harsha Bhogle'],
  ['latest', 'Latest'],
  ['match-report', 'Match Report'],
  ['editorials', 'Editorials'],
  ['ipl', 'IPL'],
  ['international', 'International'],
  ['women', 'Women'],
]);

const VALID_NEWS_CATEGORIES = new Set(NEWS_CATEGORY_BY_SLUG.values());
const VALID_RANKING_FORMATS = new Set(['TEST', 'ODI', 'T20']);
const VALID_RANKING_CATEGORIES = new Set(['Teams', 'Batters', 'Bowlers', 'All-rounders']);
const VALID_GENDERS = new Set(['Men', 'Women']);

function toSlug(value = '') {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const TEAM_DIRECTORY = [
  // Test Teams (12)
  { code: 'IND', name: 'India', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'AFG', name: 'Afghanistan', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'IRE', name: 'Ireland', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'PAK', name: 'Pakistan', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'AUS', name: 'Australia', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'SL', name: 'Sri Lanka', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'BAN', name: 'Bangladesh', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'ENG', name: 'England', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'WI', name: 'West Indies', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'SA', name: 'South Africa', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'ZIM', name: 'Zimbabwe', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  { code: 'NZ', name: 'New Zealand', category: 'International', subGroup: 'Test Teams', gender: 'Men' },
  // Associate Teams (12)
  { code: 'UGA', name: 'Uganda', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'MAS', name: 'Malaysia', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'NEP', name: 'Nepal', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'GER', name: 'Germany', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'NAM', name: 'Namibia', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'DEN', name: 'Denmark', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'SIN', name: 'Singapore', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'PNG', name: 'Papua New Guinea', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'KUW', name: 'Kuwait', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'VAN', name: 'Vanuatu', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'JER', name: 'Jersey', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  { code: 'OMA', name: 'Oman', category: 'International', subGroup: 'Associate Teams', gender: 'Men' },
  // Emerging International Associates (from Dec 2026 results)
  { code: 'THA', name: 'Thailand', category: 'International', subGroup: 'International Associates', gender: 'Men' },
  { code: 'UZB', name: 'Uzbekistan', category: 'International', subGroup: 'International Associates', gender: 'Men' },
  { code: 'BHR', name: 'Bahrain', category: 'International', subGroup: 'International Associates', gender: 'Men' },
  { code: 'MDV', name: 'Maldives', category: 'International', subGroup: 'International Associates', gender: 'Men' },
  { code: 'BHU', name: 'Bhutan', category: 'International', subGroup: 'International Associates', gender: 'Men' },
  // League Teams
  { code: 'MI', name: 'Mumbai Indians', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'CSK', name: 'Chennai Super Kings', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'RCB', name: 'Royal Challengers Bengaluru', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'KKR', name: 'Kolkata Knight Riders', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'MLR', name: 'Melbourne Renegades', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'HBH', name: 'Hobart Hurricanes', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'ADS', name: 'Adelaide Strikers', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'SYT', name: 'Sydney Thunder', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  { code: 'SYS', name: 'Sydney Sixers', category: 'League', subGroup: 'Franchise Leagues', gender: 'Men' },
  // Domestic Teams
  { code: 'MUM', name: 'Mumbai', category: 'Domestic', subGroup: 'Indian Domestic', gender: 'Men' },
  { code: 'DEL', name: 'Delhi', category: 'Domestic', subGroup: 'Indian Domestic', gender: 'Men' },
  // Women Teams
  { code: 'INDW', name: 'India Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'AUSW', name: 'Australia Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'ENGW', name: 'England Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'SAW', name: 'South Africa Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'NZW', name: 'New Zealand Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'WIW', name: 'West Indies Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'SLW', name: 'Sri Lanka Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'BANW', name: 'Bangladesh Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'PAKW', name: 'Pakistan Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
  { code: 'IREW', name: 'Ireland Women', category: 'Women', subGroup: 'Women International', gender: 'Women' },
].map((entry) => ({
  ...entry,
  slug: toSlug(entry.name),
}));

const TEAM_BY_CODE = new Map(TEAM_DIRECTORY.map((t) => [t.code, t]));
const TEAM_LABELS = Object.fromEntries(TEAM_DIRECTORY.map((t) => [t.code, t.name]));

function normalizeTeamCode(code = '') {
  const upper = String(code).trim().toUpperCase();
  if (upper === 'RSA') return 'SA';
  if (upper === 'RSAW') return 'SAW';
  return upper;
}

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
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 30;

    const filter = { articleId: { $not: /^demo-report-/ } };
    const rawCategory = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const resolvedCategory = rawCategory
      ? NEWS_CATEGORY_BY_SLUG.get(toSlug(rawCategory)) ||
        (VALID_NEWS_CATEGORIES.has(rawCategory) ? rawCategory : '')
      : '';

    if (rawCategory && !resolvedCategory) {
      return res.status(400).json({ error: 'Invalid news category' });
    }

    if (resolvedCategory && resolvedCategory !== 'All Stories') {
      if (resolvedCategory === 'Latest News') {
        filter.category = {
          $in: ['Latest News', 'Latest', 'Match Report', 'International', 'IPL', 'Women'],
        };
      } else if (resolvedCategory === 'Premium Editorials') {
        filter.category = { $in: ['Premium Editorials', 'Editorials'] };
      } else {
        filter.category = resolvedCategory;
      }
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
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 30) : 16;
    const filter = {};
    if (req.query.section === 'match' || req.query.section === 'featured') {
      filter.section = req.query.section;
    }
    if (typeof req.query.category === 'string' && req.query.category.trim() && req.query.category !== 'All') {
      filter.category = req.query.category.trim();
    }

    const videos = await VideoItem.find(filter)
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
      .limit(20)
      .lean();

    let playerByKey = new Map();
    if (category !== 'Teams') {
      const players = await Player.find({}).select('playerId name shortName teamCode avatarUrl').lean();
      for (const p of players) {
        playerByKey.set(p.name.toLowerCase(), p);
        if (p.shortName) playerByKey.set(p.shortName.toLowerCase(), p);
        const parts = p.name.split(/\s+/);
        if (parts.length >= 2) {
          const initialKey = `${parts[0][0]}. ${parts.slice(1).join(' ')}`.toLowerCase();
          playerByKey.set(initialKey, p);
        }
      }
    }

    const enrichedRankings = rankings.map((row) => {
      const normCode = normalizeTeamCode(row.team);
      const dirEntry = TEAM_BY_CODE.get(normCode);
      const matchedPlayer =
        category !== 'Teams' ? playerByKey.get(String(row.name || '').toLowerCase()) : null;
      return {
        ...row,
        teamSlug: dirEntry?.slug || toSlug(dirEntry?.name || row.name),
        playerId: matchedPlayer?.playerId || '',
        avatarUrl: matchedPlayer?.avatarUrl || '',
      };
    });

    return res.status(200).json({
      format,
      category,
      gender,
      rankings: enrichedRankings,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load rankings' });
  }
});

function formatSeriesDateRange(matches) {
  const validDates = matches
    .map((m) => new Date(m.startTime))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a - b);
  if (validDates.length === 0) return '2026 Season';
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const first = fmt.format(validDates[0]);
  const last = fmt.format(validDates[validDates.length - 1]);
  return first === last ? first : `${first} - ${last}`;
}

function classifySeries(matches) {
  const uniqueTeams = new Set();
  for (const m of matches) {
    if (m.teams?.home) uniqueTeams.add(m.teams.home);
    if (m.teams?.away) uniqueTeams.add(m.teams.away);
  }
  const hasLeagueCat = matches.some((m) => m.category === 'League');
  const hasDomesticCat = matches.some((m) => m.category === 'Domestic');

  if (hasLeagueCat) {
    return { seriesType: 'league', hasPointsTable: true };
  }
  if (hasDomesticCat) {
    return { seriesType: 'domestic', hasPointsTable: true };
  }
  if (uniqueTeams.size >= 3) {
    return { seriesType: 'tri-series', hasPointsTable: true };
  }
  return { seriesType: 'bilateral', hasPointsTable: false };
}

function buildSeriesMetadata(seriesName, matches) {
  const sorted = [...matches].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  const formatCounts = new Map();
  const venuesSet = new Set();
  let status = 'completed';

  for (const m of sorted) {
    const f = m.format || 'T20';
    formatCounts.set(f, (formatCounts.get(f) || 0) + 1);
    if (m.venue) venuesSet.add(m.venue);
    if (m.status === 'live') status = 'live';
    else if (m.status === 'upcoming' && status === 'completed') status = 'upcoming';
  }

  const formatParts = Array.from(formatCounts.entries()).map(
    ([f, count]) => `${count} ${f}${count === 1 ? '' : 's'}`
  );
  const dateRange = formatSeriesDateRange(sorted);
  const { seriesType, hasPointsTable } = classifySeries(sorted);
  return {
    seriesId: seriesName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
    name: seriesName,
    seriesType,
    hasPointsTable,
    format: sorted[0]?.format || 'T20',
    formats: Array.from(formatCounts.keys()),
    subtitle: `${formatParts.join(', ')} • ${dateRange}`,
    dateRange,
    venues: Array.from(venuesSet),
    status,
    matchCount: sorted.length,
    matches: sorted,
  };
}

function computeSeriesPointsTable(matches) {
  const table = new Map();
  const ensureTeam = (code) => {
    if (!code) return null;
    if (!table.has(code)) {
      table.set(code, {
        code,
        name: TEAM_LABELS[code] || code,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        nr: 0,
        points: 0,
        runsFor: 0,
        oversFor: 0,
        runsAgainst: 0,
        oversAgainst: 0,
        form: [],
      });
    }
    return table.get(code);
  };

  for (const m of matches) {
    const home = ensureTeam(m.teams?.home);
    const away = ensureTeam(m.teams?.away);
    if (m.status !== 'completed' || !home || !away) continue;

    home.played += 1;
    away.played += 1;

    const summary = String(m.resultSummary || '');
    const homeWon =
      summary.startsWith(`${home.code} `) ||
      summary.toLowerCase().startsWith(`${home.name.toLowerCase()} `);
    const awayWon =
      summary.startsWith(`${away.code} `) ||
      summary.toLowerCase().startsWith(`${away.name.toLowerCase()} `);
    const tied = summary.toLowerCase().includes('tie') || summary.toLowerCase().includes('draw');

    if (homeWon) {
      home.won += 1;
      home.points += 2;
      away.lost += 1;
      home.form.push('W');
      away.form.push('L');
    } else if (awayWon) {
      away.won += 1;
      away.points += 2;
      home.lost += 1;
      away.form.push('W');
      home.form.push('L');
    } else if (tied) {
      home.tied += 1;
      away.tied += 1;
      home.points += 1;
      away.points += 1;
      home.form.push('T');
      away.form.push('T');
    } else {
      home.nr += 1;
      away.nr += 1;
      home.points += 1;
      away.points += 1;
    }

    for (const inn of m.inningsScores || []) {
      const ov = (inn.overs || 0) + (inn.balls || 0) / 6;
      const effOv = inn.wickets >= 10 && m.oversLimit ? m.oversLimit : ov;
      if (inn.team === home.code) {
        home.runsFor += inn.runs || 0;
        home.oversFor += effOv;
        away.runsAgainst += inn.runs || 0;
        away.oversAgainst += effOv;
      } else if (inn.team === away.code) {
        away.runsFor += inn.runs || 0;
        away.oversFor += effOv;
        home.runsAgainst += inn.runs || 0;
        home.oversAgainst += effOv;
      }
    }
  }

  return Array.from(table.values())
    .map((t) => {
      const forRate = t.oversFor > 0 ? t.runsFor / t.oversFor : 0;
      const againstRate = t.oversAgainst > 0 ? t.runsAgainst / t.oversAgainst : 0;
      const nrrVal = t.oversFor > 0 && t.oversAgainst > 0 ? forRate - againstRate : 0;
      return {
        ...t,
        nrr: `${nrrVal >= 0 ? '+' : ''}${nrrVal.toFixed(3)}`,
      };
    })
    .sort((a, b) => b.points - a.points || Number(b.nrr) - Number(a.nrr));
}

function computeSeriesLeaders(matches) {
  const batMap = new Map();
  const bowlMap = new Map();
  for (const m of matches) {
    for (const inn of m.scorecard || []) {
      for (const b of inn.batting || []) {
        const prev = batMap.get(b.name) || { name: b.name, team: inn.team, runs: 0, balls: 0, innings: 0 };
        prev.runs += b.runs || 0;
        prev.balls += b.balls || 0;
        prev.innings += 1;
        batMap.set(b.name, prev);
      }
      for (const bw of inn.bowling || []) {
        const prev = bowlMap.get(bw.name) || { name: bw.name, team: inn.team, wickets: 0, runs: 0, innings: 0 };
        prev.wickets += bw.wickets || 0;
        prev.runs += bw.runs || 0;
        prev.innings += 1;
        bowlMap.set(bw.name, prev);
      }
    }
  }
  return {
    topBatters: Array.from(batMap.values()).sort((a, b) => b.runs - a.runs).slice(0, 5),
    topBowlers: Array.from(bowlMap.values()).sort((a, b) => b.wickets - a.wickets).slice(0, 5),
  };
}

router.get('/series', async (_req, res) => {
  try {
    const matches = await Match.find({}).select('-__v').sort({ startTime: 1 }).lean();
    const grouped = new Map();

    for (const match of matches) {
      const seriesName = deriveSeriesName(match);
      if (!grouped.has(seriesName)) {
        grouped.set(seriesName, []);
      }
      grouped.get(seriesName).push(match);
    }

    const series = Array.from(grouped.entries()).map(([name, items]) =>
      buildSeriesMetadata(name, items)
    );

    return res.status(200).json({ series });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load series' });
  }
});

router.get('/series/:seriesId', async (req, res) => {
  try {
    const targetSlug = String(req.params.seriesId || '').toLowerCase();
    const matches = await Match.find({}).select('-__v').sort({ startTime: 1 }).lean();
    const grouped = new Map();
    for (const match of matches) {
      const seriesName = deriveSeriesName(match);
      if (!grouped.has(seriesName)) grouped.set(seriesName, []);
      grouped.get(seriesName).push(match);
    }

    let matchedEntry = null;
    for (const [name, items] of grouped.entries()) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (slug === targetSlug || name.toLowerCase() === decodeURIComponent(targetSlug)) {
        matchedEntry = buildSeriesMetadata(name, items);
        break;
      }
    }

    if (!matchedEntry) {
      return res.status(404).json({ error: 'Series not found' });
    }

    const matchIds = matchedEntry.matches.map((m) => m.matchId);
    const [articles, videos] = await Promise.all([
      NewsArticle.find({ articleId: { $not: /^demo-report-/ } })
        .select('-__v')
        .sort({ publishedAt: -1 })
        .limit(10)
        .lean(),
      VideoItem.find({}).select('-__v').sort({ publishedAt: -1 }).limit(6).lean(),
    ]);

    const seriesNews = articles.filter(
      (a) =>
        matchIds.includes(a.relatedMatchId) ||
        a.topicTag?.toLowerCase().includes(matchedEntry.name.split(',')[0].toLowerCase())
    );

    const squadsByTeam = {};
    for (const m of matchedEntry.matches) {
      if (m.teams?.home && Array.isArray(m.squads?.home) && m.squads.home.length > 0) {
        squadsByTeam[m.teams.home] = m.squads.home;
      }
      if (m.teams?.away && Array.isArray(m.squads?.away) && m.squads.away.length > 0) {
        squadsByTeam[m.teams.away] = m.squads.away;
      }
    }

    return res.status(200).json({
      series: {
        ...matchedEntry,
        pointsTable: matchedEntry.hasPointsTable
          ? computeSeriesPointsTable(matchedEntry.matches)
          : [],
        stats: computeSeriesLeaders(matchedEntry.matches),
        squads: squadsByTeam,
        news: seriesNews.length > 0 ? seriesNews : articles.slice(0, 5),
        videos,
      },
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load series detail' });
  }
});

router.get('/teams', async (_req, res) => {
  try {
    const [matches, teamRankings] = await Promise.all([
      Match.find({}).select('-__v').sort({ startTime: -1 }).lean(),
      RankingEntry.find({ category: 'Teams' }).select('-__v').lean(),
    ]);

    const teamMap = new Map();

    function ensureTeam(rawCode, genderHint = 'Men', explicitName = '') {
      const code = normalizeTeamCode(rawCode);
      if (!code) return null;
      const dir = TEAM_BY_CODE.get(code);
      const gender =
        dir?.gender ||
        (genderHint === 'Women' || code.endsWith('W') ? 'Women' : 'Men');
      const key = `${gender}:${code}`;

      if (!teamMap.has(key)) {
        const defaultFormats =
          dir?.subGroup === 'Test Teams'
            ? ['TEST', 'ODI', 'T20']
            : dir?.category === 'League' || dir?.category === 'Domestic'
            ? ['T20']
            : ['ODI', 'T20'];
        teamMap.set(key, {
          slug: dir?.slug || toSlug(explicitName || TEAM_LABELS[code] || code),
          code,
          name: dir?.name || explicitName || TEAM_LABELS[code] || code,
          category: dir?.category || (gender === 'Women' ? 'Women' : 'International'),
          subGroup: dir?.subGroup || '',
          gender,
          formats: new Set(defaultFormats),
          recentResult: '',
          upcomingMatch: '',
          bestRank: null,
        });
      }
      return teamMap.get(key);
    }

    for (const dir of TEAM_DIRECTORY) {
      ensureTeam(dir.code, dir.gender, dir.name);
    }

    for (const match of matches) {
      const inferGender = (code) =>
        match.category === 'Women' || normalizeTeamCode(code).endsWith('W') ? 'Women' : 'Men';
      const home = ensureTeam(match.teams?.home, inferGender(match.teams?.home));
      const away = ensureTeam(match.teams?.away, inferGender(match.teams?.away));
      for (const t of [home, away]) {
        if (!t) continue;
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
      if (!t) continue;
      t.formats.add(r.format);
      if (!t.bestRank || r.rank < t.bestRank.rank) {
        t.bestRank = { format: r.format, rank: r.rank, rating: r.rating };
      }
    }

    const teams = Array.from(teamMap.values()).map((t) => ({
      slug: t.slug,
      code: t.code,
      name: t.name,
      category: t.category,
      subGroup: t.subGroup,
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

router.get('/teams/:slug', async (req, res) => {
  try {
    const rawSlug = decodeURIComponent(String(req.params.slug || '')).trim().toLowerCase();
    const normParamCode = normalizeTeamCode(rawSlug);
    const slugMatch =
      TEAM_DIRECTORY.find(
        (t) =>
          t.slug === rawSlug ||
          t.code.toLowerCase() === rawSlug ||
          t.code === normParamCode ||
          toSlug(t.name) === rawSlug
      ) || null;

    if (!slugMatch) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const [allMatches, allArticles, allVideos, dbPlayers, teamRankings] = await Promise.all([
      Match.find({}).select('-__v').sort({ startTime: 1 }).lean(),
      NewsArticle.find({ articleId: { $not: /^demo-report-/ } })
        .select('-__v')
        .sort({ publishedAt: -1 })
        .limit(30)
        .lean(),
      VideoItem.find({}).select('-__v').sort({ publishedAt: -1 }).limit(12).lean(),
      Player.find({
        $or: [
          { teamCode: slugMatch.code },
          { country: slugMatch.name },
          { teams: slugMatch.name },
        ],
      })
        .select('-__v')
        .lean(),
      RankingEntry.find({ category: 'Teams', team: slugMatch.code }).select('-__v').lean(),
    ]);

    const teamMatches = allMatches.filter((m) => {
      const home = normalizeTeamCode(m.teams?.home);
      const away = normalizeTeamCode(m.teams?.away);
      return home === slugMatch.code || away === slugMatch.code;
    });

    const liveMatches = teamMatches.filter((m) => m.status === 'live');
    const upcomingMatches = teamMatches
      .filter((m) => m.status === 'upcoming')
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    const completedMatches = teamMatches
      .filter((m) => m.status === 'completed')
      .sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

    const matchIds = new Set(teamMatches.map((m) => m.matchId));
    const keywords = [
      slugMatch.name.toLowerCase(),
      slugMatch.name.replace(/\s+women$/i, '').toLowerCase(),
      slugMatch.code.toLowerCase(),
    ].filter((k) => k.length >= 2);

    const teamArticles = allArticles.filter((a) => {
      if (matchIds.has(a.relatedMatchId)) return true;
      const haystack = `${a.title || ''} ${a.summary || ''} ${a.topicTag || ''}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    });

    const news = teamArticles.length > 0 ? teamArticles : allArticles.slice(0, 6);

    const teamVideos = allVideos.filter((v) => {
      const haystack = `${v.title || ''} ${v.summary || ''}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    });
    const videos = teamVideos.length > 0 ? teamVideos : allVideos.slice(0, 6);

    // Combine DB Player records with any extra squad members from teamMatches
    const playerMap = new Map();
    for (const p of dbPlayers) {
      playerMap.set(p.name.toLowerCase(), {
        playerId: p.playerId,
        name: p.name,
        shortName: p.shortName || p.name,
        role: p.role || 'Batter',
        battingStyle: p.battingStyle || '',
        bowlingStyle: p.bowlingStyle || '',
        avatarUrl: p.avatarUrl || '',
        careerStats: p.careerStats || null,
      });
    }
    for (const m of teamMatches) {
      const side =
        normalizeTeamCode(m.teams?.home) === slugMatch.code
          ? m.squads?.home || []
          : m.squads?.away || [];
      for (const s of side) {
        const key = String(s.name || '').toLowerCase();
        if (key && !playerMap.has(key)) {
          playerMap.set(key, {
            playerId: toSlug(s.name),
            name: s.name,
            shortName: s.name,
            role: s.role || 'Batter',
            battingStyle: '',
            bowlingStyle: '',
            avatarUrl: '',
            careerStats: null,
          });
        }
      }
    }

    const players = Array.from(playerMap.values());

    const topBatters = [...players]
      .map((p) => {
        const t20 = p.careerStats?.batting?.T20?.runs || 0;
        const odi = p.careerStats?.batting?.ODI?.runs || 0;
        const test = p.careerStats?.batting?.TEST?.runs || 0;
        return {
          playerId: p.playerId,
          name: p.name,
          avatarUrl: p.avatarUrl,
          role: p.role,
          totalRuns: t20 + odi + test,
          t20Runs: t20,
          odiRuns: odi,
          testRuns: test,
        };
      })
      .filter((p) => p.totalRuns > 0)
      .sort((a, b) => b.totalRuns - a.totalRuns)
      .slice(0, 6);

    const topBowlers = [...players]
      .map((p) => {
        const t20 = p.careerStats?.bowling?.T20?.wickets || 0;
        const odi = p.careerStats?.bowling?.ODI?.wickets || 0;
        const test = p.careerStats?.bowling?.TEST?.wickets || 0;
        return {
          playerId: p.playerId,
          name: p.name,
          avatarUrl: p.avatarUrl,
          role: p.role,
          totalWickets: t20 + odi + test,
          t20Wickets: t20,
          odiWickets: odi,
          testWickets: test,
        };
      })
      .filter((p) => p.totalWickets > 0)
      .sort((a, b) => b.totalWickets - a.totalWickets)
      .slice(0, 6);

    const title =
      slugMatch.category === 'International'
        ? `${slugMatch.name} National Cricket Team`
        : slugMatch.category === 'Women'
        ? `${slugMatch.name} National Cricket Team`
        : slugMatch.name;

    return res.status(200).json({
      team: {
        ...slugMatch,
        title,
        rankings: teamRankings,
      },
      matches: [...liveMatches, ...upcomingMatches, ...completedMatches],
      upcomingMatches,
      completedMatches,
      news,
      videos,
      players,
      stats: {
        topBatters,
        topBowlers,
      },
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load team details' });
  }
});

export default router;
