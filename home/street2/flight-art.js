// A miniature launch site in the casino. The ship, gantry, turbines,
// visible vapour, buildings and fragments all occupy the same world space.
import {cyan,white,gold,pink,text} from './table-art.js?v=physical';
import {clamp,smooth} from './table-space.js';

const tau=Math.PI*2;
function sky(c) {
  const {width:w,height:h}=c.canvas;
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#03061a');g.addColorStop(.4,'#100f39');g.addColorStop(.68,'#362160');g.addColorStop(1,'#b52c69');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<1250;i++){
    const x=(i*473.6)%w,y=(i*i*21.7)%h,r=i%13?.85:2;
    c.fillStyle=i%5?'#76bcf595':'#f3faff';c.fillRect(x,y,r,r);
  }
  for(let layer=0;layer<3;layer++) {
    for(let i=0;i<85;i++){
      const x=i*w/84,ht=30+(i*(37+layer*17)%143)+layer*23;
      c.fillStyle=['#532052','#29184a','#161233'][layer];
      c.fillRect(x,h-ht,26,ht);
      c.fillStyle='#fc65a4';c.fillRect(x,h-ht,26,1.5);
      for(let j=10;j<ht;j+=8)if((j+i)%3)c.fillRect(x+4,h-ht+j,6,2);
    }
  }
}
function sun(c) {
  const g=c.createLinearGradient(0,0,0,768);
  g.addColorStop(0,'#ffdd83');g.addColorStop(.34,'#ff694c');g.addColorStop(.65,'#fa176c');g.addColorStop(1,'#6523ac');
  c.fillStyle=g;c.beginPath();c.arc(384,384,380,0,tau);c.fill();
  for(let i=0;i<16;i++)c.clearRect(0,286+i*31,768,2+i*1.53);
}

function shipModel(T,kit) {
  const body=new T.Group();
  body.name='Afterburn · VX-07';
  const ceramic=new T.MeshStandardMaterial({color:'#d6e5ef',metalness:.32,roughness:.27,emissive:'#1b2037'});
  const titanium=new T.MeshStandardMaterial({color:'#687497',metalness:.61,roughness:.32});
  const rose=new T.MeshStandardMaterial({color:'#fb1856',roughness:.31,metalness:.28,emissive:'#65061f'});
  const dark='#111933',ion=kit.light('#65fcff');
  const hull=(m,profile,x=0,z=0)=>kit.mesh(body,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),36),m,x,0,z);
  hull(ceramic,[[.061,-.255],[.093,-.175],[.103,.09],[.099,.168],[.086,.241],[.062,.305],[.021,.39],[0,.427]]);
  hull(rose,[[.064,.303],[.034,.365],[.006,.42],[0,.433]]);
  hull(dark,[[.085,-.262],[.095,-.207],[.095,-.155],[.091,-.154]]);
  hull(titanium,[[.078,-.332],[.051,-.27],[.075,-.245]]);
  for(const [y,r,col] of [[-.313,.072,ion],[-.247,.09,rose],[-.186,.096,ion],[-.125,.097,titanium],[.267,.08,dark],[.285,.074,rose]]){
    kit.ring(body,0,y,0,r,.0045,col);
  }
  // Inset iridescent canopy with two separate cowls.
  const glass=new T.MeshStandardMaterial({color:'#10385e',metalness:.7,roughness:.19,emissive:'#07516a'});
  for(const [r,z,m] of [[.064,.078,titanium],[.057,.086,dark],[.048,.095,glass]]){
    const lens=kit.ball(body,0,.153,z,r,m);lens.scale.set(r,r*1.79,r*.77);lens.rotation.x=-.17;
  }
  kit.box(body,-.017,.176,.128,.006,.068,.006,ion).rotation.x=-.17;
  const serial=kit.readout(body,.093,.069,256,true);
  serial.obj.position.set(0,-.019,.104);serial.write('07',dark,null,'body');
  const fins=new T.Shape();
  fins.moveTo(.064,.053);fins.lineTo(.239,-.196);fins.lineTo(.252,-.322);
  fins.lineTo(.193,-.303);fins.lineTo(.074,-.218);fins.closePath();
  const wing=new T.ExtrudeGeometry(fins,{depth:.021,bevelEnabled:true,bevelSize:.005,bevelThickness:.004,bevelSegments:2});
  for(const side of [-1,1]) {
    kit.mesh(body,wing,rose,0,0,-.011,side,1,1);
    kit.mesh(body,wing,titanium,0,-.015,.008,side*.91,.85,.8);
    const rail=kit.box(body,side*.173,-.133,.034,.008,.182,.009,ion);rail.rotation.z=side*.615;
    const x=side*.132;
    hull(ceramic,[[.029,-.303],[.041,-.26],[.041,-.04],[.029,.017],[.003,.079],[0,.092]],x,.012);
    hull(rose,[[.03,.012],[.011,.065],[0,.094]],x,.012);
    kit.drum(body,x,-.272,.012,.043,.051,dark);
    kit.drum(body,x,-.309,.012,.033,.025,titanium);
    kit.ring(body,x,-.312,.012,.034,.003,ion);
    kit.box(body,side*.082,-.065,.067,.009,.105,.006,rose).rotation.z=side*.11;
    kit.ball(body,side*.237,-.285,0,.012,ion);
  }
  const flame=new T.Group();flame.position.y=-.316;body.add(flame);
  const jets=[];
  for(const x of [-.132,0,.132]){
    for(const [i,colour] of ['#2864ff','#2fffff','#e3ffff'].entries()){
      const m=new T.MeshBasicMaterial({color:colour,transparent:true,opacity:[.52,.77,1][i],depthWrite:false,blending:T.AdditiveBlending});
      const jet=kit.mesh(flame,new T.ConeGeometry(1,1,24),m,x,0,x?.012:0);
      jet.rotation.z=Math.PI;
      const radius=(x?.032:.069)*(1-i*.24);
      jet.scale.set(radius,1,radius);jets.push({jet,length:(x?.33:.59)*(1-i*.28),i});
    }
  }
  const flare=new T.PointLight('#2be8ff',.62,1.38);flare.position.y=-.055;flame.add(flare);
  return {body,flame,burn(time,strength){
    flame.visible=strength>0;
    flare.intensity=.95*strength;
    for(const {jet,i,length} of jets) {
      const h=strength*length*(1+.09*Math.sin(time*45+i)+.043*Math.sin(time*79));
      jet.scale.y=h;jet.position.y=-h/2;
    }
  }};
}

function cityModel(T,kit,root) {
  const city=new T.Group();city.name='Scale model · Metro Centre';root.add(city);
  const shapes=[];
  function add(x,y,z,w,h,d,col){shapes.push({x,y,z,w,h,d,col});}
  let seed=706;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let row=0;row<4;row++)for(let i=0;i<25;i++){
    const x=-1.5+i*.125,z=-.69+row*.23+random()*.07;
    if((row>0 && Math.abs(x)<1.09) || (row===0 && Math.abs(x)<.46))continue;
    const w=.072+random()*.061,h=.115+random()*.42+Math.abs(x)*.094;
    const col=random()>.5?'#ff4184':'#39dfef';
    add(x,h*.5,z,w,h,.102,row%2?'#141835':'#242145');
    add(x,h+.01,z,w*.81,.018,.082,'#272646');
    add(x,h+.024,z,w*.71,.005,.072,col);
    if(i%3){
      add(x,h+.073,z,.004,.114,.004,'#566292');
      add(x,h+.13,z,.009,.007,.009,pink);
    }
    for(let j=.03;j<h-.02;j+=.031){
      if(random()<.3)continue;
      add(x-w*.15,j,z+.052,w*.34,.006,.003,random()<.8?'#5084ac':col);
      add(x+w*.24,j,z+.052,w*.12,.006,.003,col);
    }
  }
  const towers=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),shapes.length);
  const piece=new T.Object3D();
  shapes.forEach(({x,y,z,w,h,d,col},i)=>{
    piece.position.set(x,y,z);piece.scale.set(w,h,d);piece.updateMatrix();
    towers.setMatrixAt(i,piece.matrix);towers.setColorAt(i,new T.Color(col));
  });
  city.add(towers);return city;
}

export function buildLaunchPad(T,root,kit) {
  const rig=new T.Group();rig.name='Afterburn · Orbital flight deck';root.add(rig);
  const backdrop=kit.art('night skyline',2048,920,sky);
  kit.mesh(rig,new T.PlaneGeometry(5.98,2.62),backdrop,0,1.027,-1.42);
  const disc=kit.art('sunset',768,768,sun);disc.transparent=true;disc.depthWrite=false;
  const sunMesh=kit.mesh(rig,new T.PlaneGeometry(1.43,1.43),disc,.69,1.39,-1.34);
  const aura=kit.art('jet glow',128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#ffffff');g.addColorStop(.23,'#a8e9ffdb');g.addColorStop(1,'#036aff00');c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const sunGlow=new T.Sprite(new T.SpriteMaterial({map:aura.map,color:'#ff274a',blending:T.AdditiveBlending,depthWrite:false,opacity:.54}));
  sunGlow.position.set(.69,1.41,-1.375);sunGlow.scale.setScalar(2.62);rig.add(sunGlow);
  const sign=kit.readout(rig,2.99,.58,1280,true);
  sign.write('AFTERBURN',pink,null);sign.obj.position.set(0,1.81,-1.21);
  const routing=kit.art('pad',1536,768,c=>{
    c.fillStyle='#0a1428';c.fillRect(0,0,1536,768);
    for(let j=0;j<40;j++){c.fillStyle=j%4?'#123048':'#1d4760';c.fillRect(j*40,0,2,768);c.fillRect(0,j*40,1536,2);}
    for(const s of [-1,1]){
      for(let i=0;i<13;i++){c.fillStyle=i%3?cyan:pink;c.fillRect(768+s*644,98+i*38,36,11);}
    }
  });
  kit.flat(rig,0,.003,0,3.18,1.448,routing);
  const city=cityModel(T,kit,rig);
  const launch=new T.Group();rig.add(launch);
  kit.drum(launch,0,.055,0,.327,.106,'#111c37');
  for(const r of [.19,.265,.315])kit.ring(launch,0,.113,0,r,.006,kit.light(r>.26?cyan:pink));
  for(let i=0;i<16;i++){
    const a=i*tau/16;kit.box(launch,.3*Math.sin(a),.12,.3*Math.cos(a),.028,.016,.058,'#70819a').rotation.y=a;
  }
  const arms=[];
  for(const s of [-1,1]){
    const clampArm=new T.Group();clampArm.position.set(s*.264,.1,-.085);launch.add(clampArm);arms.push(clampArm);
    kit.box(clampArm,0,.168,0,.047,.34,.045,'#52607b');
    kit.box(clampArm,-s*.059,.33,0,.154,.038,.048,'#f05568');
    kit.box(clampArm,0,.188,.028,.014,.271,.011,kit.light(pink));
  }
  const rocket=shipModel(T,kit);launch.add(rocket.body);
  const engine=new T.Sprite(new T.SpriteMaterial({map:aura.map,depthWrite:false,blending:T.AdditiveBlending,color:'#25eeff'}));
  rocket.flame.add(engine);engine.position.y=-.05;engine.scale.setScalar(.53);
  // Plasma is emitted from each engine in the ship's local space. Smoke
  // remains on the launch deck after the nozzles have cleared it.
  const exhaust=new T.BufferGeometry(),sparks=new Float32Array(186*3);
  exhaust.setAttribute('position',new T.BufferAttribute(sparks,3).setUsage(T.DynamicDrawUsage));
  const ions=new T.Points(exhaust,new T.PointsMaterial({map:aura.map,size:.067,color:'#7ffaff',
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.79}));
  ions.frustumCulled=false;rocket.flame.add(ions);
  const fumes=Array.from({length:22},(_,i)=>{
    const steam=new T.Sprite(new T.SpriteMaterial({map:aura.map,transparent:true,
      depthWrite:false,color:i%2?'#59caff':'#967bff',blending:T.AdditiveBlending}));
    launch.add(steam);return steam;
  });
  const portal=Array.from({length:3},(_,i)=>{
    const rim=new T.MeshBasicMaterial({color:i%2?pink:cyan,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    return kit.ring(rig,0,0,0,.37,.004,rim);
  });
  const board=new T.Group();rig.add(board);
  kit.box(board,0,0,0,1.04,.74,.06,'#0b1529');
  const emission=kit.art('telemetry',1024,704,c=>{
    c.fillStyle='#081429';c.fillRect(0,0,1024,704);
    for(let i=0;i<48;i++){
      c.fillStyle='#112340';c.fillRect(i*24,0,1,704);c.fillRect(0,i*24,1024,1);
      c.fillStyle=i%4?'#254664':'#5386a0';
      c.fillRect(27,16+i*15,i%4?9:21,3);c.fillRect(967,16+i*15,i%4?9:21,3);
    }
    c.strokeStyle='#1c3652';c.lineWidth=6;
    c.beginPath();c.arc(512,332,225,.08,Math.PI*2-.08);c.stroke();
    for(let i=0;i<60;i++){
      const a=i*tau/60;c.fillStyle=i%5?'#163852':'#255278';
      c.fillRect(512+211*Math.sin(a),332+211*Math.cos(a),5,5);
    }
  });
  kit.mesh(board,new T.PlaneGeometry(1.022,.703),emission,0,0,.032);
  const meter=kit.box(board,0,-.314,.043,.91,.012,.008,kit.light(cyan));
  for(const s of [-1,1]){
    kit.box(board,s*.517,0,.035,.012,.74,.008,kit.light(s===1?pink:cyan));
    kit.box(board,0,.363*s,.035,1.037,.006,.012,kit.light('#426b94'));
  }
  const display=kit.readout(board,.968,.297,640,true);
  const header=kit.readout(board,.923,.116,640,true);
  const detail=kit.readout(board,.968,.098,640,true);
  display.obj.position.set(0,.015,.037);header.obj.position.set(0,.248,.037);detail.obj.position.set(0,-.231,.037);
  const trails=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),110);
  const bit=new T.Object3D(),paths=[];
  for(let i=0;i<trails.count;i++){
    const a=i*2.39996;
    paths.push({a,x:Math.sin(i*19.2)*1.48,z:-.12-1.15*(i*17%113)/113,velocity:.6+(i*11%29)/31});
    trails.setColorAt(i,new T.Color([cyan,pink,white,gold,'#8a63ff'][i%5]));
  }
  trails.frustumCulled=false;rig.add(trails);
  const flash=engine.clone();flash.material=engine.material.clone();flash.material.color.set('#ff6735');rig.add(flash);
  const shock=kit.ring(rig,0,0,0,.2,.009,kit.light(gold));
  let active=false,flight=null,ended=null;
  function update(now,compact,reduced) {
    const t=flight?.elapsed/1000||0;
    const fly=!!flight && !ended,crash=ended?.crashed;
    const motion=reduced?0:now;
    const rise=flight&&!reduced?smooth((t-.22)/1.32):0;
    const age=ended?Math.max(0,now-ended.at):0;
    launch.position.set(compact?0:.355,0,-.13);
    const ship=rocket.body;
    ship.visible=!crash || age>1.8;
    const parked=ended && age>1.8;
    const height=parked ? 0:rise;
    const bank=height*Math.sin(t*2.24);
    const escape=ended&&!crash&&!reduced?smooth(age/.72):0;
    const reset=parked ? smooth((age-1.8)/.49):1;
    ship.visible=!ended || reduced || (parked ? reset>0:!crash && escape<1);
    ship.scale.setScalar(reset);
    ship.position.set(height*(compact?.115:.15)+bank*.068+(parked?0:escape*.65),
      .46+height*(compact?.377:.603)+.012*Math.sin(motion*3.7)+(parked?0:escape*1.7),
      height*(.041+.045*Math.sin(t*1.89)));
    ship.rotation.set(.03+height*.08, .21*Math.sin(motion*1.25)+.14,-height*(.32+.092*Math.cos(t*2.24)));
    for(const [i,arm] of arms.entries())arm.rotation.z=(i? -1:1)*smooth(t/.58)*(parked?0:1)*1.43;
    const thrust=fly ? .23+rise*.87 : escape && !parked?1.26:0;
    rocket.burn(motion,thrust);
    ions.visible=fly && !reduced;
    if(ions.visible){
      for(let i=0;i<sparks.length;i+=3){
        const j=i/3,jet=j%3-1;
        const u=(j*.172+t*(2.3+j%11*.13))%1,a=j*2.391;
        const radius=(.012+u*u*.123)*(jet?.56:1);
        sparks[i]=.132*jet+Math.cos(a)*radius;
        sparks[i+1]=-u*thrust*(jet?.53:.85);
        sparks[i+2]=Math.sin(a)*radius;
      }
      exhaust.attributes.position.needsUpdate=true;
    }
    fumes.forEach((p,i)=>{
      const a=i*2.4,age=t-.06*(i%10),u=clamp(age/1.65);
      p.visible=fly && !reduced && u>0 && u<1;
      if(!p.visible)return;
      const r=.07+u*(.54+.06*(i%4));
      p.position.set(Math.cos(a)*r,.16+u*.16,.74*Math.sin(a)*r);
      p.scale.setScalar(.15+.48*u);p.material.opacity=.46*Math.sin(u*Math.PI);
    });
    portal.forEach((mesh,i)=>{
      const u=(t*.68+i/portal.length)%1;
      mesh.visible=fly && !reduced && t>1.14;
      if(!mesh.visible)return;
      mesh.position.set(launch.position.x+height*.15,1.58-1.36*u,-.16);
      mesh.scale.setScalar(.65+u*.86);
      mesh.material.opacity=.48*Math.sin(Math.PI*u)*height;
    });
    const ascent=height*(parked?0:1);
    city.scale.y=Math.max(.18,1-ascent*.78);
    sunMesh.position.x=sunGlow.position.x=compact?.21:.72;
    sunMesh.position.y=sunGlow.position.y=compact?1.23:1.22+height*.11;
    sign.obj.visible=!active;
    board.position.set(compact?-.075:-.68,compact?1.53:.857,compact?-.45:-.117);
    board.scale.setScalar(compact?.688:1);
    board.rotation.set(-.07,compact?0:.13,0);
    meter.scale.x=.91*(flight?Math.max(.07,1-1/flight.multiplier):.07);
    meter.position.x=(meter.scale.x-.91)/2;
    meter.material=kit.light(crash?pink:cyan);
    header.write(!flight?'AFTERBURN':ended?crash?'ENGINE CUT':'CASHED OUT':'ENGINE LIVE',crash?pink:cyan,null);
    display.write((flight?.multiplier??1).toFixed(2)+'×',crash?pink:fly?cyan:white,null);
    detail.write(!flight?'LAUNCH  /  CASH OUT':ended?(ended.net>=0?'+':'')+ended.net+' CHIPS':'RETURN   '+flight.payout+' CHIPS',gold,null);
    const blast=crash && age<1.65 && !reduced;
    trails.visible=blast || (fly && !reduced);
    flash.visible=shock.visible=!!blast;
    if(blast){
      flash.position.set(ship.position.x+launch.position.x,ship.position.y,-.08);shock.position.copy(flash.position);
      flash.scale.setScalar(1.8*Math.exp(-age*4));shock.rotation.x=1.09;shock.scale.setScalar(.35+age*3.8);
      shock.visible=age<.59;
    }
    if(trails.visible){
      paths.forEach(({a,x,z,velocity},i)=>{
        if(blast){
          const r=age*velocity*1.35;
          bit.position.set(flash.position.x+Math.cos(a)*r,flash.position.y+Math.sin(a)*r-.89*age*age,flash.position.z+Math.sin(i*4)*r*.28);
          bit.scale.set(.014,.04+.13*(i%4)/4,.013).multiplyScalar(1-age/1.65);
          bit.rotation.set(age*3,0,a-1.57);
        }else{
          const u=(t*velocity*.93+i*.618)%1;
          bit.position.set(x,1.98*(1-u),z);
          bit.rotation.set(0,0,-.16*rise);bit.scale.set(.003,.025+.14*rise*velocity,.003);
        }
        trails.setMatrixAt(i,bit.matrix.compose(bit.position,bit.quaternion,bit.scale));
      });
      trails.instanceMatrix.needsUpdate=true;
    }
  }
  return {update,enter(){active=true;},setFlight(f,outcome){flight=f;ended=outcome;},
    exit(){flight=null;ended=null;active=false;}};
}
