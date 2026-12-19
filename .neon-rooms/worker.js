import { DurableObject } from 'cloudflare:workers';
import { machines } from '../home/street/arcade-lineup.js';

const protocol='quay-public-v2';
const gestures=new Set(['wave','cheer','dance','laugh','finger','bow']);
const validLook=n=>Number.isInteger(n) && n>=0 && n<10;
const validName=name=>/^[\p{L}\p{M}\p{N} _.-]{1,16}$/u.test(name) && /[\p{L}\p{N}]/u.test(name);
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
    // Never reinterpret a legacy private-room connection as public chat.
    if (request.headers.get('Sec-WebSocket-Protocol')!==protocol) return new Response(null,{status:400});
    return env.ROOMS.getByName('neon-quay-public-v2').fetch(request);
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
    // Restore active members on wake. No message history is stored or replayed.
    this.players=new Map();
    for (const ws of ctx.getWebSockets()) {
      const s=ws.deserializeAttachment();
      if (s?.peer) this.players.set(ws,s);
    }
  }

  fetch() {
    const [client, ws]=Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({since:Date.now()});
    return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':protocol}});
  }

  announce(except, data) {
    const raw=JSON.stringify(data);
    for (const ws of this.players.keys()) {
      if (ws===except || ws.readyState!==1) continue;
      try { ws.send(raw); } catch { /* Removed on close. */ }
    }
  }

  profile(data, id) {
    const used=new Set();
    for (const {peer} of this.players.values()) if (peer.id!==id) used.add(peer.name.toLowerCase());
    const base=clean(data.name);
    let name=validName(base) ? base : 'Rider';
    const stem=Array.from(name).slice(0,11).join('');
    for (let suffix=2;used.has(name.toLowerCase());suffix++) name=stem+' '+suffix;
    return {name,look:validLook(data.look) ? data.look : 0};
  }

  enter(ws, session, data) {
    const {token}=data;
    if (data.t!=='hello' || typeof token!=='string' || !/^[a-f0-9-]{36}$/.test(token) ||
        Date.now()-session.since>15000) return refuse(ws,'Please reconnect.');
    let current;
    for (const [other,s] of this.players) {
      if (s.token!==token) continue;
      current=s;
      this.players.delete(other);
      other.serializeAttachment(null);
      other.close(4002,'Connection replaced');
      break;
    }
    const peers=Array.from(this.players.values(),s=>s.peer);
    let id=current?.peer.id;
    if (id===undefined) {
      do {id=crypto.getRandomValues(new Uint32Array(1))[0];} while(peers.some(p=>p.id===id));
    }
    const peer={id,...this.profile(data,id),pose:current?.peer.pose ?? null};
    const s={peer,token,window:Date.now(),frames:0,lastChat:0,lastEmote:0,lastEdit:0};
    this.players.set(ws,s);
    ws.serializeAttachment(s);
    send(ws,{t:'welcome',me:peer,peers});
    this.announce(ws,{t:current ? 'profile' : 'arrive',peer});
  }

  webSocketMessage(ws, raw) {
    const s=this.players.get(ws) || ws.deserializeAttachment();
    if (!s || ws.readyState!==1) return;
    if (typeof raw!=='string' || raw.length>1024) return ws.close(1009,'Invalid frame');
    let data;
    try { data=JSON.parse(raw); } catch { return ws.close(1007,'Invalid JSON'); }
    if (!data || typeof data!=='object') return ws.close(1007,'Invalid frame');
    if (!s.peer) return this.enter(ws,s,data);
    const now=Date.now(), id=s.peer.id;
    if (now-s.window>=1000) { s.window=now; s.frames=0; }
    if (++s.frames>32) return ws.close(4003,'Slow down');
    if (data.t==='profile') {
      if (now-s.lastEdit<900 || !validLook(data.look) || !validName(clean(data.name))) {
        send(ws,{t:'notice',text:'Character unchanged. Check your name and try again.'});
        send(ws,{t:'profile',peer:s.peer});
      } else {
        Object.assign(s.peer,this.profile(data,id));
        s.lastEdit=now;
        this.announce(null,{t:'profile',peer:s.peer});
      }
    } else if (data.t==='emote') {
      if (gestures.has(data.kind) && now-s.lastEmote>=1300) {
        s.lastEmote=now;
        this.announce(null,{t:'emote',id,kind:data.kind});
      }
    } else if (data.t==='pose') {
      const {x,z,yaw,pitch=0,headYaw=0,cabinet}=data;
      const inSaloon=x>=11.2 && x<=26.6 && z>=13.55 && (z<=30 ||
        (z<=36.3 && Math.abs(x-24.5)<1) || (z>=36 && z<=42 && x>=17 && x<=25.5));
      const inDistrict=Math.abs(x)<=36 && z>=-16 && (z<=14 || (Math.abs(x)<=11 && z<=29.65) || inSaloon);
      if ([x,z,yaw,pitch,headYaw].every(Number.isFinite) && inDistrict && Math.abs(pitch)<=1.24 && Math.abs(headYaw)<=.95 &&
          Math.abs(yaw)<7 && Number.isInteger(cabinet) && cabinet>=-1 && cabinet<machines.length) {
        s.peer.pose={x,z,yaw,pitch,headYaw,cabinet};
        this.announce(ws,{t:'pose',id,pose:s.peer.pose});
      }
    } else if (data.t==='chat') {
      const text=clean(data.text);
      if (now-s.lastChat<850) send(ws,{t:'notice',text:'Slow down a moment, then send again.'});
      else if (text && text.length<=180) {
        s.lastChat=now;
        this.announce(null,{t:'chat',id,text});
      }
    }
    ws.serializeAttachment(s);
  }

  webSocketClose(ws,code) {
    const peer=this.players.get(ws)?.peer;
    this.players.delete(ws);
    ws.serializeAttachment(null);
    if (code!==1006) {try {ws.close();} catch {}}
    if (peer) this.announce(ws,{t:'depart',id:peer.id});
  }

  webSocketError(ws) {
    this.webSocketClose(ws,1006);
  }
}
