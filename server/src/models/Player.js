import mongoose from 'mongoose';

const battingFormatSchema = new mongoose.Schema(
  {
    matches: { type: Number, default: 0 },
    innings: { type: Number, default: 0 },
    runs: { type: Number, default: 0 },
    highScore: { type: String, default: '0' },
    avg: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    sr: { type: Number, default: 0 },
    hundreds: { type: Number, default: 0 },
    fifties: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
  },
  { _id: false }
);

const bowlingFormatSchema = new mongoose.Schema(
  {
    matches: { type: Number, default: 0 },
    innings: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    bestFigures: { type: String, default: '-' },
    avg: { type: Number, default: 0 },
    econ: { type: Number, default: 0 },
    sr: { type: Number, default: 0 },
    fiveWickets: { type: Number, default: 0 },
  },
  { _id: false }
);

const recentMatchSchema = new mongoose.Schema(
  {
    matchId: { type: String, default: '' },
    matchTitle: { type: String, default: '' },
    opponent: { type: String, default: '' },
    format: { type: String, default: 'T20' },
    date: { type: Date, default: Date.now },
    batting: {
      runs: { type: Number, default: 0 },
      balls: { type: Number, default: 0 },
      fours: { type: Number, default: 0 },
      sixes: { type: Number, default: 0 },
      dismissal: { type: String, default: '' },
    },
    bowling: {
      overs: { type: String, default: '0.0' },
      maidens: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      econ: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    shortName: {
      type: String,
      default: '',
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
    },
    teamCode: {
      type: String,
      default: '',
      trim: true,
    },
    gender: {
      type: String,
      enum: ['Men', 'Women'],
      default: 'Men',
    },
    role: {
      type: String,
      enum: ['Batter', 'Bowler', 'Batting Allrounder', 'Bowling Allrounder', 'WK-Batter'],
      required: true,
    },
    battingStyle: {
      type: String,
      default: 'Right Handed Bat',
      trim: true,
    },
    bowlingStyle: {
      type: String,
      default: '',
      trim: true,
    },
    born: {
      type: String,
      default: '',
      trim: true,
    },
    birthPlace: {
      type: String,
      default: '',
      trim: true,
    },
    bio: {
      type: String,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    teams: {
      type: [String],
      default: [],
    },
    iccRankings: {
      batting: {
        test: { type: Number, default: null },
        odi: { type: Number, default: null },
        t20: { type: Number, default: null },
      },
      bowling: {
        test: { type: Number, default: null },
        odi: { type: Number, default: null },
        t20: { type: Number, default: null },
      },
      allRounder: {
        test: { type: Number, default: null },
        odi: { type: Number, default: null },
        t20: { type: Number, default: null },
      },
    },
    careerStats: {
      batting: {
        TEST: { type: battingFormatSchema, default: () => ({}) },
        ODI: { type: battingFormatSchema, default: () => ({}) },
        T20: { type: battingFormatSchema, default: () => ({}) },
      },
      bowling: {
        TEST: { type: bowlingFormatSchema, default: () => ({}) },
        ODI: { type: bowlingFormatSchema, default: () => ({}) },
        T20: { type: bowlingFormatSchema, default: () => ({}) },
      },
    },
    recentMatches: {
      type: [recentMatchSchema],
      default: [],
    },
  },
  { timestamps: true }
);

playerSchema.index({ name: 'text', country: 'text' });
playerSchema.index({ teamCode: 1 });

export const Player = mongoose.model('Player', playerSchema);
