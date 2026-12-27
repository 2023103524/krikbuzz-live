import { useEffect, useState } from 'react';
import { API_URL } from '../../config.js';
import { ChevronRightIcon } from '../common/ChevronRightIcon.jsx';

function VideoThumbnail({ video }) {
  const [imgError, setImgError] = useState(false);
  const src =
    video.thumbnailUrl ||
    (video.youtubeId ? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg` : '');

  return (
    <div
      className="relative w-full aspect-video bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-800 overflow-hidden rounded-t flex items-center justify-center"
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
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/65 text-white group-hover:bg-[#009270] group-hover:scale-110 transition-all shadow-md">
          <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </div>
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
  const featuredInitial = Array.isArray(initialVideos)
    ? initialVideos.filter((v) => v.section !== 'match')
    : [];
  const [videos, setVideos] = useState(featuredInitial);

  useEffect(() => {
    const filtered = Array.isArray(initialVideos)
      ? initialVideos.filter((v) => v.section !== 'match')
      : [];
    if (filtered.length > 0) {
      setVideos(filtered);
      return undefined;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/portal/videos?section=featured&limit=6`)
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
            className="inline-flex items-center gap-0.5 leading-none text-[11px] font-bold text-gray-500 hover:text-[#009270] transition"
          >
            <span>VIEW ALL</span>
            <ChevronRightIcon className="w-3.5 h-3.5 shrink-0" />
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
            <VideoThumbnail video={video} />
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
