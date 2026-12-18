// The room code is a bearer invite. Keep it out of URLs sent to the server.
// Only an explicit create/join (or a reload of that tab) starts a connection.
export function roomLink(events) {
  const savedKey = 'jedin.quay.room.v1';
  const local = ['localhost','127.0.0.1'].includes(location.hostname);
  const endpoint = local ? 'ws://127.0.0.1:8974/api/neon-room' : 'wss://jedin.space/api/neon-room';
  let identity, socket, deadline, retry, heartbeat, attempt=0, lastPong=0;
  let ready=false, sleeping=false, lastSent=-Infinity, previous='';
  const peers = new Map();

  function send(data) {
    if (!ready || socket?.readyState!==WebSocket.OPEN) return false;
    socket.send(JSON.stringify(data));
    return true;
  }

  function detach() {
    clearTimeout(deadline);
    clearTimeout(retry);
    clearInterval(heartbeat);
    const old=socket;
    socket=null;
    ready=false;
    if (old) old.close(1000);
  }

  function leave(error='') {
    detach();
    attempt=0;
    peers.clear();
    identity=null;
    try { sessionStorage.removeItem(savedKey); } catch {}
    events.leave(error);
  }

  function retryLater() {
    detach();
    if (!identity) return leave('Could not connect. Check your connection and try again.');
    events.connection(false);
    retry=setTimeout(resume, Math.min(12000, 700*2**attempt++));
  }

  function connect(name, code, token=crypto.randomUUID()) {
    detach();
    const action = identity ? 'back.'+code : code ? 'join.'+code : 'new';
    let ws;
    try { ws=socket=new WebSocket(endpoint, ['neon-v1',action]); }
    catch { retryLater(); return; }
    deadline=setTimeout(retryLater,12000);
    ws.onopen=()=>{
      if (socket===ws) ws.send(JSON.stringify({t:'hello',name,token}));
    };
    ws.onmessage=event=>{
      if (socket!==ws) return;
      if (event.data==='pong') { lastPong=Date.now(); return; }
      const data=JSON.parse(event.data);
      if (data.t==='error') return leave(data.text);
      if (data.t==='welcome') {
        clearTimeout(deadline);
        const returning=!!identity;
        const me=data.me;
        identity={name:me.name, token, code:data.code};
        try { sessionStorage.setItem(savedKey, JSON.stringify(identity)); } catch {}
        ready=true; attempt=0; lastPong=Date.now();
        lastSent=-Infinity; previous='';
        peers.clear();
        for (const peer of data.peers) peers.set(peer.id,peer);
        heartbeat=setInterval(()=>{
          if (socket!==ws || document.hidden) return;
          if (Date.now()-lastPong>55000) return retryLater();
          if (ws.readyState===WebSocket.OPEN) ws.send('ping');
        },20000);
        events.welcome(me,data.code,returning);
        return;
      }
      if (!ready) return;
      if (data.t==='arrive') {
        peers.set(data.peer.id,data.peer);
        events.arrive(data.peer);
      } else if (data.t==='depart') {
        const peer=peers.get(data.id);
        peers.delete(data.id);
        if (peer) events.depart(peer);
      } else if (data.t==='pose') {
        const peer=peers.get(data.id);
        if (peer) { peer.pose=data.pose; events.pose(peer); }
      } else if (data.t==='chat') events.chat(data.id,data.text);
      else if (data.t==='notice') events.notice(data.text);
    };
    ws.onclose=event=>{
      if (socket!==ws) return;
      if (event.code===4002) leave('This player reconnected in another tab.');
      else if (event.code===4003) leave('Too many updates. Join again when ready.');
      else retryLater();
    };
  }

  function resume() {
    if (!identity || sleeping) return;
    connect(identity.name,identity.code,identity.token);
  }

  window.addEventListener('offline',()=>{ if (ready) retryLater(); });
  window.addEventListener('online',()=>{ if (!ready) resume(); });
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && ready && Date.now()-lastPong>55000) {
      if (socket.readyState===WebSocket.OPEN) {
        socket.send('ping');
        deadline=setTimeout(()=>{ if (Date.now()-lastPong>55000) retryLater(); },4500);
      } else retryLater();
    }
  });
  window.addEventListener('pagehide',()=>{ sleeping=true; detach(); });
  window.addEventListener('pageshow',event=>{ sleeping=false; if(event.persisted) resume(); });

  return {
    peers, connect, leave,
    get connected(){ return ready; },
    restore() {
      if (performance.getEntriesByType('navigation')[0]?.type!=='reload') return;
      try { identity=JSON.parse(sessionStorage.getItem(savedKey)); } catch {}
      if (identity?.code && identity.token && identity.name) resume();
      else identity=null;
    },
    chat:text=>send({t:'chat',text}),
    position(player,cabinet,force=false) {
      if (!ready || socket.bufferedAmount>8192) return;
      const now=performance.now();
      if (!force && now-lastSent<82) return;
      const round=n=>Math.round(n*1000)/1000;
      const x=round(player.x), z=round(player.z), yaw=round(player.yaw%(2*Math.PI));
      const key=x+':'+z+':'+yaw+':'+cabinet;
      if (key===previous && !force) return;
      if (send({t:'pose',x,z,yaw,cabinet})) { previous=key; lastSent=now; }
    }
  };
}
