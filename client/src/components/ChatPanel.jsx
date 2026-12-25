import { useEffect, useRef, useState } from 'react';
import { API_URL } from '../config.js';
import { useAuth } from '../context/AuthContext.jsx';

function formatTime(isoDate) {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatPanel({ matchId, chatMessages, onHydrateChat, onOpenAuth }) {
  const { user, authFetch } = useAuth();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [moderationWarning, setModerationWarning] = useState('');
  const [rateLimitSec, setRateLimitSec] = useState(0);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (rateLimitSec <= 0) return undefined;
    const timer = setTimeout(() => setRateLimitSec((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [rateLimitSec]);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoadingHistory(true);
      setHistoryError('');
      try {
        const res = await fetch(`${API_URL}/api/chat/${encodeURIComponent(matchId)}?limit=50`);
        if (!cancelled) {
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.messages)) {
              onHydrateChat(data.messages);
            }
          } else {
            setHistoryError('Could not load chat history.');
          }
        }
      } catch {
        if (!cancelled) {
          setHistoryError('Offline: showing cached or live socket messages.');
        }
      } finally {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      }
    }

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [matchId, onHydrateChat]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || rateLimitSec > 0) {
      return;
    }

    setSending(true);
    setError('');
    setModerationWarning('');
    try {
      const res = await authFetch(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
        method: 'POST',
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 422) {
          setModerationWarning(
            data.reason
              ? `${data.error || 'Message blocked'}: ${data.reason}`
              : data.error || 'Message blocked by AI moderation.'
          );
        } else if (res.status === 429) {
          const waitSec = Number(data.retryAfterSec) || 5;
          setRateLimitSec(waitSec);
          setError(
            data.error ||
              `Slow down! Max 5 messages per 10 seconds. Try again in ${waitSec}s.`
          );
        } else {
          setError(data.error || 'Failed to send message');
        }
        return;
      }
      if (data?._id) {
        onHydrateChat([data]);
      }
      setText('');
    } catch {
      setError('Network error while sending message');
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-label="Live Fan Chat"
      className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden flex flex-col h-[26rem]"
    >
      <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-gray-900">Live Fan Chat</h2>
          <p className="text-[10px] text-gray-400">AI-moderated · Limit: 5 msgs / 10s</p>
        </div>
        <span className="text-[11px] font-semibold text-gray-500 tabular-nums">
          {chatMessages.length} msgs
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-gray-50">
        {loadingHistory && chatMessages.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-8">Loading fan chat...</p>
        ) : historyError && chatMessages.length === 0 ? (
          <p className="text-xs text-amber-700 text-center py-8">{historyError}</p>
        ) : chatMessages.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-8">
            No messages yet. Start the match banter!
          </p>
        ) : (
          chatMessages.map((msg) => {
            const isOwn = user && msg.userId === user.id;
            return (
              <div
                key={msg._id}
                className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                    isOwn
                      ? 'bg-[#009270] text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 mb-0.5 text-[10px] ${
                      isOwn ? 'text-emerald-100 justify-end' : 'text-gray-400'
                    }`}
                  >
                    <span className="font-semibold">{isOwn ? 'You' : msg.userName}</span>
                    <span>{formatTime(msg.createdAt)}</span>
                  </div>
                  <p className="text-xs sm:text-sm leading-snug break-words">{msg.message}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-gray-200 bg-white p-3 space-y-2">
        {moderationWarning && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
          >
            Moderation blocked: {moderationWarning}
          </div>
        )}
        {rateLimitSec > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 tabular-nums"
          >
            Rate limit active (5 msgs / 10s). Retry in {rateLimitSec}s.
          </div>
        )}
        {error && rateLimitSec === 0 && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {!user ? (
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="min-h-[44px] sm:min-h-0 w-full rounded-lg border border-[#009270] py-2 text-xs font-bold text-[#009270] hover:bg-emerald-50 transition"
          >
            Sign in to chat
          </button>
        ) : (
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={300}
              value={text}
              aria-label="Fan chat message"
              onChange={(e) => setText(e.target.value)}
              placeholder="Say something about the match..."
              className="min-h-[44px] sm:min-h-0 flex-1 min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-xs sm:text-sm focus:border-[#009270] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !text.trim() || rateLimitSec > 0}
              className="min-h-[44px] sm:min-h-0 rounded-lg bg-[#009270] px-4 py-2 text-xs font-bold text-white hover:bg-[#007a5e] disabled:opacity-50 transition shrink-0"
            >
              {rateLimitSec > 0 ? `${rateLimitSec}s` : 'Send'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
