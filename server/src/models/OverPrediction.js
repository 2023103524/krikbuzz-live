import mongoose from 'mongoose';

const overPredictionSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    innings: {
      type: Number,
      required: true,
      min: 1,
    },
    over: {
      type: Number,
      required: true,
      min: 1,
    },
    bucket: {
      type: String,
      enum: ['0-5', '6-10', '11+'],
      required: true,
    },
    actualRuns: {
      type: Number,
      default: null,
    },
    actualBucket: {
      type: String,
      enum: ['0-5', '6-10', '11+', null],
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'won', 'lost'],
      default: 'pending',
    },
    pointsAwarded: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

overPredictionSchema.index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });
overPredictionSchema.index({ matchId: 1, innings: 1, over: 1, status: 1 });

export const OverPrediction = mongoose.model('OverPrediction', overPredictionSchema);
