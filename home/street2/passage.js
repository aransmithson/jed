import { furnishArcade } from '../street/cash-floor.js?v=ten-coins';
import { batchStaticScenery } from '../street/scenery-batching.js';
import { twoStep,streetPad } from './club-floor.js';
import { pressure } from './pressure.js';

const left = 2.54, right = 4.64, top = 2.99, rear = -9.13;
const xCan = 2.16, zCan = .99;
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };
const saveKey = 'jedin.street2.prize-lock.v2';

function soda(T, kit, mount) {
  const {sprite,lit,solid}=kit;
  const wrap=sprite(512,256,ctx=>{
    ctx.fillStyle='#ae173b'; ctx.fillRect(0,0,512,256);
    for(let i=0;i<512;i+=128){
      ctx.fillStyle='#f1385c';
      ctx.beginPath();ctx.moveTo(i-84,256);ctx.lineTo(i+30,0);ctx.lineTo(i+86,0);ctx.lineTo(i-28,256);ctx.fill();
    }
    for(let x=0;x<512;x+=256){
      ctx.fillStyle='#241330'; ctx.fillRect(x,85,256,84);
      ctx.fillStyle='#ffd573';ctx.fillRect(x,83,256,4);ctx.fillRect(x,167,256,4);
      ctx.textAlign='center';ctx.fillStyle='#fff1bf';ctx.font='italic 900 68px Arial';ctx.fillText('VOLT',x+125,151,204);
      ctx.font='bold 18px monospace';ctx.fillText('S O D A',x+125,200);
      ctx.fillStyle='#ffe692';ctx.beginPath();ctx.moveTo(x+119,14);ctx.lineTo(x+155,14);
      ctx.lineTo(x+133,39);ctx.lineTo(x+152,39);ctx.lineTo(x+104,77);ctx.lineTo(x+119,50);ctx.lineTo(x+98,50);ctx.fill();
    }
  });
  wrap.magFilter=T.LinearFilter;
  const sleeve=new T.Mesh(new T.CylinderGeometry(.057,.057,.159,32,1,true),
    new T.MeshStandardMaterial({map:wrap,emissiveMap:wrap,emissive:0xffffff,emissiveIntensity:.65,roughness:.31}));
  sleeve.rotation.y=.32;sleeve.position.y=.088;mount.add(sleeve);
  const rim=new T.TorusGeometry(.052,.004,6,28);
  const alloy=new T.MeshStandardMaterial({color:'#d9d6e6',roughness:.22,metalness:.34});
  for(const y of [.008,.173,.187]){
    const ring=new T.Mesh(rim,alloy);ring.rotation.x=Math.PI/2;ring.position.y=y;mount.add(ring);
  }
  const port=new T.Mesh(new T.CylinderGeometry(.016,.016,.002,16),solid('#0c0c1b'));
  port.position.set(-.017,.187,-.012);mount.add(port);
  const tab=new T.Mesh(new T.TorusGeometry(.012,.004,6,16),lit('#ffedc0'));
  tab.scale.x=1.55;tab.position.set(.012,.193,.009);tab.rotation.x=Math.PI/2;mount.add(tab);
}

// Bake the shared furnishings except the objects mounted in the two moving volumes.
// Doing this before the street batch keeps the original arcade model unchanged.
export function makePassage(T,scene,kit,mural) {
  const {box,face,lit,sign,obstacles}=kit;
  const panel=new T.Group(),can=new T.Group();
  can.position.set(xCan,.60,zCan);
  const start=scene.children.length;
  const firstObstacle=obstacles.length;
  furnishArcade(T,{scene,...kit});
  // A little more clearance between the right speaker and the last cabinet.
  const nudge=.37;
  for(const bounds of obstacles.slice(firstObstacle)){
    if(bounds[0]>1.9 && bounds[2]<-8) {bounds[0]-=nudge;bounds[1]-=nudge;}
  }
  for (const part of scene.children.slice(start)) {
    const {x,y,z}=part.position;
    if(x>1.9 && x<2.8 && z< -8) part.position.x-=nudge;
    if(x>3 && x<right && z< -8.67 && y<top) panel.add(part);
    if(Math.abs(x-xCan)<.001 && Math.abs(z-zCan)<.001 && y>.6){
      can.add(part);
      part.position.sub(can.position);
    }
  }
  soda(T,kit,can);
  // The other VOLT drinks are ordinary takeaway cups. Same print, different
  // lids, and no wire beneath them. All sit on existing horizontal surfaces.
  const cups=[[-3.77,.499,1.00],[-1.32,1.17,-7.39],[2.05,1.915,-8.50],[3.83,.499,1.01]];
  const label=can.children.find(m=>m.material.map).material;
  const paper=new T.CylinderGeometry(.079,.057,.203,24),lid=new T.CylinderGeometry(.084,.085,.019,24);
  for(const [x,y,z] of cups){
    const drink=new T.Group();drink.position.set(x,y,z);scene.add(drink);
    const cup=new T.Mesh(paper,label),cap=new T.Mesh(lid,kit.solid('#ffe8bc'));
    cup.position.y=.103;cup.rotation.y=x>0?.49:2.68;cap.position.y=.215;drink.add(cup,cap);
    box(.016,.267,0,.012,.112,.012,lit('#ff5284'),drink).rotation.z=-.28;
  }
  panel.name='Prize board · sliding bulkhead';
  can.name='VOLT soda · hidden latch';
  // Cut the panorama at the door edges, preserving the UVs across every seam.
  function section(a,b,low,high,parent=scene){
    const x=(a+b)/2, y=(low+high)/2;
    box(x,y,rear,b-a,high-low,.25,'#33234a',parent);
    const crop=mural.clone();
    crop.offset.set((a+5.15)/10.3,(low-.025)/3.98);
    crop.repeat.set((b-a)/10.3,(high-low)/3.98);
    crop.needsUpdate=true;
    face(x,y,-8.994,b-a,high-low,crop,parent).material.toneMapped=false;
  }
  section(-5.15,left,.025,4.005);
  section(right,5.15,.025,4.005);
  section(left,right,top,4.005);
  section(left,right,.025,top,panel);
  for(const [a,b] of [[-5.15,left],[right,5.15]])obstacles.push([a,b,rear-.125,rear+.125]);
  const middle=(left+right)/2;
  box(middle,.017,rear,right-left,.08,.59,'#304251');
  const tracks=new T.Group();
  for(const x of [left+.02,right-.02]){
    box(x,1.52,rear,.04,2.96,.252,'#243949',tracks);
    box(x,1.54,-8.99,.025,2.9,.028,lit('#45eed2'),tracks);
  }
  for(const z of [-8.97,-9.29])box(middle,.061,z,right-left,.008,.03,lit('#52ffdf'),tracks);
  // The far side is finished like a service corridor, including an illuminated exit.
  for(const [a,b] of [[-2,left],[right,5]])box((a+b)/2,1.86,-9.275,b-a,3.62,.035,'#141e2e');
  box(middle,3.305,-9.275,right-left,.62,.035,'#182633');
  const exit=face(middle,3.25,-9.304,1.26,.343,sign('EXIT','#aeffeb','#125541'));
  exit.rotation.y=Math.PI;exit.material.toneMapped=false;
  // Wall pocket: the panel slides into this housing, clear of the service aisle.
  const pocketLeft=left-(right-left)-.23, pocketMid=(left+pocketLeft)/2;
  box(pocketMid,1.84,-9.95,left-pocketLeft,3.65,.11,'#1b2d41');
  box(pocketLeft,1.84,-9.62,.09,3.65,.75,'#1b2d41');
  for (const y of [.28,2.91]) box(pocketMid,y,-10.015,left-pocketLeft,.023,.02,lit('#207b89'));
  for(let i=0;i<9;i++)box(pocketMid,1.55+i*.047,-10.018,1.07,.024,.025,'#080e17');
  obstacles.push([pocketLeft,left,-10.02,-9.25]);
  batchStaticScenery(T,panel);

  let restored=false;
  try {restored=sessionStorage.getItem(saveKey)==='open';} catch {}
  const lock=twoStep(streetPad,restored),pad=pressure(T,kit,streetPad,.072,'#7bffdf');
  let travel=lock.open?1:0, press=0;
  function step(p){
    if(!lock.step(p))return false;
    try{sessionStorage.setItem(saveKey,'open');}catch{}
    return true;
  }
  function update(dt,reduced){
    pad.update(lock,dt,reduced);
    press=Math.max(0,press-dt);
    const tap=Math.sin(press/.48*Math.PI);
    can.rotation.z=reduced?0:.20*tap;
    can.rotation.y=(lock.armed || lock.open?-.65:0)+(reduced?0:tap*.44);
    travel=Math.max(0,Math.min(1,travel+(lock.open?1:-1)*(reduced?1:dt/1.8)));
    panel.position.z=-.625*smooth(travel/.27);
    panel.position.x=-(right-left+.16)*smooth((travel-.27)/.73);
    tracks.visible=travel>.1;
  }
  update(0,false);
  return {
    panel,can,tracks,update,step,seam:pad.seam,
    reset(){
      lock.reset();press=.48;
      try{sessionStorage.removeItem(saveKey);}catch{}
    },
    arm(){press=.48;return lock.arm();},
    get open(){return lock.open;},
    get armed(){return lock.armed;},
    get showing(){return travel>0;},
    get moving(){return press>0 || (travel>0 && travel<1);},
    cupAt(p){
      if(p.z>1.65 || p.z< -8.8 || Math.abs(p.x)>5)return null;
      return cups.find(([x,y,z])=>{
        const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);
        return d<1.6 && dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>d*.88 &&
          Math.abs(p.pitch-Math.atan2(y+.12-1.63,d))<.48;
      });
    },
    inReach(p){
      const dx=p.x-xCan,dz=p.z-zCan,d=Math.hypot(dx,dz);
      if(p.z>1.66||p.z<-.63||d>1.76||p.pitch>.26)return false;
      return d<.41 || (dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))>d*.75;
    },
    canStand(x,z){
      if(z>rear+.375)return true;
      if(z<rear-.375)return x> -2 && x<5 && z> -15.8;
      return travel>.985 && x>left+.25 && x<right-.25;
    }
  };
}
