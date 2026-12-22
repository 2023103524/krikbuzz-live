import { useEffect } from 'react';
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-modal-title"
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl bg-white overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-video bg-gradient-to-br from-gray-900 via-emerald-950 to-gray-900 flex flex-col items-center justify-center p-6 text-center text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video preview"
            className="absolute top-3 right-3 rounded-full bg-black/40 px-2.5 py-1 text-xs font-bold text-white hover:bg-black/60"
          >
            ✕
          </button>

          <span
            className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full ${
              video.duration === 'LIVE' ? 'bg-red-600 animate-pulse' : 'bg-[#009270]'
            } text-white text-lg shadow-lg`}
          >
            ▶
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-1">
            {video.category} · {video.duration}
          </span>
          <p className="text-xs text-emerald-100/80 max-w-sm">
            Match Preview Studio · Live Commentary & Tactical Breakdown
          </p>
        </div>

        <div className="p-4 space-y-2.5">
          <h2 id="video-modal-title" className="text-base font-extrabold text-gray-900">
            {video.title}
          </h2>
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
