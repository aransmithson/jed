import { DurableObject } from 'cloudflare:workers';
import { machines } from '../home/street/arcade-lineup.js';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => alphabet[n & 31]).join('');
const limit = 6;
const clean = s => typeof s === 'string' ? s.normalize('NFC')
  .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/gu,' ').trim() : '';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/neon-room') return new Response(null, {status:404});
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket required', {status:426});
    }
    const origin = request.headers.get('Origin');
    const local = /^(127\.0\.0\.1|localhost)$/.test(url.hostname);
    if (origin !== 'https://jedin.space' && origin !== 'https://www.jedin.space' &&
        !(local && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))) {
      return new Response(null, {status:403});
    }
    // The invite travels in the handshake, not in the request URL or referrer.
    const protocols = request.headers.get('Sec-WebSocket-Protocol')?.split(/\s*,\s*/);
    if (protocols?.[0] !== 'neon-v1' || protocols.length !== 2 ||
        !/^(new|(?:join|back)\.[A-HJ-NP-Z2-9]{12})$/.test(protocols[1])) {
      return new Response(null, {status:400});
    }
    const [mode, code = roomKey()] = protocols[1].split('.');
    const headers = new Headers(request.headers);
    headers.set('X-Room-Code', code);
    headers.set('X-Room-Mode', mode);
    return env.ROOMS.getByName(code).fetch(new Request(request, {headers}));
  }
};

const send = (ws, data) => {
  try { ws.send(JSON.stringify(data)); } catch { /* The close event removes it. */ }
};
function refuse(ws, text) {
  send(ws, {t:'error', text});
  ws.close(4001, 'Cannot join');
}

export class QuayRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
  }

  fetch(req) {
    const [client, ws] = Object.values(new WebSocketPair());
    const sockets = this.ctx.getWebSockets();
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({mode:req.headers.get('X-Room-Mode'), code:req.headers.get('X-Room-Code'), since:Date.now()});
    if (sockets.length >= limit * 2) refuse(ws, 'Room full. Try again later.');
    return new Response(null, {status:101, webSocket:client, headers:{'Sec-WebSocket-Protocol':'neon-v1'}});
  }

  members(except) {
    const live = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except || ws.readyState !== 1) continue;
      const session = ws.deserializeAttachment();
      if (session?.peer) live.push({ws, ...session});
      else if (session && Date.now() - session.since > 15000) ws.close(4001, 'Timeout');
    }
    return live;
  }

  announce(except, data) {
    for (const member of this.members(except)) send(member.ws, data);
  }

  enter(ws, session, data) {
    const token = data.token;
    const name = clean(data.name);
    if (data.t !== 'hello' || !/^[a-f0-9-]{36}$/.test(token) || Date.now()-session.since > 15000)
      return refuse(ws, 'Please try again.');
    if (!/^[\p{L}\p{M}\p{N} _.-]{1,16}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name))
      return refuse(ws, 'Use up to 16 letters or numbers for your nickname.');
    const members = this.members(ws);
    const old = members.find(m => m.token === token && session.mode === 'back');
    if (session.mode === 'join' && !members.length) return refuse(ws, 'Room not open. Check the code with your friend.');
    if (session.mode === 'new' && members.length) return refuse(ws, 'Please create a new room.');
    if (!old && members.length >= limit) return refuse(ws, 'Room full. Up to six players can join.');
    const peers = members.filter(m=>m!==old).map(m=>m.peer);
    if (peers.some(p => p.name.toLowerCase() === name.toLowerCase())) return refuse(ws, 'That nickname is taken. Try another.');
    const id = old?.peer.id ?? [0,1,2,3,4,5].find(i=>!peers.some(p=>p.id===i));
    const peer = old?.peer ?? {id, name, pose:null};
    if (old) {
      old.ws.serializeAttachment(null);
      old.ws.close(4002, 'Reconnected elsewhere');
    }
    // Socket attachments survive idle hibernation. No database or chat history.
    ws.serializeAttachment({peer, token, window:Date.now(), frames:0, lastChat:0});
    send(ws, {t:'welcome', code:session.code, me:peer, peers});
    if (!old) this.announce(ws, {t:'arrive', peer});
  }

  webSocketMessage(ws, raw) {
    const s = ws.deserializeAttachment();
    if (!s || ws.readyState !== 1) return;
    if (typeof raw !== 'string' || raw.length > 1024) return ws.close(1009, 'Invalid frame');
    let data;
    try { data=JSON.parse(raw); } catch { return ws.close(1007, 'Invalid JSON'); }
    if (!data || typeof data !== 'object') return ws.close(1007, 'Invalid frame');
    if (!s.peer) return this.enter(ws, s, data);
    const now = Date.now(), id = s.peer.id;
    if (now-s.window >= 1000) { s.window=now; s.frames=0; }
    if (++s.frames > 32) return ws.close(4003, 'Slow down');
    if (data.t === 'pose') {
      const {x,z,yaw,cabinet} = data;
      if ([x,z,yaw].every(Number.isFinite) && Math.abs(x)<=36 && z>=-16 && z<=14 &&
          Math.abs(yaw)<7 && Number.isInteger(cabinet) && cabinet>=-1 && cabinet<machines.length) {
        s.peer.pose = {x,z,yaw,cabinet};
        this.announce(ws, {t:'pose', id, pose:s.peer.pose});
      }
    } else if (data.t === 'chat') {
      const text = clean(data.text);
      if (now-s.lastChat < 550) send(ws, {t:'notice', text:'Slow down a moment, then send again.'});
      else if (text && text.length <= 180) {
        s.lastChat = now;
        this.announce(null, {t:'chat', id, text});
      }
    }
    ws.serializeAttachment(s);
  }

  webSocketClose(ws, code) {
    const peer = ws.deserializeAttachment()?.peer;
    ws.serializeAttachment(null);
    if (code !== 1006) { try { ws.close(); } catch {} }
    if (peer) this.announce(ws, {t:'depart', id:peer.id});
  }

  webSocketError(ws) {
    this.webSocketClose(ws, 1006);
  }
}
