export function InningsSummaryCard({ summaries }) {
  if (!Array.isArray(summaries) || summaries.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="AI Innings Summary"
      className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white p-3.5 shadow-sm space-y-2.5"
    >
      {summaries.map((item) => (
        <div key={`summary-inn-${item.innings}`} className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#009270] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                AI Innings {item.innings} Summary
              </span>
              <span className="text-xs font-extrabold text-gray-900 tabular-nums">
                {item.scoreText}
              </span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
              {item.source === 'llm' ? 'AI Generated' : 'Match Stats Grounded'}
            </span>
          </div>

          {item.summary && (
            <p className="text-xs font-semibold text-gray-800 leading-snug">{item.summary}</p>
          )}

          {Array.isArray(item.highlights) && item.highlights.length > 0 && (
            <ul className="space-y-1 pl-4 list-disc text-xs text-gray-700">
              {item.highlights.slice(0, 3).map((hl, idx) => (
                <li key={idx} className="leading-snug">
                  {hl}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
