import { roomLink } from './room-link.js?v=link';
import { tints, visitors } from './visitors.js?v=link';
import { machines } from '../street/arcade-lineup.js?v=centre';
import { insideRetreat } from '../street/quiet-room.js?v=cinema';

const $ = selector => document.querySelector(selector);
const format = code => code.match(/.{4}/g).join('-');
const normalize = code => code.toUpperCase().replace(/[\s-]/g,'');

export function createTogether(T, scene, crowd, cabinets, theatre, player, controls) {
  const button=$('.together'), dialog=$('.radio'), lobby=$('.radio-lobby'), live=$('.radio-live');
  const nickname=$('#radio-name'), codeField=$('#radio-code'), text=$('#radio-text');
  const title=$('#radio-title'), toast=$('.radio-toast'), log=$('.radio-log');
  const invite=$('.radio-invite strong'), copy=$('.radio-copy'), error=$('.radio-error');
  const gameView=$('.linked-game'), gameChat=$('.game-radio');
  const avatars=visitors(T,scene,crowd,cabinets,theatre);
  const places=new Map();
  let me, room, cabinet=-1, toastTimer, copyTimer, waiting=false, locked=false;

  function report(message='') {
    error.textContent=message;
    error.hidden=!message;
  }
  function busy(value) {
    waiting=value;
    for (const field of lobby.elements) field.disabled=value;
    report(value ? 'Connecting…' : '');
  }
  function promptInvite(code) {
    codeField.value=code ? format(code) : '';
    $('.radio-create').hidden=!!code;
    $('.other-room').hidden=!code;
    title.textContent=code ? 'Join a friend' : 'Play together';
  }
  function open() {
    if (dialog.open || !controls.canOpen()) return;
    locked=!!document.pointerLockElement;
    if (locked) document.exitPointerLock();
    controls.resetInput();
    toast.hidden=true;
    button.classList.remove('new-post');
    gameChat.classList.remove('new-post');
    dialog.showModal();
    if (me) {
      log.scrollTop=log.scrollHeight;
      if (!text.disabled) text.focus({preventScroll:true});
    } else nickname.focus({preventScroll:true});
  }
  function close() {
    if (waiting) link.leave();
    if (!me && location.hash.startsWith('#room=')) {
      history.replaceState(history.state,'',location.pathname+location.search);
      promptInvite('');
    }
    dialog.close();
    controls.resetInput();
    if (gameView.open) gameView.querySelector('iframe')?.focus();
    else if (locked && controls.canOpen()) controls.requestLook();
    else button.blur();
    locked=false;
  }
  function line(peer,message,notify=true) {
    const row=document.createElement('p');
    if (peer) {
      row.style.setProperty('--tint',tints[peer.id]);
      const name=document.createElement('b');
      name.textContent=peer.id===me.id ? 'You' : peer.name;
      row.append(name);
    } else row.className='radio-note';
    row.append(document.createTextNode(message));
    log.append(row);
    while (log.childElementCount>60) log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
    if (!notify || dialog.open) return;
    toast.replaceChildren(row.cloneNode(true));
    toast.style.setProperty('--tint',tints[peer?.id] || tints[0]);
    toast.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.hidden=true,6800);
    if (peer) {
      button.classList.add('new-post');
      gameChat.classList.add('new-post');
    }
  }
  function locationOf(p) {
    if (!p) return '';
    if (p.cabinet>=0) return machines[p.cabinet].title;
    if (insideRetreat(p.x,p.z)) return 'Relax';
    if (theatre.inside(p.x,p.z)) return 'Cinema';
    if (p.z<-9.1 && Math.abs(p.x)<5.15) return 'Security';
    if (p.z<1.9 && Math.abs(p.x)<5.15) return 'Arcade';
    if (Math.abs(p.x)>24) return p.x>0 ? 'East tunnel' : 'West tunnel';
    return 'Street';
  }
  function roster() {
    const list=$('.radio-roster');
    list.replaceChildren();
    places.clear();
    for (const peer of [me,...link.peers.values()]) {
      const item=document.createElement('li');
      item.style.setProperty('--tint',tints[peer.id]);
      const name=document.createElement('b');
      name.textContent=peer.name;
      const place=peer===me ? 'You' : locationOf(peer.pose);
      places.set(peer.id,place);
      item.append(name,document.createTextNode(place));
      list.append(item);
    }
    status(link.connected);
  }
  function status(online) {
    const count=link.peers.size+1;
    button.querySelector('span').textContent=online ? 'Chat · '+count : 'Reconnecting…';
    button.classList.toggle('online',online);
    $('.radio-compose button').disabled=text.disabled=!online;
    copy.disabled=!online;
    report(online ? '' : 'Connection lost. Reconnecting…');
  }
  function clearRoom(message) {
    clearTimeout(copyTimer);
    copy.textContent='Copy invite link';
    const active=!!me;
    me=room=null;
    avatars.clear();
    log.replaceChildren();
    toast.hidden=true;
    live.hidden=true;
    lobby.hidden=false;
    text.value='';
    button.classList.remove('online','new-post');
    gameChat.classList.remove('new-post');
    button.querySelector('span').textContent='Play together';
    button.querySelector('kbd').hidden=true;
    busy(false);
    if (active) promptInvite('');
    if (message) { report(message); open(); }
  }
  const link=roomLink({
    welcome(self, code, returning) {
      const first=!me;
      me=self;
      room=code;
      if (location.hash.startsWith('#room=')) history.replaceState(history.state,'',location.pathname+location.search);
      busy(false);
      title.textContent='Room chat';
      invite.textContent=format(code);
      nickname.value=self.name;
      lobby.hidden=true;
      live.hidden=false;
      button.querySelector('kbd').hidden=false;
      avatars.clear();
      for (const peer of link.peers.values()) avatars.pose(peer);
      roster();
      if (first) controls.enter(self.id);
      link.position(player,cabinet,true);
      if (first) {
        line(null,link.peers.size ? 'You’re in. Press T or tap Chat to talk.' :
          'You’re first here. Share the invite link or room code to meet up.',false);
      } else line(null,'Back online.');
      if (first && !returning && link.peers.size) close();
      else if (dialog.open) {
        if (matchMedia('(pointer: coarse)').matches || !link.peers.size) copy.focus({preventScroll:true});
        else text.focus({preventScroll:true});
      }
    },
    arrive(peer) {
      roster();
      line(null,peer.name+' joined the room.');
    },
    depart(peer) {
      avatars.remove(peer.id);
      roster();
      line(null,peer.name+' left the room.');
    },
    pose(peer) {
      avatars.pose(peer);
      if (places.get(peer.id)!==locationOf(peer.pose)) roster();
    },
    chat(id,message) {
      const peer=id===me.id ? me : link.peers.get(id);
      if (!peer) return;
      line(peer,message,id!==me.id);
      avatars.chat(id,message);
    },
    connection:status, leave:clearRoom, notice:message=>line(null,message)
  });

  button.addEventListener('click',open);
  gameChat.addEventListener('click',open);
  $('.radio-close').addEventListener('click',close);
  $('.radio-resume').addEventListener('click',close);
  $('.radio-leave').addEventListener('click',()=>{ link.leave(); close(); });
  $('.other-room').addEventListener('click',()=>{promptInvite('');report();nickname.focus();});
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const b=dialog.getBoundingClientRect();
    if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) close();
  });
  lobby.addEventListener('submit',event=>{
    event.preventDefault();
    if (waiting) return;
    const name=nickname.value.trim();
    if (!name) {report('Choose a nickname.');nickname.focus();return;}
    const join=event.submitter?.value==='join' || !$('.other-room').hidden;
    const code=join ? normalize(codeField.value) : '';
    if (join && !/^[A-HJ-NP-Z2-9]{12}$/.test(code)) {
      report('Enter the 12 letters and numbers from the invite.');
      codeField.focus();return;
    }
    busy(true);
    link.connect(name,code);
  });
  codeField.addEventListener('keydown',event=>{
    if (event.key==='Enter' && !event.isComposing) {event.preventDefault();lobby.requestSubmit($('.radio-join'));}
  });
  copy.addEventListener('click',async()=>{
    const url=location.origin+location.pathname+'#room='+room;
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent='Link copied!';
      clearTimeout(copyTimer);
      copyTimer=setTimeout(()=>copy.textContent='Copy invite link',2200);
    } catch {
      const selection=window.getSelection();
      selection.selectAllChildren(invite);
      report('Copy the selected code to invite a friend.');
    }
  });
  $('.radio-compose').addEventListener('submit',event=>{
    event.preventDefault();
    const message=text.value.trim();
    if (message && link.chat(message)) text.value='';
    text.focus({preventScroll:true});
  });

  function loadInvite() {
    if (!location.hash.startsWith('#room=') || me) return false;
    const code=normalize(location.hash.slice(6));
    if (/^[A-HJ-NP-Z2-9]{12}$/.test(code)) promptInvite(code);
    else report('Incomplete invite. Ask for the 12-character code.');
    open();
    return true;
  }
  window.addEventListener('hashchange',loadInvite);
  button.disabled=false;
  if (!loadInvite()) link.restore();

  // Keep the WebSocket and scene alive while a standalone game runs. No
  // room information goes into the game frame or its URL.
  function play(game) {
    cabinet=machines.indexOf(game);
    link.position(player,cabinet,true);
    gameView.querySelector('strong').textContent=game.title;
    $('.pop-game').href=game.url;
    $('.radio-resume').textContent='Back to game →';
    const frame=document.createElement('iframe');
    frame.title=game.title;
    frame.allow='autoplay; fullscreen; gamepad; gyroscope; accelerometer; xr-spatial-tracking';
    frame.allowFullscreen=true;
    frame.src=game.url;
    $('.game-screen').replaceChildren(frame);
    gameView.append(toast);
    gameView.showModal();
    frame.focus();
  }
  function back() {
    if (cabinet<0) return;
    const game=machines[cabinet];
    cabinet=-1;
    gameView.close();
    $('.game-screen').replaceChildren();
    $('.experience').append(toast);
    $('.radio-resume').textContent='Back to street →';
    controls.finish(game);
    link.position(player,-1,true);
  }
  $('.end-game').addEventListener('click',back);
  gameView.addEventListener('cancel',event=>{event.preventDefault();back();});
  return {
    get active(){return !!me;},
    get open(){return dialog.open;},
    show:open, play,
    disable() {link.leave();dialog.close();button.disabled=true;},
    update(dt,reduced) {
      if (!me) return;
      link.position(player,cabinet);
      avatars.update(dt,player,reduced);
    }
  };
}
