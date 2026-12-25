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
    mongodProc.kill();
    await new Promise((r) => setTimeout(r, 300));
  }
  fs.rmSync(MONGO_DATA_DIR, { recursive: true, force: true });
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

  const wktsBody = await ask('How many wickets have fallen?');
  assert.match(wktsBody.answer, /wicket|fallen/i);

  const bowlBody = await ask('Who has the best bowling figures?');
  assert.match(bowlBody.answer, /best bowling figures|economy/i);

  const sixesBody = await ask('How many sixes were hit?');
  assert.match(sixesBody.answer, /six\(es\)|six/i);

  const helloBody = await ask('Hello');
  assert.match(helloBody.answer, /Krikbuzz Live|Ask me about/i);

  const oosBody = await ask('What is the weather in Chennai?');
  assert.match(oosBody.answer, /don't have|not available|stored live match data/i);

  // Confirm distinct custom questions do not repeat one identical canned string
  const uniqueAnswers = new Set([
    wktsBody.answer,
    bowlBody.answer,
    sixesBody.answer,
    helloBody.answer,
    oosBody.answer,
  ]);
  assert.equal(uniqueAnswers.size, 5);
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
});
