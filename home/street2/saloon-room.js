import { batchStaticScenery } from '../street/scenery-batching.js';
import { furnishCellar, throne } from './saloon-cellar.js?v=smooth';
import { cellarGap } from './deep-floor.js';
import { backbarGlass, bootNeon, copperSign, plankFloor, longhorn } from './saloon-art.js?v=radio';
import { buildStage } from './saloon-stage.js?v=smooth';

const halfPi = Math.PI / 2, tau = Math.PI * 2;
const ink = '#241e28', iron = '#3b3841', copper = '#b67551', brass = '#bc925c';
const walnut = '#603b32', oak = '#92583b', leather = '#7d3634';
const planks = ['#6a4235','#784736','#84523d','#754938','#84553e'];

export function buildSaloonRoom(T, scene, kit) {
  const {solid, lit, sprite} = kit;
  const facade = new T.Group(), hall = new T.Group(), panel = new T.Group(), cellar = new T.Group();
  facade.name='Copper Spur · street frontage';hall.name='Copper Spur · barroom';
  panel.name='Copper Spur · sliding timber panel';cellar.name='Copper Spur · lower level';
  scene.add(facade,hall,panel,cellar);
  const pale=lit('#ffe3a0'), honey=lit('#ffad59'), teal=lit('#61d6be');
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

  const cyan=lit('#35ffeb'), rose=lit('#ff297c'), amber=lit('#ffae50');
  const gunmetal='#17182a', enamel='#1a2335', smoke='#302539';
  // Steel portal and recessed panoramic glass under a cantilevered canopy.
  box(18.9,3.95,22.82,15.65,.2,14.58,iron,facade);
  box(18.9,-.027,22.82,15.4,.15,14.35,walnut,hall);
  const deck=sprite(1024,1024,plankFloor);
  deck.magFilter=T.LinearFilter;deck.anisotropy=8;
  const floor=new T.Mesh(new T.PlaneGeometry(15.38,14.32),new T.MeshStandardMaterial({map:deck,roughness:.91}));
  floor.position.set(18.9,.063,22.82);floor.rotation.x=-halfPi;floor.receiveShadow=true;hall.add(floor);
  for(const x of [11.18,26.62])box(x,1.96,22.83,.16,3.94,14.5,walnut,facade);
  for(const [lo,hi] of [[11.2,13.55],[15.85,26.6]]) {
    const x=(lo+hi)/2, w=hi-lo;
    box(x,.31,15.66,w,.62,.22,gunmetal,facade);
    box(x,3.22,15.66,w,1.48,.21,gunmetal,facade);
    box(x,.60,15.60,w,.092,.32,copper,facade);
    box(x,.51,15.45,w,.032,.042,cyan,facade);
    box(x,.13,15.53,w,.041,.054,rose,facade);
    for(let i=lo+.10;i<hi-.09;i+=.24)
      box(i,.307,15.52,.085,.27,.071,smoke,facade).rotation.z=.36;
    const glass=new T.MeshBasicMaterial({color:'#277fa3',transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide});
    box(x,1.55,15.64,w,1.88,.012,glass,facade);
  }
  for(const x of [11.31,13.43,15.97,19.18,22.78,26.42]){
    box(x,1.38,15.58,.23,2.75,.39,enamel,facade);
    for(const side of [-1,1])box(x+side*.096,1.43,15.37,.023,2.43,.034,copper,facade);
    box(x,1.59,15.36,.042,1.89,.045,cyan,facade);
    for(let i=0;i<3;i++)box(x,.24+i*.11,15.362,.135,.044,.045,amber,facade).rotation.z=.22;
  }
  box(14.7,3.26,15.66,2.30,1.36,.2,gunmetal,facade);
  for(const s of [-1,1]){
    box(14.7+s*1.14,1.32,15.47,.079,2.59,.23,brass,facade);
    box(14.7+s*1.14,1.32,15.332,.044,2.59,.04,rose,facade);
    for(let i=0;i<3;i++){
      const x=14.7+s*(.55+i*.12);
      box(x,.048,15.04,.042,.014,1.05,cyan,facade);
    }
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
  box(18.90,2.60,15.23,15.56,.19,1.30,gunmetal,facade);
  box(18.90,2.61,14.56,15.58,.046,.054,rose,facade);
  box(18.90,2.53,14.57,15.56,.021,.038,cyan,facade);
  for(let i=0;i<32;i++){
    const x=11.4+i*.483;
    box(x,2.49,15.20,.071,.044,1.14,i%4?copper:amber,facade);
  }
  box(19.02,3.35,15.25,11.36,1.39,.65,gunmetal,facade);
  print(19.02,3.35,14.912,11.22,1.34,sprite(2048,288,copperSign),Math.PI,facade);
  for(const [y,w,m] of [[4.02,15.52,cyan],[4.12,14.86,copper],[4.21,12.05,rose]]) {
    box(18.9,y,15.36,w,.102,.81,gunmetal,facade);
    box(18.9,y,14.93,w,.034,.06,m,facade);
  }
  for(const s of [-1,1]) {
    for(let i=0;i<5;i++){
      const x=18.96+s*(5.88+i*.315);
      box(x,3.34,15.28,.236,1.26,.61,enamel,facade).rotation.z=-s*.27;
      box(x,3.34,14.949,.060,1.04-i*.115,.052,i%2?rose:cyan,facade).rotation.z=-s*.27;
    }
  }
  // A double-sided projecting blade makes the door visible along the street.
  for(const y of [2.89,3.83])box(13.13,y,14.50,.135,.10,1.83,copper,facade);
  box(13.13,3.36,13.91,.18,1.58,1.44,gunmetal,facade);
  const brand=sprite(640,704,longhorn);
  for(const s of [-1,1])print(13.13+s*.098,3.36,13.91,1.39,1.53,brand,s*halfPi,facade);
  box(13.13,3.36,13.175,.09,1.55,.037,amber,facade);

  // Wainscot around the games, warm panelling below and painted timber above.
  // Darts mounts directly to the east wall, so its bay has no proud trim.
  for(const s of [-1,1]) {
    const x=s<0?11.30:26.50;
    for(let i=0;i<8;i++){
      const z=16.55+i*1.79;
      box(x,2.48,z,.061,2.57,1.775,i%2?enamel:'#182438');
      box(x, .62,z,.065,1.17,1.775,i%3?oak:walnut);
      if(s<0 || Math.abs(z-26)>1)
        box(x-s*.036,2.50,z+.882,.042,2.54,.043,brass);
      for(let j=0;j<5;j++)box(x-s*.036,.63,z-.78+j*.35,.035,1.08,.027,walnut);
    }
    for(const [y,h,mat] of [[.13,.18,walnut],[1.21,.11,copper],[3.65,.15,gunmetal],[3.58,.033,rose],[1.125,.027,cyan],[.21,.026,amber]])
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
    box(18.9,3.77,z,15.25,.21,.19,gunmetal);
    for(const s of [-1,1]){
      box(18.9+s*5.52,3.651,z,3.94,.023,.043,i%2?rose:cyan);
      box(18.9+s*3.28,3.64,z,.37,.032,.047,amber);
    }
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
  const stage=buildStage(T,hall,kit,obstacle,scene);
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
    box(x,1.80,29.433,1.78,2.43,.061,gunmetal);
    for(const s of [-1,1])box(x+s*.89,1.80,29.159,.024,2.51,.024,cyan);
    for(const s of [-1,1])box(x+s*.928,1.71,29.42,.105,2.91,.46,oak);
    for(let row=0;row<3;row++){
      const top=.84+row*.68;
      box(x,top-.048,29.35,1.88,.096,.46,oak);
      box(x,top-.062,29.106,1.84,.020,.032,row===1?rose:cyan);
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
    box(x,.61,26.134,.64,.55,.035,enamel);
    box(x,.61,26.108,.18,.18,.028,brass).rotation.z=Math.PI/4;
    box(x,.61,26.087,.11,.11,.021,i%2?rose:cyan).rotation.z=Math.PI/4;
  }
  box(17.50,.22,26.60,5.88,.17,.93,walnut);
  box(17.50,.993,26.60,6,.154,1,'#694134');
  box(17.50,.916,26.076,6,.041,.045,cyan);
  box(17.50,.144,26.127,5.84,.042,.034,rose);
  for(const s of [-1,1]){
    box(17.5+s*3.98,1.89,29.62,.095,3.31,.16,cyan);
    for(let i=0;i<3;i++)box(17.5+s*(1.75+i*.33),3.36,29.59,.176,.47,.12,i%2?amber:rose).rotation.z=-s*.5;
  }
  box(17.5,3.22,29.509,7.65,.044,.05,rose);
  box(17.5,3.39,29.529,2.37,.032,.064,cyan);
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
  // One hollow, uncapped longneck mould for the empties. Turn the profile
  // back inside the lip so a seated guest can see down the neck.
  const bottleShape=new T.LatheGeometry([
    [.001,0],[.033,0],[.039,.008],[.039,.139],[.037,.153],[.020,.184],
    [.014,.195],[.014,.241],[.018,.244],[.018,.252],[.011,.252],
    [.011,.195],[.016,.184],[.033,.150],[.035,.137],[.035,.012],[.001,.012]
  ].map(([radius,height])=>new T.Vector2(radius,height)),20);
  const bottleGlass=['#a35727','#39796d'].map(color=>new T.MeshStandardMaterial({
    color,roughness:.17,transparent:true,opacity:.57,depthWrite:false
  }));
  const bottleLabel=new T.CylinderGeometry(.0396,.0396,.070,20,1,true,0,1.6*Math.PI);
  function table(x,z,offsets,bottles) {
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
    for(const [dx,dz,tint,angle] of bottles) {
      const base=.902+.107/2;
      const empty=shape(bottleShape,x+dx,base,z+dz,1,1,1,bottleGlass[tint]);
      empty.name='Empty longneck';
      const label=shape(bottleLabel,x+dx,base+.085,z+dz,1,1,1,tint?'#ccd8b3':'#d7aa73');
      label.rotation.y=angle;
      const band=shape(bottleLabel,x+dx,base+.069,z+dz,1.008,.13,1.008,tint?'#195751':'#763728');
      band.rotation.y=angle;
    }
    obstacle(x,z,1.10,1.10);
    for(const [dx,dz] of offsets)chair(x,z,x+dx,z+dz);
  }
  table(20.30,17.64,[[-.95,0],[.95,0],[0,.94]],[[.28,.15,0,.4],[-.31,-.12,1,2.2]]);
  table(24.66,17.33,[[-.94,.13],[.93,.12]],[[-.26,.20,0,1.5]]);
  table(12.87,27.78,[[0,-.96],[0,.96],[-.94,0]],[[.22,-.20,1,-.3],[.32,-.09,0,1.2],[-.21,.24,0,2.6]]);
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
    ring(x,y,z,r,gunmetal);ring(x,y-.058,z,r,brass);ring(x,y-.085,z,r*.88,cyan);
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
  const barLamp=new T.PointLight('#ffc27a',0,9,2);
  barLamp.position.set(17.5,2.81,26.1);scene.add(barLamp);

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
  const g1=cellarGap.z-cellarGap.half, g2=cellarGap.z+cellarGap.half;
  const headBottom=-3.3+cellarGap.height, headH=-.31-headBottom;
  box(16.94,-1.83,(35.935+g1)/2,.13,3.04,g1-35.935,plum,cellar);
  box(16.94,-1.83,(g2+42.065)/2,.13,3.04,42.065-g2,plum,cellar);
  box(16.94,headBottom+headH/2,cellarGap.z,.13,headH,g2-g1,plum,cellar);
  box(25.56,-1.83,39,.13,3.04,6.13,plum,cellar);
  box(21.25,-1.83,42.06,8.64,3.04,.13,plum,cellar);
  box(20.25,-1.83,35.97,6.50,3.04,.13,plum,cellar);
  seats.push(throne);

  // Batch the moving wall at its closed transform; all four roots otherwise
  // use world coordinates. Never merge the panel into the fixed rear wall.
  for(const root of [facade,hall,panel,cellar])batchStaticScenery(T,root);
  const lanterns=furnishCellar(T,cellar,kit,obstacle,scene);
  cellar.visible=false;
  let doorTravel=0;
  function update(dt,open,player,reduced,songTime,deepOpen=false) {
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
    barLamp.intensity=near ? 11 : 0;
    stage.setLit(near);
    if (near) stage.update(dt,reduced,songTime);
    cellar.visible=(doorTravel>0 || deepOpen) && (!player || deepOpen || (player.z>19 && player.x>10));
    lanterns(dt,reduced,cellar.visible);
  }
  function blocks(x,z) {
    return supports.some(([left,right,front,back])=>x>left && x<right && z>front && z<back);
  }
  return {update,blocks,seats,turnDial:stage.turnDial,get doorTravel(){return doorTravel;}};
}
