import crypto from 'node:crypto';
import net from 'node:net';
import tls from 'node:tls';

const CHANNEL = 'krikbuzz:ws:broadcast';
const INSTANCE_ID = crypto.randomUUID();

function encodeCommand(args) {
  let out = `*${args.length}\r\n`;
  for (const arg of args) {
    const str = String(arg);
    out += `$${Buffer.byteLength(str, 'utf8')}\r\n${str}\r\n`;
  }
  return out;
}

function createRespParser(onReply) {
  let buffer = Buffer.alloc(0);

  return function feed(chunk) {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length > 0) {
      const parsed = parseNext(buffer);
      if (!parsed) break;
      buffer = buffer.subarray(parsed.consumed);
      onReply(parsed.value);
    }
  };
}

function parseNext(buf) {
  const crlf = buf.indexOf('\r\n');
  if (crlf === -1) return null;
  const prefix = String.fromCharCode(buf[0]);
  const line = buf.subarray(1, crlf).toString('utf8');

  if (prefix === '+' || prefix === '-') {
    return { value: line, consumed: crlf + 2 };
  }
  if (prefix === ':') {
    return { value: Number(line), consumed: crlf + 2 };
  }
  if (prefix === '$') {
    const len = Number(line);
    if (len < 0) return { value: null, consumed: crlf + 2 };
    const end = crlf + 2 + len + 2;
    if (buf.length < end) return null;
    return {
      value: buf.subarray(crlf + 2, crlf + 2 + len).toString('utf8'),
      consumed: end,
    };
  }
  if (prefix === '*') {
    const count = Number(line);
    if (count < 0) return { value: null, consumed: crlf + 2 };
    let offset = crlf + 2;
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const item = parseNext(buf.subarray(offset));
      if (!item) return null;
      items.push(item.value);
      offset += item.consumed;
    }
    return { value: items, consumed: offset };
  }
  return { value: line, consumed: crlf + 2 };
}

function openRedisSocket(parsedUrl) {
  const isTls = parsedUrl.protocol === 'rediss:';
  const host = parsedUrl.hostname || '127.0.0.1';
  const port = Number(parsedUrl.port) || (isTls ? 6380 : 6379);
  const socket = isTls
    ? tls.connect({ host, port, servername: host })
    : net.createConnection({ host, port });

  const username = parsedUrl.username ? decodeURIComponent(parsedUrl.username) : '';
  const password = parsedUrl.password ? decodeURIComponent(parsedUrl.password) : '';

  socket.on('connect', () => {
    if (password) {
      const authArgs = username ? ['AUTH', username, password] : ['AUTH', password];
      socket.write(encodeCommand(authArgs));
    }
  });

  return socket;
}

export function createRedisPubSubAdapter(redisUrl, onRemoteMessage) {
  const trimmed = typeof redisUrl === 'string' ? redisUrl.trim() : '';
  if (!trimmed) {
    return {
      mode: 'memory',
      publish: () => false,
      close: async () => {},
    };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    console.warn('[WS:Redis] Invalid REDIS_URL; falling back to in-memory broadcast.');
    return {
      mode: 'memory',
      publish: () => false,
      close: async () => {},
    };
  }

  let pubSocket = null;
  let subSocket = null;
  let closed = false;
  let ready = false;

  try {
    pubSocket = openRedisSocket(parsedUrl);
    subSocket = openRedisSocket(parsedUrl);

    const parsePub = createRespParser(() => {});
    const parseSub = createRespParser((reply) => {
      if (!Array.isArray(reply) || reply[0] !== 'message' || reply.length < 3) {
        return;
      }
      try {
        const envelope = JSON.parse(reply[2]);
        if (!envelope || envelope.instanceId === INSTANCE_ID) {
          return;
        }
        onRemoteMessage(envelope.matchId, envelope.payload);
      } catch {
        // Ignore malformed pub/sub frames
      }
    });

    pubSocket.on('data', parsePub);
    subSocket.on('data', parseSub);

    pubSocket.on('connect', () => {
      ready = true;
    });

    subSocket.on('connect', () => {
      subSocket.write(encodeCommand(['SUBSCRIBE', CHANNEL]));
    });

    const handleErr = (role) => (err) => {
      ready = false;
      if (!closed) {
        console.warn(`[WS:Redis] ${role} connection issue (${err.message}); using local fallback.`);
      }
    };

    pubSocket.on('error', handleErr('publisher'));
    subSocket.on('error', handleErr('subscriber'));
  } catch (err) {
    console.warn(`[WS:Redis] Initialization failed (${err.message}); using in-memory broadcast.`);
    return {
      mode: 'memory',
      publish: () => false,
      close: async () => {},
    };
  }

  return {
    mode: 'redis',
    isReady: () => ready && !closed,
    publish(matchId, payload) {
      if (closed || !pubSocket || pubSocket.destroyed || !ready) {
        return false;
      }
      try {
        const serialized = JSON.stringify({
          instanceId: INSTANCE_ID,
          matchId,
          payload,
        });
        pubSocket.write(encodeCommand(['PUBLISH', CHANNEL, serialized]));
        return true;
      } catch {
        return false;
      }
    },
    async close() {
      closed = true;
      ready = false;
      for (const sock of [pubSocket, subSocket]) {
        if (sock && !sock.destroyed) {
          sock.destroy();
        }
      }
    },
  };
}
