import { roomLink } from './room-link.js?v=bar2p';
import { insideSaloon } from './saloon-floor.js';
import { visitors } from './visitors.js?v=spur';
import { underground } from './club-floor.js';
import { cast, emotes, tint, portraitStage } from './cast.js?v=attitude';
import { insideCasino } from './casino-floor.js?v=signal';
import { machines } from './arcade-lineup.js';
import { insideRetreat } from '../street/quiet-room.js?v=cinema';

const $=selector=>document.querySelector(selector);
const profileKey='jedin.quay.character.v2';
const muteKey='jedin.quay.mute';
const validName=name=>typeof name==='string' && /^[\p{L}\p{M}\p{N} _.-]{1,16}$/u.test(name) && /[\p{L}\p{N}]/u.test(name);

export function createTogether(T,scene,crowd,cabinets,theatre,player,controls) {
  const button=$('.together'),dialog=$('.radio'),live=$('.radio-live');
  const wardrobe=$('.wardrobe'),grid=$('.gesture-grid'),pick=$('.pick-look'),quick=$('.gesture-key');
  const nickname=$('#radio-name'),text=$('#radio-text'),title=$('#radio-title');
  const feed=$('.chat-feed'),log=$('.radio-log'),error=$('.radio-error');
  const gameView=$('.linked-game'),gameChat=$('.game-radio'),self=$('.my-emote');
  const avatars=visitors(T,scene,crowd,cabinets,theatre,controls.saloonSeats),stage=portraitStage(T);
  const mirror=$('.head-preview');
  const places=new Map(),muted=new Set();
  const look=Math.floor(Math.random()*cast.length);
  const profile={look,name:cast[look][0]+' '+(100+Math.floor(Math.random()*900))};
  let me,joined=false,cabinet=-1,feedTimer,locked=false,selected=look,silent=false;
  let panel='',lastEmote=-Infinity,returning=false;
  try {
    const saved=JSON.parse(localStorage.getItem(profileKey));
    if (saved && Number.isInteger(saved.look) && cast[saved.look] && validName(saved.name)) {
      profile.name=saved.name;profile.look=saved.look;returning=true;
    }
  } catch {}
  try {
    silent=localStorage.getItem(muteKey)==='yes';
    sessionStorage.removeItem('jedin.quay.room.v1');
  } catch {}
  if (location.hash.startsWith('#room=')) history.replaceState(history.state,'',location.pathname+location.search);

  function report(message='') {
    error.textContent=message;
    error.hidden=!message;
  }
  function showMirror() {
    self.hidden=true;
    if (!joined || dialog.open || gameView.open || mirror.getAttribute('aria-pressed')!=='true') return;
    self.hidden=false;
    self.classList.add('mirror');
    stage.show($('.self-stage'),profile.look,'',null,player);
  }
  mirror.addEventListener('click',()=>{
    mirror.setAttribute('aria-pressed',String(mirror.getAttribute('aria-pressed')!=='true'));
    close();
  });
  function show(which='chat') {
    if (!controls.canOpen()) return;
    if (!dialog.open) {
      locked=!!document.pointerLockElement;
      if (locked) document.exitPointerLock();
      controls.resetInput();
    }
    stage.stop();
    self.hidden=true;
    report();
    panel=which;
    wardrobe.hidden=which!=='look';
    live.hidden=which!=='chat';
    grid.hidden=which!=='emotes';
    mirror.hidden=grid.hidden;
    title.textContent=which==='look' ? 'Character' : which==='emotes' ? 'Emotes' : 'Lobby chat';
    if (!dialog.open) dialog.showModal();
    refreshFeed();
    dialog.scrollTop=0;
    if (which==='look') {
      nickname.setCustomValidity('');
      nickname.value=profile.name;
      select(profile.look);
      $('.look-next').focus({preventScroll:true});
    } else if (which==='emotes') {
      grid.firstElementChild.focus({preventScroll:true});
    } else {
      button.classList.remove('new-post');
      gameChat.classList.remove('new-post');
      roster();
      log.scrollTop=log.scrollHeight;
      if (!text.disabled) text.focus({preventScroll:true});
    }
  }
  function close() {
    if (panel==='look') stage.stop();
    panel='';
    dialog.close();
    showMirror();
    controls.resetInput();
    if (gameView.open) gameView.querySelector('iframe')?.focus();
    else if (locked && controls.canOpen()) controls.requestLook();
    else document.activeElement?.blur();
    locked=false;
  }
  // A modal or an embedded cabinet lives above the street's normal HUD.
  // Keep the same non-interactive feed in the active layer without moving focus.
  const dialogs=[...document.querySelectorAll('dialog')];
  const feedLayers=new MutationObserver(refreshFeed);
  for(const layer of dialogs)feedLayers.observe(layer,{attributes:true,attributeFilter:['open']});
  function refreshFeed(){
    clearTimeout(feedTimer);
    const now=performance.now();
    while(feed.firstElementChild && Number(feed.firstElementChild.dataset.until)<=now)feed.firstElementChild.remove();
    const host=dialogs.find(layer=>layer.open && layer.contains(document.activeElement))
      || dialogs.findLast(layer=>layer.open) || $('.experience');
    if(feed.parentElement!==host)host.append(feed);
    feed.hidden=!feed.childElementCount || (dialog.open && panel==='chat');
    if(feed.firstElementChild)feedTimer=setTimeout(refreshFeed,Math.ceil(Number(feed.firstElementChild.dataset.until)-now));
  }
  function line(peer,message,notify=true) {
    const row=document.createElement('p');
    if (peer) {
      row.dataset.sender=peer.id;
      row.style.setProperty('--tint',tint(peer));
      const name=document.createElement('b');
      name.textContent=peer.id===me.id ? 'You' : peer.name;
      row.append(name);
    } else row.className='radio-note';
    row.append(document.createTextNode(message));
    log.append(row);
    while (log.childElementCount>60) log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
    if (!notify) return;
    const overlayRow=row.cloneNode(true);
    overlayRow.dataset.until=String(performance.now()+18000);
    while(feed.childElementCount>=4)feed.firstElementChild.remove();
    feed.append(overlayRow);
    refreshFeed();
    if (peer && peer.id!==me.id && !(dialog.open && panel==='chat')) {
      button.classList.add('new-post');
      gameChat.classList.add('new-post');
    }
  }
  function locationOf(p) {
    if (!p) return '';
    if (p.cabinet>=0) return machines[p.cabinet].title;
    if (underground(p.x,p.z)) return 'Low Tide';
    if (insideRetreat(p.x,p.z)) return 'Relax';
    if (theatre.inside(p.x,p.z)) return 'Cinema';
    if (insideSaloon(p.x,p.z)) return 'Copper Spur';
    if (insideCasino(p.x,p.z)) return 'Casino';
    if (p.z<-9.1 && Math.abs(p.x)<5.15) return 'Security';
    if (p.z<1.9 && Math.abs(p.x)<5.15) return 'Arcade';
    if (Math.abs(p.x)>24) return p.x>0 ? 'East tunnel' : 'West tunnel';
    return 'Street';
  }

  function silence(peer) {
    avatars.emote(peer.id,null);
    for (const row of [...log.children,...feed.children]) if (row.dataset.sender===String(peer.id)) row.remove();
    refreshFeed();
  }

  function roster() {
    const list=$('.radio-roster');
    list.replaceChildren();places.clear();
    const count=link.peers.size+1;
    button.querySelector('span').textContent=link.connected ? 'Chat · '+count : 'Chat';
    $('.mute-all').textContent=silent ? 'Unmute all' : 'Mute all';
    $('.mute-all').setAttribute('aria-pressed',String(silent));
    if (panel==='chat') report(link.connected ? '' : 'Connecting to the public lobby…');
    if (!me) return;
    for (const peer of [me,...link.peers.values()]) {
      const item=document.createElement('li'),name=document.createElement('b');
      item.style.setProperty('--tint',tint(peer));
      name.textContent=peer.name;
      const place=peer===me ? 'You' : locationOf(peer.pose);
      places.set(peer.id,place);
      item.append(name,document.createTextNode(place));
      if (peer!==me) {
        const mute=document.createElement('button');
        mute.type='button';
        const off=muted.has(peer.id);
        mute.textContent=off ? 'Unmute' : 'Mute';
        mute.disabled=silent;
        mute.setAttribute('aria-label',mute.textContent+' '+peer.name);
        mute.addEventListener('click',()=>{
          if (off) muted.delete(peer.id);
          else {muted.add(peer.id);silence(peer);}
          roster();
        });
        item.append(mute);
      }
      list.append(item);
    }
  }

  function status(online) {
    button.classList.toggle('online',online);
    $('.radio-compose button').disabled=text.disabled=!online;
    if (!online) {avatars.clear();link.peers.clear();}
    roster();
  }

  function acceptProfile(peer) {
    me=peer;
    Object.assign(profile,{look:peer.look,name:peer.name});
  }

  const link=roomLink({
    welcome(self,saloon) {
      const first=!me;
      acceptProfile(self);
      avatars.clear();
      for (const peer of link.peers.values()) avatars.pose(peer);
      if (first && cabinet<0) controls.arrive([...link.peers.values()]);
      if (saloon) controls.saloon?.({all:saloon});
      link.position(player,cabinet,true);
      status(true);
      line(null,first ? 'Public chat · Everyone here can read your messages. Keep personal details private.' : 'Back online.',false);
    },
    arrive(peer) {
      avatars.pose(peer);roster();
      if (!silent && link.peers.size<12) line(null,peer.name+' joined the lobby.',false);
    },
    depart(peer) {
      avatars.remove(peer.id);
      if (!silent && !muted.has(peer.id) && link.peers.size<12) line(null,peer.name+' left.',false);
      muted.delete(peer.id);
      roster();
    },
    profile(peer) {
      if (peer.id===me.id) acceptProfile(peer);
      else avatars.pose(peer);
      roster();
    },
    pose(peer) {
      avatars.pose(peer);
      if (places.get(peer.id)!==locationOf(peer.pose)) roster();
    },
    chat(id,message) {
      const peer=id===me.id ? me : link.peers.get(id);
      if (!peer || (id!==me.id && (silent || muted.has(id)))) return;
      line(peer,message);
      avatars.chat(id,message);
    },
    emote(id,kind) {
      const peer=id===me.id ? me : link.peers.get(id);
      const motion=emotes.find(item=>item.kind===kind);
      if (!peer || !motion || (id!==me.id && (silent || muted.has(id)))) return;
      if (id===me.id) {
        if (!dialog.open) {
          self.hidden=false;
          self.classList.remove('mirror');
          self.querySelector('strong').textContent=motion.icon+' '+motion.label;
          stage.show($('.self-stage'),me.look,kind,showMirror);
        }
      } else avatars.emote(id,motion);
      line(peer,motion.icon+' '+(peer===me ? motion.label : motion.caption),false);
    },
    saloon(msg) { controls.saloon?.(msg); },
    connection:status,notice:message=>line(null,message)
  });

  function join() {
    if (joined) return true;
    if (!saveCharacter()) return false;
    joined=true;
    stage.stop();
    wardrobe.hidden=true;
    grid.before(wardrobe);
    pick.hidden=false;
    quick.hidden=button.hidden=false;
    status(false);
    link.join(profile);
    return true;
  }

  function select(index) {
    selected=(index+cast.length)%cast.length;
    const [name,color]=cast[selected];
    wardrobe.style.setProperty('--tint',color);
    $('.look-info strong').textContent=name;
    $('.look-info span').textContent=String(selected+1).padStart(2,'0')+' / '+cast.length;
    [...$('.look-strip').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===selected)));
    stage.show($('.look-model'),selected);
  }

  cast.forEach(([name,color],i)=>{
    const option=document.createElement('button');
    option.type='button';option.title=name;
    option.setAttribute('aria-label',name);
    option.style.setProperty('--swatch',color);
    option.addEventListener('click',()=>select(i));
    $('.look-strip').append(option);
  });
  $('.look-prev').addEventListener('click',()=>select(selected-1));
  $('.look-next').addEventListener('click',()=>select(selected+1));
  function saveCharacter() {
    const name=nickname.value.normalize('NFC').trim().replace(/\s+/gu,' ');
    if (!validName(name)) {
      nickname.setCustomValidity('Use up to 16 letters or numbers, spaces, dots, underscores or hyphens.');
      nickname.reportValidity();
      return false;
    }
    if ([...link.peers.values()].some(p=>p.name.toLowerCase()===name.toLowerCase())) {
      report('That nickname is taken. Try another.');nickname.focus();return false;
    }
    Object.assign(profile,{name,look:selected});
    try {localStorage.setItem(profileKey,JSON.stringify(profile));} catch {}
    if (joined) link.change();
    return true;
  }
  nickname.addEventListener('input',()=>{
    nickname.setCustomValidity('');
    $('.profile-state').textContent='';
  });
  wardrobe.addEventListener('submit',event=>{
    event.preventDefault();
    if (!joined) { $('.start').click(); return; }
    if (saveCharacter()) close();
  });
  wardrobe.addEventListener('keydown',event=>{
    if(joined || event.target===nickname || !['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();select(selected+(event.key==='ArrowLeft'?-1:1));
  });
  const preview=$('.look-stage');
  let swipe;
  preview.addEventListener('pointerdown',event=>{
    if(event.target.closest('button'))return;
    swipe=event.clientX;preview.setPointerCapture(event.pointerId);
  });
  preview.addEventListener('pointerup',event=>{
    if(!preview.hasPointerCapture(event.pointerId) || swipe==null)return;
    const delta=event.clientX-swipe;swipe=null;
    if(Math.abs(delta)>32)select(selected+(delta>0?-1:1));
  });

  function emote(index) {
    const now=performance.now();
    if (!link.connected) {line(null,'Connecting to the public lobby…');return;}
    if (now-lastEmote<1350 || !emotes[index]) return;
    if (dialog.open) close();
    lastEmote=now;
    link.emote(emotes[index].kind);
  }
  emotes.forEach(({label,icon},i)=>{
    const action=document.createElement('button');
    action.type='button';action.setAttribute('aria-label',label);
    const symbol=document.createElement('span'),key=document.createElement('kbd');
    symbol.textContent=icon;key.textContent=i+1;
    action.append(symbol,label,key);
    action.addEventListener('click',()=>emote(i));
    grid.append(action);
  });
  dialog.addEventListener('keydown',event=>{
    if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
    if (panel==='look' && event.target!==nickname && ['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();select(selected+(event.key==='ArrowLeft' ? -1 : 1));
    } else if (panel==='emotes' && /^[1-6]$/.test(event.key)) {
      event.preventDefault();emote(+event.key-1);
    }
  });
  button.addEventListener('click',()=>show());
  gameChat.addEventListener('click',()=>show());
  for (const btn of [pick,$('.edit-look')]) btn.addEventListener('click',()=>show('look'));
  for (const btn of [quick,$('.chat-emotes')]) btn.addEventListener('click',()=>show('emotes'));
  $('.radio-close').addEventListener('click',close);
  $('.radio-resume').addEventListener('click',close);
  $('.mute-all').addEventListener('click',()=>{
    silent=!silent;
    try {localStorage.setItem(muteKey,silent?'yes':'no');} catch {}
    if (silent) for (const peer of link.peers.values()) silence(peer);
    roster();line(null,silent ? 'Other players’ messages and emotes are muted.' : 'Lobby messages and emotes are on.',false);
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const b=dialog.getBoundingClientRect();
    if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) close();
  });
  $('.radio-compose').addEventListener('submit',event=>{
    event.preventDefault();
    const message=text.value.trim();
    if (message && link.chat(message)) text.value='';
    text.focus({preventScroll:true});
  });

  wardrobe.hidden=false;
  nickname.value=profile.name;
  $('.profile-state').textContent=returning ? 'Saved on this device' : '';
  if(!returning)nickname.addEventListener('focus',()=>nickname.select(),{once:true});
  select(profile.look);

  // The game stays in an iframe, keeping the lobby and chat connected.
  let playing=null;
  function play(game,atTV=false) {
    stage.stop();self.hidden=true;
    playing=game;
    cabinet=atTV ? -1 : machines.indexOf(game);
    $('.end-game').textContent=atTV?'← Back to club':'← Back to street';
    link.position(player,cabinet,true);
    gameView.querySelector('strong').textContent=game.title;
    $('.pop-game').href=game.url;
    $('.radio-resume').textContent='Back to game →';
    const frame=document.createElement('iframe');
    frame.title=game.title;
    frame.allow=game.frameAllow || 'autoplay; fullscreen; gamepad; gyroscope; accelerometer; xr-spatial-tracking';
    frame.allowFullscreen=true;
    frame.src=game.url;
    $('.game-screen').replaceChildren(frame);
    gameView.append(self);
    gameView.showModal();
    frame.focus();
  }
  function back() {
    if (!playing) return;
    const game=playing;
    playing=null;
    cabinet=-1;
    gameView.close();
    $('.game-screen').replaceChildren();
    $('.experience').append(self);
    $('.radio-resume').textContent='Back to street →';
    controls.finish(game);
    showMirror();
    link.position(player,-1,true);
  }
  $('.end-game').addEventListener('click',back);
  gameView.addEventListener('cancel',event=>{event.preventDefault();back();});
  return {
    get active(){return joined;},
    get open(){return dialog.open;},
    show,join,play,emote,
    saloonNet:{send:data=>link.saloon(data),me:()=>me},
    disable() {
      feedLayers.disconnect();clearTimeout(feedTimer);feed.replaceChildren();feed.hidden=true;
      link.stop();avatars.clear();stage.stop();dialog.close();wardrobe.hidden=pick.hidden=button.hidden=quick.hidden=true;
    },
    update(dt,reduced) {
      if (!me || !link.connected) return;
      link.position(player,cabinet);
      avatars.update(dt,player,reduced);
    }
  };
}
