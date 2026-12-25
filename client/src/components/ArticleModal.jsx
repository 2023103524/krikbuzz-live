import { useEffect } from 'react';
import {
  NEWS_FALLBACK_IMAGE,
  formatRelativeTime,
  handleNewsImageError,
} from '../config.js';

export function ArticleModal({ article, onClose, onOpenRelatedMatch }) {
  useEffect(() => {
    if (!article) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) {
    return null;
  }

  const paragraphs = String(article.content || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      onClick={onClose}
    >
      <article
        role="dialog"
        aria-modal="true"
        aria-labelledby="article-modal-title"
        className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="space-y-1">
            {article.topicTag && (
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#009270]">
                {article.topicTag}
              </span>
            )}
            <h2 id="article-modal-title" className="text-lg font-extrabold text-gray-900 leading-snug">
              {article.title}
            </h2>
            <p className="text-[11px] text-gray-500">
              {article.category} · {formatRelativeTime(article.publishedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="rounded-md px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 shrink-0"
          >
            ✕
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-100 mb-4">
          <img
            src={article.imageUrl || NEWS_FALLBACK_IMAGE}
            alt={article.title}
            onError={handleNewsImageError}
            className="w-full h-full object-cover"
          />
        </div>

        <p className="text-sm font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
          {article.summary}
        </p>

        <div className="space-y-3 text-sm text-gray-800 leading-relaxed">
          {paragraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {article.relatedMatchId && (
          <div className="mt-5 pt-4 border-t border-gray-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onOpenRelatedMatch(article.relatedMatchId);
                onClose();
              }}
              className="rounded-lg bg-[#009270] px-4 py-2 text-xs font-bold text-white hover:bg-[#007358] transition"
            >
              Open Match View →
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
