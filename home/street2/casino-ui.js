import { act, deal, total, rankThree, exchangeChips, chipsPerNote, busStops, busOffer } from './casino-rules.js?v=signal';
import { stations } from './casino-floor.js?v=signal';
import { tableControls } from './table-controls.js?v=signal';
import { rouletteTable } from './roulette-table.js?v=signal';
import { text,chip,card,banknote,key,panel,table,count,netLabel,white,cyan,pink,limit,suits,names } from './table-art.js';
import { launch,flightValue,settleFlight } from './afterburn.js';
import { paintFlight } from './flight-art.js';

const busQuestions=['Red or black?','Higher or lower?  /  Ace high','Inside or outside the first two ranks?','Which suit comes next?'];
const captions={blackjack:'Blackjack pays 3:2   /   Dealer stands on 17',poker:'Dealer needs queen high   /   Play matches the ante',bus:'Four stops   /   Ties lose   /   Cash out after any win'};
function describeCards(hand) {
  if(!hand)return '';
  const read=([r,s])=>(({A:'Ace',K:'King',Q:'Queen',J:'Jack',T:'10'})[r]||r)+' of '+names[s];
  const describe=cards=>cards.map(read).join(', ')+(hand.game==='blackjack'?' · '+total(cards):'');
  const dealer=hand.result?hand.dealer:hand.game==='blackjack'?hand.dealer.slice(0,1):[];
  return (hand.player.length?'Your cards: '+describe(hand.player)+'. ':'')+(dealer.length?'Dealer: '+describe(dealer)+'. ':'');
}

export function casinoTables(dialog,wallet,save,sound,onLeave) {
  const canvas=dialog.querySelector('canvas'),c=canvas.getContext('2d');
  const status=dialog.querySelector('[role=status]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const controls=tableControls(dialog,refresh);
  let station,hand,roulette,stake,confirming,feedback,flightEnd,dealAt,frame,dirty;
  let w,h,dpr;
  const active=()=>dialog.open;
  function refresh() {
    dirty=true;
    if(active() && !frame)frame=requestAnimationFrame(draw);
  }
  function saveHand() {
    if(hand.result)delete wallet.hand;
    else wallet.hand=hand;
    save();refresh();
  }
  function exchange(action) {
    if(!exchangeChips(wallet,action))return;
    feedback=action==='buy'?'10 chips received':'1 note received';
    sound('chips');save();refresh();
  }
  const buy=()=>exchange('buy');
  function choose(action) {
    if(!act(wallet,hand,action))return;
    dealAt=performance.now();sound(action==='cash'?'chips':'card');saveHand();
  }
  function finishFlight(cash) {
    const end=settleFlight(wallet,Date.now(),cash);
    if(!end)return;
    flightEnd=end;sound(end.crashed?'crash':'chips');save();refresh();
  }
  function stop() {
    cancelAnimationFrame(frame);frame=null;
    controls.clear();dialog.close();
    station=hand=roulette=flightEnd=null;
    canvas.width=canvas.height=1;
  }
  function leave() {
    if(wallet.flight)finishFlight(true);
    if(hand && !hand.result){confirming=!confirming;refresh();return;}
    stop();onLeave();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
  document.addEventListener('keydown',e=>{
    if(active() && station?.id==='rocket' && e.code==='Space' && !e.repeat && wallet.flight){
      e.preventDefault();finishFlight(true);
    }
  });
  function resize() {
    if(!active())return;
    w=dialog.clientWidth;h=dialog.clientHeight;
    dpr=Math.min(2,devicePixelRatio,Math.sqrt(3000000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    refresh();
  }
  window.addEventListener('resize',resize);
  document.fonts.ready.then(refresh);
  function open(next) {
    station=next;hand=wallet.hand ?? null;
    stake=hand?.stake ?? wallet.flight?.stake ?? (next.id==='blackjack'?2:1);
    confirming=false;feedback='';dealAt=-Infinity;flightEnd=null;
    roulette=next.id==='roulette'?rouletteTable(wallet,save,sound,refresh,reduced):null;
    dialog.dataset.game=next.id;dialog.setAttribute('aria-label',next.title);
    dialog.showModal();resize();draw(performance.now());
  }
  function restore() {
    const previous=active();
    if(previous)stop();
    const id=wallet.flight?'rocket':wallet.hand?.game;
    if(id)open(stations.find(s=>s.id===id));
    else if(previous)onLeave();
  }

  function startRound() {
    if(hand && !hand.result)return;
    if(station.id==='rocket') {
      if(launch(wallet,stake)){flightEnd=null;save();sound('launch');refresh();}
      return;
    }
    const next=deal(wallet,station.id,stake);
    if(!next)return;
    hand=next;dealAt=performance.now();sound('deal');saveHand();
  }

  function drawCards({top,bottom,compact,actionRow,say},now) {
    const height=bottom-top,mid=(top+bottom)/2,id=station.id;
    const bus=id==='bus',poker=id==='poker';
    const progress=reduced.matches?1:limit((now-dealAt)/360,0,1);
    function spread(cards,y,hide,placeholder=false) {
      const size=Math.min(w*.18,height*.273,134),gap=Math.min(size*1.1,(w*.86-size)/Math.max(1,cards.length-1));
      for(let i=0;i<cards.length;i++){
        const offset=i-(cards.length-1)/2;
        const code=hide && (poker || i>0)?null:cards[i];
        const t=placeholder?1:1-(1-progress)**3;
        const x=w/2+offset*gap;
        card(c,x+(w*.53-x)*(1-t),y-(y-top)*.52*(1-t)+Math.abs(offset)*2,size,code,offset*.048+(1-t)*.28);
      }
    }
    if(bus) {
      const cards=hand?.player??[],step=cards.length;
      const span=Math.min(w*.91,height*2.12,798),cw=Math.min(span*.197,height*.404);
      const lineY=mid+cw*.825;
      c.fillStyle='#66babc';c.fillRect(w/2-span*.375,lineY,span*.75,2);
      busStops.forEach((s,i)=>{
        const x=w/2+(i-1.5)*span/4,up=hand && !hand.result && i===step;
        text(c,s.label.toUpperCase(),x,mid-cw*.91,limit(cw*.21,14,23),up?cyan:white,span*.22);
        c.save();
        if(up){c.shadowColor=cyan;c.shadowBlur=18;c.fillStyle=cyan;c.fillRect(x-cw*.54,mid-cw*.72,cw*1.08,cw*1.46);}
        if(!cards[i] && !up)c.globalAlpha=.55;
        card(c,x,mid-(i===step-1?(1-progress)*cw*.4:0),cw,cards[i]);c.restore();
        panel(c,x-26,lineY-14,52,29,7,up?cyan:'#08192b',cyan);
        text(c,s.multiplier+'×',x,lineY,18,up?'#041227':white);
      });
      if(hand && !hand.result){
        const row=busStops[step].choices.map(v=>[names[v] || v[0].toUpperCase()+v.slice(1),()=>choose(v),
          v==='red'||v==='D'||v==='H'?'red':'dark',false,suits[v]]);
        if(step)row.push(['Cash out · '+busOffer(hand),()=>choose('cash'),'accent']);
        say(busQuestions[step]+'    /    '+count(stake*busStops[step].multiplier));
        actionRow(row);return progress<1;
      }
    }else if(!hand){
      const size=Math.min(w*.23,height*.36,154);
      for(const i of [-1,1,0])card(c,w/2+i*size*.72,mid-size*.12+Math.abs(i)*size*.105,size,null,i*.23);
      text(c,id==='poker'?'ANTE BONUS   /   STRAIGHT 1×    TRIPS 4×    STRAIGHT FLUSH 5×':'BLACKJACK  PAYS  3 : 2',w/2,bottom-height*.087,limit(w*.031,16,28),cyan,w*.89);
    }else{
      for(const [i,who] of ['dealer','player'].entries()){
        const cards=hand[who],hide=i===0&&!hand.result;
        const value=hide?'':poker?rankThree(cards).name:total(cards);
        const y=top+height*(i ? .768 : .251);
        const title=(i?'YOU':'DEALER')+(value!==''?'  /  '+value:'');
        if(compact){
          text(c,title,w/2,y-height*.218,limit(height*.041,14,20),i?cyan:white,w*.92);
        }else text(c,title,w*.056,y,limit(w*.022,17,30),i?cyan:white,w*.207,'left');
        spread(cards,y+(compact?height*.028:0),hide);
      }
      if(!hand.result) {
        say((poker?'Ante ':'Bet ')+stake+'    /    '+(poker?'Match the ante to play':'Take another card or stand'));
        actionRow(poker?[['Fold',()=>choose('fold')],['Play · '+stake,()=>choose('play'),'accent']]:
          [['Stand',()=>choose('stand')],['Hit',()=>choose('hit'),'accent']]);
        return progress<1;
      }
    }
    say(hand?hand.result.summary+'   /   '+netLabel(hand.result.net):captions[id],hand?.result.net);
    return progress<1;
  }

  function draw(time) {
    if(!active())return;
    cancelAnimationFrame(frame);frame=null;
    const layout=dirty;dirty=false;
    controls.begin();
    const game=station.id, compact=w/h<.95, rocket=game==='rocket', cash=game==='cashier';
    const small=h<470, width=Math.min(w*.94,1150);
    const rail=h-(compact?128:limit(h*.137,68,125));
    const top=limit(h*.265,small?78:122,h*.3);
    const bottom=rail-(small?32:50);
    const hit=controls.add;
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    let animate=false;
    function say(label,net=0) {
      const y=(bottom+rail)/2;
      text(c,label,w/2,y,limit(h*.026,15,24),net>0?'#85ffc4':net<0?'#ff90b1':white,w*.93,'center','body');
      const spoken=describeCards(hand)+label;
      if(status.textContent!==spoken)status.textContent=spoken;
    }
    function rack(value,set,values,available,draggable=false) {
      const gap=compact?Math.min(w*.173,76):Math.min(width*.11,(h-rail)*.93);
      const x=compact?w/2:w/2-width*.28;
      const y=compact?rail+31:(rail+h)/2;
      values.forEach((n,i)=>{
        const bx=x+(i-1.5)*gap,r=Math.min(gap*.396,compact?25:38);
        c.save();if(n>available)c.globalAlpha=.5;
        chip(c,bx,y,r,n,n===value,2);c.restore();
        hit('chip-'+n,'Bet '+count(n),bx-gap*.46,y-r-5,gap*.92,r*2+10,()=>set(n),
          {draggable,denomination:n,selected:n===value,disabled:n>available});
      });
    }
    function actionRow(items,withRack=false) {
      const x=compact||!withRack ? w*.5:w*.5+width*.225;
      const available=compact ? width : withRack?width*.535:width*.94;
      const gap=compact?6:12;
      const twoRows=compact && items.length>3;
      const bw=Math.min((available-gap*(items.length-1))/items.length,264);
      const bh=compact?46:limit((h-rail)*.61,43,66);
      items.forEach(([label,action,mode,disabled,suit],i)=>{
        const last=twoRows&&i===items.length-1;
        const n=twoRows ? items.length-1:items.length;
        const b=last?Math.min(width,290):twoRows?(width-gap*(n-1))/n:bw;
        const bx=last?x-b/2:x+(i-(n-1)/2)*(b+gap)-b/2;
        const y=compact && (withRack || twoRows) ? rail+(last||withRack?68:12) : (rail+h-bh)/2-2;
        const face=suit ? (b<89?suit:suit+' '+label) : label;
        key(c,bx,y,b,bh,face,mode,disabled);
        hit(label.split(' ·')[0],label,bx,y,b,bh,action,{disabled,immediate:!!wallet.flight && mode==='accent'});
      });
    }
    const view={w,h,top:top+12,bottom,c,hit,controls,rack,actionRow,say,buy,compact};
    if(rocket) {
      if(wallet.flight && Date.now()>=wallet.flight.deadline)finishFlight(false);
      const f=wallet.flight?flightValue(wallet.flight,Date.now()):flightEnd??{multiplier:1,elapsed:0,idle:true};
      paintFlight(c,w,rail,f,reduced.matches);
      c.fillStyle='#040916';c.fillRect(0,rail,w,h-rail);c.fillStyle=cyan;c.fillRect(0,rail,w,2);
      const x=compact?w*.40:w*.275,y=compact?rail*.255:rail*.435;
      const sz=limit(Math.min(w*.165,h*.164),46,165);
      c.save();c.shadowColor=f.crashed?pink:cyan;c.shadowBlur=20;
      text(c,f.multiplier.toFixed(2)+'×',x,y,sz,f.crashed?pink:cyan,w*.74);c.restore();
      const label=wallet.flight?'ENGINE LIVE':f.idle?'READY FOR LAUNCH':f.crashed?'ENGINE CUT':'CASHED OUT';
      text(c,label,x,y-sz*.62,limit(sz*.22,16,25),white,w*.64);
      text(c,flightEnd?netLabel(flightEnd.net):wallet.flight?'RETURN   '+count(f.payout):'Cash out before the engine cuts',x,y+sz*.68,limit(sz*.24,16,27),white,compact?w*.92:w*.47,'center','body');
      if(wallet.flight){
        say('Stake '+wallet.flight.stake+(compact?'   /   Tap to cash out':'   /   Tap or press Space to cash out'));
        actionRow([['Cash out · '+f.payout,()=>finishFlight(true),'accent']]);animate=true;
      } else say(f.idle?'Engine cutoff is random  /  Payouts in whole chips':label+'   /   '+netLabel(flightEnd.net),flightEnd?.net);
    } else {
      table(c,w,h,top-4,rail);
      if(confirming){
        text(c,'LEAVE THE TABLE?',w/2,(top+bottom)*.5,limit(w*.066,29,70),white,w*.9);
        const action=game==='poker'?'fold':game==='bus'?'cash':'stand';
        const exit=game==='poker'?'Fold & leave':game==='bus'?hand.player.length?'Cash out & leave':'Cancel & leave':'Stand & leave';
        say(game==='poker'?'Folding gives up the ante.':game==='bus'?'Return '+count(busOffer(hand))+' to your wallet.':'The dealer will finish the hand.');
        actionRow([[exit,()=>{choose(action);leave();}],['Keep playing',()=>{confirming=false;},'accent']]);
      }else if(cash){
        const mid=(top+bottom)*.5, r=Math.min(w*.082,(bottom-top)*.168,75);
        banknote(c,w*.5-r*2.7,mid,r*3.1);
        for(let i=0;i<10;i++)chip(c,w*.5+r*2.7,mid+r*(.71-i*.148),r,1);
        text(c,'⇄',w*.5,mid,r*1.15,cyan,r*1.65,'center','body');
        text(c,'1 NOTE  =  '+chipsPerNote+' CHIPS',w/2,mid+r*1.95,limit(r*.52,17,32),white,w*.84);
        say(feedback || (wallet.notes?'Swap notes and chips at the counter':'Get more notes at the ATM beside the cinema'));
        actionRow([['Cash in 10 chips',()=>exchange('cash'),null,wallet.chips<10],['Buy 10 chips',buy,'accent',!wallet.notes]]);
      } else if(roulette)animate=roulette.draw(view,time);
      else animate=drawCards(view,time);
    }
    if(!cash && !roulette && !wallet.flight && !confirming && (!hand || hand.result)){
      const values=game==='blackjack'?[2,4,6,10]:[1,2,5,10];
      const max=game==='poker'?Math.floor(wallet.chips/2):wallet.chips;
      if(stake>max)stake=values[0];
      if(max<values[0] && wallet.notes)actionRow([['1 note → 10 chips',buy,'accent']]);
      else {
        rack(stake,n=>{stake=n;},values,max);
        actionRow([[rocket?'Launch':game==='bus'?'Start ride':'Deal',startRound,'accent',stake>max]],true);
        if(stake>max && !hand?.result && !flightEnd)say('Not enough chips. Collect notes at the ATM.');
      }
    }
    const margin=compact?12:22, titleY=small?22:35;
    const shade=c.createLinearGradient(0,0,0,top);
    shade.addColorStop(0,'#020717d9');shade.addColorStop(1,'#03071500');
    c.fillStyle=shade;c.fillRect(0,0,w,top);
    text(c,station.title.toUpperCase(),margin,titleY,limit(h*.051,23,49),white,w*.375,'left');
    text(c,wallet.notes+(wallet.notes===1?' note':' notes')+'  /  '+count(wallet.chips),margin,titleY+(small?22:33),small?14:17,cyan,w*.42,'left','body');
    key(c,w-margin-86,small?7:15,86,42,'Leave');
    hit('exit','Leave table',w-margin-86,small?7:15,86,42,leave);
    const drag=controls.drag;
    if(drag)chip(c,drag.x,drag.y,24,drag.source.target.denomination,true);
    if(layout || wallet.flight)controls.sync();
    if((animate || dirty) && !frame)frame=requestAnimationFrame(draw);
  }
  return {open,restore,get active(){return active();},get station(){return station;}};
}
