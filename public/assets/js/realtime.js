// OrderX Unified Realtime Client (Auto WebSocket /ws -> Auto SSE /api/realtime/stream fallback)
// Keeps ONE persistent live connection per browser tab — zero re-sync or reload when switching tabs!
export class RealtimeClient {
  constructor({ onEvent, onStatus }) {
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.lastEventId = 0;
    this.ws = null;
    this.sse = null;
    this.stopped = false;
    this.retryTimer = null;
    this.transport = 'idle';
    this.wsFailedOnce = false;
  }

  start(initialEventId = 0) {
    this.stopped = false;
    if (initialEventId > this.lastEventId) this.lastEventId = initialEventId;
    this.connect();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    if (this.sse) { try { this.sse.close(); } catch {} this.sse = null; }
    this.setStatus('closed');
  }

  setStatus(status, transport = this.transport) {
    this.transport = transport;
    if (this.onStatus) this.onStatus({ status, transport });
  }

  handleIncoming(evt) {
    if (!evt || !evt.type) return;
    if (Number(evt.id || 0) > this.lastEventId) {
      this.lastEventId = Number(evt.id);
    }
    if (this.onEvent) this.onEvent(evt);
  }

  connect() {
    if (this.stopped) return;
    // Try native WebSocket first (Node server / VPS); fall back seamlessly to SSE on Serverless (Vercel)
    const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!this.wsFailedOnce && isLocalHost && 'WebSocket' in window) {
      this.connectWs();
    } else {
      this.connectSse();
    }
  }

  connectWs() {
    if (this.stopped) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws?since=${this.lastEventId}`;
    let opened = false;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      ws.onopen = () => {
        opened = true;
        this.setStatus('connected', 'ws');
      };
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.kind === 'hello' && msg.latest_id > this.lastEventId) {
            this.lastEventId = Number(msg.latest_id);
          } else if (msg.kind === 'event' && msg.event) {
            this.handleIncoming(msg.event);
          }
        } catch {}
      };
      ws.onclose = () => {
        this.ws = null;
        if (this.stopped) return;
        if (!opened) {
          this.wsFailedOnce = true;
          this.connectSse();
        } else {
          this.setStatus('reconnecting', 'ws');
          this.retryTimer = setTimeout(() => this.connect(), 2000);
        }
      };
      ws.onerror = () => {
        try { ws.close(); } catch {}
      };
    } catch {
      this.wsFailedOnce = true;
      this.connectSse();
    }
  }

  connectSse() {
    if (this.stopped) return;
    if (this.sse) { try { this.sse.close(); } catch {} this.sse = null; }
    const url = `/api/realtime/stream?since=${this.lastEventId}`;
    try {
      const es = new EventSource(url, { withCredentials: true });
      this.sse = es;
      es.addEventListener('hello', (e) => {
        this.setStatus('connected', 'sse');
        try {
          const d = JSON.parse(e.data);
          if (d.latest_id > this.lastEventId) this.lastEventId = Number(d.latest_id);
        } catch {}
      });
      es.addEventListener('orderx', (e) => {
        try {
          const evt = JSON.parse(e.data);
          this.handleIncoming(evt);
        } catch {}
      });
      es.onerror = () => {
        if (this.stopped) return;
        this.setStatus('reconnecting', 'sse');
        // EventSource closes when Vercel stream finishes (~22s) — cleanly reconnect with latest cursor
        try { es.close(); } catch {}
        this.sse = null;
        this.retryTimer = setTimeout(() => this.connectSse(), 1500);
      };
    } catch {
      this.retryTimer = setTimeout(() => this.connectSse(), 3000);
    }
  }
}
