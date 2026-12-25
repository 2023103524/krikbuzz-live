import { ChatMessage } from '../models/ChatMessage.js';
import { broadcastToMatch } from '../ws/wsHub.js';
import { moderateChatMessage } from './llmService.js';

const RATE_WINDOW_MS = 10_000;
const RATE_MAX_MESSAGES = 5;
const userTimestamps = new Map();

export function checkChatRateLimit(userId) {
  const key = String(userId);
  const now = Date.now();
  const windowStart = now - RATE_WINDOW_MS;
  const timestamps = (userTimestamps.get(key) || []).filter((ts) => ts > windowStart);

  if (timestamps.length >= RATE_MAX_MESSAGES) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    userTimestamps.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  userTimestamps.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetChatRateLimiter() {
  userTimestamps.clear();
}

export async function processAndBroadcastChat({ matchId, user, rawBody }) {
  const rawMessage =
    typeof rawBody?.text === 'string'
      ? rawBody.text
      : typeof rawBody?.message === 'string'
      ? rawBody.message
      : null;

  if (typeof rawMessage !== 'string') {
    return { status: 400, body: { error: 'Message text is required' } };
  }

  const message = rawMessage.trim();
  if (!message) {
    return { status: 400, body: { error: 'Message cannot be empty' } };
  }
  if (message.length > 300) {
    return { status: 400, body: { error: 'Message cannot exceed 300 characters' } };
  }

  const rate = checkChatRateLimit(user.id);
  if (!rate.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rate.retryAfterSec) },
      body: {
        error: `Rate limit exceeded: maximum ${RATE_MAX_MESSAGES} messages per 10 seconds`,
        retryAfterSec: rate.retryAfterSec,
      },
    };
  }

  const moderation = await moderateChatMessage(message);
  if (!moderation.allowed) {
    await ChatMessage.create({
      matchId,
      userId: user.id,
      userName: user.name,
      message,
      flagged: true,
      moderationReason: moderation.reason || 'Blocked by moderation',
    });

    return {
      status: 422,
      body: {
        error: 'Message blocked by moderation',
        reason: moderation.reason || 'Please keep the fan chat respectful.',
      },
    };
  }

  const doc = await ChatMessage.create({
    matchId,
    userId: user.id,
    userName: user.name,
    message,
  });

  const savedMsg = doc.toObject();
  delete savedMsg.__v;

  broadcastToMatch(matchId, {
    type: 'chat_message',
    matchId,
    message: savedMsg,
  });

  return { status: 201, body: savedMsg };
}
