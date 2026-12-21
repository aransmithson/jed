import { batchStaticScenery } from '../street/scenery-batching.js';
import { cellarGap } from './deep-floor.js';

export const throne={x:20.58,z:41.06,yaw:0,label:'Sit on the throne'};
const tau=2*Math.PI;

// Hand-bent neon on smoked glass. The antlers and too-long ears give the
// saloon's longhorn a decidedly less respectable downstairs counterpart.
function jackalope(c) {
  c.translate(512,418);
  const wash=c.createRadialGradient(0,0,30,0,0,630);
  wash.addColorStop(0,'#600e36');wash.addColorStop(.67,'#260d24');wash.addColorStop(1,'#100b18');
  c.fillStyle=wash;c.fillRect(-512,-418,1024,1024);
  c.lineCap='round';c.lineJoin='round';
  function tube(path,colour,width=8) {
    c.shadowColor=colour;c.strokeStyle=colour;c.lineWidth=width;
    c.shadowBlur=28;c.stroke(path);c.shadowBlur=9;c.stroke(path);
    c.shadowBlur=0;c.strokeStyle='#ffe2e0';c.lineWidth=width*.3;c.stroke(path);
  }
  for(const s of [-1,1]) {
    c.save();c.scale(s,1);
    tube(new Path2D('M8 197 Q50 195 95 131 L145 51 Q183 -12 110 -74 C168 -215 146 -351 104 -368 C60 -329 28 -190 38 -93 L8 -100'),'#ff306d',10);
    tube(new Path2D('M72 -133 Q68 -227 107 -304 Q121 -230 90 -135'),'#ff864b');
    tube(new Path2D('M142 -35 Q254 -40 317 -128 Q382 -203 359 -287 M248 -64 Q310 -141 280 -224 M182 -39 Q219 -106 209 -162 M324 -139 Q395 -163 415 -228'),'#ffb04d');
    tube(new Path2D('M24 8 Q65 -43 172 -28 L127 49 Q66 82 24 8 Z M62 11 L106 3'),'#43efe1',9);
    tube(new Path2D('M0 115 L-1 100 L23 85 H0 M0 115 Q34 146 57 118 M85 95 L173 71 M86 116 L175 127'),'#ff609e',6);
    tube(new Path2D('M62 185 L99 216 L72 248 H33 M193 151 L203 126 L213 151 L238 161 L213 172 L203 198 L193 172 L168 161 Z'),'#ffb04d',6);
    c.restore();
  }
  const ring=new Path2D();ring.arc(0,247,27,0,tau);tube(ring,'#ffba59');
  c.textAlign='center';c.font='italic bold 112px Georgia, serif';
  c.fillStyle='#ffe5b2';c.shadowColor='#ff184f';c.shadowBlur=24;
  c.fillText('Velvet Vice',0,414,910);c.shadowBlur=0;
  for(const s of [-1,1]) {
    c.save();c.scale(s,1);
    tube(new Path2D('M20 477 Q83 514 153 483 T383 470 M365 454 L394 470 L365 484'),'#ff447d',5);
    c.restore();
  }
}

function carpet(c) {
  c.fillStyle='#440e25';c.fillRect(0,0,1024,768);
  c.translate(512,384);c.lineWidth=3;
  for(const d of [12,20,52,64]){
    c.strokeStyle=d===52?'#f99663':'#bc5860';
    c.strokeRect(-512+d,-384+d,1024-d*2,768-d*2);
  }
  for(let i=-10;i<=10;i++)for(let j=-7;j<=7;j++){
    const x=i*43,y=j*42;
    if((i+j)%2)continue;
    c.strokeStyle='#882438';c.beginPath();c.moveTo(x,y-22);
    c.lineTo(x+19,y);c.lineTo(x,y+22);c.lineTo(x-19,y);c.closePath();c.stroke();
  }
  for(let i=0;i<24;i++){
    c.rotate(tau/24);
    c.strokeStyle=i%2?'#de875c':'#a54946';
    c.beginPath();c.moveTo(-18,149);c.lineTo(0,i%2?270:215);c.lineTo(18,149);c.stroke();
  }
  for(const r of [116,137,145,281,289]){
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle='#d98c60';c.stroke();
  }
  c.lineWidth=11;c.stroke(new Path2D('M0 84 C-188 -46 -53 -115 0 -44 C53 -115 188 -46 0 84Z'));
}

export function furnishCellar(T,cellar,kit,obstacle,scene) {
  const room=new T.Group();
  room.name='Velvet Vice';
  const iron='#241c2c', brass='#d29453', oxblood='#731430', hide='#24101f';
  const pink=kit.lit('#ff1856'), mint=kit.lit('#42dfd7'), flame=kit.lit('#ffb467');
  const drum=new T.CylinderGeometry(1,1,1,20), globe=new T.SphereGeometry(1,14,10);
  const hoop=new T.TorusGeometry(1,.105,6,24), up=new T.Vector3(0,1,0);
  const box=(x,y,z,w,h,d,mat)=>kit.box(x,y,z,w,h,d,mat,room);
  function part(shape,x,y,z,w,h,d,surface) {
    const obj=new T.Mesh(shape,typeof surface==='string'?kit.solid(surface):surface);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);room.add(obj);return obj;
  }
  const oval=(...args)=>part(globe,...args);
  const cylinder=(x,y,z,r,h,m)=>part(drum,x,y,z,r,h,r,m);
  function rod(a,b,r,m) {
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const bar=cylinder((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,axis.length(),m);
    bar.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  function chain(a,b,count,sag) {
    const at=t=>new T.Vector3().fromArray(a).lerp(new T.Vector3().fromArray(b),t)
      .addScaledVector(up,-4*t*(1-t)*sag);
    for(let i=0;i<count;i++) {
      const p=at(i/count),q=at((i+1)/count),mid=p.clone().lerp(q,.5);
      const link=part(hoop,mid.x,mid.y,mid.z,.038,p.distanceTo(q)*.69,.055,'#b49385');
      link.quaternion.setFromUnitVectors(up,q.sub(p).normalize());
      link.rotateY(i%2 ? 1.1 : -.35);
    }
  }
  // Continuous skirting and pinstripes, deliberately broken at the staircase
  // and at the secret tunnel doorway on the west wall.
  const g1=cellarGap.z-cellarGap.half, g2=cellarGap.z+cellarGap.half;
  for(const [y,h,m] of [[.15,.30,iron],[.28,.022,brass],[2.66,.16,iron],[2.56,.029,pink],[.058,.025,pink]]){
    if(y<cellarGap.height){
      box(17.06,y,(36+g1)/2,.08,h,g1-36,m);
      box(17.06,y,(g2+42)/2,.08,h,42-g2,m);
    } else box(17.06,y,39,.08,h,6,m);
    box(25.44,y,39,.08,h,6,m);
    box(21.25,y,41.94,8.46,h,.08,m);box(20.24,y,36.08,6.48,h,.08,m);
  }
  for(let i=0;i<8;i++)box(17.56+i*1.05,2.81,39,.09,.14,6,iron);
  for(const x of [17.12,25.38])for(const z of (x<20?[36.24,38.04,39.88,41.76]:[36.24,38.04,40.04,41.76])){
    box(x,1.42,z,.12,2.78,.16,iron);
    box(x+(x<20?.07:-.07),1.46,z,.018,2.04,.03,brass);
  }
  const rug=kit.sprite(1024,768,carpet);rug.magFilter=T.LinearFilter;rug.anisotropy=4;
  const mat=kit.face(20.87,.012,39.14,5.14,3.85,rug,room);
  mat.rotation.x=-Math.PI/2;mat.material.color.setScalar(.54);
  const sign=kit.sprite(1024,1024,jackalope);sign.magFilter=T.LinearFilter;
  box(23.88,1.44,41.88,2.35,2.35,.15,brass);
  kit.face(23.88,1.44,41.794,2.29,2.29,sign,room).rotation.y=Math.PI;
  for(const s of [-1,1])box(23.88+s*1.14,1.44,41.78,.023,2.32,.022,mint);

  // Deep velvet folds, braided tiebacks, and a halo of gold spurs.
  const {x:tx,z:tz}=throne;
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      const x=tx+s*(1.00+i*.10);
      const cloth=i%2?'#8e1237':'#560825';
      const knot=tx+s*(1.52+i*.034);
      rod([x,.03,41.73],[knot,1.08,41.74],.105,cloth);
      rod([knot,1.08,41.74],[tx+s*(.22+i*.192),2.78,41.75],.144,cloth);
    }
    oval(tx+s*1.66,1.09,41.73,.28,.086,.19,brass);
    chain([tx+s*1.82,2.61,41.55],[tx+s*.45,2.69,41.55],21,.48);
  }
  for(let i=0;i<21;i++){
    const angle=(i-10)*.14,dx=Math.sin(angle),dy=Math.cos(angle);
    const r=i%2?1.12:1.22;
    rod([tx+dx*.68,1.42+dy*.68,41.64],[tx+dx*r,1.42+dy*r,41.64],.014,brass);
  }
  part(hoop,tx,1.53,41.58,.87,.87,.18,pink);
  for(const [y,r,h,m] of [[.055,1.02,.11,iron],[.11,.99,.032,brass],[.15,.95,.07,hide]])
    cylinder(tx,y,tz,r,h,m);
  box(tx,.39,tz,1.06,.44,.79,iron);
  box(tx,.615,tz,.94,.15,.78,oxblood);
  box(tx,1.19,tz+.37,1.13,1.55,.15,brass);
  box(tx,1.19,tz+.26,1.01,1.5,.13,oxblood);
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){
    const x=tx+(i-2)*.188,y=.81+j*.196;
    oval(x,y,tz+.173,.138,.14,.067,'#911137');
    if(i<4 && j<5)oval(x+.094,y+.098,tz+.113,.022,.022,.023,brass);
  }
  for(const s of [-1,1]){
    const x=tx+s*.57;
    cylinder(x,1.23,tz+.31,.063,1.74,iron);oval(x,2.12,tz+.31,.097,.097,.097,brass);
    cylinder(x,.56,tz-.32,.06,.72,brass);
    box(x,.91,tz,.19,.15,.83,hide);
    for(const dz of [-.21,.15]){
      box(x,.986,tz+dz,.20,.03,.082,brass);
      part(hoop,x,1.04,tz+dz,.089,.11,.11,hide);
    }
  }
  obstacle(tx,tz,1.85,1.78);

  // St Andrew's cross with stitched pads, four broad cuffs and D-rings.
  for(const s of [-1,1]){
    box(17.29,1.38,39.04,.16,2.95,.205,'#70402f').rotation.x=s*.55;
    box(17.39,1.38,39.04,.08,2.82,.15,hide).rotation.x=s*.55;
    for(const end of [-1,1]){
      const y=1.38+end*.99,z=39.04+end*s*.61;
      box(17.45,y,z,.14,.16,.32,oxblood).rotation.x=s*.55;
      box(17.53,y,z,.026,.087,.19,brass).rotation.x=s*.55;
      part(hoop,17.53,y-.115,z,.08,.085,.08,brass).rotation.y=Math.PI/2;
    }
  }
  cylinder(17.51,1.38,39.04,.11,.055,brass).rotation.z=Math.PI/2;
  obstacle(17.31,39.04,.60,1.87);

  // A cylindrical brass birdcage, big enough for a human, with a domed crown.
  const cx=18.15,cz=37.08;
  cylinder(cx,.13,cz,.80,.24,iron);cylinder(cx,.27,cz,.69,.09,oxblood);
  for(const y of [.22,.44,1.37,2.13]){
    part(hoop,cx,y,cz,.72,.72,.22,y===1.37?mint:brass).rotation.x=Math.PI/2;
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24,x=cx+Math.sin(a)*.71,z=cz+Math.cos(a)*.71;
    cylinder(x,1.18,z,.021,1.96,brass);
    rod([x,2.12,z],[cx,2.55,cz],.021,brass);
  }
  part(hoop,cx,2.62,cz,.097,.12,.11,brass);
  obstacle(cx,cz,1.55,1.55);

  // Buckled leather bench and hanging tack on the opposite wall.
  const bx=21.33,bz=37.13;
  for(const s of [-1,1]){
    for(const f of [-1,1])rod([bx+s*.80,.04,bz+f*.34],[bx+s*.61,.78,bz+f*.19],.054,brass);
    box(bx+s*.61,.63,bz,.11,.092,.64,iron);
  }
  box(bx,.73,bz,1.92,.24,.70,hide);
  for(let i=-5;i<=5;i++)oval(bx+i*.167,.855,bz,.126,.093,.355,oxblood);
  for(const dx of [-.64,.4,.62]){
    box(bx+dx,.955,bz,.095,.028,.72,iron);
    box(bx+dx,.81,bz+.36,.095,.29,.03,iron);
    box(bx+dx,.78,bz+.38,.12,.084,.026,brass);
  }
  obstacle(bx,bz,1.97,.77);
  box(bx,2.12,36.17,3.15,.13,.12,brass);
  for(let i=0;i<6;i++){
    const x=bx-1.27+i*.50;
    part(hoop,x,2.09,36.27,.06,.095,.06,brass);
    if(i%2===0){
      cylinder(x,1.86,36.27,.038,.36,hide);
      cylinder(x,1.69,36.27,.048,.063,brass);
      for(let j=-4;j<=4;j++)rod([x,1.67,36.27],[x+j*.025,1.10+.02*Math.abs(j),36.28],.012,j%2?oxblood:hide);
    }else{
      box(x,1.86,36.27,.054,.44,.044,hide);
      oval(x,1.50,36.27,.094,.27,.036,oxblood);
      for(let j=0;j<3;j++)oval(x,1.38+j*.097,36.308,.018,.018,.009,brass);
    }
  }
  for(const z of [37.28,39.02,40.73]){
    chain([25.26,2.72,z-.54],[25.26,2.72,z+.54],23,.75);
    chain([25.23,2.02,z],[25.23,1.38,z],9,0);
    part(hoop,25.23,1.25,z,.145,.145,.15,brass).rotation.y=Math.PI/2;
  }
  // Three wax clusters and two low lights, rendered only below the bar.
  for(const [x,z] of [[18.12,41.28],[22.17,41.37],[24.83,41.42]]){
    cylinder(x,.32,z,.255,.62,iron);cylinder(x,.64,z,.30,.055,brass);
    for(let i=-1;i<=1;i++){
      const h=.23+(i+1)*.085;
      cylinder(x+i*.132,.66+h/2,z,.055,h,'#ffd7a3');
      oval(x+i*.132,.71+h,z,.022,.057,.022,flame);
    }
    obstacle(x,z,.56,.56);
  }
  batchStaticScenery(T,room);
  room.position.y=-3.30;
  cellar.add(room);
  const red=new T.PointLight('#ff204d',0,6,2),blue=new T.PointLight('#418eff',0,5,2);
  if (scene) {
    red.position.set(tx,-3.30+2.29,40.39);blue.position.set(23.85,-3.30+2.05,39.70);scene.add(red,blue);
  } else {
    red.position.set(tx,2.29,40.39);blue.position.set(23.85,2.05,39.70);room.add(red,blue);
  }
  let time=0;
  return (dt,reduced,visible=true)=>{
    if (!visible) { red.intensity=0; blue.intensity=0; return; }
    time+=dt;
    red.intensity=reduced?9:9+.9*Math.sin(time*1.14);
    blue.intensity=reduced?4:4+.5*Math.sin(time*.87);
  };
}
