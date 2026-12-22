import { useEffect, useState } from 'react';
import { API_URL, formatRelativeTime } from '../config.js';

const CATEGORIES = ['All', 'Match Report', 'Editorials', 'IPL', 'International', 'Women'];

export function NewsView({ onSelectArticle }) {
  const [category, setCategory] = useState('All');
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadNews() {
      setLoading(true);
      try {
        const query =
          category !== 'All' ? `?category=${encodeURIComponent(category)}&limit=20` : '?limit=20';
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
  }, [category]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-gray-200 p-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-sm">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap transition ${
              category === cat
                ? 'bg-[#009270] text-white border-[#009270]'
                : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-lg bg-white border border-gray-200 p-4 animate-pulse">
              <div className="h-3 w-24 bg-gray-200 rounded mb-2" />
              <div className="h-4 w-full bg-gray-200 rounded mb-2" />
              <div className="h-3 w-2/3 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-lg bg-white border border-gray-200 p-8 text-center text-xs text-gray-500">
          No stories found in {category}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {articles.map((article) => (
            <article
              key={article.articleId}
              className="rounded-lg bg-white border border-gray-200 p-4 shadow-sm flex flex-col justify-between hover:border-[#009270] transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#009270]">
                    {article.topicTag || article.category}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {formatRelativeTime(article.publishedAt)}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-gray-900 leading-snug mb-1.5">
                  {article.title}
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                  {article.summary}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
                <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                  {article.category}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="text-xs font-bold text-[#009270] hover:underline"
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
