import { useEffect, useState } from 'react';
import { API_URL } from '../../config.js';

function VideoThumbnail({ video, heightClass = 'h-36' }) {
  const [imgError, setImgError] = useState(false);
  const src =
    video.thumbnailUrl ||
    (video.youtubeId ? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg` : '');

  return (
    <div
      className={`relative w-full ${heightClass} bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-800 overflow-hidden rounded-t flex items-center justify-center`}
    >
      {src && !imgError && (
        <img
          src={src}
          alt={video.title}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover rounded-t"
        />
      )}
      <span className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition" />
      <span className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white text-sm group-hover:bg-[#009270] transition shadow">
        ▶
      </span>
      <span
        className={`absolute bottom-2 right-2 z-10 rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
          video.duration === 'LIVE' ? 'bg-red-600' : 'bg-black/80'
        }`}
      >
        {video.duration}
      </span>
      {video.category && (
        <span className="absolute top-2 left-2 z-10 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
          {video.category}
        </span>
      )}
    </div>
  );
}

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
      <div className="px-3.5 py-2.5 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-[13px] font-bold uppercase tracking-wide text-[#009270]">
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
            <VideoThumbnail video={video} heightClass="h-36" />
            <div className="p-2.5 bg-white space-y-1">
              <p className="text-[13px] font-bold text-gray-900 leading-snug line-clamp-2">
                {video.title}
              </p>
              {video.channelName && (
                <p className="text-[11px] text-gray-500">{video.channelName}</p>
              )}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
