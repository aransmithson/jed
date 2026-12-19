import { batchStaticScenery } from '../street/scenery-batching.js';
import { furnishCellar, throne } from './saloon-cellar.js';
import { backbarGlass, bootNeon, copperSign, plankFloor, rangeMural } from './saloon-art.js';

const halfPi = Math.PI / 2, tau = Math.PI * 2;
const ink = '#241e28', iron = '#3b3841', copper = '#b67551', brass = '#bc925c';
const walnut = '#603b32', oak = '#92583b', leather = '#7d3634', jade = '#296864';
const planks = ['#6a4235','#784736','#84523d','#754938','#84553e'];

export function buildSaloonRoom(T, scene, kit) {
  const {solid, lit, sprite} = kit;
  const facade = new T.Group(), hall = new T.Group(), panel = new T.Group(), cellar = new T.Group();
  facade.name='Copper Spur · street frontage';hall.name='Copper Spur · barroom';
  panel.name='Copper Spur · sliding timber panel';cellar.name='Copper Spur · lower level';
  scene.add(facade,hall,panel,cellar);
  const pale=lit('#ffe3a0'), honey=lit('#ffad59'), teal=lit('#61d6be'), dim=lit('#80543f');
  const drum=new T.CylinderGeometry(1,1,1,16), shade=new T.CylinderGeometry(.43,1,1,16);
  const ball=new T.SphereGeometry(1,12,8), rim=new T.TorusGeometry(1,.055,6,36);
  const supports=[], seats=[];
  function box(x,y,z,w,h,d,mat,parent=hall) {
    return kit.box(x,y,z,w,h,d,mat,parent);
  }
  function shape(geo,x,y,z,w,h,d,mat,parent=hall) {
    const mesh=new T.Mesh(geo,typeof mat==='string'?solid(mat):mat);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  function cyl(x,y,z,r,h,mat,parent=hall) {
    return shape(drum,x,y,z,r,h,r,mat,parent);
  }
  function ring(x,y,z,r,mat,parent=hall) {
    const mesh=shape(rim,x,y,z,r,r,r,mat,parent);mesh.rotation.x=halfPi;return mesh;
  }
  const up=new T.Vector3(0,1,0);
  function rod(ax,ay,az,bx,by,bz,r,mat,parent=hall) {
    const dir=new T.Vector3(bx-ax,by-ay,bz-az);
    const mesh=cyl((ax+bx)/2,(ay+by)/2,(az+bz)/2,r,dir.length(),mat,parent);
    mesh.quaternion.setFromUnitVectors(up,dir.normalize());return mesh;
  }
  function print(x,y,z,w,h,map,yaw,parent=hall) {
    map.magFilter=T.LinearFilter;map.anisotropy=4;
    const face=kit.face(x,y,z,w,h,map,parent);
    face.rotation.y=yaw;face.material.toneMapped=false;return face;
  }
  function obstacle(x,z,w,d) {
    // blocks() is queried with the player's centre, like the other venues.
    const pad=.19;
    supports.push([x-w/2-pad,x+w/2+pad,z-d/2-pad,z+d/2+pad]);
  }

  // A carpenter's stepped false front, not an applied sign on a blank box.
  // The open fanlights reveal the room through the street-facing bay windows.
  box(18.9,3.95,22.82,15.65,.2,14.58,iron,facade);
  box(18.9,-.027,22.82,15.4,.15,14.35,walnut,hall);
  const deck=sprite(1024,1024,plankFloor);
  deck.magFilter=T.LinearFilter;deck.anisotropy=8;
  const floor=new T.Mesh(new T.PlaneGeometry(15.38,14.32),new T.MeshStandardMaterial({map:deck,roughness:.91}));
  floor.position.set(18.9,.063,22.82);floor.rotation.x=-halfPi;floor.receiveShadow=true;hall.add(floor);
  for(const x of [11.18,26.62])box(x,1.96,22.83,.16,3.94,14.5,walnut,facade);
  for(const [lo,hi] of [[11.2,13.55],[15.85,26.6]]) {
    box((lo+hi)/2,.41,15.66,hi-lo,.82,.18,walnut,facade);
    box((lo+hi)/2,2.98,15.66,hi-lo,1.9,.18,walnut,facade);
    box((lo+hi)/2,.84,15.62,hi-lo+.02,.11,.33,copper,facade);
    box((lo+hi)/2,2.1,15.65,hi-lo,.12,.24,copper,facade);
    for(let x=lo+.12;x<hi-.04;x+=.31)
      box(x,.46,15.548,.022,.65,.035,oak,facade);
  }
  for(const [lo,hi] of [[11.2,11.48],[13.25,13.55],[15.85,16.19],[19.16,19.51],[22.53,22.88],[26.2,26.6]])
    box((lo+hi)/2,1.41,15.64,hi-lo,1.38,.24,oak,facade);
  for(const [lo,hi] of [[11.48,13.25],[16.19,19.16],[19.51,22.53],[22.88,26.20]]) {
    box((lo+hi)/2,1.77,15.63,hi-lo,.044,.08,brass,facade);
    box((lo+hi)/2,1.45,15.63,.041,1.16,.075,brass,facade);
    for(let k=0;k<5;k++) {
      const span=(hi-lo)/5;
      box(lo+(k+.5)*span,1.925,15.64,span-.027,.242,.05,k%2?jade:'#956744',facade);
      box(lo+(k+.5)*span,1.925,15.59,.075,.075,.025,k%2?teal:honey,facade).rotation.z=Math.PI/4;
    }
  }
  box(14.7,3.26,15.66,2.30,1.36,.2,walnut,facade);
  for(const x of [13.49,15.91]) {
    box(x,1.34,15.57,.12,2.68,.29,oak,facade);
    box(x,1.45,15.40,.038,2.26,.025,brass,facade);
  }
  // The two batwing leaves are hooked completely back against their jambs;
  // the full opening is usable, including at its edges.
  for(const s of [-1,1]) {
    const x=14.70+s*1.23;
    for(let i=0;i<8;i++) {
      const top=1.58+.17*Math.cos(i*Math.PI/7)+.045*Math.sin(i*tau/7);
      const bottom=.69+.07*Math.sin(i*Math.PI/7), z=15.78+i*.114;
      box(x,(top+bottom)/2,z,.079,top-bottom,.11,i%2?oak:'#85523b',facade);
      box(x,top,z,.094,.045,.11,brass,facade);
    }
    for(const y of [.85,1.32])box(x-s*.042,y,16.18,.04,.058,.89,walnut,facade);
    for(const y of [.82,1.39])cyl(x,y,15.75,.052,.14,brass,facade);
  }
  box(18.9,2.67,15.41,15.61,.18,.77,walnut,facade);
  box(18.9,2.71,15.013,15.51,.043,.045,brass,facade);
  box(18.9,3.35,15.58,11.1,1.31,.25,ink,facade);
  print(18.9,3.35,15.438,10.91,1.24,sprite(1536,276,copperSign),Math.PI,facade);
  for(const [w,y] of [[15.64,3.98],[12.35,4.11],[10.12,4.24]]) {
    box(18.9,y,15.67,w,.15,.45,oak,facade);
    box(18.9,y+.055,15.426,w,.035,.05,brass,facade);
  }
  for(const s of [-1,1]) {
    box(18.9+s*6.60,2.91,15.538,1.75,.036,.064,teal,facade);
    box(18.9+s*6.64,2.83,15.54,1.16,.023,.044,honey,facade);
  }
  for(const x of [11.65,12.08,12.52,25.28,25.72,26.15]) {
    box(x,3.34,15.54,.26,1.08,.17,oak,facade);
    box(x,3.34,15.44,.034,.78,.03,dim,facade);
  }
  for(const x of [13.12,16.30]){
    box(x,2.29,15.48,.24,.31,.13,ink,facade);
    cyl(x,2.34,15.39,.11,.23,honey,facade);
    shape(shade,x,2.49,15.39,.157,.11,.157,iron,facade);
    cyl(x,2.19,15.39,.125,.06,brass,facade);
  }

  // Wainscot around the games, warm panelling below and painted timber above.
  // Darts mounts directly to the east wall, so its bay has no proud trim.
  for(const s of [-1,1]) {
    const x=s<0?11.30:26.50;
    for(let i=0;i<8;i++){
      const z=16.55+i*1.79;
      box(x,2.48,z,.061,2.57,1.775,i%2?'#44504e':'#414c4b');
      box(x, .62,z,.065,1.17,1.775,i%3?oak:walnut);
      if(s<0 || Math.abs(z-26)>1)
        box(x-s*.036,2.50,z+.882,.042,2.54,.043,brass);
      for(let j=0;j<5;j++)box(x-s*.036,.63,z-.78+j*.35,.035,1.08,.027,walnut);
    }
    for(const [y,h,mat] of [[.13,.18,walnut],[1.21,.11,copper],[3.65,.15,oak],[3.58,.033,dim]])
      box(x-s*.019,y,22.83,.12,h,14.29,mat);
    // Enamel raceways short out before each timber post; the warmer electric
    // lanterns below them use the same mounting straps as the bar pendants.
    for(let i=0;i<5;i++){
      const z=17.62+i*2.54;
      box(x-s*.062,3.50,z,.032,.043,2.08,iron);
      box(x-s*.083,3.50,z,.02,.021,1.87,teal);
    }
    for(const z of (s<0?[16.83,24.86,28.85]:[16.76,21.75,28.83])){
      const px=x-s*.202;
      box(x-s*.042,2.25,z,.08,.40,.23,copper);
      rod(x,2.12,z,px,2.19,z,.035,iron);
      cyl(px,2.20,z,.092,.063,brass);
      shape(ball,px,2.35,z,.070,.137,.070,honey);
      shape(shade,px,2.51,z,.115,.082,.115,iron);
      for(const dz of [-.079,.079])cyl(px,2.35,z+dz,.012,.245,brass);
    }
  }
  for(let i=0;i<6;i++) {
    const z=16.35+i*2.54;
    box(18.9,3.77,z,15.25,.21,.19,oak);
    for(const x of [11.57,26.23])
      box(x,3.52,z,.77,.125,.18,walnut).rotation.z=x<18?.80:-.80;
  }
  // A little working piece of horseshoe hardware among an ordinary row of tack.
  const shoe=new T.TorusGeometry(1,.16,7,22,Math.PI*1.45);
  function horseshoe(x,y,z,r,mat) {
    const mount=new T.Group();mount.position.set(x,y,z);mount.rotation.y=halfPi;hall.add(mount);
    const u=shape(shoe,0,0,0,r,r,r,mat,mount);u.rotation.z=Math.PI*.775;
    for(const s of [-1,1]) {
      box(s*r*.75,r*.67,.003,r*.44,r*.24,r*.36,mat,mount).rotation.z=-s*.48;
      shape(ball,s*r*.88,-r*.22,r*.15,r*.095,r*.095,r*.04,ink,mount);
    }
  }
  box(11.36,1.47,23.90,.06,.38,1.53,walnut);
  for(let i=-1;i<=1;i++)horseshoe(11.405,1.47,23.90+i*.49,i===0?.14:.12,i===0?brass:'#8c664b');
  box(11.378,2.47,20.27,.11,1.66,5.12,brass);
  print(11.444,2.47,20.27,4.98,1.53,sprite(1280,410,rangeMural),halfPi);
  box(26.443,2.38,19.19,.106,1.51,2.97,copper);
  print(26.379,2.38,19.19,2.90,1.44,sprite(704,360,bootNeon),-halfPi);
  // Felt hats turned down over two pegs in the coat bay.
  for(const [z,crown,band] of [[26.29,'#a67852',walnut],[26.88,'#513b36',copper]]) {
    rod(11.32,1.88,z,11.59,1.88,z,.035,brass);
    const hat=new T.Group();hat.position.set(11.57,1.96,z);hat.rotation.z=-.91;hat.rotation.y=.23;hall.add(hat);
    shape(ball,0,0,0,.258,.041,.213,crown,hat);
    shape(shade,0,.081,0,.137,.15,.127,crown,hat);
    shape(drum,0,.036,0,.136,.032,.123,band,hat);
  }
  function rearWall(lo,hi,parent) {
    if(hi<=lo)return;
    const x=(lo+hi)/2,w=hi-lo;
    box(x,1.94,30,w,3.9,.18,walnut,parent);
    for(let i=0;i<14;i++){
      const y=.19+i*.266;
      box(x,y,29.886,w-.008,.252,.057,planks[i%planks.length],parent);
      box(x,y+.097,29.851,w-.008,.013,.02,i%3===0?oak:'#8a5942',parent);
    }
    for(const [y,h] of [[.14,.17],[1.2,.085],[3.64,.13]])box(x,y,29.82,w,h,.09,walnut,parent);
  }
  rearWall(11.2,23.55,hall);rearWall(25.45,26.6,hall);
  box(24.5,3.43,30.10,1.98,.99,.16,walnut,hall);
  // The slide is in the wall plane; its wainscot lines continue across the seam.
  // It first retracts behind the wall and then rolls left out of the stair mouth.
  rearWall(23.55,25.45,panel);

  // Bottle niches flank a gilt longhorn mirror. The serving well and the centre
  // of the counter stay empty for the bartender's actual pour and pass.
  box(17.5,2.13,29.74,3.55,1.76,.20,oak);
  box(17.5,2.13,29.618,3.44,1.65,.09,brass);
  print(17.5,2.13,29.562,3.32,1.54,sprite(1024,436,backbarGlass),Math.PI);
  const glassColours=['#5a7664','#375755','#9b6646','#5b5154','#527a72','#855a39'];
  const labels=['#d4b780','#9bb7a5','#d4a18a'];
  for(const x of [14.66,20.34]){
    box(x,1.67,29.61,1.94,2.86,.31,walnut);
    box(x,1.80,29.433,1.78,2.43,.061,'#28363b');
    for(const s of [-1,1])box(x+s*.928,1.71,29.42,.105,2.91,.46,oak);
    for(let row=0;row<3;row++){
      const top=.84+row*.68;
      box(x,top-.048,29.35,1.88,.096,.46,oak);
      box(x,top-.062,29.106,1.84,.020,.032,row===1?teal:honey);
      for(let i=0;i<6;i++) {
        const px=x-.718+i*.282, zz=29.31+((row+i)%3)*.029;
        const k=(i*5+row+(x>17?2:0))%glassColours.length,mat=glassColours[k];
        const radius=.054+.006*((i+row)%3), body=.163+((i*3+row)%5)*.021;
        cyl(px,top+body/2,zz,radius,body,mat);
        shape(shade,px,top+body+.023,zz,radius,.046,radius,mat);
        cyl(px,top+body+.088,zz,radius*.425,.093,mat);
        cyl(px,top+body+.142,zz,radius*.47,.028,i%3===0?brass:iron);
        cyl(px,top+body*.51,zz,radius+.001,.072,labels[(i+row)%3]);
      }
    }
    box(x,3.12,29.43,2.08,.14,.52,copper);
  }
  box(17.5,.60,26.62,5.77,.9,.81,walnut);
  for(let i=0;i<7;i++){
    const x=15.06+i*.812;
    box(x,.61,26.20,.769,.72,.111,oak);
    box(x,.61,26.134,.64,.55,.035,i%2?'#6b4036':'#71443a');
    box(x,.61,26.108,.18,.18,.028,brass).rotation.z=Math.PI/4;
    box(x,.61,26.087,.11,.11,.021,jade).rotation.z=Math.PI/4;
  }
  box(17.50,.22,26.60,5.88,.17,.93,walnut);
  box(17.50,.993,26.60,6,.154,1,oak);
  box(17.50,1.01,26.088,5.99,.034,.031,brass);
  rod(14.64,.26,25.96,20.36,.26,25.96,.032,brass);
  for(const x of [14.78,16.53,18.47,20.22])
    rod(x,.18,26.18,x,.25,25.96,.031,copper);
  obstacle(17.5,26.6,6,1.0);

  // Side tables are off the shuffleboard/darts approaches. Chairs have independent
  // sit anchors and collision, including the stools beside the counter.
  function chair(tx,tz,x,z) {
    const yaw=Math.atan2(x-tx,z-tz);
    const rig=new T.Group();rig.position.set(x,0,z);rig.rotation.y=yaw;hall.add(rig);
    box(0,.54,0,.51,.095,.48,oak,rig);
    box(0,.60,-.006,.465,.072,.425,leather,rig);
    for(const dx of [-.194,.194])for(const dz of [-.17,.17])
      rod(dx*1.17,.068,dz*1.21,dx,.55,dz,.034,walnut,rig);
    for(const dx of [-.2,.2]) {
      rod(dx,.56,.16,dx,1.12,.245,.035,oak,rig);
      rod(dx,.28,-.17,dx,.28,.18,.021,copper,rig);
    }
    box(0,.96,.219,.472,.12,.073,oak,rig).rotation.x=.12;
    box(0,1.095,.238,.49,.087,.09,oak,rig).rotation.x=.12;
    seats.push({x,z,yaw});obstacle(x,z,.5,.47);
  }
  function table(x,z,offsets) {
    cyl(x,.902,z,.596,.107,oak);
    cyl(x,.851,z,.566,.04,brass);
    cyl(x,.52,z,.094,.66,walnut);
    cyl(x,.18,z,.206,.10,oak);
    for(let i=0;i<3;i++){
      const a=i*tau/3;
      rod(x,.20,z,x+Math.sin(a)*.38,.08,z+Math.cos(a)*.38,.045,walnut);
    }
    // A low candle lantern makes each table readable without a point light.
    cyl(x,.98,z,.10,.046,brass);cyl(x,1.064,z,.055,.14,honey);
    for(let i=0;i<4;i++){
      const a=i*halfPi; cyl(x+Math.sin(a)*.071,1.07,z+Math.cos(a)*.071,.009,.18,iron);
    }
    shape(shade,x,1.17,z,.099,.059,.099,brass);
    obstacle(x,z,1.10,1.10);
    for(const [dx,dz] of offsets)chair(x,z,x+dx,z+dz);
  }
  table(20.30,17.64,[[-.95,0],[.95,0],[0,.94]]);
  table(24.66,17.33,[[-.94,.13],[.93,.12]]);
  table(12.87,27.78,[[0,-.96],[0,.96],[-.94,0]]);
  for(const x of [15.05,16.10,18.90,19.95]) {
    const z=25.35;
    cyl(x,.12,z,.224,.093,iron);
    cyl(x,.44,z,.064,.63,brass);ring(x,.33,z,.167,brass);
    cyl(x,.749,z,.233,.064,copper);cyl(x,.805,z,.226,.092,leather);
    seats.push({x,z,yaw:Math.PI});obstacle(x,z,.42,.42);
  }
  // Two iron wagon wheels fitted with electric hurricane lamps. Pool and
  // shuffleboard sightlines remain clear even in their dedicated game cameras.
  function wheel(x,z,r) {
    const y=2.92;
    cyl(x,3.72,z,.082,.24,brass);
    ring(x,y,z,r,oak);ring(x,y-.058,z,r,brass);
    cyl(x,y,z,.1,.13,copper);
    for(let i=0;i<6;i++) {
      const a=i*tau/6,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
      rod(x,y,z,px,y,pz,.025,brass);
      if(i%2===0)rod(x,3.67,z,px,y+.07,pz,.018,iron);
      cyl(px,y+.085,pz,.068,.077,copper);
      shape(ball,px,y+.202,pz,.054,.104,.054,pale);
      shape(shade,px,y+.317,pz,.084,.054,.084,walnut);
    }
  }
  wheel(19.8,21.49,.81);wheel(16.03,24.41,.66);
  for(const x of [15.10,19.90]) {
    cyl(x,3.44,27.38,.019,.72,iron);
    shape(shade,x,3.07,27.38,.24,.18,.24,copper);
    cyl(x,2.972,27.38,.214,.026,honey);
  }
  const barLamp=new T.PointLight('#ffc27a',11,9,2);
  barLamp.position.set(17.5,2.81,26.1);hall.add(barLamp);

  // The stair roof, rails and wall lights follow the slope.
  const run=6,rise=3.365,steps=18,stepDepth=run/steps,stepHeight=rise/steps;
  for(let i=0;i<steps;i++) {
    const z=30+(i+.5)*stepDepth, top=.065-stepHeight*(i+.5);
    box(24.5,top-.126,z,1.91,.252,stepDepth+.005,i%2?'#555158':'#605a5b',cellar);
    box(24.5,top+.001,z+stepDepth*.42,1.82,.012,.027,i%3?brass:honey,cellar);
    for(const s of [-1,1]) {
      box(24.5+s*1.017,top+1.39,z,.131,3.55,stepDepth+.009,'#343b43',cellar);
      if(i%4===1)box(24.5+s*.942,top+.52,z,.047,.08,.18,teal,cellar);
    }
  }
  const slope=Math.atan2(rise,run), length=Math.hypot(rise,run);
  box(24.5,2.945-rise*.5,33,2.15,.16,length+.06,iron,cellar).rotation.x=slope;
  for(const s of [-1,1])
    box(24.5+s*.876,.975-rise*.5,33,.055,.068,length,copper,cellar).rotation.x=slope;
  const plum='#291424';
  box(21.25,-3.375,39,8.64,.15,6.13,'#150f1e',cellar);
  box(21.25,-.34,39,8.64,.15,6.13,'#1f101f',cellar);
  box(16.94,-1.83,39,.13,3.04,6.13,plum,cellar);
  box(25.56,-1.83,39,.13,3.04,6.13,plum,cellar);
  box(21.25,-1.83,42.06,8.64,3.04,.13,plum,cellar);
  box(20.25,-1.83,35.97,6.50,3.04,.13,plum,cellar);
  seats.push(throne);

  // Batch the moving wall at its closed transform; all four roots otherwise
  // use world coordinates. Never merge the panel into the fixed rear wall.
  for(const root of [facade,hall,panel,cellar])batchStaticScenery(T,root);
  cellar.visible=false;
  let doorTravel=0;
  let lanterns;
  function update(dt,open,player,reduced) {
    if (open && !lanterns) lanterns=furnishCellar(T,cellar,kit,obstacle);
    const target=open?1:0;
    if(doorTravel!==target) {
      const delta=Math.max(0,dt)/1.08;
      doorTravel=open?Math.min(1,doorTravel+delta):Math.max(0,doorTravel-delta);
      const pocket=Math.min(1,doorTravel/.20), slide=Math.max(0,(doorTravel-.16)/.84);
      panel.position.z=.24*pocket*pocket*(3-2*pocket);
      panel.position.x=-2.08*slide*slide*(3-2*slide);
    }
    const near=!player || (player.x>-9 && player.x<42 && player.z>0 && player.z<40);
    hall.visible=near;panel.visible=near;
    cellar.visible=doorTravel>0 && (!player || (player.z>19 && player.x>10));
    if (cellar.visible && lanterns) lanterns(dt,reduced);
  }
  function blocks(x,z) {
    return supports.some(([left,right,front,back])=>x>left && x<right && z>front && z<back);
  }
  return {update,blocks,seats,get doorTravel(){return doorTravel;}};
}
