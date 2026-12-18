import { batchStaticScenery } from '../street/scenery-batching.js';
import { makePerson } from './people.js?v=casino';
import { front, back, halfWidth, door, stations } from './casino-floor.js';
import { paintWheel, marquee, plaque, suitPanel, carpet, felt } from './casino-art.js';
import { chipsPerNote } from './casino-rules.js';

const pi=Math.PI, sides=[-1,1];
export function buildCasino(T,scene,kit) {
  // Batch this room separately from the rest of the district. Only the
  // staff and roulette rotor need transforms after the static pass.
  const hall=new T.Group();
  hall.name='Lucky Seven Casino';
  const {sprite,solid,lit,bulb,glow,obstacles}=kit;
  let fixture=hall;
  const box=(x,y,z,w,h,d,m)=>kit.box(x,y,z,w,h,d,m,fixture);
  const brass='#b27944', wood='#421a25', velvet='#6b1734', dark='#211522', trim='#170f20';
  const honey=lit('#ffba62'), cream=lit('#ffe1a3'), neon=lit('#ff3853'), mint=lit('#56e1ba');
  const drum=new T.CylinderGeometry(1,1,1,48);
  const circle=new T.CircleGeometry(1,72);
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
  function top(x,y,z,w,d,map,oval=false) {
    const mesh=panel(x,y,z,w,d,map,0);
    mesh.rotation.x=-pi/2;
    // The cloth reads from the street side of the table.
    mesh.rotateZ(pi);
    if(oval){mesh.geometry=circle;mesh.scale.set(w/2,d/2,1);}
    return mesh;
  }
  function sign(x,y,z,w,h,text,both=false) {
    const map=artwork(768,140,c=>plaque(c,text));
    box(x,y,z,w+.07,h+.06,.12,brass);
    panel(x,y,z-.064,w,h,map);
    if(both) panel(x,y,z+.064,w,h,map,0);
  }

  // Street: brass-edged canopy and fluted, backlit suit panels. The open
  // entrance is aligned with the zebra crossing, directly opposite the arcade.
  const mid=(front+back)/2,depth=back-front;
  box(0,4.03,mid,22.1,.19,depth+.23,dark);
  box(0,2,back,22,4,.18,wood);
  box(0,3.40,front,22,1.35,.26,dark);
  box(0,3.4,14.91,22,.32,1.75,wood);
  box(0,3.51,14.02,22,.075,.065,honey);
  box(0,3.29,14.02,22,.047,.065,neon);
  box(0,3.42,14.01,7.45,1.5,.26,brass);
  const logo=artwork(1536,300,marquee);
  panel(0,3.42,13.867,7.39,1.45,logo);
  for(const s of sides) {
    box(s*halfWidth,2,mid,.2,4,depth,wood);
    box(s*(halfWidth+door)/2,.31,front,halfWidth-door,.62,.25,wood);
    box(s*6.27,.62,front-.15,9.17,.076,.12,honey);
    box(s*6.27,.29,front-.16,9.17,.038,.12,neon);
    for(let i=0;i<3;i++){
      box(s*(7.24-i*.39),3.89-i*.16,front-.2,7.35-i*.78,.05,.08,i===1?neon:honey);
    }
    for(let i=0;i<24;i++) round(s*(.24+.444*i),3.212,14.47,.053,.064,.053,cream);
    for(const x of [door+.12,5.91,10.68]){
      box(s*x,1.65,front,.33,3.3,.46,brass);
      box(s*x,1.63,front-.248,.23,3.2,.052,trim);
      box(s*x,1.67,front-.285,.045,3.24,.045,honey);
      box(s*x,.22,front,.49,.44,.58,dark);
    }
    for(const [x,suit] of [[2.66,s>0?'♦':'♠'],[9.83,s>0?'♣':'♥']]){
      const art=artwork(320,640,c=>suitPanel(c,suit));
      box(s*x,1.69,front,1.44,3.11,.31,trim);
      panel(s*x,1.69,front-.161,1.42,3.02,art);
      panel(s*x,1.69,front+.161,1.42,3.02,art,0);
    }
    const glass=new T.MeshBasicMaterial({color:'#f7a26e',transparent:true,opacity:.093,depthWrite:false});
    for(const [x,w] of [[4.57,2.39],[7.61,3.03]]){
      box(s*x,1.72,front,w,2.23,.02,glass);
      for (const d of [-.32,0,.32]) box(s*(x+d*w),1.74,front-.04,.035,2.2,.05,brass);
    }
    box(s*door,1.37,front-.245,.065,2.74,.093,cream);
    box(s*1.48,.046,14.58,.061,.016,1.95,honey);
  }
  box(0,2.72,front-.24,3.42,.06,.09,honey);
  box(0,.044,14.58,2.91,.025,1.95,velvet);
  sign(0,2.97,front+.19,1.52,.33,'Exit',true);
  glow(0,.042,13.33,9.8,3.9,'#fb4b4c',.31,true);

  const weave=artwork(512,512,carpet);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(7.3,4.7);
  const floor=top(0,.059,mid,21.96,depth+.1,weave);
  floor.material.color.set('#cda5aa');
  for(const s of sides) {
    // Side panelling, brass kick plates and a sequence of opal sconces.
    for(const y of [.21,.83,3.53,3.77]) {
      box(s*10.8,y,mid,.14,.064,depth,y>3?honey:brass);
      if(s===1)box(0,y,back-.15,21.68,.064,.14,y>3?honey:brass);
    }
    for(let i=0;i<7;i++) {
      const z=16.6+i*1.96;
      box(s*10.825,2.16,z,.096,2.51,1.80,i%2 ? velvet:dark);
      for(const d of [-.84,.84]) box(s*10.753,2.16,z+d,.064,2.44,.038,brass);
      if(i%2===0) {
        for(let j=-2;j<=2;j++) round(s*10.65,2.25,z+j*.115,.045,1.28-.24*Math.abs(j),.045,j%2?honey:cream);
        box(s*10.62,2.16,z,.12,.095,.64,brass);
      }
    }
    for(const x of [1.5,1.57,8.42,8.49])box(s*x,.064,mid,.028,.006,depth-.12,brass);
    for(const x of [2.86,8.43]) {
      box(s*x,3.87,mid,.21,.16,depth,trim);
      box(s*x,3.779,mid,.046,.02,depth-.1,honey);
    }
    for(let i=0;i<22;i++){
      const x=s*(.28+i*.49);
      box(x,2.14,back-.145,.37,2.65,.07,i%2 ? velvet:dark);
      box(x,2.13,back-.20,.033,2.54-.63*Math.cos(x*1.1),.05,brass);
    }
    for(const x of [4.16,9.08]) {
      for(let j=-2;j<=2;j++)box(s*x+j*.127,2.18,back-.26,.066,1.49-.26*Math.abs(j),.07,j%2?honey:cream);
    }
  }
  panel(0,2.08,back-.29,5.67,1.11,logo);
  for(const z of [17.21,20.8,24.4,28.03]){
    box(0,3.89,z,21.6,.122,.22,dark);
    for (const s of sides) box(s*5.61,3.81,z,5.34,.032,.064,brass);
  }
  // Stepped rings of glass pendants. The rear bays are deliberately left
  // clear and lit, so new table stations can use those footprints.
  function chandelier(x,z,r) {
    for (let i=0;i<3;i++) {
      const radius=r*(1-i*.25), y=3.80-i*.17;
      round(x,y,z,radius,.085,radius,brass);
      round(x,y-.068,z,radius-.035,.061,radius-.035,i===1?honey:cream);
      round(x,y-.109,z,radius-.09,.027,radius-.09,dark);
    }
    for (let i=0;i<24;i++) {
      const a=i*pi/12;
      round(x+.91*r*Math.cos(a),3.61,z+.91*r*Math.sin(a),.024,.23+(i%2)*.15,.024,i%2?brass:honey);
    }
  }
  chandelier(0,18.7,1.5);
  chandelier(0,26.4,1.27);
  for(const s of sides) {
    chandelier(s*5.55,23.9,1.11);
    chandelier(s*7.1,27.76,.68);
    for (const d of [-.72,.72]) box(s*6.1,.065,27.63+d,4.45,.006,.025,brass);
    // Upholstered perimeter banquettes with low marble tables.
    for (const z of [18.11,22.21,26.31]) {
      const x=9.63*s;
      box(x,.29,z,1.26,.45,3.15,dark);
      box(x+s*.48,.77,z,.32,1.14,3.12,velvet);
      for(let i=-4;i<=4;i++) {
        box(x+s*.27,.86,z+i*.332,.24,.89,.303,'#942849').rotation.z=-s*.10;
        box(x-s*.09,.56,z+i*.332,.94,.165,.315,'#a0314c');
      }
      for (const k of sides) box(x,.66,z+k*1.55,1.25,.48,.155,wood);
      box(x-s*.635,.26,z,.041,.035,3.11,honey);
      block(x,z,1.28,3.27);
      const tx=x-1.51*s;
      round(tx,.38,z,.066,.62,.066,brass);round(tx,.12,z,.30,.10,.3,dark);
      round(tx,.69,z,.47,.061,.47,brass);round(tx,.73,z,.456,.034,.456,trim);
      round(tx,.84,z,.046,.19,.046,brass);round(tx,1,z,.124,.19,.124,cream);
      block(tx,z,.84,.84);
    }
  }
  bulb('#ffb570',26,0,3.05,17.41,8.7);
  bulb('#ffc990',39,0,3.15,23.2,10.3);
  for(const s of sides) bulb('#ffb588',31,s*5.95,3.14,22.06,9.65);

  const staff=[];
  const chipColours=['#f54853','#165ab6','#fbe3a7','#229d77'];
  function chips(x,y,z,rows) {
    box(x,y+.027,z,rows*.119+.06,.055,.22,trim);
    for(let i=0;i<rows;i++) {
      const cx=x+.119*(i-(rows-1)/2);
      for(let n=0;n<4+(i*7)%5;n++) {
        round(cx,y+.061+n*.017,z,.052,.017,.052,chipColours[i%4]);
        if(n%2===0) round(cx,y+.068+n*.017,z,.053,.004,.053,'#ebd1a1');
      }
    }
  }
  function counter({x,z,width}) {
    box(x,.52,z,width,.91,.88,wood);
    box(x,1.023,z,width+.075,.113,1,brass);
    box(x,1.078,z,width+.1,.063,1.02,dark);
    for (let j=-8;j<=8;j++) box(x+j*.198,.52,z-.45,.079,.87,.04,j%2?brass:velvet);
    box(x,.165,z-.48,width,.058,.033,honey);
    box(x,1.41,z+1.35,width,2.71,.12,velvet);
    panel(x,1.64,z+1.425,2.95,.589,logo,0);
    for (const y of [.38,1.17,2.12,2.52]) box(x,y,z+1.42,width,.039,.042,brass);
    for (const s of sides) {
      box(x+s*(width/2-.08),1.43,z+.45,.18,2.74,1.85,wood);
      box(x+s*(width/2-.08),1.51,z-.49,.071,2.61,.052,honey);
      for(const dz of [-.21,.03,.94,1.18])box(x+s*width/2,1.48,z+dz,.058,2.36,.038,brass);
      for(let j=0;j<5;j++) round(x+s*(.82+j*.173),1.83,z-.084,.02,1.56,.02,brass);
      chips(x+s*1.08,1.114,z-.29,6);
      for(let i=0;i<3;i++) {
        box(x+s*1.04,1.27+i*.39,z+1.18,1.03,.051,.29,brass);
        chips(x+s*1.04,1.31+i*.39,z+1.18,7);
      }
    }
    box(x,2.81,z+.46,width+.09,.21,1.86,wood);
    sign(x,2.5,z-.426,width,.55,'Cashier');
    sign(x,.61,z-.50,2.9,.46,'1 note  =  '+chipsPerNote+' chips');
    box(x,1.114,z-.3,.56,.016,.34,'#24705b');
  }

  let wheel;
  function table(station) {
    const {id,x,z,width:w,depth:d,title}=station;
    const roulette=id==='roulette';
    const slab=(y,h,inset,m)=>roulette ? box(x,y,z,w-inset,h,d-inset,m)
      : round(x,y,z,(w-inset)/2,h,(d-inset)/2,m);
    slab(.126,.12,.35,trim);slab(.21,.052,.45,brass);
    slab(.55,.67,.64,wood);slab(.81,.041,.61,honey);
    slab(.927,.167,.045,brass);slab(1.005,.15,0,dark);
    slab(1.064,.045,.17,brass);slab(1.088,.025,.205,'#07644e');
    if (roulette) {
      top(x-.647,1.103,z-.046,1.76,.83,artwork(960,384,c=>felt(c,id)));
      const wx=x+.902;
      round(wx,1.157,z,.635,.116,.635,wood);
      round(wx,1.215,z,.61,.023,.61,brass);
      wheel=top(wx,1.23,z,1.17,1.17,artwork(768,768,paintWheel),true);
      round(wx,1.311,z,.055,.16,.055,brass);
      round(wx,1.395,z,.078,.037,.078,cream);
      chips(x-.51,1.106,z+.527,7);
    } else {
      top(x,1.106,z,w-.21,d-.21,artwork(896,512,c=>felt(c,id)),true);
      chips(x,1.11,z+.46,6);
      for (let i=0;i<(id==='bus'?4:id==='poker'?3:2);i++) {
        const cx=id==='bus' ? x+(.375-.25*i) : x+.45+i*.124;
        box(cx,1.117,z-.03,.115,.018,.177,'#ffefdc').rotation.y=.11*i;
        box(cx,1.128,z-.03,.097,.007,.151,velvet).rotation.y=.11*i;
      }
    }
    const length=id==='poker' ? 3.19 : 2.56;
    for (const s of sides) round(x+s*length*.37,3.35,z+1.13,.018,1.2,.018,brass);
    sign(x,2.59,z+1.13,length,.46,title,true);
    for(const s of sides) box(x+s*(length*.5+.14),2.58,z+1.13,.13,.13,.13,roulette?neon:mint).rotation.z=pi/4;
    glow(x,.073,z,5.28,3.36,'#fb904a',.16,true);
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
    } else table(station);
    const rig=makePerson(T,station.staff,{dealer:true});
    rig.root.name='Lucky Seven · '+station.title;
    const rotation=station.rotation ?? 0, offset=cashier ? .65 : 1.115;
    rig.root.rotation.y=pi+rotation;
    rig.root.position.set(station.x+offset*Math.sin(rotation),.063,station.z+offset*Math.cos(rotation));
    staff.push(rig);
  }
  // Brass lights mark the entrances to the two side aisles.
  for(const s of sides) {
    const x=s*3.45;
    round(x,.65,16.35,.245,1.17,.245,dark);
    for(const y of [.13,1.19,1.44])round(x,y,16.35,.265,.05,.265,brass);
    round(x,1.32,16.35,.228,.22,.228,cream);
    block(x,16.35,.5,.5);
  }

  batchStaticScenery(T,hall);
  scene.add(hall,...staff.map(rig=>rig.root));
  return {
    update(time,dt,player,reduced) {
      if(!reduced) wheel.rotation.z=pi+time*.27;
      for(const rig of staff) {
        const p=rig.root.position, dx=player.x-p.x, dz=p.z-player.z;
        const yaw=Math.atan2(-dx,dz)-(rig.root.rotation.y-pi);
        const near=Math.hypot(dx,dz)<5.4 && Math.abs(yaw)<1.55;
        rig.root.visible=player.z>-.8 && Math.abs(player.x)<22;
        if(rig.root.visible) rig.animate(dt,{
          mode:'play',phase:reduced ? 0 : time*.41,
          look:near ? yaw*.74 : 0, pitch:near ? .03 : -.19
        });
      }
    }
  };
}
