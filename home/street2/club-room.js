import { batchStaticScenery } from '../street/scenery-batching.js';
import { makePerson } from './people.js?v=lowtide';
import { origin,sofas,hookahs,cushions,entrance } from './club-floor.js';
import { lowTideGap } from './deep-floor.js';
import { garden } from './club-garden.js';
import { glassware } from './club-glass.js';
import { dubMural,marque,rug,planks,makeTelevision } from './club-print.js?v=meadow';

// Local origin: centre of the dance rug. Keep moving rigs and props out
// of the fixed scenery batch; the whole room is culled behind the panel.
export function furnishClub(T,scene,kit,artwork){
  const {lit,solid,face,sprite,sign}=kit;
  const root=new T.Group(),fixed=new T.Group();
  const glass=glassware(T,kit),plants=garden(T,kit);
  const ink='#131324',brass='#b76e40',wood='#703e33',velvet='#802345';
  const amber=lit('#ffbc64'),sea=lit('#42e9b4'),pink=lit('#ff5f86');
  const ball=new T.SphereGeometry(1,16,10),drum=new T.CylinderGeometry(1,1,1,24),ring=new T.TorusGeometry(1,.024,6,40);
  function add(obj,x,y,z,parent=fixed){
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function group(x,y,z,yaw=0,parent=fixed){
    const g=add(new T.Group(),x,y,z,parent);g.rotation.y=yaw;return g;
  }
  function box(x,y,z,w,h,d,m,parent=fixed){return kit.box(x,y,z,w,h,d,m,parent);}
  function mold(geo,m,x,y,z,w,h,d,parent){
    const a=add(new T.Mesh(geo,typeof m==='string'?solid(m):m),x,y,z,parent);
    a.scale.set(w,h,d);return a;
  }
  function oval(...p){return mold(ball,...p);}
  function cyl(...p){return mold(drum,...p);}
  function halo(m,x,y,z,r,parent){
    return mold(ring,m,x,y,z,r,r,r,parent).rotateX(Math.PI/2);
  }
  function paint(x,y,z,w,h,map,parent=fixed,yaw=0,alpha=false){
    const p=face(x,y,z,w,h,map,parent);p.rotation.y=yaw;map.magFilter=T.LinearFilter;
    Object.assign(p.material,{toneMapped:false,transparent:alpha,depthWrite:!alpha});return p;
  }
  function plaque(text,x,y,z,w,fg='#ffda88',parent=fixed){
    return paint(x,y,z,w,w*.23,sign(text,fg,'#10202b',410),parent);
  }
  function pool(x,y,z,w,h,colour,alpha,flat=false){
    const glow=kit.glow(x,y,z,w,h,colour,alpha,flat);fixed.add(glow);return glow;
  }
  const floor=paint(0,.003,0,13.6,11.32,sprite(1024,1024,planks));
  floor.rotation.x=-Math.PI/2;
  const carpet=paint(-.85,.011,.55,6.3,5.31,sprite(1024,1024,rug));
  carpet.rotation.x=-Math.PI/2;
  box(0,-.09,0,13.76,.16,11.5,ink);
  box(0,3.93,0,13.84,.2,11.62,'#161428');
  box(0,1.92,-5.74,13.8,3.86,.2,'#213133');
  for(let j=0;j<22;j++)box(-6.56+j*.625,3.76,0,.14,.17,11.3,j%3?wood:ink);
  for(const s of [-1,1]){
    if(s<0){
      const a=-5.79,b=5.79,g1=lowTideGap.z-lowTideGap.half,g2=lowTideGap.z+lowTideGap.half;
      const headH=3.88-lowTideGap.height;
      box(s*6.89,1.93,(a+g1)/2,.19,3.9,g1-a,'#1e2734');
      box(s*6.89,1.93,(g2+b)/2,.19,3.9,b-g2,'#1e2734');
      box(s*6.89,lowTideGap.height+headH/2,lowTideGap.z,.19,headH,g2-g1,'#1e2734');
    } else {
      box(s*6.89,1.93,0,.19,3.9,11.58,'#1e2734');
    }
    const w=6.82-entrance.half;
    box(s*(entrance.half+w/2),1.92,5.76,w,3.88,.2,'#25343e');
    box(s*entrance.half,1.6,5.59,.095,3.2,.09,amber);
    for(let i=0;i<24;i++){
      const z=-5.44+i*.47;
      if(s<0 && Math.abs(z-lowTideGap.z)<lowTideGap.half-.03){
        // Keep the upper portion of each slat continuous above the concealed door.
        const topH=3.85-lowTideGap.height;
        box(s*6.72,lowTideGap.height+topH/2,z,.11,topH,.061,wood);
        if(i%3===1)box(s*6.65,lowTideGap.height+(3.79-lowTideGap.height)/2,z,.029,3.79-lowTideGap.height,.021,pink);
        continue;
      }
      box(s*6.72,1.93,z,.11,3.84,.061,wood);
      if(i%3===1)box(s*6.65,1.93,z,.029,3.73,.021,s<0?pink:sea);
    }
    box(s*6.55,3.46,0,.13,.065,11.15,s<0?pink:sea);
    if(s<0){
      const a=-5.575,b=5.575,g1=lowTideGap.z-lowTideGap.half,g2=lowTideGap.z+lowTideGap.half;
      box(s*6.67,.125,(a+g1)/2,.04,.043,g1-a,amber);
      box(s*6.67,.125,(g2+b)/2,.04,.043,b-g2,amber);
    } else {
      box(s*6.67,.125,0,.04,.043,11.15,amber);
    }
    box(s*3.94,.15,5.55,5.49,.05,.04,sea);
    box(s*3.92,3.47,5.52,5.63,.04,.049,amber);
  }
  box(0,3.46,5.74,2.39,.87,.19,ink);
  paint(0,3.28,5.61,1.23,.28,sign('RELAX   ↑','#9bf5c8','#133d39'),fixed,Math.PI);
  for(const [r,y,m] of [[2.55,3.55,brass],[2.48,3.51,amber],[2.35,3.55,brass],[2.27,3.54,sea]]){
    halo(m,0,y,.42,r);
  }
  // A hand-lettered neon sign set out from a wall-sized Caribbean sunset.
  const mural=sprite(1600,600,dubMural);
  paint(0,2.01,-5.59,7.04,3.22,mural);
  paint(0,2.84,-5.28,4.78,1.48,sprite(1536,480,marque),fixed,0,true);
  for(const s of [-1,1]){
    box(s*3.48,1.96,-5.5,.067,3.36,.07,amber);
    box(s*2.68,1.91,-5.32,.065,3.27,.057,brass);
    for(let j=0;j<3;j++){
      const y=.94+j*.58;
      box(s*2.3,y,-5.25,1.65,.055,.48,wood);
      box(s*2.3,y+.016,-4.995,1.65,.025,.024,j===1?sea:amber);
      for(let i=0;i<5;i++){
        const ob=j===1?glass.bong(i+(s===1?1:0)):glass.jar(i+j);
        add(ob,s*(1.67+i*.32),y+.03,-5.19);
      }
    }
  }
  // Bar front with inlaid brass, smoked walnut slats and a glass return.
  box(0,.51,-3.29,5.18,1,.75,ink);
  for(let i=0;i<53;i++)box(-2.55+i*.098,.54,-2.89,.076,.88,.095,i%3===0?brass:wood);
  box(0,1.03,-3.29,5.4,.12,.96,'#613d36');
  box(0,.98,-2.797,5.4,.034,.021,amber);
  box(0,.18,-2.79,5.36,.036,.022,sea);
  plaque('FLOWER   /   1 COIN',0,.61,-2.82,1.87);
  plaque('GLASS',-1.88,.64,-2.82,1.08,'#62ffdc');
  plaque('GRINDER',1.88,.64,-2.82,1.08,'#62ffdc');
  for(const x of [-1.88,1.88]){
    cyl(ink,x,1.102,-3.08,.28,.028,.25);
    halo(sea,x,1.119,-3.08,.239);
  }
  const loan=add(glass.bong(0),-1.88,1.121,-3.08,root);
  const grinder=add(glass.grinder(),1.88,1.121,-3.08,root);
  grinder.scale.setScalar(1.58);
  for(let i=0;i<3;i++)add(glass.jar(i),-.94+i*.26,1.09,-3.12);
  box(.91,1.14,-3.2,.49,.1,.42,ink);
  box(.91,1.23,-3.29,.4,.21,.056,'#31575b').rotation.x=-.35;
  plaque('01   J',.91,1.24,-3.245,.346);
  for(let i=0;i<5;i++)box(.75+i*.072,1.20,-3.09,.043,.02,.04,i===4?sea:brass);
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=s*(1.39+.76*j),y=2.75+j*.26;
      cyl(ink,x,(3.81+y)/2,-3.24,.012,3.81-y,.012);
      cyl(brass,x,y,-3.24,.18,.11,.18);
      oval(amber,x,y-.095,-3.24,.143,.125,.143);
      pool(x,y-.1,-3.2,.94,.94,'#ff832e',.27);
    }
  }
  // Stack of drivers with brass dust caps and an illuminated VU bridge.
  const meters=[];
  for(const x of [-5.83,-4.45]){
    box(x,1.53,-5,1.31,3.03,.91,wood);
    box(x,1.53,-4.52,1.18,2.87,.06,ink);
    for(const [y,r] of [[.72,.506],[1.84,.455],[2.63,.23]]){
      for(const [i,m] of ['#935b3a','#25263a','#090e19','#553648',amber].entries()){
        const radius=r*[1,.93,.86,.39,.16][i];
        cyl(m,x,y,-4.47+i*.032,radius,.042,radius).rotation.x=Math.PI/2;
      }
    }
    for(let i=0;i<15;i++)meters.push(box(x-.51+.072*i,3.13,-4.47,.053,.072,.038,i<10?sea:i<13?amber:pink,root));
  }
  plaque('HIGH SMOKE',-5.12,3.42,-4.43,1.84,'#ffbe64');
  // Grow lights, reflectors, ballasts and a bed of individual plants.
  box(5.03,.32,-4.93,3.16,.64,1.23,'#192a36');
  for(let i=0;i<3;i++)box(5.02,.24+i*.108,-4.30,3.17,.044,.064,i===1?sea:brass);
  for(let j=0;j<6;j++){
    const x=3.78+j*.5;
    cyl(ink,x,.72,-4.87,.238,.24,.23);
    plants.grow(fixed,x,.82,-4.87+.14*Math.cos(j*3),j);
  }
  for(const x of [3.48,6.57])box(x,1.89,-4.58,.052,3.73,.061,brass);
  box(5.04,2.96,-4.93,3.31,.13,1.32,ink);
  for(let i=0;i<6;i++)box(5.04,2.87,-5.44+i*.21,3.1,.044,.064,i%2?lit('#ffd4d7'):lit('#e084fa'));
  pool(5.03,2.74,-4.36,4.6,1.76,'#eb54ed',.38);
  pool(5.0,.018,-4.25,4.55,3.21,'#b632ed',.43,true);
  // A curved box of light behind the couch and a print above the cushions.
  paint(-6.54,2.15,0,5.86,2.08,mural,fixed,Math.PI/2);
  for(const s of [-1,1])box(-6.46,2.13+s*1.08,0,.09,.037,6,amber);
  const residents=[];
  function guest(i,x,z,rot,host=false){
    const rig=makePerson(T,i,{host});
    add(rig.root,x,0,z,root);rig.root.rotation.y=rot;
    rig.animate(0,{mode:host?'idle':'sit'});
    residents.push({rig,host,x,z});
  }
  guest(5,0,-3.96,0,true);
  for(const [index,{x,z,rot}] of sofas.entries()){
    const sofa=group(x,0,z,rot),cloth=index?'#126265':velvet;
    box(0,.22,-.10,3.74,.36,.84,cloth,sofa);
    box(0,.105,-.10,3.7,.075,.86,brass,sofa);
    for(let j=-1;j<=1;j++){
      oval(cloth,j*1.104,.36,-.023,.693,.126,.451,sofa);
      oval(cloth,j*1.104,.699,-.354,.719,.536,.24,sofa).rotation.x=-.14;
      for(let k=-1;k<=1;k++)oval(brass,j*1.104+k*.24,.77,-.123,.022,.022,.018,sofa);
      if(j!==0 && (!index || j===1)){
        const pos=new T.Vector3(j*1.08,0,.114).applyQuaternion(sofa.quaternion).add(sofa.position);
        guest(index?6:j===1?2:7,pos.x,pos.z,rot-j*.18);
      }
    }
    for(const s of [-1,1])oval(cloth,s*1.763,.53,0,.168,.319,.57,sofa);
    if(index)box(-1.29,.669,-.037,.56,.56,.22,'#cf8139',sofa).rotation.z=.39;
  }
  const steam=new T.BufferGeometry(),vapour=new Float32Array(hookahs.length*36*3);
  steam.setAttribute('position',new T.BufferAttribute(vapour,3));
  const wisps=new T.Points(steam,new T.PointsMaterial({map:kit.sprite(48,48,c=>{
    const g=c.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,'#d8d7ff');g.addColorStop(1,'#ebf5ff00');
    c.fillStyle=g;c.fillRect(0,0,48,48);
  }),transparent:true,opacity:.066,size:.12,depthWrite:false}));
  wisps.frustumCulled=false;root.add(wisps);
  function atmosphere(t,reduced,audible){
    meters.forEach((bar,j)=>{
      const level=reduced?10:8+5*Math.pow(Math.max(0,Math.cos(t*7.54-j*.012)),4)+1.7*Math.sin(t*3.77+j*.04);
      bar.visible=j%15<(audible?level:2);
    });
    wisps.visible=!reduced;
    if(reduced)return;
    hookahs.forEach(([x,z],i)=>{
      for(let j=0;j<36;j++){
        const a=(j/36+t*.36+i*.41)%1,off=(i*36+j)*3;
        vapour[off]=x+Math.sin(t*2+10*a+i)*a*.116+a*a*.115;
        vapour[off+1]=1.15+a*(.58+.22*a);
        vapour[off+2]=z+Math.cos(t*2+11*a+i)*a*.083;
      }
    });
    steam.attributes.position.needsUpdate=true;
  }
  for(const [i,[x,z]] of hookahs.entries()){
    cyl(ink,x,.236,z,.276,.43,.276);
    cyl(wood,x,.482,z,.504,.078,.504);
    halo(amber,x,.486,z,.50);
    add(glass.hookah(i),x,.522,z);
    pool(x,.018,z,2.45,2.42,'#ff4485',.21,true);
  }
  for(const [i,[x,z]] of cushions.entries()){
    const g=group(x,0,z,Math.PI+i*.64),m=i?'#a74467':'#bd6729';
    oval(m,0,.338,0,.815,.376,.786,g);
    oval(m,0,.56,-.3,.72,.575,.429,g).rotation.x=-.61;
    oval(i?'#692b51':'#904521',0,.665,.155,.50,.085,.443,g);
    box(0,.42,.72,.22,.11,.066,brass,g);
    pool(x,.018,z,2.9,2.9,'#ee8654',.32,true);
  }
  const med=group(4.08,2.07,5.49,Math.PI);
  const title=paint(0,0,0,4.1,1.27,sprite(896,256,c=>{
    c.fillStyle='#0c2632';c.fillRect(0,0,896,256);
    c.fillStyle='#ffd486';c.textAlign='center';c.font='164px Allura, cursive';c.fillText('Meditate',448,177);
    c.font='bold 22px Arial';c.fillStyle='#70fbd2';c.fillText('B E A N B A G    S E S S I O N S',448,226);
  }),med);
  title.material.toneMapped=false;
  for(const x of [1.96,6.24])plants.plant(fixed,x,4.99,1);
  // TV, cabinet, tower console with a perforated top and two thumbstick pads.
  const consoleGroup=group(6.57,0,0,-Math.PI/2);
  box(0,1.97,0,4.31,2.49,.13,ink,consoleGroup);
  box(0,.37,.254,4.2,.57,.76,wood,consoleGroup);
  box(0,.2,.648,4.09,.03,.038,sea,consoleGroup);
  box(1.38,.717,.314,.814,.42,.46,ink,consoleGroup);
  for(let j=0;j<15;j++)for(let k=0;k<8;k++)cyl((j+k)%4?ink:sea,1.04+j*.049,.929,.145+k*.049,.017,.011,.017,consoleGroup);
  oval(sea,1.07,.806,.551,.044,.044,.009,consoleGroup);
  for(const i of [-1,1]){
    const g=group(-.27+i*.47,.77,.483,i*.19,consoleGroup);
    const m=i<0?'#cbd3d9':ink;
    oval(m,0,0,0,.224,.048,.122,g);
    for(const s of [-1,1]){
      oval(m,s*.161,-.012,.077,.071,.061,.143,g).rotation.y=s*.29;
      cyl('#282435',s*.073,.056,.013,.035,.039,.035,g);
    }
    for(let k=0;k<4;k++)cyl([pink,amber,sea,lit('#58a3ff')][k],.15+Math.cos(k*1.57)*.035,.045,Math.sin(k*1.57)*.035,.011,.009,.011,g);
  }
  pool(5.93,.018,0,4.69,5.25,'#12e8bc',.24,true);
  pool(-5.8,.019,0,3.64,7.3,'#f74458',.31,true);
  const tv=makeTelevision(T,kit,root,artwork);
  batchStaticScenery(T,fixed);
  root.add(fixed);
  const lights=[[0,2.5,-2.26,'#ff9949',19,6],[-4.45,2.67,.25,'#ff476b',14,6],[4.66,2.46,-4.64,'#ffbfff',13,4.6],[3.6,2.85,2.5,'#25ffe3',16,6.2]].map(([x,y,z,c,power,range])=>{
    const l=new T.PointLight(c,0,range);
    l.position.set(origin.x+z,origin.y+y,origin.z-x);
    scene.add(l);
    return {l,power};
  });
  function setLit(on){for(const {l,power} of lights)l.intensity=on?power:0;}
  root.name='Low Tide · basement club';root.position.copy(origin);root.rotation.y=Math.PI/2;
  scene.add(root);
  return {root,residents,tv,loan,grinder,glass,atmosphere,setLit};
}
