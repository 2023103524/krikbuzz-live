import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
    },
    seq: {
      type: Number,
      required: true,
    },
    runId: {
      type: String,
      default: '',
      trim: true,
    },
    innings: {
      type: Number,
      required: true,
    },
    over: {
      type: Number,
      required: true,
    },
    ballInOver: {
      type: Number,
      required: true,
    },
    outcome: {
      type: String,
      required: true,
    },
    runs: {
      type: Number,
      required: true,
    },
    extras: {
      type: Number,
      default: 0,
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    batter: {
      type: String,
      required: true,
      trim: true,
    },
    nonStriker: {
      type: String,
      default: '',
      trim: true,
    },
    dismissalText: {
      type: String,
      default: '',
      trim: true,
    },
    bowler: {
      type: String,
      required: true,
      trim: true,
    },
    batterRuns: {
      type: Number,
      default: null,
    },
    batterBalls: {
      type: Number,
      default: null,
    },
    bowlerFigures: {
      type: String,
      default: '',
      trim: true,
    },
    totalRuns: {
      type: Number,
      default: null,
    },
    totalWickets: {
      type: Number,
      default: null,
    },
    commentary: {
      type: String,
      default: '',
    },
    aiNote: {
      type: String,
      default: '',
    },
    highlightTag: {
      type: String,
      enum: [
        'none',
        'four',
        'six',
        'wicket',
        'fifty',
        'hundred',
        'dropped_catch',
        'udrs',
        'other',
      ],
      default: 'none',
    },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.model('Ball', ballSchema);
