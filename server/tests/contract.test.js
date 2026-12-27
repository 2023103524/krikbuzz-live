import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { WebSocket } from 'ws';

import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { User } from '../src/models/User.js';
import { OverPrediction } from '../src/models/OverPrediction.js';
import { ChatMessage } from '../src/models/ChatMessage.js';
import authRouter from '../src/routes/auth.js';
import matchesRouter from '../src/routes/matches.js';
import predictionsRouter from '../src/routes/predictions.js';
import leaderboardRouter from '../src/routes/leaderboard.js';
import chatRouter from '../src/routes/chat.js';
import askRouter from '../src/routes/ask.js';
import portalRouter from '../src/routes/portal.js';
import { VideoItem } from '../src/models/VideoItem.js';
import { NewsArticle } from '../src/models/NewsArticle.js';
import { ensureDemoMatch } from '../src/config/seedDemoMatch.js';
import { ensureRecentMatchesDec2026 } from '../src/scripts/seedRecentMatchesDec2026.js';
import { ensurePortalData } from '../src/config/seedPortalData.js';
import { initWebSocketHub, closeWebSocketHub } from '../src/ws/wsHub.js';
import { scoreOverBucket } from '../src/services/predictionEvaluator.js';
import { buildCompactLiveMatchStats, getAIConfig } from '../src/services/aiService.js';
import { answerMatchQuestion, validateLLMCommentaryAgainstBall } from '../src/services/llmService.js';
import { validateMatchSchedule } from '../src/utils/scheduleValidator.js';
import { validateCompletedMatchIntegrity } from '../src/utils/scorecardBuilder.js';

const MONGOD_EXE = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const MONGO_PORT = 27022;
const MONGO_DATA_DIR = path.resolve('tests/.tmp_mongo_contract');

let mongodProc = null;
let server = null;
let baseUrl = '';
let wsBaseUrl = '';

async function waitForPortOpen(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for test server');
}

async function waitForMongoReady(uri, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await mongoose.connect(uri);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error('Timed out waiting for mongod');
}

function openWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const messages = [];
    ws.on('message', (buf) => {
      try {
        messages.push(JSON.parse(buf.toString()));
      } catch {
        // Ignore malformed
      }
    });
    ws.once('open', () => resolve({ ws, messages }));
    ws.once('error', reject);
  });
}

async function waitForMessage(messages, predicate, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const found = messages.find(predicate);
    if (found) return found;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error('Timed out waiting for expected WebSocket message');
}

before(async () => {
  process.env.JWT_SECRET = 'contract_test_jwt_secret_123456';
  process.env.LLM_API_KEY = '';

  fs.mkdirSync(MONGO_DATA_DIR, { recursive: true });
  mongodProc = spawn(MONGOD_EXE, ['--dbpath', MONGO_DATA_DIR, '--port', String(MONGO_PORT), '--bind_ip', '127.0.0.1'], {
    stdio: 'ignore',
  });

  const mongoUri = `mongodb://127.0.0.1:${MONGO_PORT}/krikbuzz_contract`;
  await waitForMongoReady(mongoUri);

  await Promise.all([
    Match.deleteMany({}),
    Ball.deleteMany({}),
    User.deleteMany({}),
    OverPrediction.deleteMany({}),
    ChatMessage.deleteMany({}),
  ]);

  await Match.create({
    matchId: 'contract-test',
    title: 'IND vs AUS — Contract Test',
    series: 'Contract Test Series',
    category: 'International',
    teams: { home: 'IND', away: 'AUS' },
    format: 'T20',
    oversLimit: 20,
    totalInnings: 2,
    status: 'live',
    innings: 1,
    battingTeam: 'IND',
    score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
    lastSeq: 0,
    lastSixBalls: [],
  });

  const app = express();
  app.use(express.json());
  app.get('/api/health', (_req, res) => res.status(200).json({ status: 'ok' }));
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/predictions', predictionsRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/chat', chatRouter);
  app.use('/api/ask', askRouter);
  app.use('/api/portal', portalRouter);
  await VideoItem.deleteMany({});
  await NewsArticle.deleteMany({});
  await ensureDemoMatch();
  await ensureRecentMatchesDec2026();
  await ensurePortalData();

  server = http.createServer(app);
  initWebSocketHub(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  wsBaseUrl = `ws://127.0.0.1:${port}`;
  await waitForPortOpen(baseUrl);
});

after(async () => {
  await closeWebSocketHub();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongodProc) {
    await new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      mongodProc.once('exit', done);
      mongodProc.kill();
      setTimeout(done, 3000);
    });
  }
  try {
    fs.rmSync(MONGO_DATA_DIR, {
      recursive: true,
      force: true,
      maxRetries: 15,
      retryDelay: 200,
    });
  } catch (err) {
    if (err?.code !== 'EBUSY' && err?.code !== 'EPERM') {
      throw err;
    }
  }
});

test('GET /api/health returns 200 ok', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
});

test('Auth signup, login, roles, and 403 non-admin guard on simulate', async () => {
  const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Fan One',
      email: 'fan1@example.com',
      password: 'password123',
    }),
  });
  assert.equal(signupRes.status, 201);
  const signupData = await signupRes.json();
  assert.equal(signupData.user.role, 'fan');
  assert.ok(signupData.token);

  const fanSimRes = await fetch(`${baseUrl}/api/matches/contract-test/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${signupData.token}` },
  });
  assert.equal(fanSimRes.status, 403);

  const adminPassHash = await bcrypt.hash('adminpass123', 10);
  await User.create({
    name: 'Match Admin',
    email: 'admin@example.com',
    passwordHash: adminPassHash,
    role: 'admin',
  });

  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminData = await adminLoginRes.json();
  assert.equal(adminData.user.role, 'admin');
});

test('Admin simulation, ?since= REST replay, WS ?matchId=&since= replay, and 50 concurrent WS clients (<1s)', async () => {
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  const { token: adminToken } = await adminLoginRes.json();

  // Simulate 3 balls
  for (let expectedSeq = 1; expectedSeq <= 3; expectedSeq += 1) {
    const simRes = await fetch(`${baseUrl}/api/matches/contract-test/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(simRes.status, 200);
    const simBody = await simRes.json();
    assert.equal(simBody.seq, expectedSeq);
  }

  // REST ?since=1 returns seq 2 and seq 3
  const ballsRes = await fetch(`${baseUrl}/api/matches/contract-test/balls?since=1`);
  assert.equal(ballsRes.status, 200);
  const ballsJson = await ballsRes.json();
  assert.deepEqual(
    ballsJson.balls.map((b) => b.seq),
    [2, 3]
  );

  // WS ?matchId=contract-test&since=1 replays missed balls strictly in order without duplicates
  const replayConn = await openWs(`${wsBaseUrl}/ws?matchId=contract-test&since=1`);
  await waitForMessage(replayConn.messages, (m) => m.type === 'ball' && m.seq === 3);
  const replayedSeqs = replayConn.messages
    .filter((m) => m.type === 'ball')
    .map((m) => m.seq);
  assert.deepEqual(replayedSeqs, [2, 3]);
  replayConn.ws.close();

  // Fan-out to 50 concurrent WS clients in < 1 second
  const clients = await Promise.all(
    Array.from({ length: 50 }, () => openWs(`${wsBaseUrl}/ws?matchId=contract-test&since=3`))
  );
  await Promise.all(
    clients.map((c) => waitForMessage(c.messages, (m) => m.type === 'subscribed'))
  );

  const startedAt = Date.now();
  const sim4Res = await fetch(`${baseUrl}/api/matches/contract-test/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(sim4Res.status, 200);

  await Promise.all(
    clients.map((c) => waitForMessage(c.messages, (m) => m.type === 'ball' && m.seq === 4, 1500))
  );
  const elapsed = Date.now() - startedAt;
  assert.ok(elapsed < 1000, `Expected 50-client fan-out < 1000ms, took ${elapsed}ms`);

  for (const c of clients) {
    const seq4Frames = c.messages.filter((m) => m.type === 'ball' && m.seq === 4);
    assert.equal(seq4Frames.length, 1);
    c.ws.close();
  }
});

test('Over predictions enforce lock once started, 1 per user per over, and exact/adjacent scoring', async () => {
  assert.deepEqual(scoreOverBucket('6-10', 8), {
    actualBucket: '6-10',
    status: 'won',
    pointsAwarded: 10,
  });
  assert.deepEqual(scoreOverBucket('0-5', 7), {
    actualBucket: '6-10',
    status: 'won',
    pointsAwarded: 3,
  });
  assert.deepEqual(scoreOverBucket('0-5', 14), {
    actualBucket: '11+',
    status: 'lost',
    pointsAwarded: 0,
  });

  const fanLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'fan1@example.com', password: 'password123' }),
  });
  const { token: fanToken } = await fanLoginRes.json();

  // Over 1 has already started (4 deliveries simulated in previous test) -> 409 lock
  const lockedRes = await fetch(`${baseUrl}/api/matches/contract-test/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '0-5' }),
  });
  assert.equal(lockedRes.status, 409);

  // Over 2 is still open -> 201 created
  const okRes = await fetch(`${baseUrl}/api/matches/contract-test/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 2, bucket: '6-10' }),
  });
  assert.equal(okRes.status, 201);

  // Duplicate prediction by same fan on Over 2 -> 409
  const dupRes = await fetch(`${baseUrl}/api/matches/contract-test/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 2, bucket: '11+' }),
  });
  assert.equal(dupRes.status, 409);

  // Advance through Over 2 completion using admin simulate
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  const { token: adminToken } = await adminLoginRes.json();

  for (let i = 0; i < 16; i += 1) {
    const matchState = await Match.findOne({ matchId: 'contract-test' }).lean();
    if (matchState.score.overs >= 2) break;
    await fetch(`${baseUrl}/api/matches/contract-test/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  }

  const myPredsRes = await fetch(`${baseUrl}/api/matches/contract-test/predictions/me`, {
    headers: { Authorization: `Bearer ${fanToken}` },
  });
  assert.equal(myPredsRes.status, 200);
  const myPredsData = await myPredsRes.json();
  const over2Pred = myPredsData.predictions.find((p) => p.over === 2);
  assert.ok(over2Pred);
  assert.notEqual(over2Pred.status, 'pending');
});

test('Fan chat enforces 5 msg/10s rate limit (429) and AI/local moderation (422)', async () => {
  const fanLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'fan1@example.com', password: 'password123' }),
  });
  const { token: fanToken } = await fanLoginRes.json();

  // Separate user for moderation check so rate limit doesn't mask 422
  const modUserRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Fan Two',
      email: 'fan2@example.com',
      password: 'password123',
    }),
  });
  const { token: fan2Token } = await modUserRes.json();

  const toxicRes = await fetch(`${baseUrl}/api/matches/contract-test/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fan2Token}`,
    },
    body: JSON.stringify({ text: 'fuck this umpire decision' }),
  });
  assert.equal(toxicRes.status, 422);

  // Rate limit: 5 messages succeed, 6th returns 429
  for (let i = 1; i <= 5; i += 1) {
    const res = await fetch(`${baseUrl}/api/matches/contract-test/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({ text: `Go India message ${i}` }),
    });
    assert.equal(res.status, 201);
  }

  const rateLimitedRes = await fetch(`${baseUrl}/api/matches/contract-test/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ text: '6th message in 10s window' }),
  });
  assert.equal(rateLimitedRes.status, 429);
  assert.ok(rateLimitedRes.headers.get('retry-after'));
});

test('Ask the Match grounds custom free-form queries dynamically and refuses out-of-scope queries', async () => {
  const ask = async (question) => {
    const res = await fetch(`${baseUrl}/api/matches/contract-test/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    assert.equal(res.status, 200);
    return res.json();
  };

  const topScorerBody = await ask('Who is the top scorer and what is their strike rate?');
  assert.match(topScorerBody.answer, /top scorer|SR \d/i);
  assert.equal(typeof topScorerBody.groundedDeliveries, 'number');
  assert.ok(topScorerBody.groundedDeliveries >= 1);

  const bowlBody = await ask('Who has the best bowling figures right now?');
  assert.match(bowlBody.answer, /best bowling figures|economy/i);

  const boundariesBody = await ask('How many sixes and fours have been hit?');
  assert.match(boundariesBody.answer, /six\(es\)|four\(s\)|boundaries/i);

  const lastOverBody = await ask('How did the last over go?');
  assert.match(lastOverBody.answer, /Over \d+ yielded/i);

  const helloBody = await ask('Hello');
  assert.match(helloBody.answer, /Krikbuzz Live|Ask me about/i);

  const predictTotalBody = await ask('What total do you predict India will reach?');
  assert.match(predictTotalBody.answer, /Projection based on current form/i);

  const predictMilestoneBody = await ask('Can R. Sharma reach a fifty?');
  assert.match(predictMilestoneBody.answer, /Projection based on current form/i);

  const commentaryBody = await ask('What is the commentary saying about the last few balls?');
  assert.match(commentaryBody.answer, /Recent commentary highlights|Commentary on/i);

  const oosBody = await ask('What is the weather in Chennai?');
  assert.match(oosBody.answer, /isn't available|not available|stored live match data/i);

  // Confirm distinct custom questions do not repeat one identical canned string
  const uniqueAnswers = new Set([
    topScorerBody.answer,
    bowlBody.answer,
    boundariesBody.answer,
    lastOverBody.answer,
    predictTotalBody.answer,
    commentaryBody.answer,
    helloBody.answer,
    oosBody.answer,
  ]);
  assert.equal(uniqueAnswers.size, 8);
});

test('G2 AI Innings Summary generates 3 factual highlights and emits innings_summary over WS when innings completes', async () => {
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  const { token: adminToken } = await adminLoginRes.json();

  await Match.findOneAndUpdate(
    { matchId: 'contract-test' },
    { $set: { oversLimit: 20, score: { runs: 150, wickets: 9, overs: 19, balls: 5 } } }
  );

  // Set up WS listener for innings_summary
  const wsConn = await openWs(`${wsBaseUrl}/ws?matchId=contract-test&since=999`);
  await waitForMessage(wsConn.messages, (m) => m.type === 'subscribed');

  // Force final ball of 1st innings (over 19.6) so innings 1 is guaranteed to complete immediately
  const simRes = await fetch(`${baseUrl}/api/matches/contract-test/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(simRes.status, 200);

  // Note: if simulator picked wide/no-ball, simulate once more until innings === 2
  for (let i = 0; i < 4; i += 1) {
    const m = await Match.findOne({ matchId: 'contract-test' }).lean();
    if (m.innings === 2) break;
    await fetch(`${baseUrl}/api/matches/contract-test/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  }

  const summaryMsg = await waitForMessage(
    wsConn.messages,
    (m) => m.type === 'innings_summary',
    4000
  );
  assert.equal(summaryMsg.inningsSummary.innings, 1);
  assert.equal(summaryMsg.inningsSummary.highlights.length, 3);
  assert.ok(summaryMsg.inningsSummary.summary.length > 0);
  wsConn.ws.close();
});

test('Portal videos return distinct non-overlapping Match Videos and Featured Videos across all categories', async () => {
  const [matchRes, featuredRes] = await Promise.all([
    fetch(`${baseUrl}/api/portal/videos?section=match&limit=20`),
    fetch(`${baseUrl}/api/portal/videos?section=featured&limit=20`),
  ]);
  assert.equal(matchRes.status, 200);
  assert.equal(featuredRes.status, 200);

  const matchVideos = (await matchRes.json()).videos;
  const featuredVideos = (await featuredRes.json()).videos;

  assert.equal(matchVideos.length, 5);
  assert.equal(featuredVideos.length, 8);

  const matchIds = new Set(matchVideos.map((v) => v.videoId));
  const matchTitles = new Set(matchVideos.map((v) => v.title));
  const matchThumbs = new Set(matchVideos.map((v) => v.thumbnailUrl));

  for (const fv of featuredVideos) {
    assert.equal(matchIds.has(fv.videoId), false);
    assert.equal(matchTitles.has(fv.title), false);
    assert.equal(matchThumbs.has(fv.thumbnailUrl), false);
  }

  for (const cat of ['Highlights', 'Post Match', 'Press Conference']) {
    const catRes = await fetch(
      `${baseUrl}/api/portal/videos?section=featured&category=${encodeURIComponent(cat)}&limit=20`
    );
    assert.equal(catRes.status, 200);
    const catVideos = (await catRes.json()).videos;
    assert.ok(catVideos.length >= 2, `Expected >=2 featured videos for category ${cat}`);
  }
});

test('Portal news supports all 11 categories via slug filtering with non-empty seeded stories', async () => {
  const categorySlugs = [
    'all-stories',
    'premium-editorials',
    'latest-news',
    'topics',
    'spotlight',
    'opinions',
    'specials',
    'stats-analysis',
    'interviews',
    'live-blogs',
    'harsha-bhogle',
  ];

  const allRes = await fetch(`${baseUrl}/api/portal/news?category=all-stories&limit=100`);
  assert.equal(allRes.status, 200);
  const allData = await allRes.json();
  assert.ok(allData.articles.length >= 20, `Expected >=20 articles in all-stories, got ${allData.articles.length}`);

  const clientPublicDir = path.resolve('..', 'client', 'public');
  const fallbackImg = path.join(clientPublicDir, 'images', 'news', 'fallback-cricket.jpg');
  assert.ok(fs.existsSync(fallbackImg), 'Missing client/public/images/news/fallback-cricket.jpg');

  const seenImages = new Set();
  for (const article of allData.articles) {
    assert.ok(
      typeof article.imageUrl === 'string' && article.imageUrl.startsWith('/images/news/'),
      `Expected local cover image for ${article.articleId}, got ${article.imageUrl}`
    );
    assert.equal(seenImages.has(article.imageUrl), false, `Duplicate imageUrl ${article.imageUrl}`);
    seenImages.add(article.imageUrl);
    const assetPath = path.join(clientPublicDir, article.imageUrl.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(assetPath), `Missing news image file: ${assetPath}`);
    assert.ok(fs.statSync(assetPath).size > 10000, `Empty/corrupt news image file: ${assetPath}`);
  }

  for (const slug of categorySlugs) {
    const res = await fetch(`${baseUrl}/api/portal/news?category=${encodeURIComponent(slug)}&limit=50`);
    assert.equal(res.status, 200, `Expected 200 for news category ${slug}`);
    const data = await res.json();
    assert.ok(data.articles.length >= 2, `Expected >=2 articles for news category ${slug}`);
  }
});

test('Series points table is restricted to leagues, domestic tournaments, and multi-team series', async () => {
  const listRes = await fetch(`${baseUrl}/api/portal/series`);
  assert.equal(listRes.status, 200);
  const { series } = await listRes.json();
  assert.ok(series.length >= 10, 'Expected seeded series list');

  const expectedPointsTable = new Set([
    'Indian T20 League Classics, 2026',
    'Ranji Trophy Elite, 2026',
    'Bhutan T20I Tri Series 2026',
  ]);
  const bilateralSamples = [
    'Border-Gavaskar Trophy, 2026',
    'New Zealand tour of Australia 2026-27',
    'Sri Lanka tour of India 2026',
    'IND vs AUS Live Showcase, 2026',
  ];

  for (const item of series) {
    if (expectedPointsTable.has(item.name)) {
      assert.equal(item.hasPointsTable, true, `Expected hasPointsTable=true for ${item.name}`);
      assert.ok(
        ['league', 'domestic', 'tri-series'].includes(item.seriesType),
        `Unexpected seriesType ${item.seriesType} for ${item.name}`
      );
    } else if (bilateralSamples.includes(item.name) || item.seriesType === 'bilateral') {
      assert.equal(item.hasPointsTable, false, `Expected hasPointsTable=false for ${item.name}`);
      assert.equal(item.seriesType, 'bilateral', `Expected bilateral for ${item.name}`);
    }
  }

  for (const name of bilateralSamples) {
    assert.ok(
      series.some((s) => s.name === name && s.hasPointsTable === false),
      `Missing bilateral series assertion for ${name}`
    );
  }

  const bilateralDetailRes = await fetch(
    `${baseUrl}/api/portal/series/border-gavaskar-trophy-2026`
  );
  assert.equal(bilateralDetailRes.status, 200);
  const bilateralDetail = await bilateralDetailRes.json();
  assert.equal(bilateralDetail.series.hasPointsTable, false);
  assert.deepEqual(bilateralDetail.series.pointsTable, []);

  const leagueDetailRes = await fetch(
    `${baseUrl}/api/portal/series/indian-t20-league-classics-2026`
  );
  assert.equal(leagueDetailRes.status, 200);
  const leagueDetail = await leagueDetailRes.json();
  assert.equal(leagueDetail.series.hasPointsTable, true);
  assert.equal(leagueDetail.series.seriesType, 'league');
  assert.ok(Array.isArray(leagueDetail.series.pointsTable) && leagueDetail.series.pointsTable.length > 0);

  const matchesListRes = await fetch(`${baseUrl}/api/matches`);
  assert.equal(matchesListRes.status, 200);
  const matchesList = await matchesListRes.json();
  for (const id of [
    'completed-women-1',
    'upcoming-men-ind-sl-2nd-t20i',
    'recent-men-tha-uzb-2nd-t20i',
  ]) {
    const m = matchesList.find((x) => x.matchId === id);
    assert.ok(m, `Expected ${id} in /api/matches`);
    assert.equal(m.hasPointsTable, false, `Expected bilateral hasPointsTable=false on ${id}`);
    assert.equal(m.seriesType, 'bilateral');
  }
  for (const id of ['completed-t20-1', 'completed-domestic-1', 'recent-men-bhu-bhr-1st-t20i']) {
    const m = matchesList.find((x) => x.matchId === id);
    assert.ok(m, `Expected ${id} in /api/matches`);
    assert.equal(m.hasPointsTable, true, `Expected tournament hasPointsTable=true on ${id}`);
  }
});

test('All seeded match startTime minutes are strictly in :00, :05, :10, :15, :30, :35, :50, :55', async () => {
  const allowed = new Set([0, 5, 10, 15, 30, 35, 50, 55]);
  const res = await fetch(`${baseUrl}/api/matches`);
  assert.equal(res.status, 200);
  const matches = await res.json();
  assert.ok(Array.isArray(matches) && matches.length >= 20);

  for (const m of matches) {
    assert.ok(m.startTime, `Missing startTime for ${m.matchId}`);
    const dt = new Date(m.startTime);
    assert.equal(Number.isNaN(dt.getTime()), false, `Invalid startTime for ${m.matchId}`);
    const utcMin = dt.getUTCMinutes();
    const istMin = new Date(dt.getTime() + 330 * 60 * 1000).getUTCMinutes();
    assert.ok(
      allowed.has(utcMin) && allowed.has(istMin),
      `Disallowed startTime minute for ${m.matchId} (${m.title}): utcMin=${utcMin}, istMin=${istMin}, startTime=${m.startTime}`
    );
  }
});

test('AI service routes Gemini Flash-Lite and NVIDIA Nemotron with compact LIVE_MATCH_STATS and 120-token cap', async () => {
  const sampleMatch = await Match.findOne({ matchId: 'contract-test' }).lean();
  const sampleBalls = await Ball.find({ matchId: 'contract-test' }).sort({ seq: 1 }).lean();
  assert.ok(sampleMatch && sampleBalls.length >= 1);

  const { liveMatchStats } = buildCompactLiveMatchStats(sampleMatch, sampleBalls);
  assert.equal(liveMatchStats.match, 'IND vs AUS (T20)');
  assert.ok(Array.isArray(liveMatchStats.batters) && liveMatchStats.batters.length >= 1);
  assert.ok(Array.isArray(liveMatchStats.bowlers) && liveMatchStats.bowlers.length >= 1);
  assert.ok(Array.isArray(liveMatchStats.potmCandidates) && liveMatchStats.potmCandidates.length >= 1);
  assert.ok(typeof liveMatchStats.potmCandidates[0].impactScore === 'number');
  assert.ok(liveMatchStats.momentum && typeof liveMatchStats.momentum.wicketsInHand === 'number');
  assert.ok(Array.isArray(liveMatchStats.recentCommentary) && liveMatchStats.recentCommentary.length >= 1);
  assert.ok(typeof liveMatchStats.batters[0].last12Balls === 'string');
  assert.ok(typeof liveMatchStats.bowlers[0].last2OversEcon === 'number');
  assert.equal(liveMatchStats.recentBalls, undefined);

  const prevEnv = {
    LLM_PROVIDER: process.env.LLM_PROVIDER,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    NVIDIA_API_KEY: process.env.NVIDIA_API_KEY,
    NVIDIA_BASE_URL: process.env.NVIDIA_BASE_URL,
    NVIDIA_MODEL: process.env.NVIDIA_MODEL,
    LLM_API_KEY: process.env.LLM_API_KEY,
  };

  try {
    // 1. Gemini Flash-Lite verification
    process.env.LLM_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'test-gemini-placeholder-key';
    process.env.GEMINI_MODEL = 'gemini-3.5-flash-lite';
    assert.equal(getAIConfig().model, 'gemini-3.5-flash-lite');

    let geminiReq = null;
    const gemResult = await answerMatchQuestion({
      match: sampleMatch,
      recentBalls: sampleBalls,
      allBalls: sampleBalls,
      question: 'Who is leading the run scoring?',
      fetchImpl: async (url, init) => {
        geminiReq = { url, body: JSON.parse(init.body) };
        return {
          ok: true,
          json: async () => ({
            candidates: [{ content: { parts: [{ text: 'R. Sharma leads with exact grounded stats.' }] } }],
          }),
        };
      },
    });
    assert.equal(gemResult.source, 'llm');
    assert.equal(gemResult.groundedDeliveries, sampleBalls.length);
    assert.match(geminiReq.url, /gemini-3\.5-flash-lite:generateContent/);
    assert.equal(geminiReq.body.generationConfig.maxOutputTokens, 120);
    assert.equal(geminiReq.body.generationConfig.temperature, 0.2);
    assert.match(geminiReq.body.contents[0].parts[0].text, /LIVE_MATCH_STATS:/);

    // 2. NVIDIA Nemotron verification
    process.env.LLM_PROVIDER = 'nemotron';
    process.env.NVIDIA_API_KEY = 'test-nvidia-placeholder-key';
    process.env.NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
    process.env.NVIDIA_MODEL = 'nvidia/llama-3.1-nemotron-70b-instruct';

    let nvReq = null;
    const nvResult = await answerMatchQuestion({
      match: sampleMatch,
      recentBalls: sampleBalls,
      allBalls: sampleBalls,
      question: 'Summarize the last over',
      fetchImpl: async (url, init) => {
        nvReq = { url, headers: init.headers, body: JSON.parse(init.body) };
        return {
          ok: true,
          json: async () => ({
            choices: [{ message: { content: 'Over summary from Nemotron.' } }],
          }),
        };
      },
    });
    assert.equal(nvResult.source, 'llm');
    assert.equal(nvReq.url, 'https://integrate.api.nvidia.com/v1/chat/completions');
    assert.equal(nvReq.headers.Authorization, 'Bearer test-nvidia-placeholder-key');
    assert.equal(nvReq.body.model, 'nvidia/llama-3.1-nemotron-70b-instruct');
    assert.equal(nvReq.body.max_tokens, 120);
    assert.equal(nvReq.body.temperature, 0.2);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test('All seeded fixtures enforce 5-day Test lock and zero overlapping series per team', async () => {
  const res = await fetch(`${baseUrl}/api/matches`);
  assert.equal(res.status, 200);
  const matches = await res.json();
  const seededOnly = matches.filter((m) => m.matchId !== 'contract-test');
  const report = validateMatchSchedule(seededOnly);
  assert.deepEqual(report.minuteErrors, []);
  assert.deepEqual(report.testLockErrors, []);
  assert.deepEqual(report.seriesOverlapErrors, []);
  assert.equal(report.ok, true);
});

test('Demo reset wipes old deliveries, bumps runId, broadcasts WS reset, and isolates reconnect replay', async () => {
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  assert.equal(adminLoginRes.status, 200);
  const { token: adminToken } = await adminLoginRes.json();

  // Ensure demo starts clean and simulate 2 deliveries in run 1
  const resetInitRes = await fetch(`${baseUrl}/api/matches/demo/reset`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(resetInitRes.status, 200);
  const run1Match = await resetInitRes.json();
  assert.ok(run1Match.runId);

  for (let i = 0; i < 2; i += 1) {
    const simRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(simRes.status, 200);
  }

  const run1BallsRes = await fetch(`${baseUrl}/api/matches/demo/balls?limit=30`);
  const run1Balls = await run1BallsRes.json();
  assert.equal(run1Balls.balls.length, 2);
  assert.equal(run1Balls.runId, run1Match.runId);
  assert.equal(run1Balls.lastSeq, 2);

  // Mid-run reconnect within SAME runId using ?since=1 replays only seq=2 (no reset)
  const sameRunWs = await openWs(
    `${wsBaseUrl}/ws?matchId=demo&since=1&runId=${encodeURIComponent(run1Match.runId)}`
  );
  await waitForMessage(sameRunWs.messages, (m) => m.type === 'snapshot');
  assert.equal(sameRunWs.messages.some((m) => m.type === 'reset'), false);
  const replayedSeqs = sameRunWs.messages.filter((m) => m.type === 'ball').map((m) => m.seq);
  assert.deepEqual(replayedSeqs, [2]);

  // Trigger reset while WS client is connected -> receives { type: 'reset', matchId: 'demo', runId, seq: 0 }
  const resetRes = await fetch(`${baseUrl}/api/matches/demo/reset`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(resetRes.status, 200);
  const run2Match = await resetRes.json();
  assert.notEqual(run2Match.runId, run1Match.runId);
  assert.equal(run2Match.lastSeq, 0);

  const resetFrame = await waitForMessage(sameRunWs.messages, (m) => m.type === 'reset');
  assert.equal(resetFrame.matchId, 'demo');
  assert.equal(resetFrame.runId, run2Match.runId);
  assert.equal(resetFrame.seq, 0);
  sameRunWs.ws.close();

  // Simulate ball 1 in run 2 -> starts strictly from seq=1, over=0, ballInOver<=1
  const simRun2Res = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(simRun2Res.status, 200);
  const simRun2 = await simRun2Res.json();
  assert.equal(simRun2.seq, 1);
  assert.equal(simRun2.ball.over, 0);
  assert.equal(simRun2.ball.ballInOver <= 1, true);
  assert.equal(simRun2.ball.runId, run2Match.runId);

  const run2BallsRes = await fetch(`${baseUrl}/api/matches/demo/balls?limit=30`);
  const run2Balls = await run2BallsRes.json();
  assert.equal(run2Balls.balls.length, 1);
  assert.equal(run2Balls.balls[0].seq, 1);
  assert.equal(run2Balls.balls[0].runId, run2Match.runId);

  // Stale client reconnecting with old runId & old since=2 receives reset + new run's seq=1 ball ONLY
  const staleWs = await openWs(
    `${wsBaseUrl}/ws?matchId=demo&since=2&runId=${encodeURIComponent(run1Match.runId)}`
  );
  const staleReset = await waitForMessage(staleWs.messages, (m) => m.type === 'reset');
  assert.equal(staleReset.runId, run2Match.runId);
  await waitForMessage(staleWs.messages, (m) => m.type === 'snapshot');
  const staleReplayed = staleWs.messages.filter((m) => m.type === 'ball').map((m) => m.seq);
  assert.deepEqual(staleReplayed, [1]);
  staleWs.ws.close();
});

test('POST /api/matches/demo/ask routes POTM, win prediction, projected score, bowling, and weather accurately', async () => {
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  const { token: adminToken } = await adminLoginRes.json();

  await fetch(`${baseUrl}/api/matches/demo/reset`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  for (let i = 0; i < 6; i += 1) {
    await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  }

  const askDemo = async (question) => {
    const res = await fetch(`${baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    assert.equal(res.status, 200);
    return res.json();
  };

  const motmRes = await askDemo('who will be the man of the match');
  assert.match(motmRes.answer, /Player of the Match frontrunner|impact score/i);
  assert.doesNotMatch(motmRes.answer, /on pace for/i);

  const potmRes = await askDemo('who will be the player of the match?');
  assert.match(potmRes.answer, /Player of the Match frontrunner|impact score/i);
  assert.doesNotMatch(potmRes.answer, /holds the upper hand|hold the edge/i);

  const winRes = await askDemo('who will win this match?');
  assert.match(winRes.answer, /Projection based on current form/i);
  assert.doesNotMatch(winRes.answer, /Player of the Match/i);

  const projRes = await askDemo('what is the projected score?');
  assert.match(projRes.answer, /Projection based on current form:.*on pace for/i);

  const bowlRes = await askDemo('who has the best bowling figures?');
  assert.match(bowlRes.answer, /best bowling figures with \d+\/\d+ in \d+\.\d+ overs/i);

  const weatherRes = await askDemo('what is the weather in Chennai?');
  assert.match(weatherRes.answer, /isn't available in the live match data/i);
});

test('All completed matches pass scorecard integrity check and MUM vs DEL renders all 4 consistent innings', async () => {
  const completedMatches = await Match.find({ status: 'completed' }).lean();
  const report = validateCompletedMatchIntegrity(completedMatches);
  assert.equal(
    report.ok,
    true,
    `Completed match integrity failed: ${JSON.stringify(report.errors, null, 2)}`
  );
  assert.ok(report.auditedCount >= 30);

  const res = await fetch(`${baseUrl}/api/matches/completed-domestic-1/scorecard`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.innings.length, 4);

  const delInn1 = body.innings[0];
  assert.equal(delInn1.shortName, 'DEL');
  assert.equal(delInn1.total, 284);
  assert.equal(delInn1.wickets, 10);
  assert.equal(delInn1.overs, '82.3');
  const batSum1 = delInn1.batting.reduce((s, b) => s + b.runs, 0);
  assert.equal(batSum1 + delInn1.extras.total, 284);
  assert.equal(delInn1.fallOfWickets.length, 10);

  const allDelNames = [
    ...delInn1.batting.map((b) => b.name),
    ...(delInn1.yetToBat || []),
  ];
  for (const cskName of ['R. Gaikwad', 'R. Ravindra', 'MS Dhoni', 'D. Mitchell']) {
    assert.equal(allDelNames.includes(cskName), false, `Unexpected CSK player ${cskName} in DEL innings`);
  }

  const mumInn2 = body.innings[1];
  const mumInn4 = body.innings[3];
  const rahaneInn2 = mumInn2.batting.find((b) => b.name === 'A. Rahane');
  const rahaneInn4 = mumInn4.batting.find((b) => b.name === 'A. Rahane');
  assert.equal(rahaneInn2?.runs, 98);
  assert.notEqual(String(rahaneInn2?.dismissal).toLowerCase(), 'not out');
  assert.equal(rahaneInn4?.runs, 64);
  assert.equal(String(rahaneInn4?.dismissal).toLowerCase(), 'not out');
});

test('Ball commentary guardrail rejects hallucinated wicket count, duck, and dismissal contradictions and simulate persists authoritative stats', async () => {
  const sampleMatch = {
    title: 'IND vs AUS — Live Demo',
    battingTeam: 'IND',
    score: { runs: 5, wickets: 1, overs: 0, balls: 4 },
  };
  const gillWicketBall = {
    over: 0,
    ballInOver: 4,
    outcome: 'W',
    runs: 0,
    extras: 0,
    isWicket: true,
    batter: 'S. Gill',
    bowler: 'M. Starc',
    dismissalText: 'b M. Starc',
    batterRuns: 5,
    batterBalls: 4,
    totalRuns: 5,
    totalWickets: 1,
  };

  assert.equal(
    validateLLMCommentaryAgainstBall('India lose their second wicket as Gill departs at 5/1.', {
      match: sampleMatch,
      ball: gillWicketBall,
    }),
    false
  );
  assert.equal(
    validateLLMCommentaryAgainstBall('V. Kohli caught behind for zero off M. Starc!', {
      match: { ...sampleMatch, score: { runs: 42, wickets: 2, overs: 4, balls: 4 } },
      ball: {
        ...gillWicketBall,
        batter: 'V. Kohli',
        dismissalText: 'b M. Starc',
        batterRuns: 24,
        batterBalls: 16,
        totalRuns: 42,
        totalWickets: 2,
      },
    }),
    false
  );
  assert.equal(
    validateLLMCommentaryAgainstBall('M. Starc cleans up S. Gill for 5 as India move to 5/1!', {
      match: sampleMatch,
      ball: gillWicketBall,
    }),
    true
  );

  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  const { token: adminToken } = await adminLoginRes.json();

  const simRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(simRes.status, 200);
  const simBody = await simRes.json();
  assert.equal(typeof simBody.ball.totalRuns, 'number');
  assert.equal(typeof simBody.ball.totalWickets, 'number');
  assert.equal(typeof simBody.ball.batterRuns, 'number');
  assert.equal(typeof simBody.ball.batterBalls, 'number');
  assert.match(simBody.ball.bowlerFigures, /^\d+\/\d+ \(\d+\.\d+ ov\)$/);
});

test('Full end-to-end contract checklist against demo match endpoints and WS', async () => {
  // 1. Health & 401 checks for missing / invalid Bearer tokens
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  assert.equal((await healthRes.json()).status, 'ok');

  for (const [pathUrl, bodyPayload] of [
    ['/api/matches/demo/simulate', {}],
    ['/api/matches/demo/predictions', { innings: 1, over: 1, bucket: '0-5' }],
    ['/api/matches/demo/chat', { text: 'Hello' }],
  ]) {
    const noAuth = await fetch(`${baseUrl}${pathUrl}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
    });
    assert.equal(noAuth.status, 401, `Expected 401 without token on ${pathUrl}`);

    const badAuth = await fetch(`${baseUrl}${pathUrl}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer invalid.jwt.token',
      },
      body: JSON.stringify(bodyPayload),
    });
    assert.equal(badAuth.status, 401, `Expected 401 with bad token on ${pathUrl}`);
  }

  // 2. Signup fresh fan user + Login + Admin RBAC on demo
  const fanSignupRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Checklist Fan',
      email: 'checklist-fan@example.com',
      password: 'password123',
    }),
  });
  assert.equal(fanSignupRes.status, 201);
  const fanSignup = await fanSignupRes.json();
  assert.equal(fanSignup.user.role, 'fan');
  assert.ok(fanSignup.token);

  const fanLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'checklist-fan@example.com',
      password: 'password123',
    }),
  });
  assert.equal(fanLoginRes.status, 200);
  const { token: fanToken, user: fanUser } = await fanLoginRes.json();
  assert.ok(fanToken);

  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass123' }),
  });
  const { token: adminToken } = await adminLoginRes.json();

  const fanSim = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${fanToken}` },
  });
  assert.equal(fanSim.status, 403);

  // Reset demo match cleanly so we test demo from seq=0
  const resetRes = await fetch(`${baseUrl}/api/matches/demo/reset`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(resetRes.status, 200);

  // 3. GET /api/matches includes always-live demo
  const matchesRes = await fetch(`${baseUrl}/api/matches`);
  assert.equal(matchesRes.status, 200);
  const matchesList = await matchesRes.json();
  const demoEntry = matchesList.find((m) => m.matchId === 'demo');
  assert.ok(demoEntry);
  assert.equal(demoEntry.status, 'live');

  // 4. Predictions: invalid bucket -> 400; valid bucket on Over 1 before ball 1 -> 201; duplicate -> 409
  const badBucket = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '99+' }),
  });
  assert.equal(badBucket.status, 400);

  const validPred = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '0-5' }),
  });
  assert.equal(validPred.status, 201);

  const dupPred = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
  });
  assert.equal(dupPred.status, 409);

  // Simulate 3 balls on demo, verify Over 1 locks (409), REST ?since=1, WS replay, and 50-client fan-out
  for (let i = 1; i <= 3; i += 1) {
    const s = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(s.status, 200);
    assert.equal((await s.json()).seq, i);
  }

  const lockedPred = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
  });
  assert.equal(lockedPred.status, 409);

  const demoBallsSince1 = await fetch(`${baseUrl}/api/matches/demo/balls?since=1`);
  assert.equal(demoBallsSince1.status, 200);
  const demoBallsJson = await demoBallsSince1.json();
  assert.deepEqual(
    demoBallsJson.balls.map((b) => b.seq),
    [2, 3]
  );

  // WS ?matchId=demo&since=1 replay before live balls
  const demoWsReplay = await openWs(`${wsBaseUrl}/ws?matchId=demo&since=1`);
  await waitForMessage(demoWsReplay.messages, (m) => m.type === 'ball' && m.seq === 3);
  const wsSeqs = demoWsReplay.messages.filter((m) => m.type === 'ball').map((m) => m.seq);
  assert.deepEqual(wsSeqs, [2, 3]);
  demoWsReplay.ws.close();

  // 50 concurrent WS clients on demo (< 1s fan-out)
  const clients = await Promise.all(
    Array.from({ length: 50 }, () => openWs(`${wsBaseUrl}/ws?matchId=demo&since=3`))
  );
  await Promise.all(clients.map((c) => waitForMessage(c.messages, (m) => m.type === 'subscribed')));
  const fanOutStart = Date.now();
  const s4 = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(s4.status, 200);
  await Promise.all(
    clients.map((c) => waitForMessage(c.messages, (m) => m.type === 'ball' && m.seq === 4, 1500))
  );
  const fanOutMs = Date.now() - fanOutStart;
  assert.ok(fanOutMs < 1000, `Expected demo 50-client fan-out < 1000ms, got ${fanOutMs}ms`);
  for (const c of clients) c.ws.close();

  // Complete Over 1 and verify GET /api/matches/demo/leaderboard reflects exact/adjacent score
  for (let i = 0; i < 12; i += 1) {
    const mDoc = await Match.findOne({ matchId: 'demo' }).lean();
    if ((mDoc?.score?.overs ?? 0) >= 1) break;
    await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  }

  const predMeRes = await fetch(`${baseUrl}/api/matches/demo/predictions/me`, {
    headers: { Authorization: `Bearer ${fanToken}` },
  });
  assert.equal(predMeRes.status, 200);
  const predMe = await predMeRes.json();
  const ov1Pred = predMe.predictions.find((p) => p.over === 1);
  assert.ok(ov1Pred);
  assert.notEqual(ov1Pred.status, 'pending');

  const lbRes = await fetch(`${baseUrl}/api/matches/demo/leaderboard?limit=20`);
  assert.equal(lbRes.status, 200);
  const lbJson = await lbRes.json();
  const fanLbRow = lbJson.leaderboard.find((r) => r.id === fanUser.id);
  assert.ok(fanLbRow);
  assert.equal(fanLbRow.points, ov1Pred.pointsAwarded);

  // 6. Demo Fan Chat: 422 abusive moderation + 5 success + 6th -> 429
  const chatModUserRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Demo Chat Mod Check',
      email: 'demo-chat-mod@example.com',
      password: 'password123',
    }),
  });
  const { token: modToken } = await chatModUserRes.json();
  const toxicDemoChat = await fetch(`${baseUrl}/api/matches/demo/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${modToken}`,
    },
    body: JSON.stringify({ text: 'shit umpire call' }),
  });
  assert.equal(toxicDemoChat.status, 422);

  for (let i = 1; i <= 5; i += 1) {
    const okChat = await fetch(`${baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({ text: `Demo chat cheering ${i}` }),
    });
    assert.equal(okChat.status, 201);
  }
  const throttledChat = await fetch(`${baseUrl}/api/matches/demo/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ text: '6th rapid message' }),
  });
  assert.equal(throttledChat.status, 429);

  // 7. Ask the Match Grounding on demo: factual top scorer + out-of-scope breakfast refusal
  const askTopRes = await fetch(`${baseUrl}/api/matches/demo/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'Who is the top scorer?' }),
  });
  assert.equal(askTopRes.status, 200);
  const askTop = await askTopRes.json();
  assert.match(askTop.answer, /top scorer|run\(s\)/i);

  const askBreakfastRes = await fetch(`${baseUrl}/api/matches/demo/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'What did the captain eat for breakfast?' }),
  });
  assert.equal(askBreakfastRes.status, 200);
  const askBreakfast = await askBreakfastRes.json();
  assert.match(askBreakfast.answer, /isn't available|not available|only answer/i);
});
