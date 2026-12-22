import { useState } from 'react';
import { API_URL } from '../config.js';

const SUGGESTION_CHIPS = [
  'Who scored the last boundary?',
  'What happened in the last over?',
  'What is the current run rate and score?',
];

export function AskPanel({ matchId }) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const [entries, setEntries] = useState([]);

  async function submitQuestion(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || asking) {
      return;
    }

    setAsking(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, question: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not get an answer right now.');
        return;
      }

      setEntries((prev) => [
        {
          id: `${Date.now()}-${prev.length}`,
          question: data.question,
          answer: data.answer,
          source: data.source,
          contextBallCount: data.contextBallCount,
          lastSeq: data.lastSeq,
        },
        ...prev,
      ]);
      setQuestion('');
    } catch {
      setError('Network error while checking the live match feed.');
    } finally {
      setAsking(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitQuestion(question);
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-4">
      <div>
        <h2 className="text-sm font-bold text-gray-900">Ask the Match AI</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Answers are strictly grounded in the live MongoDB match state and last 20 balls.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={asking}
            onClick={() => submitQuestion(chip)}
            className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-[11px] font-medium text-krik-dark hover:bg-emerald-100 disabled:opacity-50 transition text-left"
          >
            {chip}
          </button>
        ))}
      </div>

      <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
        <input
          type="text"
          maxLength={250}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, recent balls, or wickets..."
          className="flex-1 min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-krik-green focus:outline-none"
        />
        <button
          type="submit"
          disabled={asking || !question.trim()}
          className="rounded-lg bg-krik-green px-4 py-2 text-xs font-bold text-white hover:bg-krik-dark disabled:opacity-50 transition shrink-0"
        >
          Ask
        </button>
      </form>

      {asking && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 text-xs font-medium text-krik-dark animate-pulse">
          Checking live match feed...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {entries.length > 0 && (
        <div className="space-y-3 pt-1">
          {entries.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2"
            >
              <p className="text-xs font-bold text-gray-800">Q: {item.question}</p>
              <p className="text-sm text-gray-700 leading-snug">{item.answer}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center rounded-full bg-white border border-gray-200 px-2.5 py-0.5 text-[10px] font-medium text-gray-500 tabular-nums">
                  Grounded in last {item.contextBallCount} balls · seq #{item.lastSeq}
                </span>
                {item.source === 'fallback' && (
                  <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Fallback mode
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
