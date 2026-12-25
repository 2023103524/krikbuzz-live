import mongoose from 'mongoose';

const videoItemSchema = new mongoose.Schema(
  {
    videoId: {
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
    duration: {
      type: String,
      default: '03:45',
      trim: true,
    },
    thumbnailUrl: {
      type: String,
      default: '',
      trim: true,
    },
    youtubeId: {
      type: String,
      default: '',
      trim: true,
    },
    youtubeUrl: {
      type: String,
      default: '',
      trim: true,
    },
    channelName: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: 'Highlights',
      trim: true,
    },
    section: {
      type: String,
      enum: ['match', 'featured'],
      default: 'featured',
    },
    summary: {
      type: String,
      default: '',
      trim: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

videoItemSchema.index({ publishedAt: -1 });

export const VideoItem = mongoose.model('VideoItem', videoItemSchema);
