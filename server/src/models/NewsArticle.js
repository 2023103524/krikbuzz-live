import mongoose from 'mongoose';

const newsArticleSchema = new mongoose.Schema(
  {
    articleId: {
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
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: [
        'Latest News',
        'Premium Editorials',
        'Topics',
        'Spotlight',
        'Opinions',
        'Specials',
        'Stats & Analysis',
        'Interviews',
        'Live Blogs',
        'Harsha Bhogle',
        'Latest',
        'Match Report',
        'Editorials',
        'IPL',
        'International',
        'Women',
      ],
      default: 'Latest News',
    },
    author: {
      type: String,
      default: 'Krikbuzz Desk',
      trim: true,
    },
    topicTag: {
      type: String,
      default: '',
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    relatedMatchId: {
      type: String,
      default: '',
      trim: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

newsArticleSchema.index({ publishedAt: -1 });
newsArticleSchema.index({ category: 1, publishedAt: -1 });

export const NewsArticle = mongoose.model('NewsArticle', newsArticleSchema);
