import {outsideBets,wheelOrder} from './casino-rules.js?v=signal';

const tau=Math.PI*2;
export const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;

// All dimensions are in metres in the station's own frame. Positive Z is
// the player's edge. Camera, dealer, board, bets and hits share this frame.
export function viewTable(T,camera,root,id,overhead,orbit) {
  const aspect=camera.aspect,narrow=aspect<1.15;
  const rocket=id==='rocket',cash=id==='cashier',wheel=id==='roulette';
  let distance=wheel?1.52:cash?1.14:1.31;
  let height=wheel?1.74:cash?.89:1.29;
  let pitch=wheel?43.5:cash?30:37.8;
  let fov=wheel?52:cash?55:55.5;
  if(narrow) {
    distance=cash?1:1.12;height=cash?1.03:1.43;
    pitch=cash?36:44;fov=cash?56:64;
  }
  if(rocket) {
    distance=narrow?1.99:1.81;height=narrow?1.21:1.05;
    pitch=narrow?14:15;fov=narrow?68:66;
  }
  const top=rocket ? overhead*.28:overhead;
  const radius=Math.hypot(height,distance);
  const tilt=Math.atan2(height,distance)+top*(1.41-Math.atan2(height,distance));
  height=Math.sin(tilt)*radius;
  distance=Math.cos(tilt)*radius;
  pitch=mix(pitch,79,top);
  fov=mix(fov,narrow ? 56 : wheel ? 48 : 49,top);
  // A yaw towards one corner foreshortens the opposite edge. Give the
  // nearest keys additional clearance only when the view is off-centre.
  if(!narrow && !rocket) {
    pitch+=1.35*Math.abs(orbit);
    fov+=2.7*Math.abs(orbit);
  }
  // A near-square viewport has less horizontal room than a desktop.
  const halfWidth=narrow ? (cash?.41:rocket?.5:.429) : wheel ? 1.61:rocket?1.48:1.10;
  const nearZ=wheel&&!narrow?.31:cash?.32:.595;
  const depth=(distance-nearZ)*Math.cos(pitch*Math.PI/180)+height*Math.sin(pitch*Math.PI/180);
  fov=Math.max(fov,Math.atan(halfWidth/(depth*aspect))*360/Math.PI);
  const angle=orbit*(narrow?.09:.18);
  camera.position.set(distance*Math.sin(angle),height,distance*Math.cos(angle)).applyMatrix4(root.matrixWorld);
  camera.rotation.set(-pitch*Math.PI/180,root.rotation.y+angle,0,'YXZ');
  if(Math.abs(camera.fov-fov)>.00001){camera.fov=fov;camera.updateProjectionMatrix();}
  camera.updateMatrixWorld();
}

export function localHit(T,camera,root,ndcX,ndcY,height=0) {
  const ray=new T.Raycaster();
  ray.setFromCamera({x:ndcX,y:ndcY},camera);
  ray.ray.applyMatrix4(new T.Matrix4().copy(root.matrixWorld).invert());
  return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-height),new T.Vector3());
}

export function boardCells(compact) {
  const cols=compact?6:13,rows=compact?9:4;
  const width=compact?.81:1.82,depth=compact?.63:.934;
  const left=compact?-.405:-.298,far=compact?-.18:-.526;
  const cells=[],dx=width/cols,dz=depth/rows;
  function cell(bet,i,j,w=1,d=1){
    cells.push({bet,x:left+(i+w/2)*dx,z:far+(j+d/2)*dz,w:dx*w,d:dz*d});
  }
  cell(0,0,0,compact?6:1,compact?1:3);
  for(let i=0;i<36;i++)cell(i+1,compact?i%6:1+Math.floor(i/3),compact?1+Math.floor(i/6):2-i%3);
  const across=compact?3:6;
  Object.keys(outsideBets).forEach((bet,i)=>cell(bet,i%across*cols/across,
    rows-6/across+Math.floor(i/across),cols/across));
  return cells;
}

export const busSlot=(index,compact)=>(index-1.5)*(compact ? .178 : .297);
export function cardPosition(game,side,index,size,compact) {
  if(game==='bus')return {x:busSlot(index,compact),z:-.023,yaw:0};
  const centered=index-(size-1)/2;
  const step=Math.min((compact ? .168 : .212)*1.09,(compact ? .56 : .87)/Math.max(1,size-1));
  const z=side==='dealer' ? (compact ? -.246 : -.22) : (compact ? .11 : .168);
  return {x:centered*step,z:z+.008*Math.abs(centered),yaw:-centered*.055};
}

// Clockwise pocket numbers start at -Z. The rotor turns about +Y and
// the ball races the opposite way, then bounces down between the frets.
export function wheelMotion(t,number,start) {
  const p=clamp(t),theta=wheelOrder.indexOf(number)*tau/37;
  const stop=theta-Math.PI;
  const travel=tau*3+((stop-start)%tau+tau)%tau;
  const rotor=start+travel*(1-(1-p)**3);
  const fall=smooth((p-.56)/.38),settle=smooth((p-.81)/.19);
  const running=Math.PI-tau*5.365*(1-p)**2;
  const aligned=Math.PI+travel*(1-p)**3;
  const hop=p<1 ? Math.abs(Math.sin((p-.56)*Math.PI*12))*Math.max(0,1-p):0;
  return {rotor,ball:mix(running,aligned,settle),radius:mix(.487,.362,fall)+.058*fall*hop,
    lift:.04*(1-fall)+.092*fall*hop};
}
