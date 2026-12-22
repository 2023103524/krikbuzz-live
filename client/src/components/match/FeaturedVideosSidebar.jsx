import { useEffect, useState } from 'react';
import { API_URL } from '../../config.js';

export function FeaturedVideosSidebar({ videos: initialVideos, onSelectVideo, onViewAll }) {
  const [videos, setVideos] = useState(initialVideos || []);

  useEffect(() => {
    if (Array.isArray(initialVideos) && initialVideos.length > 0) {
      setVideos(initialVideos);
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/portal/videos?limit=6`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.videos) {
          setVideos(data.videos);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialVideos]);

  return (
    <aside className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#009270]">
          FEATURED VIDEOS
        </h2>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-[11px] font-bold text-gray-500 hover:text-[#009270]"
          >
            VIEW ALL &gt;
          </button>
        )}
      </div>

      <div className="p-3 space-y-3">
        {videos.slice(0, 5).map((video) => (
          <button
            key={video.videoId}
            type="button"
            onClick={() => onSelectVideo(video)}
            className="w-full text-left group rounded-lg border border-gray-200 overflow-hidden hover:border-[#009270] transition"
          >
            <div className="relative h-28 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-800 flex items-center justify-center">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white text-sm group-hover:bg-[#009270] transition">
                ▶
              </span>
              <span
                className={`absolute bottom-2 right-2 rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                  video.duration === 'LIVE' ? 'bg-red-600' : 'bg-black/80'
                }`}
              >
                {video.duration}
              </span>
              <span className="absolute top-2 left-2 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                {video.category}
              </span>
            </div>
            <div className="p-2.5 bg-white">
              <p className="text-xs font-bold text-gray-900 leading-snug line-clamp-2">
                {video.title}
              </p>
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
