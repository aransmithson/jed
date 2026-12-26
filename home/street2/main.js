import { createCinema } from '../street/cinema.js';
import { createLens } from './rainway.js?v=spur';
import { casinoBounds, casinoHint, casinoTarget, insideCasino, stations } from './casino-floor.js?v=signal';
import { readBalance } from './casino-rules.js?v=radio';
import { clubFloor, underground } from './club-floor.js';
import { saloonFloor } from './saloon-floor.js?v=radio';
import { casinoTables } from './casino-ui.js?v=physical';
import { trackLook } from './head-look.js';
import { buildPopcorn } from './popcorn.js';
import { inBounds, wrapTunnel, deltaX } from './tunnels.js?v=through';
import { createPodLibrary } from '../street/pod-library.js?v=calm-fit';
import { insideRetreat, threshold, streetStart } from '../street/quiet-room.js?v=lowtide';
import { exchangeDuration, firstCoin, coinInterval } from '../street/change-scene.js?v=jed-idle';
import { buildStreet } from './world.js?v=shepherds-whistle';
import { createTogether } from './together.js?v=bar2p';
import { cover } from '../street/neon-art.js?v=regatta';
import { withdrawal } from '../street/cash-machine.js';
import { makeAmbience } from './ambience.js?v=meadow';
import { lineup, machines } from './arcade-lineup.js';
import { cashier, coinsPerNote } from '../street/cash-floor.js?v=ten-coins';
import { makeCoinShot } from '../street/coin-shot.js';

const $ = selector => document.querySelector(selector);
const world = $('.world');
const intro = $('.intro');
const start = $('.start');
const browse = $('.browse');
const sound = $('.sound');
const soundLabel = sound.querySelector('span');
const navToggle=$('.nav-toggle'), destinations=$('#destinations');
const menuVisible=()=>navToggle.getAttribute('aria-expanded')==='true';
function closeDestinations() { navToggle.setAttribute('aria-expanded','false'); }
navToggle.addEventListener('click',()=>{
  resetInput();
  navToggle.setAttribute('aria-expanded',String(!menuVisible()));
});
document.addEventListener('pointerdown',event=>{
  if(!navToggle.contains(event.target) && !destinations.contains(event.target)) closeDestinations();
});
destinations.addEventListener('click',closeDestinations);
document.addEventListener('focusin',event=>{
  if(!navToggle.contains(event.target) && !destinations.contains(event.target)) closeDestinations();
});
window.addEventListener('resize',closeDestinations);
const hud = $('.hud');
const objective = $('.objective');
const interact = $('.interact');
const touch = $('.touch');
const throwButton=$('.popcorn-action');
const handButton=$('.club-action'),tvControls=$('.tv-controls');
const stickCap = $('.stick-cap');
const stick = { pointer: null, side: 0, forward: 0 };
const crosshair = $('.crosshair');
const menu = $('.cabinet');
const back = $('.back');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');

const cartridges = lineup.map(game => {
  const { title, asset } = game;
  const link = document.createElement('button');
  link.type = 'button';
  link.className = 'cartridge';
  link.addEventListener('click', () => startPlay(game, true));
  const image = new Image();
  image.alt = '';
  const label = document.createElement('span');
  label.textContent = title;
  link.append(image, label);
  $('.cartridges').append(link);
  image.addEventListener('load', () => {
    const pixel = document.createElement('canvas');
    pixel.width = 112;
    pixel.height = 50;
    const ctx = pixel.getContext('2d');
    if (!ctx) return;
    cover(ctx, image, pixel.width, pixel.height, game.focusX);
    const data = ctx.getImageData(0, 0, pixel.width, pixel.height);
    for (let i = 0; i < data.data.length; i += 4) {
      for (let channel = 0; channel < 3; channel++) {
        data.data[i + channel] = Math.round(data.data[i + channel] / 24) * 24;
      }
    }
    ctx.putImageData(data, 0, 0);
    image.src = pixel.toDataURL();
  }, { once: true });
  image.src = new URL(`../art/${asset}.webp`, import.meta.url);
  return link;
});

let state = 'intro';
let previous = 'intro';
let target = null;
let play = null;
let notice = '', noticeUntil = 0;
const walletKey = 'jedin.street2.wallet.v1';
const wallet = readBalance(null);
function readWallet() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(walletKey));
    delete wallet.hand;
    delete wallet.flight;
    delete wallet.bud;
    delete wallet.bong;
    delete wallet.spurLatch;
    delete wallet.spurGlass;
    Object.assign(wallet,readBalance(saved));
  } catch { /* Private browsing can still play with an in-memory wallet. */ }
}
readWallet();
const money = $('.wallet'), exchange = $('.exchange'), flatInsert = $('.flat-insert');
function tillLabel() {
  if (wallet.notes) return `Exchange 1 note for ${coinsPerNote} coins`;
  return wallet.coins ? 'All notes exchanged' : 'Collect a free arcade note';
}
function updateWallet() {
  const notes = wallet.notes + (wallet.notes === 1 ? ' note' : ' notes');
  const coins = wallet.coins + (wallet.coins === 1 ? ' coin' : ' coins');
  money.querySelector('.note-count').textContent = notes; $('.coin-count').textContent = coins;
  money.querySelector('.chip-count').textContent = wallet.chips+(wallet.chips===1 ? ' chip' : ' chips');
  $('.menu-wallet').textContent = notes + '  /  ' + coins + '  ·  1 coin per play';
  exchange.textContent = tillLabel(); exchange.disabled = !wallet.notes && wallet.coins > 0;
  try { sessionStorage.setItem(walletKey, JSON.stringify(wallet)); } catch { /* Use memory. */ }
}
function notify(message) {
  notice = message; noticeUntil = performance.now() + 2600;
  if (state === 'menu') $('.menu-wallet').textContent += ' — ' + message;
}
let handoff = null;
const tillAnimation = $('.till-animation');
for (let i=0; i<coinsPerNote; i++) {
  const coin=document.createElement('i'); coin.textContent='J';
  coin.style.animationDelay=(firstCoin+i*coinInterval)+'s';
  $('.payout-coins').append(coin);
}

function creditChange(tx) {
  if (tx.credited) return;
  tx.credited = true;
  wallet.notes--; wallet.coins += coinsPerNote;
  updateWallet(); notify(`${coinsPerNote} coins from Jed.`);
  exchange.disabled = true;
}
function settleChange() {
  if (!handoff) return;
  const atCounter = handoff.atCounter;
  creditChange(handoff);
  handoff = null;
  runtime?.changeScene.end();
  tillAnimation.hidden = true;
  exchange.disabled = !wallet.notes && wallet.coins > 0;
  if (atCounter && state === 'walk' && runtime) walking(true);
}

function handoffFrame(now, tx) {
  if (handoff !== tx) return;
  if (!document.hidden) tx.time += Math.min(.12, (now-tx.last)/1000);
  tx.last = now;
  if (tx.atCounter && runtime) runtime.changeScene.frame(runtime.camera, tx.time);
  const landed = Math.min(coinsPerNote,Math.max(0,Math.floor((tx.time-firstCoin-.34)/coinInterval)+1));
  if (landed > tx.landed) {
    if (!tx.landed) ambience.change(tx.atCounter);
    tx.landed = landed;
  }
  if (landed === coinsPerNote) creditChange(tx);
  if (tx.time >= exchangeDuration || reduceMotion.matches) settleChange();
  else requestAnimationFrame(time => handoffFrame(time, tx));
}

function changeNote() {
  if (handoff || (state !== 'walk' && state !== 'menu')) return;
  if (wallet.notes > 0) {
    const atCounter = state === 'walk';
    handoff = { atCounter, time:0, last:performance.now(), landed:0, credited:false };
    if (reduceMotion.matches) { settleChange(); ambience.change(atCounter); return; }
    resetInput(); exchange.disabled = true;
    if (atCounter) {
      walking(false); runtime.changeScene.start(runtime.camera);
    } else {
      tillAnimation.hidden = false;
    }
    const tx = handoff;
    requestAnimationFrame(time => handoffFrame(time, tx));
    return;
  } else if (!wallet.coins) {
    wallet.notes = 1; updateWallet(); notify('A fresh note, on the house.');
  }
  if (state === 'walk') guide();
}
updateWallet();
exchange.addEventListener('click', changeNote);
let runtime, together;
let drag;
const keys = new Set();
const movement = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const eyeHeight = 1.63;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const player = { ...streetStart, pitch: .13 };
const ambience = makeAmbience();
const tables=casinoTables($('.casino-table'),wallet,updateWallet,ambience.tableSound,()=>{
  if(state!=='table' || !runtime) return;
  state='walk'; resetInput(); walking(true); requestLook();
});
let seatedPod=null, seatingTime=0;
const flatRetreat=$('.flat-retreat');
const podLibrary=createPodLibrary(()=>{
  if(state==='pod-flat'){ambience.setQuiet(false);state='menu';flatRetreat.focus();return;}
  if(state!=='pod-view')return;
  runtime?.quietRoom.exit();seatedPod=null;resetInput();state='walk';walking(true);requestLook();
  interact.focus({preventScroll:true});
}, ambience.podAudio);
flatRetreat.addEventListener('click',()=>{
  if(state!=='menu'||handoff)return;
  state='pod-flat';ambience.setQuiet(true);podLibrary.open('Meditate',true);
});

const cinemaButton = $('.cinema-link');
let beforeCinema;
const cinema = createCinema($('.cinema'), () => {
  if (location.hash === '#cinema') history.replaceState(history.state, '', location.pathname + location.search);
  ambience.podAudio(false);
  state = runtime ? beforeCinema : 'intro';
  walking(state === 'walk');
  if (state === 'walk' && target === runtime.theatre) interact.focus({preventScroll:true});
  else cinemaButton.focus({preventScroll:true});
});

function enterCinema() {
  if (handoff || (state !== 'walk' && state !== 'intro')) return;
  beforeCinema = state;
  state = 'cinema';
  walking(false);
  resetInput();
  if (document.pointerLockElement) document.exitPointerLock();
  ambience.podAudio(true);
  cinema.open();
}
cinemaButton.addEventListener('click', enterCinema);
window.addEventListener('hashchange', () => {
  if (location.hash === '#cinema') enterCinema();
});

const soundKey = 'jedin.street2.sound.v1';
function soundStatus(active) {
  soundLabel.textContent = active ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-pressed', active);
}

sound?.addEventListener('click', async () => {
  sound.disabled = true;
  try {
    const active = await ambience.toggle();
    soundStatus(active);
    try { sessionStorage.setItem(soundKey, active ? 'on' : 'off'); } catch {}
  } catch {
    soundLabel.textContent = 'Sound unavailable';
  } finally {
    sound.disabled = false;
  }
});

function restoreCabinetSound() {
  try {
    if (sessionStorage.getItem(soundKey) !== 'on' || sound.getAttribute('aria-pressed') === 'true') return;
  } catch { return; }
  soundLabel.textContent = 'Resume sound';
  // Mobile browsers can require a fresh gesture after returning from the game.
  const unlock = new AbortController();
  const resume = event => {
    if (event && sound.contains(event.target)) { unlock.abort(); return; }
    ambience.enable().then(() => { unlock.abort(); soundStatus(true); }).catch(() => {});
  };
  document.addEventListener('pointerdown', resume, {signal: unlock.signal});
  document.addEventListener('keydown', resume, {signal: unlock.signal});
  resume();
}

function guide() {
  if (state !== 'walk') return;
  const {passage,security,club,saloon,deep}=runtime;
  const atBar=!deep.inside && saloon.inside(player);
  const floorY=deep.inside ? deep.floor(player.x,player.z) : runtime.theatre.floor(player.x,player.z)+clubFloor(player.x,player.z)+saloonFloor(player.x,player.z);
  const deepTarget=deep.target(player,floorY);
  const soda=passage.inReach(player);
  const cup=passage.cupAt(player);
  const audible=sound.getAttribute('aria-pressed')==='true';
  const lounge=deep.inside ? null : club.target(player,wallet,audible);
  const hand=deep.inside ? null : club.hand(player,wallet) || (wallet.spurGlass==='held' ? {label:'Drink'} : null);
  handButton.hidden=!hand;
  if(hand && handButton.lastElementChild.textContent!==hand.label)handButton.lastElementChild.textContent=hand.label;
  updatePopcorn(!deep.inside && !atBar && !saloon.hand(wallet));
  if (deep.inside) {
    target=deepTarget;
    const label=target?.label || '';
    const message=performance.now()<noticeUntil ? notice : label && coarse.matches ? label : label ? '' : deep.hint(player);
    if (objective.textContent!==message) objective.textContent=message;
    objective.hidden=!message;
    if (interact.lastElementChild.textContent!==label) interact.lastElementChild.textContent=label;
    interact.disabled=!label; interact.hidden=!coarse.matches && !label;
    if (!speech.hidden && performance.now()>speechUntil) speech.hidden=true;
    return;
  }
  if (atBar) {
    target=deepTarget || saloon.target(player,wallet);
    const label=target?.label || '';
    const message=performance.now()<noticeUntil ? notice : coarse.matches ? label : '';
    if (objective.textContent!==message) objective.textContent=message;
    objective.hidden=!message;
    if (interact.lastElementChild.textContent!==label) interact.lastElementChild.textContent=label;
    interact.disabled=!label; interact.hidden=!coarse.matches && !label;
    if (!speech.hidden && performance.now()>speechUntil) speech.hidden=true;
    return;
  }
  const watching=security.inside(player);
  const feed=security.focus(player);
  const floor = runtime.crowd.floor;
  const guest = floor.target(player) || runtime.crowd.passerAt(player);
  const movieAction = runtime.theatre.target(player);
  const inCasino=insideCasino(player.x,player.z);
  const station=casinoTarget(player);
  const inCinema = runtime.theatre.inside(player.x,player.z);
  let best = null;
  let bestScore = Infinity;
  const onStreet = watching || player.z >= 1.67 || Math.abs(player.x)>5.05;
  for (const cabinet of onStreet ? [] : runtime.cabinets) {
    const { x, z, rot } = cabinet.game;
    // Aim at a friend standing at the controls, not the display a metre
    // behind them. Otherwise the next NPC can win the interaction prompt.
    const offset = cabinet.visitor ? 1.045 : 0;
    const dx = player.x - x - offset*Math.sin(rot), dz = player.z - z - offset*Math.cos(rot);
    const distance = Math.hypot(dx, dz);
    if (distance < .01 || distance > 2.76 || dx * Math.sin(rot) + dz * Math.cos(rot) + offset < .55) continue;
    const facing = (dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) / distance;
    if (facing < .44) continue;
    const score = distance + (1 - facing) * 2.5;
    if (score < bestScore) { best = cabinet; bestScore = score; }
  }
  const dx = player.x - cashier.x, dz = player.z - cashier.z;
  const atTill = Math.abs(dx) < 1.85 && dz > .5 && dz < 2.60
    && (dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) / Math.hypot(dx,dz) > .45;
  const retreatTarget=runtime.quietRoom.target(player);
  const atATM = runtime.atm.inReach(player);
  target = deepTarget || lounge || cup || station || (soda ? passage : watching ? security : retreatTarget || (movieAction ? runtime.theatre : atATM ? runtime.atm : atTill ? cashier : best?.visitor ? best : guest || best?.occupant || best));
  let action = '';
  if (deepTarget) action=deepTarget.label;
  else if (lounge) action=lounge.label;
  else if (cup) action='Inspect soda cup';
  else if (station) action=station.id==='cashier' ? 'Exchange notes and chips' : 'Play '+station.title;
  else if (soda) { if(!passage.moving) action='Inspect soda can'; }
  else if (watching) {
    if (feed!==null) action='View camera '+security.feeds[feed].number+' · '+security.feeds[feed].label;
  }
  else if (movieAction) action = movieAction==='Pick up popcorn' && runtime.popcorn.remaining ? 'Refill popcorn' : movieAction;
  else if (atATM) action='Withdraw ' + withdrawal + ' notes';
  else if (retreatTarget?.kind==='door') action=insideRetreat(player.x,player.z)?'Open door to street':'Open Relax door';
  else if (retreatTarget?.kind==='pod') action='Enter '+retreatTarget.label+' pod';
  else if (atTill && (wallet.notes || !wallet.coins)) action = tillLabel();
  else if (!atTill && target && target.name) {
    if (runtime.crowd.canAsk(target)) action = 'Ask ' + target.name + ' to move';
  } else if (best && !atTill && !best.occupant && !best.visitor) action = wallet.coins ? 'Play ' + best.game.title + ' · 1 coin' : 'How to get coins';
  const nearDoor=Math.hypot(player.x-threshold.x,player.z-threshold.z)<2.35;
  const byCinema = Math.abs(player.x-12.075)<1.8 && player.z>1.7 && player.z<4.68;
  const nearRow = !onStreet && player.z>-.3 && Math.abs(player.x)<1.4;
  const hint = club.hint(player,wallet,audible) || (inCasino ? casinoHint(player,wallet.chips)
    : Math.abs(player.x-14.7)<2.4 && player.z>12.7 ? 'Copper Spur Saloon · Walk through the entrance.'
    : player.x>11.2 && player.x<26.6 && player.z>6 && Math.cos(player.yaw)<-.58 ? 'Copper Spur · Live country music inside'
    : player.z>12.5 && Math.abs(player.x)<5 ? (Math.cos(player.yaw)<0 ? 'Walk through the casino entrance.' : 'Arcade ahead · Casino behind you')
    : best?.visitor && target===best ? best.visitor.name+' is playing '+best.game.title+'.'
    : watching ? (Math.cos(player.yaw)<0 ? 'Exit through the lit doorway.' : 'Look at a monitor to enlarge its feed.')
    : Math.abs(player.x)>17.8 ? 'Follow the tunnel back to Metro Centre.'
    : nearRow ? 'Take either aisle. Ask a player to move with Interact.' : byCinema ? 'Walk through the cinema doors.' : inCinema ? 'Pick up popcorn at the counter or choose a film by a seat.' : nearDoor ? 'Walk through the doorway.' : insideRetreat(player.x,player.z) ? 'Approach a Meditate or Sleep pod.' : atTill ? 'Pick a cabinet in either aisle.' : onStreet ? (together?.active ? (coarse.matches ? 'Tap the smiley to send an emote.' : 'T to chat · G for emotes · E to interact') : 'Relax to the left · Arcade ahead · Cinema to the right')
    : !wallet.coins ? 'Get coins at the change desk at the back.' : 'Face a nearby cabinet to play.');
  if (!speech.hidden && performance.now() > speechUntil) speech.hidden=true;
  const waiting = target?.name && !runtime.crowd.canAsk(target);
  const message = action && coarse.matches && lounge && performance.now()<noticeUntil-1500 ? notice
    : (cup||soda) && performance.now()<noticeUntil ? notice : action && coarse.matches ? action : !speech.hidden ? '' : performance.now()<noticeUntil ? notice
    : waiting ? (target.passer ? '' : target.name+' is still playing.') : action ? '' : hint;
  if (objective.textContent !== message) objective.textContent = message;
  objective.hidden = !message;
  if (interact.lastElementChild.textContent !== action) interact.lastElementChild.textContent = action;
  interact.hidden = !coarse.matches && !action;
  interact.disabled = !action;
}

const speech = $('.speech');
let speechUntil=0;
function respond(reply) {
  if (!reply) return;
  speech.firstElementChild.textContent=reply.name;
  speech.lastElementChild.textContent=reply.line;
  speech.classList.toggle('rejected',!reply.yes);
  speech.hidden=false;
  speechUntil=performance.now()+2750;
}

function walking(active) {
  if(!active)speech.hidden=true;
  if(!active)handButton.hidden=true;
  hud.hidden = crosshair.hidden = !active;
  touch.hidden = !active || !coarse.matches;
  updatePopcorn(active);
  if (active) guide();
}

function updatePopcorn(active=true) {
  const amount=runtime?.popcorn.remaining || 0;
  throwButton.hidden=!active || !amount || underground(player.x,player.z) || runtime?.deep.inside;
  if(throwButton.hidden || throwButton.dataset.amount===String(amount))return;
  throwButton.dataset.amount=amount;
  throwButton.querySelector('span').textContent='· '+amount;
  throwButton.setAttribute('aria-label','Throw popcorn, '+amount+' left');
}
function throwPopcorn() {
  if(state!=='walk' || handoff || together?.open || underground(player.x,player.z) || runtime?.deep.inside || runtime?.saloon.inside(player) || runtime?.saloon.hand(wallet) || !runtime?.popcorn.toss(player))return;
  updatePopcorn();
  ambience.tableSound('card');
  if(!runtime.popcorn.remaining)notify('Tub empty. Refill it at the cinema.');
}

function resetInput() {
  keys.clear();
  drag = undefined;
  resetStick();
}

function requestLook() {
  if (coarse.matches || !runtime?.canvas.requestPointerLock) return;
  try { runtime.canvas.requestPointerLock()?.catch(() => {}); } catch { /* Drag is always available. */ }
}

function enterStreet(destination) {
  if(!runtime || state!=='intro' || !together.join())return;
  if(destination==='casino') {
    // Face the cashier first, or look straight at the floor on a return visit.
    const turn=wallet.chips ? 0 : innerWidth<innerHeight ? .88 : .49;
    Object.assign(player,{x:0,z:16.13,yaw:Math.PI+turn,pitch:-.04});
  }
  else if(destination==='arcade') Object.assign(player, {x:-2.30,z:.31,yaw:-.44,pitch:-.085});
  else player.pitch=.05;
  trackLook(player,0,false);
  state='walk'; money.hidden=false; intro.hidden=true;
  walking(true);
  requestLook();
}

function arrive(peers) {
  // Only resolve an occupied spawn. Never pull someone back if they've
  // already started walking while their connection was opening.
  if (state!=='walk') return;
  const free=(x,z)=>!peers.some(({pose:p})=>p && p.cabinet<0 && Math.hypot(p.x-x,p.z-z)<.86);
  // Other clients can still be waiting for their first position packet
  // when several people load at once. Reserve a spot for each of them.
  let pending=peers.filter(p=>!p.pose).length;
  if (free(player.x,player.z)) {
    if (!pending) return;
    pending--;
  }
  if (player.x===streetStart.x && player.z===streetStart.z) {
    // Face the first arrivals from the pavement outside the arcade.
    for (const x of [0,-1.3,1.3,-2.6,2.6,-3.9,3.9,-5.2,5.2]) {
      if (!free(x,3.52)) continue;
      if (pending>0) {pending--;continue;}
      Object.assign(player,{x,z:3.52,yaw:Math.atan2(x,-9.6),pitch:-.06});
      break;
    }
  } else if (player.x===0 && player.z===16.13) {
    for (const x of [-1.1,1.1,-2.2,2.2,0]) {
      if (!free(x,16.65)) continue;
      if (pending>0) {pending--;continue;}
      Object.assign(player,{x,z:16.65});
      break;
    }
  } else if (player.x===-2.30 && player.z===.31) {
    for (const [x,z] of [[2.3,.31],[0,1.3],[-1.1,1.3],[1.1,1.3],[-2.3,1.3],[2.3,1.3]]) {
      if (!free(x,z)) continue;
      if (pending>0) {pending--;continue;}
      Object.assign(player,{x,z,yaw:Math.sign(x)*.44});
      break;
    }
  }
}
start.addEventListener('click',()=>enterStreet('street'));
$('.jump').addEventListener('click',()=>enterStreet('arcade'));
$('.jump-casino').addEventListener('click',()=>enterStreet('casino'));

function openMenu() {
  if (handoff || (state !== 'intro' && state !== 'walk')) return;
  previous = state;
  state = 'menu';
  walking(false);
  resetInput();
  if (document.pointerLockElement) document.exitPointerLock();
  menu.showModal();
  cartridges[0].focus({ preventScroll: true });
}

function interactHere() {
  if (state !== 'walk' || interact.disabled || interact.hidden) return;
  if (target?.deep) {
    runtime.deep.interact(target,player,ambience,notify);guide();return;
  }
  if (target?.saloon || target?.saloonGame) {
    if (target.kind === 'sit' && target.seat?.label === 'Sit on the throne') {
      runtime.deep.record('cellar', 'throne');
    }
    runtime.saloon.interact(target,player,wallet,updateWallet,notify);guide();return;
  }
  if(target?.club){clubInteract(target);return;}
  if(target?.kind==='cup'){
    if(runtime.passage.pressCup(target)){
      ambience.clubSound('switch');notify('A soft click.');
    }else notify('Ice rattles in the cup.');
    guide();return;
  }
  if (stations.includes(target)) {
    if (target!==casinoTarget(player)) {guide();return;}
    state='table'; walking(false); resetInput();
    if (document.pointerLockElement) document.exitPointerLock();
    tables.open(target);
    return;
  }
  if (target===runtime.passage) {
    if(runtime.passage.open){
      runtime.passage.reset();ambience.latch();runtime.security.preview();
      notify('A latch clicks shut.');guide();return;
    }
    runtime.passage.pressCan();ambience.clubSound('switch');
    notify('A soft click.');
    guide();
    return;
  }
  if (target===runtime.security) {
    const feed=runtime.security.focus(player);
    if(feed!==null) openMonitor(feed);
    return;
  }
  if (target === runtime.theatre) {
    const action=runtime.theatre.interact(player);
    if(action==='popcorn'){
      runtime.popcorn.fill();updatePopcorn();ambience.tableSound('card');
      notify(coarse.matches?'Aim and tap Throw to feed the pigeons.':'Aim and press F to feed the pigeons.');
    } else if (action==='browse') enterCinema();
    guide(); return;
  }
  if (target?.name) {
    respond(target.passer ? runtime.crowd.askPasser(target,player) : runtime.crowd.floor.ask(target,player));
    guide(); return;
  }
  if (target?.kind === 'atm') {
    wallet.notes += withdrawal;
    updateWallet();
    target.dispense();
    ambience.cashFeed();
    notify('Withdrew ' + withdrawal + ' notes · ' + wallet.notes + ' in wallet');
    guide();
    return;
  }
  if (target?.kind==='door') {runtime.quietRoom.openDoor();guide();return;}
  if (target?.kind==='pod') {
    seatedPod=target; seatingTime=0;state='pod-entry';walking(false);resetInput();
    if (document.pointerLockElement) document.exitPointerLock();
    runtime.quietRoom.enter(seatedPod,runtime.camera);return;
  }
  if (target === cashier) changeNote();
  else if (target?.game && !target.occupant && !target.visitor) {
    if (!wallet.coins) { notify('Swap a note for coins at the change desk or in Game library.'); return; }
    startPlay(target.game, false);
  }
}

function clubInteract(selection){
  if(!selection || state!=='walk' || handoff || together?.open)return;
  if(selection.kind==='stereo'){sound.click();return;}
  if(selection.kind==='hookah')runtime.deep.record('lowTide','hookah');
  const next=runtime.club.interact(selection,player,wallet,ambience,updateWallet,notify);
  if(next==='beanbag' || next==='console'){
    resetInput();walking(false);
    if(document.pointerLockElement)document.exitPointerLock();
    if(next==='beanbag'){
      state='pod-view';podLibrary.open('Meditate');
      $('.pod-leave').textContent='Leave beanbag';
    }else {
      state='console';tvControls.hidden=false;$('.topbar').hidden=money.hidden=true;
      tune(0);$('.tv-play').focus({preventScroll:true});
    }
    return;
  }
  if(selection.kind==='sofa'||selection.kind==='stand')resetInput();
  guide();
}
function useHand(){
  if (!runtime || state!=='walk' || handoff || together?.open) return;
  const hand=runtime.club.hand(player,wallet);
  if (hand) clubInteract(hand);
  else if (wallet.spurGlass==='held') {runtime.saloon.drink(wallet,updateWallet,notify);guide();}
}
function tune(delta){
  const game=runtime.club.choose(delta);
  $('.tv-play').textContent='Play '+game.title;
  if(delta)ambience.clubSound('switch');
  return game;
}
function leaveTV(launch=false){
  if(state!=='console')return;
  tvControls.hidden=true;$('.topbar').hidden=false;resetInput();
  if(launch){
    state='machine';play={game:tune(0),atTV:true};
    ambience.podAudio(true);together.play(play.game,true);
  }else {state='walk';walking(true);requestLook();}
}
$('.tv-play').addEventListener('click',()=>leaveTV(true));
$('.tv-leave').addEventListener('click',()=>leaveTV());
$('.tv-prev').addEventListener('click',()=>tune(-1));
$('.tv-next').addEventListener('click',()=>tune(1));

const watchPanel = $('.watch-panel');
function showFeed(index){
  const feed=runtime.security.select(index);
  $('.watch-id').textContent=feed.number+' / '+feed.label;
}
function openMonitor(index) {
  resetInput();walking(false);state='watch';
  if (document.pointerLockElement)document.exitPointerLock();
  $('.topbar').hidden=true;
  watchPanel.hidden=false;
  showFeed(index);
  $('.watch-leave').focus({preventScroll:true});
}
function leaveMonitor(){
  watchPanel.hidden=true;
  $('.topbar').hidden=false;
  runtime.security.select(null);
  resetInput();state='walk';walking(true);
  interact.focus({preventScroll:true});
}
$('.watch-prev').addEventListener('click',()=>showFeed(runtime.security.selected-1));
$('.watch-next').addEventListener('click',()=>showFeed(runtime.security.selected+1));
$('.watch-leave').addEventListener('click',leaveMonitor);

function startPlay(game, fromLibrary) {
  if (handoff || play || (fromLibrary ? state !== 'menu' : state !== 'walk')) return;
  if (!wallet.coins) {
    updateWallet(); notify('Exchange a note first.'); if (fromLibrary) exchange.focus();
    return;
  }
  if (menu.open) menu.close();
  if(together && !together.join()) {closeMenu();return;}
  runtime?.club.stand(player);
  runtime?.saloon.stand(player);
  state = 'zoom';
  walking(false); resetInput();
  if (document.pointerLockElement) document.exitPointerLock();
  const cabinet = runtime?.cabinets.find(item => item.game.cabinetId === game.cabinetId);
  const flat = !cabinet || !!cabinet.occupant || !!cabinet.visitor || reduceMotion.matches;
  play = { game, fromLibrary, flat, elapsed: 0, last: performance.now(), paid: false };
  money.hidden = false;
  intro.hidden = true;
  if (flat) {
    flatInsert.hidden = false;
    flatInsert.lastElementChild.textContent = 'Inserting coin';
  } else runtime.shot.start(cabinet, fromLibrary);
  requestAnimationFrame(insertFrame);
}

function insertFrame(now) {
  if (!play || state !== 'zoom') return;
  if (!document.hidden) play.elapsed += Math.min(.12, (now - play.last) / 1000);
  play.last = now;
  const quick = reduceMotion.matches;
  if (!play.flat) runtime?.shot.frame(play.elapsed);
  if (!play.paid && play.elapsed >= (quick ? .12 : 1.51)) {
    play.paid = true; wallet.coins--; updateWallet(); ambience.insertCoin(play.game, play.fromLibrary);
    if (play.flat) flatInsert.lastElementChild.textContent = '1 coin inserted · ' + wallet.coins + ' left';
  }
  if (play.elapsed >= (quick ? .72 : 2.38)) {
    if (together?.active) {
      state='machine';
      runtime.shot.stop();
      ambience.podAudio(true);
      flatInsert.hidden=true;
      together.play(play.game);
      return;
    }
    history.replaceState({ ...history.state, cabinet: play.game.cabinetId }, '');
    const url = new URL('./play.html', import.meta.url);
    url.searchParams.set('game', play.game.asset);
    if (play.game.cabinetId !== play.game.asset) url.searchParams.set('cabinet', play.game.cabinetId);
    location.assign(url);
  } else requestAnimationFrame(insertFrame);
}

function returnToCabinet(played) {
  const id = location.hash.startsWith('#cabinet=') ? location.hash.slice(9) : history.state?.cabinet;
  if (played) ambience.podAudio(false);
  if(play?.atTV){
    play=null;state='walk';resetInput();walking(true);requestLook();return;
  }
  const game = played || machines.find(item => item.cabinetId === id);
  if (!game) return;
  if (!played) history.replaceState({ ...history.state, cabinet: id }, '', location.pathname + location.search);
  runtime?.shot.stop();
  play = null; flatInsert.hidden = true; resetInput();
  restoreCabinetSound();
  if (!runtime) {
    state = 'intro'; openMenu(); cartridges[lineup.findIndex(item => item.asset === game.asset)].focus();
    return;
  }
  runtime.crowd.floor.clearFor(game);
  Object.assign(player,runtime.crowd.floor.arrival(game));
  player.yaw = game.rot; player.pitch = -.10;
  if (!together.join()) return;
  state = 'walk'; intro.hidden = true; money.hidden = false;
  notify('Back at ' + game.title + '.');
  walking(true);
}

window.addEventListener('pageshow', event => {
  if (event.persisted) { readWallet(); updateWallet(); tables.restore(); }
  if (event.persisted && play?.paid && state!=='machine') returnToCabinet();
});

function closeMenu() {
  if (state !== 'menu') return;
  if (handoff) settleChange();
  menu.close();
  state = previous;
  resetInput();
  walking(state === 'walk');
  (state === 'walk' && !interact.hidden ? interact : browse).focus({ preventScroll: true });
}

browse.addEventListener('click', openMenu);
// A second thumb may not generate a compatibility click while the stick is held.
for(const [control,action] of [[interact,interactHere],[throwButton,throwPopcorn],[handButton,useHand]]) {
  let handledTouchRelease=false;
  control.addEventListener('pointerdown',()=>{handledTouchRelease=false;});
  control.addEventListener('click',event=>{
    if(!handledTouchRelease || event.detail===0) action();
  });
  control.addEventListener('pointerup',event=>{
    if(event.pointerType!=='touch' || event.isPrimary ||
       !control.contains(document.elementFromPoint(event.clientX,event.clientY)))return;
    handledTouchRelease=true;
    action();
  });
}
back.addEventListener('click', closeMenu);
menu.addEventListener('cancel', event => {
  event.preventDefault();
  closeMenu();
});
menu.addEventListener('keydown', event => {
  const focused = cartridges.indexOf(document.activeElement);
  if (focused < 0) return;
  const columns = getComputedStyle($('.cartridges')).gridTemplateColumns.split(' ').length;
  const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
  if (!direction) return;
  event.preventDefault();
  cartridges[(focused + direction + cartridges.length) % cartridges.length].focus();
});

document.addEventListener('keydown', event => {
  if(menuVisible()) {
    if(event.key==='Escape') {event.preventDefault();closeDestinations();navToggle.focus();}
    return;
  }
  if (tables.active || together?.open || event.isComposing) return;
  if(state==='console'){
    if(event.repeat)return;
    if(event.key==='Escape')leaveTV();
    else if(event.code==='ArrowLeft'||event.code==='KeyA')tune(-1);
    else if(event.code==='ArrowRight'||event.code==='KeyD')tune(1);
    else if(event.code==='KeyE')leaveTV(true);
    else return;
    event.preventDefault();return;
  }
  if (state==='watch' && !event.repeat) {
    if(event.code==='KeyE'||event.code==='Escape')leaveMonitor();
    else if (event.key==='ArrowLeft'||event.key==='ArrowRight')showFeed(runtime.security.selected+(event.key==='ArrowLeft'?-1:1));
    else return;
    event.preventDefault();return;
  }
  if (handoff || state !== 'walk' || event.ctrlKey || event.metaKey || event.altKey) return;
  if(event.code==='KeyF' && !event.repeat){event.preventDefault();handButton.hidden?throwPopcorn():useHand();return;}
  if (!event.repeat && together && (event.code==='KeyT'||event.code==='KeyG'||/^[1-6]$/.test(event.key))) {
    event.preventDefault();
    if (event.code==='KeyT') together.show();
    else if (event.code==='KeyG') together.show('emotes');
    else together.emote(+event.key-1);
    return;
  }
  if (event.code === 'KeyE' && !event.repeat && !interact.hidden) interactHere();
  if (!movement.has(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', resetInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput(); });
function resetStick() {
  const pointer = stick.pointer;
  stick.pointer = null;
  stick.side = stick.forward = 0;
  stickCap.style.transform = '';
  if (pointer !== null && touch.hasPointerCapture(pointer)) touch.releasePointerCapture(pointer);
}

function aimStick(event) {
  const bounds = touch.getBoundingClientRect();
  const travel = (bounds.width - stickCap.offsetWidth) / 2;
  const x = (event.clientX - bounds.left - bounds.width / 2) / travel;
  const y = (event.clientY - bounds.top - bounds.height / 2) / travel;
  const length = Math.hypot(x, y);
  const radius = Math.min(length, 1);
  const nx = length ? x / length : 0, ny = length ? y / length : 0;
  const speed = Math.max(0, (radius - .12) / .88);
  stick.side = nx * speed;
  stick.forward = -ny * speed;
  stickCap.style.transform = 'translate(' + nx * radius * travel + 'px,' + ny * radius * travel + 'px)';
}
touch.addEventListener('pointerdown', event => {
  if (stick.pointer !== null || event.button !== 0) return;
  touch.setPointerCapture(event.pointerId);
  stick.pointer = event.pointerId;
  aimStick(event);
});
touch.addEventListener('pointermove', event => {
  if (event.pointerId === stick.pointer) aimStick(event);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  touch.addEventListener(type, event => {
    if (event.pointerId === stick.pointer) resetStick();
  });
}

const loadMeter = $('.load-meter');
const loadStage = $('.load-stage');
const loadPct = $('.load-pct');
const loadFill = $('.load-fill');
function setProgress(fraction, label) {
  if (!loadMeter) return;
  const pct = Math.max(0, Math.min(100, Math.round(fraction * 100)));
  loadMeter.setAttribute('aria-valuenow', String(pct));
  if (label && loadStage) loadStage.textContent = label;
  if (loadPct) loadPct.textContent = pct + '%';
  if (loadFill) loadFill.style.width = pct + '%';
}

async function init() {
  setProgress(.06, 'Loading 3D engine…');
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.183.2/build/three.module.min.js');
  setProgress(.12, 'Initializing renderer…');
  const renderer = new T.WebGLRenderer({ antialias:false, powerPreference:'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const { scene, obstacles, cabinets, changeScene, quietRoom, atm, city, theatre, casino, crowd, rainway, rain, passage, security, pigeons,club,saloon,deep,arcade } = await buildStreet(T,coarse.matches,setProgress);
  const camera = new T.PerspectiveCamera(67, 1, .045, 100);
  const canvas = renderer.domElement;
  let afterglow;
  function refreshAfterglow(){
    const current=getComputedStyle(canvas).filter;
    afterglow?.cancel();
    afterglow=canvas.animate([
      {filter:current==='none'?'saturate(1)':current},
      {filter:'saturate(1.10)',offset:.025},
      {filter:'saturate(1.10)',offset:.65},
      {filter:'saturate(1)'}
    ],180000);
  }
  world.append(canvas);
  canvas.setAttribute('aria-hidden', 'true');
  const rotation = new T.Euler(0, 0, 0, 'YXZ');
  const popcorn=buildPopcorn(T,scene,pigeons,theatre,obstacles);
  runtime = { canvas, camera, cabinets, changeScene, quietRoom, atm, crowd, theatre, passage, security, pigeons,popcorn,club,saloon,deep, shot:makeCoinShot(T,camera) };
  const lens = createLens(T,renderer,scene,camera);
  together=createTogether(T,scene,crowd,cabinets,theatre,player,{
    saloonSeats:saloon.seats,
    saloon:msg=>saloon.receive(msg),
    canOpen:()=>!handoff && !tables.active && ['intro','walk','machine'].includes(state),
    arrive, resetInput, requestLook, finish:returnToCabinet
  });
  saloon.setNet(together.saloonNet);
  let time=0,quality=1,frameCount=0,sampleStart=0;
  let arcadeQuality=1,streetQuality=1,profilingArcade=false;
  function render() {
    security.record(renderer,time,reduceMotion.matches);
    if (state!=='watch' && !arcade.render(renderer,camera,rainway,lens,time,reduceMotion.matches)) {
      const view=deep.inside || underground(camera.position.x,camera.position.z) || saloon.inside(camera.position)?camera:rainway.update(renderer,camera,time,reduceMotion.matches,true);
      lens(view);
    }
    security.present(renderer);
    if(state==='walk' && !handoff && !tables.active && !together.open && !deep.inside){
      if(club.active(player))club.render(renderer,wallet,reduceMotion.matches);
      else if(saloon.inside(player) || saloon.hand(wallet))saloon.render(renderer,wallet,reduceMotion.matches);
      else if(!underground(player.x,player.z))popcorn.render(renderer,reduceMotion.matches);
    }
  }

  function resize() {
    camera.aspect = innerWidth / Math.max(innerHeight, 1);
    // A wider establishing view takes in all three venues before walking.
    const spread = state === 'intro' ? 1.76 : .49;
    camera.fov = Math.max(67, Math.min(103, T.MathUtils.radToDeg(2 * Math.atan(spread / camera.aspect))));
    camera.updateProjectionMatrix();
    const budget = coarse.matches ? 880000 : 2050000;
    renderer.setPixelRatio(quality*Math.min(devicePixelRatio,Math.sqrt(budget / (innerWidth*innerHeight)),1.6));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  window.addEventListener('resize', resize);
  resize();
  tables.bind(T,casino,camera,canvas);

  function turn(dx, dy) {
    player.yaw -= dx * .0034;
    player.pitch = clamp(player.pitch - dy * .0030, -1.24, 1.24);
  }
  let dragged=false;
  canvas.addEventListener('click', event => {
    if (document.pointerLockElement===canvas && !interact.disabled) interactHere();
    else if (!dragged && event.pointerType!=='touch') throwPopcorn();
  });
  canvas.addEventListener('pointerdown', event => {
    dragged=false;
    if (handoff || state !== 'walk' || drag || event.button !== 0 || document.pointerLockElement === canvas) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (drag?.pointer === event.pointerId) drag = undefined;
  });
  document.addEventListener('pointermove', event => {
    if (state !== 'walk' || together?.open) return;
    if (document.pointerLockElement === canvas && event.pointerType === 'mouse') turn(event.movementX, event.movementY);
    else if (drag?.pointer === event.pointerId) {
      if(Math.abs(event.clientX-drag.x)+Math.abs(event.clientY-drag.y)>1)dragged=true;
      turn(event.clientX - drag.x, event.clientY - drag.y);
      drag.x = event.clientX; drag.y = event.clientY;
    }
  });

  function canStand(x, z) {
    const r = .25;
    const tunnel=deep.bounds(x,z,player);
    if (tunnel!==null) return tunnel;
    const bar=saloon.bounds(x,z);
    if (bar!==null) return bar && (z>15.65 || !obstacles.some(([x1,x2,z1,z2])=>
      x+r>x1 && x-r<x2 && z+r>z1 && z-r<z2));
    const downstairs=club.bounds(x,z,deep.locks.lowTide.open);
    if(downstairs!==null)return downstairs;
    return inBounds(x,z) && casinoBounds(x,z) && quietRoom.canStand(x,z,player.z)
      && (insideRetreat(x,z) ? z>threshold.z-14.7 : passage.canStand(x,z))
      && theatre.canStand(x,z,player.z) && !crowd.floor.blocked(x,z,player)
      && !crowd.cars.some(({car}) => car.visible && Math.abs(deltaX(x,car.position.x))<2.37 && Math.abs(z-car.position.z)<1.10)
      && !obstacles.some(([x1, x2, z1, z2]) => x + r > x1 && x - r < x2 && z + r > z1 && z - r < z2);
  }

  function move(dt) {
    const forward = stick.forward + Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const side = stick.side + Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    player.yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.8;
    trackLook(player,dt,!!(forward || side));
    if (!forward && !side) return;
    if(deep.seated){deep.stand(player);return;}
    if(club.seated){club.stand(player);return;}
    if(saloon.seated){saloon.stand(player);return;}
    const rate = dt * 3.35 / Math.max(1, Math.hypot(forward, side));
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const x = player.x + rate * (-sin * forward + cos * side);
    const z = player.z + rate * (-cos * forward - sin * side);
    if (canStand(x, player.z)) player.x = x;
    if (canStand(player.x, z)) player.z = z;
    if (!deep.inside) wrapTunnel(player);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    walking(false);
    if (document.pointerLockElement) document.exitPointerLock();
    renderer.setAnimationLoop(null);
    together?.disable();
    if(seatedPod){state='intro';seatedPod=null;quietRoom.exit();podLibrary.close();}
    flatRetreat.hidden=false;ambience.setQuiet(false);ambience.setClub(0);ambience.setSaloon(0);tvControls.hidden=true;
    if (handoff) settleChange();
    walking(false);
    watchPanel.hidden=true;$('.topbar').hidden=false;
    runtime = undefined; $('.jump').hidden=$('.jump-casino').hidden=true;
    // The wager and shoe are already saved for a reload.
    tables.stop();
    if (play) {
      play.flat = true; flatInsert.hidden = false;
      $('.instructions').textContent = 'The 3D scene is unavailable, but you can still play the games.';
      start.textContent = 'Open game library'; start.disabled = false;
      return;
    }
    if (state === 'menu') previous = 'intro';
    else state = 'intro';
    intro.hidden = false;
    $('.instructions').textContent = 'The 3D scene is unavailable, but you can still play the games.';
    start.textContent = 'Open game library';
  }, { once: true });

  const playerEye = new T.Vector3();
  let last;
  let idle = 0, wideView = state === 'intro', wasSeated=false;
  function frame(now) {
    const dt = Math.min((now - (last ?? now)) / 1000, .09);
    last = now;
    if (document.hidden || state === 'machine' || state === 'menu' || state === 'cinema' || state==='pod-view' || state==='pod-flat') {
      sampleStart=0;frameCount=0;return;
    }
    if (tables.active) {
      wasSeated=true;time+=dt;
      tables.frame(now,dt);
      casino.update(time,dt,camera.position,reduceMotion.matches,tables.seat,now/1000,camera.aspect<1.15);
      together.update(dt,reduceMotion.matches);
      // A restored hand can be the very first frame. Bind the street
      // reflection matrix before rendering it from the table camera.
      lens(rainway.update(renderer,camera,time,reduceMotion.matches));return;
    }
    if (wasSeated){resize();wasSeated=false;sampleStart=frameCount=0;}
    if (wideView !== (state === 'intro')) { wideView = state === 'intro'; resize(); }
    time+=dt;
    const inDesktopArcade=!coarse.matches && state==='walk' && Math.abs(player.x)<5.05 && player.z<1.65 && player.z>-9;
    if(inDesktopArcade!==profilingArcade) {
      if(profilingArcade)arcadeQuality=quality;else streetQuality=quality;
      profilingArcade=inDesktopArcade;
      const restored=inDesktopArcade?arcadeQuality:streetQuality;
      if(restored!==quality){quality=restored;resize();}
      frameCount=0;sampleStart=0;
    }
    if(!sampleStart)sampleStart=now;
    if(++frameCount>=(inDesktopArcade?30:60)) {
      const ms=(now-sampleStart)/(frameCount-1);
      // Desktop cabinet aisles can fill most of a high-DPI display with
      // lit materials. Keep native detail on fast GPUs and adapt the 3D
      // buffer sooner on slow ones, independently of the street and HUD.
      let next=quality;
      if(inDesktopArcade){
        if(ms>23) next=Math.max(.48,Math.floor(quality*Math.sqrt(19/ms)*20)/20);
        else if(ms<18)next=Math.min(1,quality+.05);
      }else if(ms>34)next=Math.max(.67,quality-.12);
      else if(ms<19)next=Math.min(1,quality+.08);
      if(next!==quality){quality=next;resize();}
      sampleStart=0;frameCount=0;
    }
    city.update(time,dt,reduceMotion.matches);
    security.update(time,dt,player,reduceMotion.matches);
    const feeding=popcorn.update(dt);
    if(pigeons.update(time,dt,player,reduceMotion.matches) || feeding)ambience.flutter();
    theatre.update(time,dt,player,reduceMotion.matches);
    casino.update(time,dt,player,reduceMotion.matches);
    if(state!=='zoom' && !handoff)crowd.update(time,dt,player,reduceMotion.matches,security.live,camera);
    rain(time,deep.inside ? {x:999,z:999} : player,reduceMotion.matches);
    quietRoom.update(dt,player,reduceMotion.matches);
    atm.update(dt,reduceMotion.matches);
    if (state==='pod-entry') {
      seatingTime=reduceMotion.matches?1.21:seatingTime+dt;
      quietRoom.seatCamera(camera,seatingTime);
      render();
      if(seatingTime>=1.20){state='pod-view';podLibrary.open(seatedPod.label);}
      return;
    }
    if (state === 'walk' && !handoff?.atCounter) {
      if (!together.open) move(dt);
      deep.update(dt,player,reduceMotion.matches,underground(player.x,player.z),saloon.inside(player) && player.z>35);
      deep.checkPads(player,ambience,notify);
      saloon.checkPad(player,wallet,updateWallet,notify);
      club.checkPads(player,passage,ambience,security,notify);
      guide(); const retreat=insideRetreat(player.x,player.z);
      const cinemaRoom=theatre.inside(player.x,player.z);
      money.hidden=retreat || cinemaRoom || security.inside(player) || deep.inside;
      ambience.setQuiet(retreat || underground(player.x,player.z) || deep.inside);
      ambience.setClub(deep.inside ? deep.clubBleed(player) : club.music(player));
      ambience.setSaloon(deep.inside ? deep.saloonBleed(player) : saloon.inside(player) ? (player.z>30 ? .25 : 1) : 0);
      ambience.position(player.x, player.z, player.yaw, cinemaRoom, crowd.cars);
    } else {
      deep.update(dt,player,reduceMotion.matches,underground(player.x,player.z),saloon.inside(player) && player.z>35);
    }
    saloon.update(dt,player,wallet,reduceMotion.matches,ambience.performanceTime(),deep.locks.cellar.open);
    club.update(dt,player,wallet,reduceMotion.matches,sound.getAttribute('aria-pressed')==='true',deep.locks.lowTide.open);
    together.update(dt,reduceMotion.matches);
    changeScene.watch(playerEye.set(player.x,eyeHeight,player.z),dt);
    if (handoff?.atCounter) { render(); return; }
    changeScene.idle(dt,reduceMotion.matches,playerEye);
    if (state === 'intro' && !reduceMotion.matches) idle += dt;
    if(state==='console')club.cameraTV(camera);
    else if (state !== 'zoom') {
      const floorY=deep.inside ? deep.floor(player.x,player.z) : theatre.floor(player.x,player.z)+clubFloor(player.x,player.z)+saloonFloor(player.x,player.z);
      camera.position.set(player.x,(deep.seated ? 1.02 : club.seated || saloon.seated ? 1.23 : eyeHeight)+floorY,player.z);
      camera.rotation.copy(rotation.set(player.pitch, player.yaw + (state === 'intro' ? Math.sin(idle * .45) * .032 : 0), 0));
    }
    if(club.particles(dt,camera,reduceMotion.matches))refreshAfterglow();
    render();
  }
  // Warm up hidden room shaders and static textures once during startup so
  // stepping on a pressure pad never stalls WebGL. Skip render-target textures.
  setProgress(.92, 'Warming up shaders…');
  await new Promise(r => requestAnimationFrame(r));
  const wasHidden = [];
  const warmTex = tex => {
    if (tex?.isTexture && !tex.isRenderTargetTexture && !tex.isVideoTexture && tex.image) {
      renderer.initTexture(tex);
    }
  };
  try {
    for (const child of scene.children) {
      if (!child.visible) { child.visible = true; wasHidden.push(child); }
    }
    scene.traverse(obj => {
      if (!obj.isMesh && !obj.isPoints && !obj.isLine) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        for (const k of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) warmTex(m[k]);
        if (m.uniforms) for (const u of Object.values(m.uniforms)) warmTex(u?.value);
      }
    });
    renderer.compile(scene, camera);
  } catch (e) {
    console.warn('Warmup skipped:', e);
  } finally {
    for (const obj of wasHidden) obj.visible = false;
  }
  renderer.setAnimationLoop(frame);
  frame(performance.now());
  setProgress(1, 'District ready');
  if (loadMeter) loadMeter.hidden = true;
  start.disabled = false;
  start.textContent = 'Enter district';
  $('.jump').disabled=$('.jump-casino').disabled=false;
  if (state !== 'cinema' && !tables.active) returnToCabinet();
}

start.addEventListener('click', () => { if (!runtime) openMenu(); });
if (location.hash === '#cinema' && !wallet.hand && !wallet.flight) enterCinema();
init().catch(error => {
  console.warn('Street 2 fallback:',error);
  if (loadMeter) loadMeter.hidden = true;
  $('.jump').hidden=$('.jump-casino').hidden=true;
  flatRetreat.hidden = false;
  $('.instructions').textContent = 'The 3D scene is unavailable, but you can still play the games.';
  start.disabled = false;
  if (state !== 'cinema' && !tables.active) returnToCabinet();
  start.textContent = 'Open game library';
});
