// OrderX Hybrid Realtime Push Engine:
// 1. Native RFC-6455 WebSocket Server (/ws) on Node.js (zero external dependencies)
// 2. Persistent SSE Stream (/api/realtime/stream) on Vercel Serverless & Fallback
// 3. DB-persisted Ring Buffer (state.realtime_events) for multi-instance Serverless delivery
import crypto from 'node:crypto';
import { parseCookies, verifySessionToken } from './crypto.js';
import { nextId, nowIso, readState } from './store.js';

const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const memorySubscribers = new Set(); // { userId, role, send(evt) }
const pendingMemoryBatch = [];

export function emitRealtime(state, { type, scope = 'all', payload = {} }) {
  if (!Array.isArray(state.realtime_events)) state.realtime_events = [];
  const id = nextId(state, 'rt_events');
  const evt = {
    id,
    type,
    scope, // 'all' | 'admin' | 'user:<id>'
    payload,
    created_at: nowIso(),
    ts: Date.now(),
  };
  state.realtime_events.push(evt);
  if (state.realtime_events.length > 250) {
    state.realtime_events = state.realtime_events.slice(-250);
  }
  pendingMemoryBatch.push(evt);
  queueMicrotask(flushMemorySubscribers);
  return evt;
}

function canReceive(evt, userId, role) {
  if (!evt) return false;
  if (evt.scope === 'all') return true;
  if (evt.scope === 'admin') return role === 'admin';
  if (evt.scope === `user:${userId}`) return true;
  return false;
}

function flushMemorySubscribers() {
  if (pendingMemoryBatch.length === 0) return;
  const batch = pendingMemoryBatch.splice(0, pendingMemoryBatch.length);
  for (const evt of batch) {
    for (const sub of memorySubscribers) {
      if (canReceive(evt, sub.userId, sub.role)) {
        try { sub.send(evt); } catch {}
      }
    }
  }
}

export function subscribeMemory(userId, role, sendFn) {
  const sub = { userId: Number(userId), role: String(role || 'user'), send: sendFn };
  memorySubscribers.add(sub);
  return () => memorySubscribers.delete(sub);
}

export function getEventsSince(state, sinceId, userId, role) {
  const since = Math.max(0, Number(sinceId || 0));
  const list = Array.isArray(state.realtime_events) ? state.realtime_events : [];
  const latestId = list.reduce((m, e) => Math.max(m, Number(e.id || 0)), since);
  const events = list.filter((e) => Number(e.id) > since && canReceive(e, userId, role)).slice(-60);
  return { latestId, events };
}

// ==================== RFC-6455 WEBSOCKET FRAME ENCODER ====================
function encodeWsFrame(text, opcode = 0x1) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function decodeWsClientFrames(buf) {
  const frames = [];
  let offset = 0;
  while (offset + 2 <= buf.length) {
    const b0 = buf[offset];
    const b1 = buf[offset + 1];
    const opcode = b0 & 0x0f;
    const masked = Boolean(b1 & 0x80);
    let len = b1 & 0x7f;
    offset += 2;
    if (len === 126) {
      if (offset + 2 > buf.length) break;
      len = buf.readUInt16BE(offset);
      offset += 2;
    } else if (len === 127) {
      if (offset + 8 > buf.length) break;
      len = Number(buf.readBigUInt64BE(offset));
      offset += 8;
    }
    const maskLen = masked ? 4 : 0;
    if (offset + maskLen + len > buf.length) break;
    let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
    if (masked) {
      const mask = buf.subarray(offset, offset + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i++) out[i] = payload[i] ^ mask[i % 4];
      payload = out;
    }
    offset += maskLen + len;
    frames.push({ opcode, payload });
  }
  return frames;
}

export function attachWebSocketServer(httpServer) {
  httpServer.on('upgrade', async (req, socket) => {
    try {
      const urlObj = new URL(req.url, 'http://localhost');
      if (urlObj.pathname !== '/ws') {
        socket.destroy();
        return;
      }

      const key = req.headers['sec-websocket-key'];
      if (!key) {
        socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
        socket.destroy();
        return;
      }

      const cookies = parseCookies(req);
      const decoded = verifySessionToken(cookies.orderx_session);
      if (!decoded) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      const accept = crypto.createHash('sha1').update(key + WS_MAGIC).digest('base64');
      socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
      );

      const userId = Number(decoded.uid);
      const role = String(decoded.role || 'user');
      const since = Number(urlObj.searchParams.get('since') || 0);

      const sendJson = (obj) => {
        if (!socket.destroyed && socket.writable) {
          socket.write(encodeWsFrame(JSON.stringify(obj), 0x1));
        }
      };

      // Send initial hello + any missed events since reconnect
      const state = await readState();
      const { latestId, events } = getEventsSince(state, since, userId, role);
      sendJson({ kind: 'hello', transport: 'ws', latest_id: latestId });
      for (const evt of events) sendJson({ kind: 'event', event: evt });

      const unsub = subscribeMemory(userId, role, (evt) => {
        sendJson({ kind: 'event', event: evt });
      });

      const hb = setInterval(() => {
        if (!socket.destroyed && socket.writable) {
          socket.write(encodeWsFrame('', 0x9)); // Ping frame
        }
      }, 25000);

      socket.on('data', (chunk) => {
        try {
          for (const f of decodeWsClientFrames(chunk)) {
            if (f.opcode === 0x8) { // Close
              socket.end();
              return;
            }
            if (f.opcode === 0x9) { // Ping -> Pong
              socket.write(encodeWsFrame(f.payload.toString('utf8'), 0xa));
            }
          }
        } catch {}
      });

      const cleanup = () => {
        clearInterval(hb);
        unsub();
      };
      socket.on('close', cleanup);
      socket.on('error', cleanup);
    } catch {
      try { socket.destroy(); } catch {}
    }
  });
}
