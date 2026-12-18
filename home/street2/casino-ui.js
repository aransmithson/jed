import { act, deal, total, rankThree, exchangeChips, chipsPerNote, busStops, busOffer } from './casino-rules.js?v=signal';
import { stations } from './casino-floor.js?v=signal';
import { tableControls } from './table-controls.js?v=physical';
import { viewTable,smooth } from './table-space.js';
import { count,netLabel,suits,names } from './table-art.js?v=physical';
import { launch,flightValue,settleFlight } from './afterburn.js';

const busQuestions=['Red or black?','Higher or lower?  /  Ace high','Inside or outside the first two ranks?','Which suit comes next?'];
const captions={blackjack:'Blackjack pays 3:2   /   Dealer stands on 17',poker:'Dealer needs queen high   /   Play matches the ante',bus:'Four stops   /   Ties lose   /   Cash out after any win'};
function describeCards(hand) {
  if(!hand)return '';
  const read=([r,s])=>(({A:'Ace',K:'King',Q:'Queen',J:'Jack',T:'10'})[r]||r)+' of '+names[s];
  const describe=cards=>cards.map(read).join(', ')+(hand.game==='blackjack'?' · '+total(cards):'');
  const dealer=hand.result?hand.dealer:hand.game==='blackjack'?hand.dealer.slice(0,1):[];
  return (hand.player.length?'Your cards: '+describe(hand.player)+'. ':'')+(dealer.length?'Dealer: '+describe(dealer)+'. ':'');
}

// Gameplay runs in the district scene. This controller owns round state,
// not a second renderer, game window, or a second animation clock.
export function casinoTables(hud,wallet,save,sound,onLeave) {
  const status=hud.querySelector('.table-result'),spoken=hud.querySelector('.table-reader');
  const money=hud.querySelector('.table-wallet'),view=hud.querySelector('.table-view');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let T,camera,casino,controls,seat,station,hand,stake,confirming,feedback,flightEnd;
  let dirty=false,compact,overhead=0,top=false,from,settling=false,lastPayout=-1;
  const active=()=>!!seat;
  const refresh=()=>{dirty=true;};
  const clock=()=>performance.now()/1000;
  const context={wallet,save,sound,refresh,reduced};
  function bind(three,world,cam,canvas){
    T=three;casino=world;camera=cam;
    controls=tableControls(T,hud,canvas,cam,world.gameKit,refresh);
    restore();
  }
  function say(label,net=0) {
    status.textContent=label;
    status.dataset.tone=net>0?'win':net<0?'loss':'';
    spoken.textContent=describeCards(hand)+label;
  }
  function saveHand() {
    if(hand.result)delete wallet.hand;
    else wallet.hand=hand;
    save();refresh();
  }
  function exchange(action) {
    if(!exchangeChips(wallet,action))return;
    feedback=action==='buy'?'10 chips received':'1 note received';
    seat.table.exchange?.(action,clock());
    sound('chips');save();refresh();
  }
  const buy=()=>exchange('buy');
  function choose(action) {
    if(!act(wallet,hand,action))return;
    seat.table.setHand(hand,clock(),reduced.matches);
    saveHand();
  }
  function finishFlight(cash,now=Date.now()) {
    const end=settleFlight(wallet,now,cash);
    if(!end)return;
    flightEnd={...end,at:clock()};sound(end.crashed?'crash':'chips');save();refresh();
  }
  function stop(){
    if(!seat)return;
    seat.table.exit();controls.clear();
    hud.hidden=true;
    seat=station=hand=flightEnd=null;
  }
  function leave(){
    if(!active())return;
    if(wallet.flight)finishFlight(true);
    if(hand && !hand.result){confirming=!confirming;refresh();return;}
    stop();onLeave();
  }
  function toggleView(){
    top=!top;view.textContent=top?'Dealer view':'Top view';
    view.setAttribute('aria-pressed',String(top));
  }
  view.addEventListener('click',toggleView);
  hud.querySelector('.leave-table').addEventListener('click',leave);
  document.addEventListener('keydown',e=>{
    if(!active() || e.isComposing || e.ctrlKey || e.altKey || e.metaKey)return;
    if(e.code==='Escape' && !e.repeat){e.preventDefault();leave();}
    else if(e.code==='KeyV' && !e.repeat && !view.hidden)toggleView();
    else if(e.code==='Space' && wallet.flight){
      e.preventDefault();if(!e.repeat)finishFlight(true);
    }
  });
  function open(next,resume=false) {
    if(!casino || active())return;
    station=next;seat=casino.seats.get(next.id);hand=wallet.hand??null;
    stake=hand?.stake??wallet.flight?.stake??(next.id==='blackjack'?2:1);
    confirming=false;feedback='';flightEnd=null;settling=false;lastPayout=-1;
    seat.entered=clock();seat.table.enter(context);
    if(hand)seat.table.setHand(hand,clock(),true,true);
    from=resume||reduced.matches ? null:{position:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov};
    top=false;overhead=0;
    hud.dataset.game=next.id;hud.setAttribute('aria-label',next.title);
    hud.querySelector('.table-name').textContent=next.title;
    view.hidden=next.id==='rocket';view.textContent='Top view';view.setAttribute('aria-pressed','false');
    hud.hidden=false;hud.focus({preventScroll:true});
    compact=camera.aspect<1.15;refresh();
  }
  function restore() {
    const previous=active();
    if(previous)stop();
    const id=wallet.flight?'rocket':wallet.hand?.game;
    if(id)open(stations.find(s=>s.id===id),true);
    else if(previous)onLeave();
  }
  function startRound(){
    if(hand && !hand.result || wallet.flight || settling)return;
    if(station.id==='rocket'){
      if(launch(wallet,stake)){flightEnd=null;save();sound('launch');refresh();}
      return;
    }
    const next=deal(wallet,station.id,stake);
    if(!next)return;
    hand=next;seat.table.setHand(hand,clock(),reduced.matches);
    saveHand();
  }
  function buildPanel(){
    dirty=false;
    const id=station.id,poker=id==='poker',bus=id==='bus',rocket=id==='rocket';
    controls.begin(seat.root,compact);
    const {rack,actionRow}=controls;
    // The session is settled immediately, but show only the uncommitted
    // balance while cards are face down or the ball is still moving.
    const concealed=settling && hand?.result ? hand.paid+hand.result.net : seat.table.pendingReturn??0;
    money.textContent=wallet.notes+(wallet.notes===1?' note':' notes')+'   /   '+count(wallet.chips-concealed);
    if(confirming) {
      const action=poker?'fold':bus?'cash':'stand';
      const exit=poker?'Fold & leave':bus?hand.player.length?'Cash out & leave':'Cancel & leave':'Stand & leave';
      say(poker?'Folding gives up the ante.':bus?'Return '+count(busOffer(hand))+' to your wallet?':'Let the dealer finish this hand?');
      actionRow([[exit,()=>{choose(action);leave();}],['Keep playing',()=>{confirming=false;},'accent']]);
    } else if(id==='cashier'){
      say(feedback || (wallet.notes?'Trade notes and chips at the counter':'Get more notes at the ATM beside the cinema'));
      actionRow([['Cash in 10 chips',()=>exchange('cash'),null,wallet.chips<chipsPerNote],['Buy 10 chips',buy,'accent',!wallet.notes]]);
    } else if(id==='roulette'){
      seat.table.controls({...controls,compact,say,buy});
    } else if(rocket && wallet.flight){
      say('Stake '+stake+'  ·  Cash out before the engine cuts'+(compact?'':'  ·  Space'));
      actionRow([['Cash out · '+lastPayout,()=>finishFlight(true),'accent']]);
    } else if(settling){
      status.textContent=hand.result?'Dealer revealing cards…':'Dealing…';spoken.textContent=status.textContent;
    } else if(hand && !hand.result) {
      if(bus){
        const step=hand.player.length;
        const row=busStops[step].choices.map(v=>[names[v] || v[0].toUpperCase()+v.slice(1),()=>choose(v),
          v==='red'||v==='D'||v==='H'?'red':'dark',false,suits[v]]);
        if(step)row.push(['Cash out · '+busOffer(hand),()=>choose('cash'),'accent']);
        say(busQuestions[step]+' · For '+count(stake*busStops[step].multiplier));
        actionRow(row);
      }else{
        say((poker?'Ante ':'Bet ')+stake+'  ·  '+(poker?'Match the ante to play':'Take another card or stand'));
        actionRow(poker?[['Fold',()=>choose('fold')],['Play · '+stake,()=>choose('play'),'accent']]:
          [['Stand',()=>choose('stand')],['Hit',()=>choose('hit'),'accent']]);
      }
    } else {
      const values=id==='blackjack'?[2,4,6,10]:[1,2,5,10];
      const max=poker?Math.floor(wallet.chips/2):wallet.chips;
      if(stake>max)stake=values[0];
      if(flightEnd)say((flightEnd.crashed?'Engine cut':'Cashed out')+' · '+netLabel(flightEnd.net),flightEnd.net);
      else if(hand?.result)say(hand.result.summary+' · '+netLabel(hand.result.net),hand.result.net);
      else if(stake>max)say(wallet.notes?'Exchange a note for chips':'Collect notes at the ATM beside the cinema');
      else say(rocket?'Pick a stake. Launch and cash out before the random engine cut.':captions[id]);
      if(max<values[0] && wallet.notes)actionRow([['1 note → 10 chips',buy,'accent']]);
      else {
        rack(stake,n=>{stake=n;},values,max);
        actionRow([[rocket?'Launch':bus?'Start ride':'Deal',startRound,'accent',stake>max]],true);
      }
    }
    controls.end();
  }
  function frame(now,dt) {
    const portrait=camera.aspect<1.15;
    if(compact!==portrait){compact=portrait;refresh();}
    const current=now/1000;
    if(wallet.flight){
      const date=Date.now();
      if(date>=wallet.flight.deadline)finishFlight(false,date);
      else {
        const flight=flightValue(wallet.flight,date);
        seat.table.setFlight(flight,null);
        if(flight.payout!==lastPayout){lastPayout=flight.payout;refresh();}
      }
    }
    if(flightEnd)seat.table.setFlight(flightEnd,flightEnd);
    const dealing=!!hand && current<seat.table.busyUntil;
    if(dealing!==settling){
      settling=dealing;refresh();
      if(!dealing && hand.result?.net>0)sound('chips');
    }
    if(dirty)buildPanel();
    const orbit=controls.update(dt,reduced.matches);
    overhead+=(Number(top)-overhead)*(reduced.matches?1:-Math.expm1(-dt*9));
    if(Math.abs(overhead-Number(top))<.0001)overhead=Number(top);
    viewTable(T,camera,seat.root,station.id,overhead,orbit);
    if(from) {
      const t=smooth((current-seat.entered)/.49);
      camera.position.lerp(from.position,1-t);camera.quaternion.slerp(from.q,1-t);
      camera.fov+=(from.fov-camera.fov)*(1-t);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      if(t===1)from=null;
    }
    controls.project();
  }
  return {open,restore,bind,stop,frame,get active(){return active();},get seat(){return seat;}};
}
