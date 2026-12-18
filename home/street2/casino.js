import { buildLaunchPad } from './flight-art.js?v=physical';
import { buildWheel } from './roulette-table.js?v=physical';
import { buildCardTable } from './card-table.js';
import { tableKit, cyan as ice, text } from './table-art.js?v=physical';
import { batchStaticScenery } from '../street/scenery-batching.js';
import { makePerson } from './people.js?v=physical';
import { front, back, halfWidth, door, stations } from './casino-floor.js?v=signal';
import { marquee, plaque, suitPanel, carpet } from './casino-art.js?v=physical';
import { chipsPerNote } from './casino-rules.js?v=signal';

const pi=Math.PI, sides=[-1,1];
export function buildCasino(T,scene,kit) {
  // The shell batches separately. Playable surfaces, dealer rigs and the
  // flight model need independent transforms in this same scene.
  const hall=new T.Group();
  hall.name='Lucky Seven Casino';
  const {sprite,solid,lit,bulb,glow,obstacles}=kit;
  let fixture=hall;
  const box=(x,y,z,w,h,d,m)=>kit.box(x,y,z,w,h,d,m,fixture);
  const alloy='#3c5975', casing='#152039', velvet='#381b4c', dark='#101529', trim='#070d19';
  const cyan=lit('#38e7ff'), iris=lit('#8eaaff'), neon=lit('#ff1776'), mint=lit('#86ffe6');
  const drum=new T.CylinderGeometry(1,1,1,48);

  function round(x,y,z,rx,h,rz,m) {
    const mesh=new T.Mesh(drum,typeof m==='string'?solid(m):m);
    mesh.scale.set(rx,h,rz);mesh.position.set(x,y,z);fixture.add(mesh);
    return mesh;
  }
  function block(x,z,w,d) { obstacles.push([x-w/2,x+w/2,z-d/2,z+d/2]); }
  function artwork(w,h,paint) {
    const texture=sprite(w,h,paint);
    texture.anisotropy=4;texture.magFilter=T.LinearFilter;
    return texture;
  }
  function panel(x,y,z,w,h,map,rotation=pi) {
    const mesh=kit.face(x,y,z,w,h,map,fixture);
    mesh.rotation.y=rotation;mesh.material.toneMapped=false;
    return mesh;
  }
  function top(x,y,z,w,d,map) {
    const mesh=panel(x,y,z,w,d,map,0);
    mesh.rotation.x=-pi/2;
    // The cloth reads from the street side of the table.
    mesh.rotateZ(pi);
    return mesh;
  }
  function sign(x,y,z,w,h,text,both=false) {
    const map=artwork(768,140,c=>plaque(c,text));
    box(x,y,z,w+.07,h+.06,.12,alloy);
    panel(x,y,z-.064,w,h,map);
    if(both) panel(x,y,z+.064,w,h,map,0);
  }

  // Street: alloy-edged canopy and fluted, backlit suit panels. The open
  // entrance is aligned with the zebra crossing, directly opposite the arcade.
  const mid=(front+back)/2,depth=back-front;
  box(0,4.03,mid,22.1,.19,depth+.23,dark);
  box(0,2,back,22,4,.18,casing);
  box(0,3.40,front,22,1.35,.26,dark);
  box(0,3.4,14.91,22,.32,1.75,casing);
  box(0,3.51,14.02,22,.075,.065,cyan);
  box(0,3.29,14.02,22,.047,.065,neon);
  box(0,3.42,14.01,7.45,1.5,.26,alloy);
  const logo=artwork(1536,300,marquee);
  panel(0,3.42,13.867,7.39,1.45,logo);
  for(const s of sides) {
    box(s*halfWidth,2,mid,.2,4,depth,casing);
    box(s*(halfWidth+door)/2,.31,front,halfWidth-door,.62,.25,casing);
    box(s*6.27,.62,front-.15,9.17,.076,.12,cyan);
    box(s*6.27,.29,front-.16,9.17,.038,.12,neon);
    for(let i=0;i<3;i++){
      box(s*(7.24-i*.39),3.89-i*.16,front-.2,7.35-i*.78,.05,.08,i===1?neon:cyan);
    }
    for(let i=0;i<16;i++) {
      box(s*(.3+.68*i),3.215,14.47,.46,.045,.2,i%4 ? cyan:neon);
      if(i<9)box(s*(4.21+.77*i),3.93,14.88,.31,.65,.19,i%3 ? alloy:neon).rotation.z=-s*.43;
    }
    for(const x of [door+.12,5.91,10.68]){
      box(s*x,1.65,front,.33,3.3,.46,alloy);
      box(s*x,1.63,front-.248,.23,3.2,.052,trim);
      box(s*x,1.67,front-.285,.045,3.24,.045,cyan);
      box(s*x,.22,front,.49,.44,.58,dark);
    }
    for(const [x,suit] of [[2.66,s>0?'♦':'♠'],[9.83,s>0?'♣':'♥']]){
      const art=artwork(320,640,c=>suitPanel(c,suit));
      box(s*x,1.69,front,1.44,3.11,.31,trim);
      panel(s*x,1.69,front-.161,1.42,3.02,art);
      panel(s*x,1.69,front+.161,1.42,3.02,art,0);
    }
    const glass=new T.MeshBasicMaterial({color:'#65abfb',transparent:true,opacity:.093,depthWrite:false});
    for(const [x,w] of [[4.57,2.39],[7.61,3.03]]){
      box(s*x,1.72,front,w,2.23,.02,glass);
      for (const d of [-.32,0,.32]) box(s*(x+d*w),1.74,front-.04,.035,2.2,.05,alloy);
    }
    box(s*door,1.37,front-.245,.065,2.74,.093,iris);
    box(s*1.48,.046,14.58,.061,.016,1.95,cyan);
  }
  box(0,2.72,front-.24,3.42,.06,.09,cyan);
  box(0,.044,14.58,2.91,.025,1.95,velvet);
  sign(0,2.97,front+.19,1.52,.33,'Exit',true);
  glow(0,.042,13.33,9.8,3.9,'#ff167f',.31,true);

  const weave=artwork(512,512,carpet);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(7.3,4.7);
  const floor=top(0,.059,mid,21.96,depth+.1,weave);
  floor.material.color.set('#ebf7ff');
  for(const s of sides) {
    // Side panelling, alloy kick plates and a sequence of opal sconces.
    for(const y of [.21,.83,3.53,3.77]) {
      box(s*10.8,y,mid,.14,.064,depth,y>3?cyan:alloy);
      if(s===1)box(0,y,back-.15,21.68,.064,.14,y>3?cyan:alloy);
    }
    for(let i=0;i<7;i++) {
      const z=16.6+i*1.96;
      box(s*10.825,2.16,z,.096,2.51,1.80,i%2 ? velvet:dark);
      for(const d of [-.84,.84]) box(s*10.753,2.16,z+d,.064,2.44,.038,alloy);
      if(i%2===0) {
        for(let j=-2;j<=2;j++) round(s*10.65,2.25,z+j*.115,.045,1.28-.24*Math.abs(j),.045,j%2?cyan:iris);
        box(s*10.62,2.16,z,.12,.095,.64,alloy);
      }
    }
    for(const x of [1.5,1.57,8.42,8.49])box(s*x,.064,mid,.028,.006,depth-.12,alloy);
    for(const x of [2.86,8.43]) {
      box(s*x,3.87,mid,.21,.16,depth,trim);
      box(s*x,3.779,mid,.046,.02,depth-.1,cyan);
    }
    for(let i=0;i<22;i++){
      const x=s*(.28+i*.49);
      box(x,2.14,back-.145,.37,2.65,.07,i%2 ? velvet:dark);
      box(x,2.13,back-.20,.033,2.54-.63*Math.cos(x*1.1),.05,alloy);
    }
    for(const x of [4.16,9.08]) {
      for(let j=-2;j<=2;j++)box(s*x+j*.127,2.18,back-.26,.066,1.49-.26*Math.abs(j),.07,j%2?cyan:iris);
    }
  }
  // A launch gantry marks the new machine at the back of the casino.
  box(0,2.13,back-.28,6.12,2.74,.15,trim);
  for(const s of sides) {
    box(s*3.1,2.13,back-.38,.06,2.85,.15,neon);
    box(s*3.22,2.13,back-.37,.034,2.55,.08,cyan);
  }
  for(const z of [17.21,20.8,24.4,28.03]){
    box(0,3.89,z,21.6,.122,.22,dark);
    for (const s of sides) box(s*5.61,3.81,z,5.34,.032,.064,alloy);
  }
  // Segmented induction halos. The rear bays are deliberately left
  // clear and lit, so new table stations can use those footprints.
  function halo(x,z,r) {
    for (let i=0;i<3;i++) {
      const radius=r*(1-i*.25), y=3.80-i*.17;
      round(x,y,z,radius,.085,radius,alloy);
      round(x,y-.068,z,radius-.035,.061,radius-.035,i===1?cyan:iris);
      round(x,y-.109,z,radius-.09,.027,radius-.09,dark);
    }
    for (let i=0;i<24;i++) {
      const a=i*pi/12;
      box(x+.93*r*Math.cos(a),3.59,z+.93*r*Math.sin(a),.04,.17,.16*r,i%3?cyan:neon).rotation.y=-a;
    }
  }
  halo(0,18.7,1.5);
  halo(0,26.4,1.27);
  for(const s of sides) {
    halo(s*5.55,23.9,1.11);
    halo(s*7.1,27.76,.68);
    for (const d of [-.72,.72]) box(s*6.1,.065,27.63+d,4.45,.006,.025,alloy);
    // Upholstered perimeter banquettes with low marble tables.
    for (const z of [18.11,22.21,26.31]) {
      const x=9.63*s;
      box(x,.29,z,1.26,.45,3.15,dark);
      box(x+s*.48,.77,z,.32,1.14,3.12,velvet);
      for(let i=-4;i<=4;i++) {
        box(x+s*.27,.86,z+i*.332,.24,.89,.303,'#552268').rotation.z=-s*.10;
        box(x-s*.09,.56,z+i*.332,.94,.165,.315,'#74216c');
      }
      for (const k of sides) box(x,.66,z+k*1.55,1.25,.48,.155,casing);
      box(x-s*.635,.26,z,.041,.035,3.11,cyan);
      block(x,z,1.28,3.27);
      const tx=x-1.51*s;
      round(tx,.38,z,.066,.62,.066,alloy);round(tx,.12,z,.30,.10,.3,dark);
      round(tx,.69,z,.47,.061,.47,alloy);round(tx,.73,z,.456,.034,.456,trim);
      round(tx,.84,z,.046,.19,.046,alloy);round(tx,1,z,.124,.19,.124,iris);
      block(tx,z,.84,.84);
    }
  }
  bulb('#67caff',26,0,3.05,17.41,8.7);
  bulb('#92c9ff',39,0,3.15,23.2,10.3);
  for(const s of sides) bulb('#ec77cc',31,s*5.95,3.14,22.06,9.65);

  const gameKit=tableKit(T), seats=new Map();
  const chipColours=['#f54853','#165ab6','#fbe3a7','#229d77'];
  function chips(x,y,z,rows) {
    box(x,y+.027,z,rows*.119+.06,.055,.22,trim);
    for(let i=0;i<rows;i++) {
      const cx=x+.119*(i-(rows-1)/2);
      for(let n=0;n<4+(i*7)%5;n++) {
        round(cx,y+.061+n*.017,z,.052,.017,.052,chipColours[i%4]);
        if(n%2===0) round(cx,y+.068+n*.017,z,.053,.004,.053,'#c9edff');
      }
    }
  }
  function counter({x,z,width}) {
    box(x,.52,z,width,.91,.88,casing);
    box(x,1.023,z,width+.075,.113,1,alloy);
    box(x,1.078,z,width+.1,.063,1.02,dark);
    for (let j=-8;j<=8;j++) box(x+j*.198,.52,z-.45,.079,.87,.04,j%2?alloy:velvet);
    box(x,.165,z-.48,width,.058,.033,cyan);
    box(x,1.41,z+1.35,width,2.71,.12,velvet);
    panel(x,1.64,z+1.425,2.95,.589,logo,0);
    for (const y of [.38,1.17,2.12,2.52]) box(x,y,z+1.42,width,.039,.042,alloy);
    for (const s of sides) {
      box(x+s*(width/2-.08),1.43,z+.45,.18,2.74,1.85,casing);
      box(x+s*(width/2-.08),1.51,z-.49,.071,2.61,.052,cyan);
      for(const dz of [-.21,.03,.94,1.18])box(x+s*width/2,1.48,z+dz,.058,2.36,.038,alloy);
      for(let j=0;j<5;j++) round(x+s*(.82+j*.173),1.83,z-.084,.02,1.56,.02,alloy);
      chips(x+s*1.08,1.114,z-.29,6);
      for(let i=0;i<3;i++) {
        box(x+s*1.04,1.27+i*.39,z+1.18,1.03,.051,.29,alloy);
        chips(x+s*1.04,1.31+i*.39,z+1.18,7);
      }
    }
    box(x,2.81,z+.46,width+.09,.21,1.86,casing);
    sign(x,2.5,z-.426,width,.55,'Cashier');
    sign(x,.61,z-.50,2.9,.46,'1 note  =  '+chipsPerNote+' chips');
    box(x,1.114,z-.046,1.83,.016,.864,'#10414a');
  }

  function tableBase(station) {
    const {id,x,z,width:w,depth:d,title}=station;
    const roulette=id==='roulette', rocket=id==='rocket';
    const slab=(y,h,inset,m)=>roulette || rocket ? box(x,y,z,w-inset,h,d-inset,m)
      : round(x,y,z,(w-inset)/2,h,(d-inset)/2,m);
    slab(.126,.12,.35,trim);slab(.21,.052,.45,alloy);
    slab(.55,.67,.64,casing);slab(.81,.041,.61,cyan);slab(.26,.022,.60,neon);
    slab(.927,.167,.045,alloy);slab(1.005,.15,0,dark);
    slab(1.064,.045,.17,alloy);slab(1.088,.025,.205,'#095568');
    if (rocket) return;
    // The padded rail sits just proud of the illuminated felt.
    if(!roulette) {
      const rim=new T.Mesh(new T.TorusGeometry(1,.039,10,96),solid('#12162c'));
      rim.scale.set(w/2-.052,d/2-.039,1);rim.rotation.x=-pi/2;
      rim.position.set(x,1.093,z);hall.add(rim);
    }
    const length=id==='poker' ? 3.19 : 2.56;
    for (const s of sides) round(x+s*length*.37,3.35,z+1.13,.018,1.2,.018,alloy);
    sign(x,2.59,z+1.13,length,.46,title,true);
    for(const s of sides) box(x+s*(length*.5+.14),2.58,z+1.13,.13,.13,.13,roulette?neon:mint).rotation.z=pi/4;
    glow(x,.073,z,5.28,3.36,'#2bc6ff',.16,true);
  }

  for (const station of stations) {
    const cashier=station.id==='cashier';
    if(cashier) {
      fixture=new T.Group();
      hall.add(fixture);
      fixture.position.set(station.x,0,station.z);
      fixture.rotation.y=station.rotation;
      counter({...station,x:0,z:0});
      fixture=hall;
    } else tableBase(station);
    const root=new T.Group(),rotation=station.rotation??0;
    root.name='Table · '+station.title;root.userData.id=station.id;
    root.rotation.y=pi+rotation;root.position.set(station.x,cashier?1.124:1.103,station.z);
    scene.add(root);root.updateMatrixWorld();
    const table=station.id==='rocket'?buildLaunchPad(T,root,gameKit):
      station.id==='roulette'?buildWheel(T,root,gameKit):cashier?buildCounter(root):buildCardTable(T,root,station,gameKit);
    const seat={root,table,station};
    seats.set(station.id,seat);
    if(station.staff==null)continue;
    const rig=makePerson(T,station.staff,{dealer:true});
    rig.root.name='Lucky Seven · '+station.title;
    const offset=cashier ? .65 : 1.06;
    rig.root.rotation.y=pi+rotation;
    rig.root.position.set(station.x+offset*Math.sin(rotation),.063,station.z+offset*Math.cos(rotation));
    seat.rig=rig;scene.add(rig.root);
  }

  function buildCounter(root) {
    const note=gameKit.art('banknote',512,224,c=>{
      c.fillStyle='#14423f';c.fillRect(0,0,512,224);
      for(let i=0;i<24;i++){c.strokeStyle='#60ac91';c.beginPath();c.ellipse(256,112,152,55,i*.14,0,2*pi);c.stroke();}
      c.lineWidth=5;c.strokeStyle=ice;c.strokeRect(6,6,500,212);
      text(c,'JEDIN',256,105,98,'#bcffe2');text(c,'1',43,50,66,ice);text(c,'1',465,168,66,ice);
    });
    const stack=gameKit.token(root,1,10);
    const bill=gameKit.flat(root,-.23,.01,0,.329,.154,note);
    const rate=gameKit.readout(root,.58,.09);
    rate.obj.position.set(0,.007,-.245);rate.write('1 NOTE   /   10 CHIPS',ice,null);
    let effect=null;
    return {enter(){},exit(){effect=null;},exchange(action,time){effect={action,time};},
      update(now,compact,reduced){
        const s=compact?.745:1.19,t=effect?Math.min(1,(now-effect.time)/.85):1;
        const u=reduced?1:t;
        const slide=Math.sin(u*pi),give=effect?.action==='buy';
        stack.scale.setScalar(s*1.23);
        stack.position.set(.236*s,.003+.041*slide,(give?1:-1)*slide*.17-.026);
        bill.position.set(-.196*s,.014+.035*slide,(give?-1:1)*slide*.14-.002);
        bill.scale.set(.307*s,.143*s,1);bill.rotation.z=.125+.21*slide;
        if(u<1)return {kind:give?'pay':'collect',progress:u};
      }};
  }
  // Brass lights mark the entrances to the two side aisles.
  for(const s of sides) {
    const x=s*3.45;
    round(x,.65,16.35,.245,1.17,.245,dark);
    for(const y of [.13,1.19,1.44])round(x,y,16.35,.265,.05,.265,alloy);
    round(x,1.32,16.35,.228,.22,.228,iris);
    block(x,16.35,.5,.5);
  }

  batchStaticScenery(T,hall);
  scene.add(hall);
  // A small key light follows the seated player. No extra shadow pass.
  const fill=bulb('#f3dfff',0,0,1.95,0,3.65);
  return {
    seats,gameKit,
    update(time,dt,player,reduced,active=null,now=performance.now()/1000,compact=false) {
      fill.intensity=active ? (active.station.id==='rocket'?2.3:1.45):0;
      if(active) fill.position.set(-.34,1.06,.39).applyMatrix4(active.root.matrixWorld);
      for(const seat of seats.values()) {
        const {rig,table}=seat;
        const current=active===seat;
        const service=table.update(now,current&&compact,reduced);
        if(!rig)continue;
        const p=rig.root.position,dx=player.x-p.x,dz=p.z-player.z;
        const yaw=Math.atan2(-dx,dz)-(rig.root.rotation.y-pi);
        const near=Math.hypot(dx,dz)<5.4 && Math.abs(yaw)<1.55;
        rig.root.visible=player.z>-.8 && Math.abs(player.x)<22;
        if(rig.root.visible)rig.animate(dt,{
          mode:'deal',phase:reduced?0:time*.81,
          service:reduced?null:service || (current && now-seat.entered<1.1 ? {kind:'welcome',progress:(now-seat.entered)/1.1}:null),
          look:near ? yaw*.63 : .15*Math.sin(time*.47+seat.station.staff),
          pitch:current?(service?-.05:-.035):near?.03:-.19
        });
      }
    }
  };
}
