import { useEffect, useState } from 'react';
import { API_URL, formatRelativeTime } from '../config.js';

export function VideosView({ onSelectVideo }) {
  const [videos, setVideos] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadVideos() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/portal/videos?limit=12`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          setVideos(Array.isArray(data.videos) ? data.videos : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadVideos();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = videos.filter((v) => (category === 'All' ? true : v.category === category));

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-gray-200 p-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-sm">
        {['All', 'Highlights', 'Post Match', 'Press Conference'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap transition ${
              category === cat
                ? 'bg-[#009270] text-white border-[#009270]'
                : 'bg-gray-50 text-gray-700 border-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-lg bg-white border border-gray-200 h-48 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visible.map((video) => (
            <button
              key={video.videoId}
              type="button"
              onClick={() => onSelectVideo(video)}
              className="text-left group rounded-lg bg-white border border-gray-200 overflow-hidden shadow-sm hover:border-[#009270] transition flex flex-col"
            >
              <div className="relative h-36 bg-gradient-to-br from-slate-800 via-emerald-900 to-slate-900 flex items-center justify-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white text-base group-hover:bg-[#009270] transition">
                  ▶
                </span>
                <span
                  className={`absolute bottom-2 right-2 rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                    video.duration === 'LIVE' ? 'bg-red-600' : 'bg-black/75'
                  }`}
                >
                  {video.duration}
                </span>
                <span className="absolute top-2 left-2 rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  {video.category}
                </span>
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-snug mb-1.5">
                  {video.title}
                </h3>
                <span className="text-[11px] text-gray-400">
                  {formatRelativeTime(video.publishedAt)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
