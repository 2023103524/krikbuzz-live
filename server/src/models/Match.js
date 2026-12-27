import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { makeRealisticMatchTime } from '../utils/matchTime.js';

const inningsScoreSchema = new mongoose.Schema(
  {
    innings: { type: Number, required: true },
    team: { type: String, required: true, trim: true },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    overs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    declared: { type: Boolean, default: false },
  },
  { _id: false }
);

const squadPlayerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, default: 'Batter', trim: true },
    isCaptain: { type: Boolean, default: false },
    isKeeper: { type: Boolean, default: false },
    isImpactPlayer: { type: Boolean, default: false },
    isSubbedOut: { type: Boolean, default: false },
  },
  { _id: false }
);

const scorecardBatterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    dismissal: { type: String, default: 'not out' },
    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    sr: { type: Number, default: 0 },
    isCaptain: { type: Boolean, default: false },
    isKeeper: { type: Boolean, default: false },
    isImpactPlayer: { type: Boolean, default: false },
    isSubbedOut: { type: Boolean, default: false },
    isAtCrease: { type: Boolean, default: false },
    isStriker: { type: Boolean, default: false },
  },
  { _id: false }
);

const captainQuoteSchema = new mongoose.Schema(
  {
    captain: { type: String, required: true },
    team: { type: String, required: true },
    quote: { type: String, required: true },
  },
  { _id: false }
);

const scorecardBowlerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    overs: { type: String, default: '0.0' },
    maidens: { type: Number, default: 0 },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    noBalls: { type: Number, default: 0 },
    wides: { type: Number, default: 0 },
    econ: { type: Number, default: 0 },
    isImpactPlayer: { type: Boolean, default: false },
    isSubbedOut: { type: Boolean, default: false },
  },
  { _id: false }
);

const fallOfWicketSchema = new mongoose.Schema(
  {
    wicket: { type: Number, required: true },
    score: { type: Number, required: true },
    over: { type: String, required: true },
    batter: { type: String, required: true },
  },
  { _id: false }
);

const scorecardInningsSchema = new mongoose.Schema(
  {
    innings: { type: Number, required: true },
    team: { type: String, required: true },
    shortName: { type: String, default: '' },
    total: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    overs: { type: String, default: '0.0' },
    batting: { type: [scorecardBatterSchema], default: [] },
    bowling: { type: [scorecardBowlerSchema], default: [] },
    extras: {
      total: { type: Number, default: 0 },
      detail: { type: String, default: '' },
    },
    fallOfWickets: { type: [fallOfWicketSchema], default: [] },
    yetToBat: { type: [String], default: [] },
  },
  { _id: false }
);

const impactPlayerSubSchema = new mongoose.Schema(
  {
    in: {
      name: { type: String, default: '', trim: true },
      role: { type: String, default: '', trim: true },
    },
    out: {
      name: { type: String, default: '', trim: true },
      role: { type: String, default: '', trim: true },
    },
    innings: { type: Number, default: 0 },
    over: { type: String, default: '', trim: true },
    applied: { type: Boolean, default: false },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    series: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      enum: ['International', 'League', 'Domestic', 'Women'],
      default: 'International',
    },
    teams: {
      home: { type: String, required: true, trim: true },
      away: { type: String, required: true, trim: true },
    },
    format: {
      type: String,
      enum: ['T20', 'ODI', 'TEST'],
      default: 'T20',
    },
    oversLimit: {
      type: Number,
      default: 20,
    },
    totalInnings: {
      type: Number,
      default: 2,
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'innings_break', 'completed'],
      default: 'live',
    },
    innings: {
      type: Number,
      default: 1,
    },
    currentDay: {
      type: Number,
      default: 1,
    },
    currentSession: {
      type: String,
      enum: ['Morning', 'Afternoon', 'Evening', ''],
      default: '',
    },
    battingTeam: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      overs: { type: Number, default: 0 },
      balls: { type: Number, default: 0 },
    },
    creaseState: {
      battingOrder: { type: [String], default: [] },
      strikerIdx: { type: Number, default: 0 },
      nonStrikerIdx: { type: Number, default: 1 },
      nextBatterIdx: { type: Number, default: 2 },
      dismissedIndices: { type: [Number], default: [] },
    },
    impactPlayers: {
      home: { type: impactPlayerSubSchema, default: () => ({}) },
      away: { type: impactPlayerSubSchema, default: () => ({}) },
    },
    target: {
      type: Number,
      default: null,
    },
    resultSummary: {
      type: String,
      default: '',
      trim: true,
    },
    toss: {
      winner: { type: String, default: '', trim: true },
      decision: { type: String, default: '', trim: true },
    },
    preview: {
      type: String,
      default: '',
    },
    captainQuotes: {
      type: [captainQuoteSchema],
      default: [],
    },
    playerOfTheMatch: {
      name: { type: String, default: '', trim: true },
      summary: { type: String, default: '', trim: true },
      avatarUrl: { type: String, default: '', trim: true },
    },
    viewCount: {
      type: Number,
      default: 0,
    },
    startTime: {
      type: Date,
      default: () => makeRealisticMatchTime({ dayOffset: 0, istHour: 19, istMinute: 30 }),
    },
    venue: {
      type: String,
      default: 'M. A. Chidambaram Stadium, Chennai',
      trim: true,
    },
    inningsScores: {
      type: [inningsScoreSchema],
      default: [],
    },
    inningsSummaries: {
      type: [
        new mongoose.Schema(
          {
            innings: { type: Number, required: true },
            team: { type: String, required: true },
            scoreText: { type: String, default: '' },
            summary: { type: String, default: '' },
            highlights: { type: [String], default: [] },
            source: { type: String, default: 'fallback' },
            createdAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    squads: {
      home: { type: [squadPlayerSchema], default: [] },
      away: { type: [squadPlayerSchema], default: [] },
    },
    scorecard: {
      type: [scorecardInningsSchema],
      default: [],
    },
    lastSeq: {
      type: Number,
      default: 0,
    },
    runId: {
      type: String,
      default: () => randomUUID(),
      trim: true,
    },
    lastSixBalls: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

matchSchema.index({ status: 1, format: 1, startTime: 1 });

export const Match = mongoose.model('Match', matchSchema);
