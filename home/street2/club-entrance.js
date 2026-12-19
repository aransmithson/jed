import { threshold,shopCenterX } from '../street/quiet-room.js?v=lowtide';
import { batchStaticScenery } from '../street/scenery-batching.js';
import { entrance,origin,stair,relaxPad,twoStep,pots,underground } from './club-floor.js';
import { pressure } from './pressure.js';
import { garden } from './club-garden.js';

const saveKey='jedin.street2.low-tide';
const smooth=t=>t*t*(3-2*t);
export function buildEntrance(T,scene,kit) {
  const {box,face,lit,sign,obstacles}=kit;
  const {x,z,half}=entrance;
  const mid=z-threshold.z;
  const a=mid-half,b=mid+half;
  const {plant}=garden(T,kit);
  const switchPad=pressure(T,kit,relaxPad,.078,'#f4ca83');
  const panel=new T.Group(),passage=new T.Group(),foliage=new T.Group();
  panel.name='Relax · concealed landscape panel';passage.name='Low Tide · stairwell';
  scene.add(passage,foliage,switchPad.seam);
  let saved=false;
  try{saved=sessionStorage.getItem(saveKey)==='open';}catch{}
  const lock=twoStep(relaxPad,saved);
  let travel=saved?1:0,tap=0;
  const pots3D=pots.map(([px,pz],i)=>{
    obstacles.push([px-.29,px+.29,pz-.29,pz+.29]);
    return plant(foliage,px,pz,i);
  });
  const pin=box(.31,.36,0,.041,.044,.063,lit('#dca866'),pots3D[0]);
  // Keep the original panorama aligned across the door even at a grazing angle.
  function westWall(room,vista,mint){
    room.add(panel);
    function pane(from,to,group) {
      const centre=(from+to)/2,length=to-from;
      box(-6.09,2.21,centre,.18,4.5,length,'#445369',group);
      const map=vista.clone();map.offset.x=(.03-to)/14.8;map.repeat.x=length/14.8;map.needsUpdate=true;
      const print=face(-5.985,2.25,centre,length,4.4,map,group);
      print.rotation.y=Math.PI/2;print.material.toneMapped=false;
      box(-5.98,.20,centre,.1,.07,length,mint,group);
    }
    pane(-14.77,a,room);pane(a,b,panel);pane(b,.03,room);
  }
  westWall.clear=localZ=>Math.abs(localZ-mid)<half+.2;
  // The landing bridges the small gap from the shop's raised carpet.
  const run=(stair.start-stair.end)/stair.steps,rise=(.073-origin.y)/stair.steps;
  const block=(...args)=>box(...args,passage);
  block(x-.25,-.024,z,.72,.19,half*2,'#6f615d');
  for(let i=0;i<stair.steps;i++){
    const px=stair.start-run*(i+.5),py=.073-(i+1)*rise;
    block(px,py-.14,z,run+.006,.28,half*2,i%2?'#67546d':'#5a4861');
    block(px-run*.46,py+.004,z,.028,.01,half*2-.12,lit(i%3?'#b98554':'#ffe190'));
    for(const s of [-1,1]){
      block(px,py+1.54,z+s*(half+.09),run+.01,4.05,.18,'#262038');
      if(i%3===1){
        block(px,py+.62,z+s*(half-.095),.044,.78,.045,'#d49b66');
        block(px,py+.32,z+s*(half-.014),.17,.055,.028,lit('#ffbe62'));
      }
    }
  }
  for(const s of [-1,1]){
    block(x-.30,1.82,z+s*(half+.07),.64,3.86,.14,'#2a2135');
    const length=Math.hypot(stair.start-stair.end,rise*stair.steps);
    for(const [y,w,colour,dz] of [[.94,.075,'#bc8156',-.093],[3.03,.04,lit('#ff8654'),-.01]]){
      block((stair.start+stair.end)/2,origin.y/2+y,z+s*(half+dz),length,w,w,colour).rotation.z=Math.atan2(rise,run);
    }
  }
  block((stair.start+stair.end)/2,1.32,z,6.92,.16,half*2+.28,'#16142d').rotation.z=Math.atan2(rise,run);
  block(x-.27,3.67,z,.77,1.53,half*2+.2,'#242137');
  block(stair.end-.08,origin.y+3.53,z,.21,.97,2*half+.4,'#151e31');
  const exit=face(x-.675,2.54,z,1.09,.32,sign('RELAX   ↑','#eaffc5','#12402e'),passage);
  exit.rotation.y=-Math.PI/2;exit.material.toneMapped=false;
  batchStaticScenery(T,passage);
  function plantAt(p){
    if(p.x<entrance.x || p.x> -5.6 || p.z>1.64)return -1;
    return pots.findIndex(([px,pz])=>{
      const dx=p.x-px,dz=p.z-pz,d=Math.hypot(dx,dz);
      return d<1.65 && dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>d*.79 && p.pitch<.36;
    });
  }
  function step(p){
    if(!lock.step(p))return false;
    try{sessionStorage.setItem(saveKey,'open');}catch{}
    return true;
  }
  function update(dt,p,reduced,visible){
    travel=lock.open?Math.min(1,travel+(reduced?1:dt/.98)):0;
    panel.position.x=-.32*smooth(Math.min(1,travel*3));
    panel.position.z=-2.34*smooth(Math.max(0,(travel-.23)/.77));
    foliage.visible=visible;passage.visible=travel>0 && (visible || underground(p.x,p.z));
    tap=Math.max(0,tap-dt);
    pots3D[0].rotation.y=(lock.open||lock.armed?-.57:0)+(reduced?0:.2*Math.sin(tap*9));
    pin.material=lit(lock.armed||lock.open?'#58ffb3':'#dca866');
    switchPad.update(lock,dt,reduced);
  }
  return {westWall,plantAt,step,update,lock,get travel(){return travel;},
    press(){tap=.35;return lock.arm();}};
}
