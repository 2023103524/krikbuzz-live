import { useRef, useState } from 'react';
import { API_URL } from '../config.js';

const SUGGESTION_CHIPS = [
  'Who scored the last boundary?',
  'What happened in the last over?',
  'What is the current run rate and top scorer?',
];

export function AskPanel({ matchId }) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [entries, setEntries] = useState([]);
  const recognitionRef = useRef(null);

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  async function submitQuestion(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || asking) {
      return;
    }

    setAsking(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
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

  function handleVoiceAsk() {
    if (!SpeechRecognitionCtor) {
      setError('Voice recognition is not supported in this browser.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    setError('');
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setError('Could not capture voice query. Please type your question.');
    };
    recognition.onresult = (event) => {
      const spoken = event?.results?.[0]?.[0]?.transcript || '';
      if (spoken.trim()) {
        setQuestion(spoken.trim());
        submitQuestion(spoken.trim());
      }
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  }

  return (
    <section
      aria-label="Ask the Match AI"
      className="rounded-xl border border-gray-200 bg-white p-3.5 sm:p-4 shadow-sm space-y-3.5"
    >
      <div>
        <h2 className="text-sm font-bold text-gray-900">Ask the Match AI</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Answers are strictly grounded in stored MongoDB deliveries. Unknown facts are refused honestly.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={asking}
            onClick={() => submitQuestion(chip)}
            className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-[11px] font-medium text-[#007358] hover:bg-emerald-100 disabled:opacity-50 transition text-left"
          >
            {chip}
          </button>
        ))}
      </div>

      <form onSubmit={handleFormSubmit} className="flex items-center gap-1.5 sm:gap-2">
        <input
          type="text"
          maxLength={250}
          value={question}
          aria-label="Ask a question about the live match"
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, boundaries, top scorer..."
          className="min-h-[44px] sm:min-h-0 flex-1 min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-xs sm:text-sm focus:border-[#009270] focus:outline-none"
        />
        {SpeechRecognitionCtor && (
          <button
            type="button"
            onClick={handleVoiceAsk}
            disabled={asking}
            aria-label={listening ? 'Stop voice input' : 'Ask using voice'}
            title={listening ? 'Listening... click to stop' : 'Ask with voice'}
            className={`min-h-[44px] sm:min-h-0 rounded-lg border px-2.5 py-2 text-xs font-bold transition shrink-0 ${
              listening
                ? 'border-red-400 bg-red-50 text-red-700 animate-pulse'
                : 'border-gray-300 bg-gray-50 text-gray-700 hover:border-[#009270] hover:text-[#009270]'
            }`}
          >
            {listening ? 'Stop' : 'Mic'}
          </button>
        )}
        <button
          type="submit"
          disabled={asking || !question.trim()}
          className="min-h-[44px] sm:min-h-0 rounded-lg bg-[#009270] px-3.5 sm:px-4 py-2 text-xs font-bold text-white hover:bg-[#007a5e] disabled:opacity-50 transition shrink-0"
        >
          Ask
        </button>
      </form>

      {asking && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 text-xs font-medium text-[#007358] animate-pulse">
          Checking stored live match feed...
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

      {entries.length === 0 && !asking ? (
        <p className="text-xs text-gray-400">
          Tap a prompt above or ask a question about the current innings.
        </p>
      ) : (
        <div className="space-y-3 pt-1">
          {entries.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2"
            >
              <p className="text-xs font-bold text-gray-800">Q: {item.question}</p>
              <p className="text-xs sm:text-sm text-gray-700 leading-snug">{item.answer}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center rounded-full bg-white border border-gray-200 px-2.5 py-0.5 text-[10px] font-medium text-gray-500 tabular-nums">
                  Grounded in {item.contextBallCount} stored deliveries
                </span>
                {item.source === 'fallback' && (
                  <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Deterministic DB facts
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
