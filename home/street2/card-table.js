import {text,white,cyan,gold} from './table-art.js?v=physical';
import {batchStaticScenery} from '../street/scenery-batching.js';
import {busSlot,cardPosition,clamp,smooth} from './table-space.js';
import {dealerMotion} from './dealer.js';
import {rankThree,total,busStops} from './casino-rules.js?v=signal';

function cloth(c,station) {
  const {width:w,height:h}=c.canvas;
  const glow=c.createRadialGradient(w*.48,h*.44,15,w*.5,h*.5,w*.55);
  glow.addColorStop(0,'#115459');glow.addColorStop(.64,'#063843');glow.addColorStop(1,'#051729');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  // A fine crossed weave with a pair of elliptical inlaid tracks.
  for(let y=0;y<h;y+=4){
    c.fillStyle=y%8?'#d6ffff08':'#0310231a';c.fillRect(0,y,w,2);
  }
  c.save();c.translate(w/2,h/2);
  for(const [d,col] of [[.488,'#4bb8ad'],[.476,'#579595'],[.415,'#2e7778']]){
    c.beginPath();c.ellipse(0,0,w*d,h*d,0,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=3;c.stroke();
  }
  for(const s of [-1,1]) {
    c.save();c.translate(s*w*.392,0);
    c.rotate(Math.PI/4);c.strokeStyle='#61938f';c.lineWidth=4;
    c.strokeRect(-62,-62,124,124);c.rotate(-Math.PI/4);text(c,'7',0,0,122,'#599c98');c.restore();
  }
  const bus=station.id==='bus';
  text(c,station.title.toUpperCase(),0,bus?-182:-12,bus?63:56,'#50978e',w*.38);
  const desc=station.id==='blackjack'?'B L A C K J A C K   P A Y S   3 : 2':station.id==='poker'?'D E A L E R   Q U A L I F I E S   Q +':'N I G H T   L I N E    /    0 7';
  if(!bus) text(c,desc,0,26,16,'#50978e',w*.35,'body');c.restore();
}

export function buildCardTable(T,root,station,kit) {
  const {id,width,depth}=station;
  const bus=id==='bus';
  const graphic=kit.art('cloth-'+id,1536,896,c=>cloth(c,station));
  kit.flat(root,0,.001,0,width-.203,depth-.203,graphic,true);
  const deck=new T.Group();deck.position.set(.092,.038,-.628);root.add(deck);
  kit.box(deck,0,0,0,.147,.073,.194,'#b7c5d0');
  for(let i=0;i<5;i++)kit.box(deck,0,i*.011-.022,0,.149,.002,.196,'#394559');
  const lid=kit.card(deck,null);lid.scale.setScalar(.144);lid.position.y=.039;
  kit.shadow(root,.092,-.628,.29,.335);
  // Deliberately offset the bank from the dealer's throwing arm.
  const bank=new T.Group();
  kit.box(bank,0,.027,0,.56,.054,.173,'#060d23');
  kit.box(bank,0,.055,.079,.56,.012,.014,kit.light('#5dacae'));
  for(let i=0;i<6;i++) {
    const stack=kit.token(bank,[1,2,5,10,1,2][i],3+i%4);
    stack.position.set((i-2.5)*.088,.06,0);stack.scale.setScalar(.805);
  }
  batchStaticScenery(T,bank);
  root.add(bank);bank.position.set(.609,0,-.394);bank.rotation.y=-.20;
  let active=false,sound,banked;
  const cards=[],labels=[],prints=[];
  function setBet(value) {
    banked?.removeFromParent();
    banked=kit.token(root,value,Math.min(6,value));
    banked.name='Wager · '+value;
  }
  function label(i,word,x,z,w,d,colour) {
    if(!labels[i]) labels[i]=kit.readout(root,.32,.09,448);
    const l=labels[i];l.obj.visible=true;
    l.obj.scale.set(w,d,1);l.obj.position.set(x,.007,z);l.write(word,colour,'#071d2b');
  }
  function clear() {
    for(const {mesh,shade} of cards){root.remove(mesh);root.remove(shade);}
    cards.length=0;
    for(const label of labels)label.obj.visible=false;
    banked?.removeFromParent();banked=null;
  }
  function addCard(code,side,index,visible,start) {
    const mesh=kit.card(root,code);
    const shade=kit.shadow(root,0,0,.24,.31,false);
    const entry={mesh,shade,side,index,visible,start,flip:null,shift:null};
    cards.push(entry);return entry;
  }
  let hand=null,compact=false,busyUntil=0,outcomeAt=null;
  const series=.39,slide=.492;
  function setHand(next,now,reduced,instant=false) {
    const fast=reduced||instant;
    let delay=0;
    if(next!==hand){clear();hand=next;outcomeAt=null;}
    if(!next){busyUntil=0;return;}
    setBet(next.paid);
    for(const item of cards) {
      const {x,z,yaw}=cardPosition(id,item.side,item.index,next[item.side].length,compact);
      if(!fast && Math.abs(item.mesh.position.x-x)>.001) {
        item.shift={start:now,x:item.mesh.position.x,z:item.mesh.position.z,yaw:item.mesh.rotation.y};
      }
    }
    const queue=[];
    for(let i=0;i<Math.max(next.player.length,next.dealer.length);i++){
      for(const side of ['player','dealer']){
        const code=next[side][i];if(!code)continue;
        const revealed=side==='player'||(id==='blackjack'&&i===0);
        const present=cards.find(p=>p.side===side && p.index===i);
        if(!present) queue.push({code,side,i,revealed});
      }
    }
    for(const {code,side,i,revealed} of queue){
      const item=addCard(code,side,i,revealed,fast?now-1:now+delay);
      item.played=fast;
      delay+=series;
    }
    if(queue.length)delay+=slide-series;
    if(next.result) {
      for(const card of cards)if(!card.visible && card.flip==null) {
        card.flip=fast?now-1:now+delay;delay+=.115;
      }
      delay+=.31;
      outcomeAt=fast ? now-2:now+delay;
    }
    busyUntil=fast?now:now+delay;
  }
  function update(now,portrait) {
    compact=portrait;
    let service=null;
    const show=active&&hand;
    const scale=compact?.168:.212;
    for(const row of labels)row.obj.visible=false;
    if(bus){
      for(let i=0;i<4;i++){
        const x=busSlot(i,compact);
        label(i,busStops[i].multiplier+'×',x,.242,compact?.125:.18,.077,i===hand?.player.length?gold:cyan);
        if(!prints[i]){
          const map=kit.art('bus-mark',256,360,c=>{
            c.fillStyle='#0d4047';c.fillRect(0,0,256,360);
            c.strokeStyle='#62a19b';c.lineWidth=5;c.setLineDash([15,12]);c.strokeRect(4,4,248,352);
            text(c,'7',130,185,136,'#4e928f');
          });
          prints[i]=kit.flat(root,0,.0027,0,.21,.29,map);
        }
        prints[i].position.x=x;prints[i].position.z=-.023;prints[i].scale.set(scale,scale*1.404,1);
      }
    }
    if(show && !bus && now>=busyUntil) {
      for(const [i,side] of ['dealer','player'].entries()){
        const values=hand[side],hide=!i && !hand.result;
        const value=hide ? '' : id==='blackjack'?total(values):rankThree(values).name.toUpperCase();
        const desc=(i?'YOU':'DEALER')+(value!==''?'  /  '+value:'');
        label(i,desc,compact?0:-.665,compact?(i?.308:-.435):(i?.202:-.178),compact?.5:.455,.095,i?cyan:white);
      }
    }
    for(const item of cards) {
      const {mesh,shade,side,index}=item;
      const size=hand[side].length;
      let {x,z,yaw}=cardPosition(id,side,index,size,compact);
      if(item.shift){
        const t=smooth((now-item.shift.start)/.29);
        x=item.shift.x+(x-item.shift.x)*t;
        z=item.shift.z+(z-item.shift.z)*t;
        yaw=item.shift.yaw+(yaw-item.shift.yaw)*t;
        if(t===1)item.shift=null;
      }
      const p=clamp((now-item.start)/slide);
      const tilt=item.flip==null ? 0:smooth((now-item.flip)/.30);
      mesh.visible=shade.visible=p>=.158;
      if(!mesh.visible){if(p>0)service={kind:'deal',progress:p*slide/series,side:x};continue;}
      // Match the wrist until release, then arc and coast across the cloth.
      const progress=clamp((now-item.start)/series);
      const cue={kind:'deal',side:x,progress};
      if(!item.played && progress>=.36){item.played=true;sound('card');}
      const wrist=dealerMotion(cue,0).right;
      const slideT=1-(1-clamp((p-.335)/.665))**2;
      const lift=Math.sin(slideT*Math.PI);
      const flip=Math.sin(tilt*Math.PI);
      const fromX=wrist.x+.05,fromZ=wrist.z-.976;
      mesh.position.set(fromX+(x-fromX)*slideT,
        .006+.0027*index+Math.max(.045,wrist.y-1.025)*(1-slideT)+lift*.042+flip*scale*.64,
        fromZ+(z-fromZ)*slideT);
      mesh.scale.setScalar(scale*(.76+.24*slideT));
      mesh.rotation.set(0,yaw+(1-slideT)*.19,
        (item.visible?Math.PI*(1-smooth((p-.26)/.68)):Math.PI*(1-tilt)), 'YXZ');
      // Keep the lower long edge above the cloth throughout a flip.
      mesh.position.y=Math.max(mesh.position.y,mesh.scale.x*.5*Math.abs(Math.sin(mesh.rotation.z))+.006);
      shade.position.set(mesh.position.x+.009,.0035,mesh.position.z+.013);
      shade.scale.set(scale*1.46,scale*1.865,1);
      if(progress<1) service=cue;
      if(item.flip!==null && tilt>0 && tilt<1)service={kind:'flip',progress:tilt,side:x};
    }
    if(banked) {
      banked.position.set(compact?-.338:-.534,.009,bus?.263:.31);
      banked.scale.setScalar(compact?.68:1.03);
    }
    if(outcomeAt!==null && now>=outcomeAt){
      const progress=clamp((now-outcomeAt)/.84),won=hand.result.net>=0;
      if(progress<1)service={kind:won?'pay':'collect',progress};
      if(hand.result.net!==0) {
        const t=smooth((progress-.14)/.74);
        if(won && !banked.userData.paid) {
          setBet(hand.paid+hand.result.net);
          banked.userData.paid=true;
          banked.scale.setScalar(compact?.68:1.03);
        }
        banked.visible=won || progress<.94;
        banked.position.set(compact?-.334:-.51,.009,-.43+.77*(won?t:1-t));
        banked.scale.setScalar(compact?.63:.92);
      }
    }
    return service;
  }
  return {setHand,update,enter(context){active=true;sound=context.sound;},exit(){active=false;clear();hand=null;outcomeAt=null;busyUntil=0;},get busyUntil(){return busyUntil;}};
}
