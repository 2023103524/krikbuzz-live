import { useEffect, useState } from 'react';
import {
  API_URL,
  NEWS_CATEGORIES,
  NEWS_FALLBACK_IMAGE,
  formatRelativeTime,
  handleNewsImageError,
} from '../config.js';

export function NewsView({
  selectedCategory = 'all-stories',
  onCategoryChange,
  onSelectArticle,
}) {
  const [localCategory, setLocalCategory] = useState(selectedCategory);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  const activeSlug = selectedCategory || localCategory || 'all-stories';
  const activeMeta =
    NEWS_CATEGORIES.find((c) => c.slug === activeSlug || c.label === activeSlug) ||
    NEWS_CATEGORIES[0];

  useEffect(() => {
    setLocalCategory(selectedCategory || 'all-stories');
  }, [selectedCategory]);

  useEffect(() => {
    let cancelled = false;
    async function loadNews() {
      setLoading(true);
      try {
        const query =
          activeMeta.slug !== 'all-stories'
            ? `?category=${encodeURIComponent(activeMeta.slug)}&limit=50`
            : '?limit=50';
        const res = await fetch(`${API_URL}/api/portal/news${query}`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          setArticles(Array.isArray(data.articles) ? data.articles : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadNews();
    return () => {
      cancelled = true;
    };
  }, [activeMeta.slug]);

  function handleSelectCategory(slug) {
    setLocalCategory(slug);
    if (onCategoryChange) {
      onCategoryChange(slug);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-gray-200 p-3 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-base sm:text-lg font-extrabold text-gray-900">
            Cricket News · {activeMeta.label}
          </h1>
          <span className="text-[11px] font-semibold text-gray-400 tabular-nums">
            {articles.length} {articles.length === 1 ? 'story' : 'stories'}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="News Categories"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-0.5"
        >
          {NEWS_CATEGORIES.map((cat) => {
            const isActive = cat.slug === activeMeta.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectCategory(cat.slug)}
                className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition shrink-0 ${
                  isActive
                    ? 'bg-[#009270] text-white border-[#009270]'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-lg bg-white border border-gray-200 p-4 animate-pulse">
              <div className="aspect-video w-full bg-gray-200 rounded mb-3" />
              <div className="h-3 w-24 bg-gray-200 rounded mb-2" />
              <div className="h-4 w-full bg-gray-200 rounded mb-2" />
              <div className="h-3 w-2/3 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-500">
          No stories found in {activeMeta.label}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {articles.map((article) => (
            <article
              key={article.articleId}
              className="rounded-lg bg-white border border-gray-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-[#009270] transition"
            >
              <div>
                <div className="relative aspect-video w-full bg-slate-100 overflow-hidden rounded-t-lg">
                  <img
                    src={article.imageUrl || NEWS_FALLBACK_IMAGE}
                    alt={article.title}
                    loading="lazy"
                    onError={handleNewsImageError}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {article.category}
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#009270] truncate">
                      {article.topicTag || article.category}
                    </span>
                    <span className="text-[11px] text-gray-400 shrink-0">
                      {formatRelativeTime(article.publishedAt)}
                    </span>
                  </div>
                  <h2 className="text-sm font-extrabold text-gray-900 leading-snug mb-1.5">
                    {article.title}
                  </h2>
                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                    {article.summary}
                  </p>
                </div>
              </div>

              <div className="px-4 py-2.5 border-t border-gray-100 flex items-center justify-between gap-2 bg-gray-50/50">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="rounded bg-white border border-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-600 shrink-0">
                    {article.category}
                  </span>
                  {article.author && (
                    <span className="text-[11px] text-gray-500 truncate">
                      By {article.author}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="text-xs font-bold text-[#009270] hover:underline shrink-0"
                >
                  Read full report →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
