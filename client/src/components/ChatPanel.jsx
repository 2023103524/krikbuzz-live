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
  const [loadingHistory, setLoadingHistory] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoadingHistory(true);
      try {
        const res = await fetch(`${API_URL}/api/chat/${encodeURIComponent(matchId)}?limit=50`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          if (Array.isArray(data.messages)) {
            onHydrateChat(data.messages);
          }
        }
      } catch {
        // Live WS will still deliver messages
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
    if (!trimmed || sending) {
      return;
    }

    setSending(true);
    setError('');
    setModerationWarning('');
    try {
      const res = await authFetch(`/api/chat/${encodeURIComponent(matchId)}`, {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 422) {
          setModerationWarning(
            data.reason
              ? `${data.error || 'Message blocked'}: ${data.reason}`
              : data.error || 'Message blocked by moderation.'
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
    <section className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden flex flex-col h-[28rem]">
      <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-900">Live Fan Chat</h2>
        <span className="text-[11px] text-gray-400">{chatMessages.length} msgs</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-gray-50">
        {loadingHistory && chatMessages.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-8">Loading fan chat...</p>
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
                  className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                    isOwn
                      ? 'bg-krik-green text-white rounded-br-sm'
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
                  <p className="text-sm leading-snug break-words">{msg.message}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-gray-200 bg-white p-3">
        {moderationWarning && (
          <div
            role="alert"
            className="mb-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
          >
            {moderationWarning}
          </div>
        )}
        {error && <p className="text-xs text-red-600 mb-2">{error}</p>}

        {!user ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full rounded-lg border border-krik-green py-2 text-xs font-bold text-krik-green hover:bg-emerald-50 transition"
          >
            Sign in to chat
          </button>
        ) : (
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={300}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Say something about the match..."
              className="flex-1 min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-krik-green focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="rounded-lg bg-krik-green px-4 py-2 text-xs font-bold text-white hover:bg-krik-dark disabled:opacity-50 transition shrink-0"
            >
              Send
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
