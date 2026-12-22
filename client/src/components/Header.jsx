import { useAuth } from '../context/AuthContext.jsx';

export function Header({ status, onReconnect, onOpenAuth }) {
  const { user, logout } = useAuth();

  const pillConfig = {
    live: {
      dotClass: 'bg-emerald-300 animate-pulse',
      textClass: 'bg-emerald-950/35 text-emerald-100 border-emerald-400/40',
      label: 'LIVE',
      clickable: false,
    },
    connecting: {
      dotClass: 'bg-amber-300 animate-pulse',
      textClass: 'bg-amber-950/35 text-amber-100 border-amber-300/40',
      label: 'RECONNECTING',
      clickable: true,
    },
    reconnecting: {
      dotClass: 'bg-amber-300 animate-pulse',
      textClass: 'bg-amber-950/35 text-amber-100 border-amber-300/40',
      label: 'RECONNECTING',
      clickable: true,
    },
    offline: {
      dotClass: 'bg-red-400',
      textClass: 'bg-red-950/45 text-red-100 border-red-400/40',
      label: 'OFFLINE',
      clickable: true,
    },
  };

  const current = pillConfig[status] || pillConfig.reconnecting;

  return (
    <header className="bg-krik-green text-white shadow-sm">
      <div className="max-w-lg mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/15 text-xs font-extrabold tracking-tight">
            KB
          </span>
          <h1 className="text-sm sm:text-base font-bold tracking-tight truncate">
            Krikbuzz Live
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {current.clickable ? (
            <button
              type="button"
              onClick={onReconnect}
              title="Tap to reconnect now"
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] sm:text-[11px] font-semibold tracking-wide shrink-0 transition active:scale-95 ${current.textClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${current.dotClass}`} />
              <span>{current.label}</span>
            </button>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] sm:text-[11px] font-semibold tracking-wide shrink-0 ${current.textClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${current.dotClass}`} />
              <span>{current.label}</span>
            </span>
          )}

          {user ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 pl-2.5 pr-1.5 py-0.5 text-[11px] font-medium">
              <span className="max-w-[96px] truncate">
                {user.name} · {user.points} pts
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold hover:bg-white/30 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-full bg-white text-krik-green px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-50 transition"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
