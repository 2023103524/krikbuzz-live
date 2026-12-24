import { useEffect, useState } from 'react';
import { formatRelativeTime } from '../config.js';

export function VideoModal({ video, onClose, onOpenLive }) {
  useEffect(() => {
    if (!video) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [video, onClose]);

  if (!video) {
    return null;
  }

  const youtubeId = video.youtubeId || '';
  const youtubeUrl =
    video.youtubeUrl || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-modal-title"
        className="w-full sm:max-w-2xl rounded-t-2xl sm:rounded-xl bg-white overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-video bg-black">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video preview"
            className="absolute top-3 right-3 z-10 rounded-full bg-black/65 px-2.5 py-1 text-xs font-bold text-white hover:bg-black/85"
          >
            ✕
          </button>

          {youtubeId ? (
            <iframe
              src={`https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1`}
              title={video.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <VideoFallbackHero video={video} />
          )}
        </div>

        <div className="p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase text-[#007358]">
              {video.category} · {video.duration}
            </span>
            {youtubeUrl && (
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-red-600 hover:bg-red-700 px-3 py-1 text-[11px] font-bold text-white transition"
              >
                Open on YouTube ↗
              </a>
            )}
          </div>

          <h2 id="video-modal-title" className="text-base font-bold text-gray-900">
            {video.title}
          </h2>
          {video.channelName && (
            <p className="text-[11px] font-medium text-gray-500">
              Source: {video.channelName}
            </p>
          )}
          <p className="text-xs text-gray-600 leading-relaxed">{video.summary}</p>
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px] text-gray-400">
            <span>Published {formatRelativeTime(video.publishedAt)}</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLive();
              }}
              className="font-bold text-[#009270] hover:underline"
            >
              Go to Live Match Centre →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function VideoFallbackHero({ video }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <div className="w-full h-full bg-gradient-to-br from-gray-900 via-emerald-950 to-gray-900 flex flex-col items-center justify-center p-6 text-center text-white">
      {video.thumbnailUrl && !imgErr && (
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          onError={() => setImgErr(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
      )}
      <span
        className={`relative mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full ${
          video.duration === 'LIVE' ? 'bg-red-600 animate-pulse' : 'bg-[#009270]'
        } text-white text-lg shadow-lg`}
      >
        ▶
      </span>
      <span className="relative rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-1">
        {video.category} · {video.duration}
      </span>
    </div>
  );
}
