export function NavHistoryButtons({
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
}) {
  return (
    <div className="inline-flex items-center gap-1 shrink-0" role="group" aria-label="History Navigation">
      <button
        type="button"
        onClick={onGoBack}
        disabled={!canGoBack}
        aria-label="Go back"
        title="Back"
        className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-white/20 bg-white/10 text-white transition ${
          canGoBack
            ? 'hover:bg-white/25 active:scale-95 cursor-pointer'
            : 'opacity-40 cursor-not-allowed'
        }`}
      >
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      <button
        type="button"
        onClick={onGoForward}
        disabled={!canGoForward}
        aria-label="Go forward"
        title="Forward"
        className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-white/20 bg-white/10 text-white transition ${
          canGoForward
            ? 'hover:bg-white/25 active:scale-95 cursor-pointer'
            : 'opacity-40 cursor-not-allowed'
        }`}
      >
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
}
