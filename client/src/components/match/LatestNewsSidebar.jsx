import { useEffect, useState } from 'react';
import { API_URL, formatRelativeTime } from '../../config.js';
import { ChevronRightIcon } from '../common/ChevronRightIcon.jsx';

export function LatestNewsSidebar({ onSelectArticle, onViewAll }) {
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/portal/news?limit=6`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.articles) {
          setArticles(data.articles);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-[13px] font-bold uppercase tracking-wide text-[#009270]">
          LATEST NEWS
        </h2>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-0.5 leading-none text-[11px] font-bold text-gray-500 hover:text-[#009270] transition"
          >
            <span>MORE</span>
            <ChevronRightIcon className="w-3.5 h-3.5 shrink-0" />
          </button>
        )}
      </div>

      <ul className="divide-y divide-gray-100">
        {articles.map((article) => (
          <li key={article.articleId}>
            <button
              type="button"
              onClick={() => onSelectArticle(article)}
              className="w-full p-3 text-left hover:bg-gray-50 transition flex items-start gap-3"
            >
              <div className="h-14 w-20 rounded bg-gradient-to-br from-[#009270] to-slate-800 shrink-0 flex items-center justify-center text-[10px] font-extrabold text-white uppercase px-1 text-center">
                {article.category}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-gray-900 leading-snug line-clamp-2">
                  {article.title}
                </p>
                <p className="mt-1 text-[11px] text-gray-400">
                  {formatRelativeTime(article.publishedAt)}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
