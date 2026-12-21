// One public street. The socket starts on entering the district, not on
// page load. A fresh per-page token keeps other tabs independent.
export function roomLink(events) {
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  const endpoint=local ? 'ws://127.0.0.1:8974/api/neon-room' : 'wss://jedin.space/api/neon-room';
  const peers=new Map();
  let profile,token,socket,deadline,retry,heartbeat,attempt=0,lastPong=0;
  let ready=false,sleeping=false,lastSent=-Infinity,previous='';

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

  function retryLater() {
    detach();
    if (!profile || sleeping) return;
    events.connection(false);
    retry=setTimeout(connect,Math.min(16000,800*2**attempt++)+Math.random()*500);
  }

  function connect() {
    if (!profile || sleeping) return;
    detach();
    let ws;
    try { ws=socket=new WebSocket(endpoint,'quay-public-v2'); }
    catch { retryLater(); return; }
    deadline=setTimeout(retryLater,12000);
    ws.onopen=()=>{
      if (socket===ws) ws.send(JSON.stringify({t:'hello',...profile,token}));
    };
    ws.onmessage=event=>{
      if (socket!==ws) return;
      if (event.data==='pong') { lastPong=Date.now(); return; }
      const data=JSON.parse(event.data);
      if (data.t==='welcome') {
        clearTimeout(deadline);
        ready=true;attempt=0;lastPong=Date.now();
        lastSent=-Infinity;previous='';
        peers.clear();
        for (const peer of data.peers) peers.set(peer.id,peer);
        heartbeat=setInterval(()=>{
          if (socket!==ws || document.hidden) return;
          if (Date.now()-lastPong>55000) return retryLater();
          if (ws.readyState===WebSocket.OPEN) ws.send('ping');
        },20000);
        events.welcome(data.me,data.saloon);
        return;
      }
      if (!ready) return;
      if (data.t==='arrive') {
        peers.set(data.peer.id,data.peer);
        events.arrive(data.peer);
      } else if (data.t==='profile') {
        if (peers.has(data.peer.id)) peers.set(data.peer.id,data.peer);
        events.profile(data.peer);
      } else if (data.t==='depart') {
        const peer=peers.get(data.id);
        peers.delete(data.id);
        if (peer) events.depart(peer);
      } else if (data.t==='pose') {
        const peer=peers.get(data.id);
        if (peer) { peer.pose=data.pose; events.pose(peer); }
      } else if (data.t==='chat') events.chat(data.id,data.text);
      else if (data.t==='emote') events.emote(data.id,data.kind);
      else if (data.t==='saloon') events.saloon?.(data);
      else if (data.t==='notice') events.notice(data.text);
    };
    ws.onclose=event=>{
      if (socket!==ws) return;
      if (event.code===4002) token=crypto.randomUUID();
      retryLater();
    };
  }

  window.addEventListener('offline',()=>{ if (ready) retryLater(); });
  window.addEventListener('online',()=>{ if (!ready) connect(); });
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && ready && Date.now()-lastPong>55000) {
      if (socket.readyState===WebSocket.OPEN) {
        socket.send('ping');
        deadline=setTimeout(()=>{ if (Date.now()-lastPong>55000) retryLater(); },4500);
      } else retryLater();
    }
  });
  window.addEventListener('pagehide',()=>{ sleeping=true; detach(); });
  window.addEventListener('pageshow',event=>{ sleeping=false; if(event.persisted) connect(); });

  return {
    peers,
    get connected(){return ready;},
    join(selection){
      if (profile) return;
      profile=selection;
      token=crypto.randomUUID();
      connect();
    },
    stop(){profile=null;detach();peers.clear();},
    change(){send({t:'profile',...profile});},
    chat:text=>send({t:'chat',text}),
    emote:kind=>send({t:'emote',kind}),
    saloon:data=>send({t:'saloon',...data}),
    position(player,cabinet,force=false) {
      if (!ready || socket.bufferedAmount>8192) return;
      const now=performance.now();
      if (!force && now-lastSent<82) return;
      const round=n=>Math.round(n*1000)/1000;
      const x=round(player.x),z=round(player.z),yaw=round(player.yaw%(2*Math.PI));
      const pitch=round(player.pitch ?? 0),headYaw=round(player.headYaw ?? 0);
      const key=x+':'+z+':'+yaw+':'+pitch+':'+headYaw+':'+cabinet;
      if (key===previous && !force) return;
      if (send({t:'pose',x,z,yaw,pitch,headYaw,cabinet})) {previous=key; lastSent=now;}
    }
  };
}
