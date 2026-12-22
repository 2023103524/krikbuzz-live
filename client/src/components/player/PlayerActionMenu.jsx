import { useEffect } from 'react';

export function PlayerActionMenu({ target, onClose, onViewMatchPerformance, onViewProfile }) {
  useEffect(() => {
    if (!target) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const rect = target.rect;
  const usePopover = rect && typeof window !== 'undefined' && window.innerWidth >= 640;
  const style = usePopover
    ? {
        position: 'fixed',
        top: Math.min(window.innerHeight - 130, Math.max(12, rect.bottom + 6)),
        left: Math.min(window.innerWidth - 235, Math.max(12, rect.left)),
      }
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/20 sm:bg-transparent flex items-end sm:block justify-center"
      onClick={onClose}
    >
      <div
        role="menu"
        style={style}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-56 rounded-t-2xl sm:rounded-xl bg-white border border-gray-200 shadow-xl p-2 space-y-1"
      >
        <div className="px-3 py-1.5 border-b border-gray-100 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-gray-900 truncate">{target.name}</span>
          {target.role && (
            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 shrink-0">
              {target.role}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onViewMatchPerformance(target.name, target.matchId);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-gray-800 hover:bg-emerald-50 hover:text-[#007358] transition"
        >
          <span aria-hidden="true">📈</span>
          <span>View match performance</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onViewProfile(target.name);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-gray-800 hover:bg-emerald-50 hover:text-[#007358] transition"
        >
          <span aria-hidden="true">👤</span>
          <span>View profile</span>
        </button>
      </div>
    </div>
  );
}
