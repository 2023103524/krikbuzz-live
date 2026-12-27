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
  const isSubmittingRef = useRef(false);
  const micSessionHandledRef = useRef(false);
  const lastSubmittedRef = useRef({ text: '', ts: 0 });

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  async function submitQuestion(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || isSubmittingRef.current) {
      return;
    }

    const now = Date.now();
    const normalizedKey = trimmed.toLowerCase();
    if (
      lastSubmittedRef.current.text === normalizedKey &&
      now - lastSubmittedRef.current.ts < 2500
    ) {
      return;
    }

    isSubmittingRef.current = true;
    lastSubmittedRef.current = { text: normalizedKey, ts: now };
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
          contextBallCount: data.groundedDeliveries ?? data.contextBallCount ?? 0,
          lastSeq: data.lastSeq,
        },
        ...prev,
      ]);
      setQuestion('');
    } catch {
      setError('Network error while checking the live match feed.');
    } finally {
      isSubmittingRef.current = false;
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

    if (asking || isSubmittingRef.current) {
      return;
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setListening(false);
      return;
    }

    setError('');
    micSessionHandledRef.current = false;
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => {
      setListening(false);
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };
    recognition.onerror = () => {
      setListening(false);
      if (!micSessionHandledRef.current) {
        setError('Could not capture voice query. Please type your question.');
      }
    };
    recognition.onresult = (event) => {
      if (micSessionHandledRef.current) {
        return;
      }
      let finalTranscript = '';
      const startIndex = event.resultIndex || 0;
      for (let i = startIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result?.isFinal && result[0]?.transcript) {
          finalTranscript += `${result[0].transcript} `;
        }
      }
      const cleaned = finalTranscript.trim();
      if (!cleaned) {
        return;
      }
      micSessionHandledRef.current = true;
      recognition.onresult = null;
      try {
        recognition.stop();
      } catch {}
      setListening(false);
      setQuestion(cleaned);
      submitQuestion(cleaned);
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
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
