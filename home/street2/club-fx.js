const exhaleAt=2.65, coughs=[3.96,4.52];
export const ripDuration=5.08;
const cues=[[.57,'spark'],[.94,'draw'],[exhaleAt,'exhale'],...coughs.map(at=>[at,'cough'])];
function ease(time,start,end){
  const t=Math.min(1,Math.max(0,(time-start)/(end-start)));
  return t*t*(3-2*t);
}

// The thumb and wheel move together, then the same free hand covers the mouth.
function makeLighter(T,kit,grip,part,glove,skin){
  const wrist=new T.Group(),casework=new T.Group(),fire=new T.Group();
  wrist.name='Lighter hand';casework.name='Pocket lighter';fire.name='Jet flame';
  grip.add(wrist);wrist.add(casework);casework.add(fire);
  const {box,solid,lit}=kit;
  box(-.018,-.068,0,.057,.101,.034,solid('#15675e'),casework);
  box(-.018,-.119,0,.058,.009,.035,solid('#ba925a'),casework);
  box(-.018,-.024,0,.059,.031,.036,solid('#c2adb1'),casework);
  for(const x of [-.041,-.031,-.021])box(x,-.023,.019,.005,.009,.002,glove,casework);
  box(-.018,-.068,.018,.042,.008,.002,lit('#68ffe8'),casework).rotation.z=.33;
  const wheel=new T.Mesh(new T.CylinderGeometry(.013,.013,.019,10),solid('#55445a'));
  wheel.rotation.x=Math.PI/2;wheel.position.set(-.036,-.007,0);casework.add(wheel);
  part(wrist,-.080,-.093,-.018,.062,.058,.047,glove);
  part(wrist,-.151,-.148,.008,.084,.056,.055,glove).rotation.z=.57;
  const forearm=new T.Vector3(-.55,-.44,.24),cuff=new T.Vector3(-.144,-.136,.004);
  const sleeve=new T.Mesh(new T.CylinderGeometry(.057,.094,forearm.length(),12),solid('#302c4b'));
  sleeve.position.copy(cuff).addScaledVector(forearm,.5);
  sleeve.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),forearm.normalize());
  wrist.add(sleeve);
  const seam=new T.Mesh(new T.CylinderGeometry(.062,.063,.016,12),solid('#36776f'));
  seam.position.copy(cuff).addScaledVector(forearm,.032);
  seam.quaternion.copy(sleeve.quaternion);wrist.add(seam);
  for(let i=0;i<3;i++)part(wrist,-.044,-.060-i*.019,.019,.036,.010,.018,i===0?skin:glove);
  const thumb=part(wrist,-.060,-.032,.020,.037,.017,.019,skin);
  const flameShape=new T.LatheGeometry([[0,0],[.006,.008],[.009,.026],[.007,.045],[.003,.060],[0,.077]].map(([r,y])=>new T.Vector2(r,y)),12);
  fire.add(new T.Mesh(flameShape,lit('#ff972a')));
  const core=new T.Mesh(flameShape,lit('#fff0a5'));core.scale.set(.68,.72,.68);core.position.z=.005;fire.add(core);
  const jet=new T.Mesh(flameShape,lit('#70ceff'));jet.scale.set(.56,.30,.56);jet.position.z=.008;fire.add(jet);
  const contact=new T.Vector3(.061,-.021,-.036);
  fire.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),contact.clone().normalize());
  const sparks=[];
  for(let i=0;i<5;i++)sparks.push(part(casework,0,0,0,.0017,.007,.0017,lit('#ffe19a')));
  return function pose(t,bowl,cough,reduced){
    const strike=t>=0 && t<1.90;
    wrist.visible=strike || (t>=coughs[0]-.18 && t<coughs[1]+.37);
    if(!wrist.visible)return;
    casework.visible=strike;
    if(!strike){
      const cover=ease(t,coughs[0]-.18,coughs[0]+.03)*(1-ease(t,coughs[1]+.13,coughs[1]+.37));
      wrist.position.set(-.62+.58*cover,.08+.30*cover+.09*cough,.22+.18*cover);
      wrist.rotation.z=-.55*cover;
      return;
    }
    const approach=ease(t,0,.55)*(1-ease(t,1.39,1.90)),flick=ease(t,.47,.60);
    wrist.position.copy(bowl).sub(contact);
    wrist.position.x-=.53*(1-approach);wrist.position.y-=.27*(1-approach);
    wrist.rotation.z=.38*(1-approach);
    thumb.rotation.z=.7-.62*flick;
    thumb.position.y=-.023-.018*flick;
    wheel.rotation.y=flick*1.9;
    fire.visible=t>=.57 && t<1.43;
    fire.scale.y=(.93+(reduced?0:.065*Math.sin(t*32)))*ease(t,.57,.64)*(1-ease(t,1.36,1.43));
    const age=(t-.57)/.14;
    for(let i=0;i<sparks.length;i++){
      const spark=sparks[i];spark.visible=!reduced && age>=0 && age<1;
      spark.position.set((i-2)*.021*age,.012+(.045+i%2*.03)*age,.012);
      spark.rotation.z=(2-i)*.47;
    }
  };
}

// Billows are emitted from the mouth in world space. Turning away leaves
// the old smoke behind, even while the next breath is still being emitted.
function makePlume(T,kit,parent){
  const mist=kit.sprite(128,128,c=>{
    for(let i=0;i<17;i++){
      const a=i*2.4,r=(23+9*Math.sin(3*a))*Math.sqrt(i/17),x=64+r*Math.cos(a),y=64+r*Math.sin(a);
      const g=c.createRadialGradient(x-4,y-5,1,x,y,18+i%12);
      g.addColorStop(0,'rgba(255,252,246,.60)');g.addColorStop(.44,'rgba(224,220,244,.27)');
      g.addColorStop(.74,'rgba(153,165,192,.15)');g.addColorStop(1,'rgba(213,225,249,0)');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    }
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<5;i++){
      const x=66+21*Math.cos(i*2.1),y=65+17*Math.sin(i*2.1);
      const gap=c.createRadialGradient(x,y,0,x,y,13);
      gap.addColorStop(0,'rgba(0,0,0,.68)');gap.addColorStop(1,'transparent');
      c.fillStyle=gap;c.fillRect(0,0,128,128);
    }
    c.globalCompositeOperation='source-over';
  });
  mist.magFilter=T.LinearFilter;
  const times=[0,.11,.23,.36,.50,.66,.80].map(s=>exhaleAt+s).concat(coughs);
  const packets=times.map((at,i)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:mist,color:i%2?'#ded6ec':'#cddfea',transparent:true,depthWrite:false}));
    sprite.name='Exhaled billow';sprite.visible=false;parent.add(sprite);
    return {at,sprite,origin:new T.Vector3(),direction:new T.Vector3()};
  });
  const side=new T.Vector3();
  return {
    clear(){for(const {sprite} of packets)sprite.visible=false;},
    update(t,camera,reduced){
      for(const [i,{at,sprite,origin,direction}] of packets.entries()){
        const age=t-at,short=i>=times.length-2,life=short?1.13:2.32;
        if(age<0 || age>=life || (reduced && i%3!==0 && !short)){sprite.visible=false;continue;}
        if(!sprite.visible){
          camera.getWorldDirection(direction);
          side.set(-direction.z,0,direction.x).normalize();
          origin.copy(camera.position).addScaledVector(direction,.32);origin.y-=.105;
          direction.addScaledVector(side,.12*Math.sin(i*2.4)).normalize();
        }
        sprite.visible=true;
        const drift=reduced?.48:age;
        sprite.position.copy(origin).addScaledVector(direction,drift*(short?1.05:1.65));
        sprite.position.y+=.11*drift+.09*drift*drift;
        const size=(short?.28:.37)+(short?.73:1.31)*drift;
        sprite.scale.set(size*1.19,size,1);
        sprite.material.rotation=i*2.4+drift*.17;
        sprite.material.opacity=(short?.58:.72)*ease(age,0,.16)*(1-ease(age,.32,life));
      }
    }
  };
}

// A separate near pass keeps the glass in hand instead of clipping through
// the bar. Exhaled particles, by contrast, stay in world space as you turn.
export function clubEffects(T,scene,kit,glass){
  const stage=new T.Scene(),eye=new T.PerspectiveCamera(53,1,.015,3);
  const grip=new T.Group(),pipe=glass.bong(),mouthpiece=new T.Group();
  const sun=new T.DirectionalLight('#ffb07a',2.6);sun.position.set(1,3,2);
  stage.add(grip,mouthpiece,sun,new T.HemisphereLight('#a1f5ff','#d26789',2.5));
  grip.add(pipe);
  const glove=kit.solid('#222039'),skin=kit.solid('#b66c50');
  const oval=new T.SphereGeometry(1,12,9);
  function part(group,x,y,z,w,h,d,material){
    const obj=new T.Mesh(oval,material);obj.position.set(x,y,z);obj.scale.set(w,h,d);group.add(obj);return obj;
  }
  part(grip,.094,.106,-.037,.054,.075,.077,glove);
  part(grip,.178,.037,.035,.064,.063,.142,glove).rotation.set(.52,.72,0);
  for(let i=0;i<4;i++){
    part(grip,.065,.071+i*.022,.06,.057,.014,.022,i===3?skin:glove).rotation.y=.32;
  }
  const lighter=makeLighter(T,kit,grip,part,glove,skin);
  const load=pipe.userData.load,bowl=new T.Vector3();
  // Only the player's charge should glow, not the shelf models sharing its material.
  load.material=load.material.clone();
  const ember=new T.Color('#ff5512'),cold=load.material.emissive.clone();
  const milk=new T.Mesh(new T.CylinderGeometry(.026,.027,.241,20),new T.MeshBasicMaterial({
    color:'#e5e1ea',transparent:true,depthWrite:false,opacity:0}));
  milk.position.y=.33;pipe.add(milk);
  const hose=new T.CatmullRomCurve3([new T.Vector3(.14,-.88,-.5),new T.Vector3(.21,-.28,-.43),
    new T.Vector3(.13,-.128,-.28),new T.Vector3(.055,-.054,-.16)]);
  mouthpiece.add(new T.Mesh(new T.TubeGeometry(hose,25,.014,10,false),glove));
  for(const t of [.67,.75,.87,.92]){
    const p=hose.getPoint(t);part(mouthpiece,p.x,p.y,p.z,.018,.016,.018,kit.lit(t===.87?'#59ffe1':'#efbc6d'));
  }
  const rings=new T.Group();scene.add(rings);
  const plume=makePlume(T,kit,rings);
  const dust=kit.sprite(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#ffffff');g.addColorStop(.48,'#efedff7f');g.addColorStop(1,'#fff0');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  // Rings consist of turbulent translucent billows, not a solid white tyre.
  const halo=new T.BufferGeometry(),positions=new Float32Array(96*3);
  for(let i=0;i<96;i++){
    const a=i*2.4,r=1+.09*Math.cos(i*1.8)+.06*Math.sin(13*a);
    positions.set([Math.cos(a)*r,Math.sin(a)*r,.13*Math.sin(5*a)],3*i);
  }
  halo.setAttribute('position',new T.BufferAttribute(positions,3));
  const clouds=Array.from({length:3},(_,i)=>{
    const ob=new T.Points(halo,new T.PointsMaterial({color:i%2?'#c3e7fa':'#ececff',map:dust,
      size:.078,transparent:true,depthWrite:false,opacity:.34}));
    ob.visible=false;rings.add(ob);return ob;
  });
  let kind='',elapsed=10,count=0,playCue;
  const axis=new T.Vector3(),right=new T.Vector3();
  function start(action,sound){
    kind=action;elapsed=0;count=0;playCue=sound;
    plume.clear();
    for(const cloud of clouds)cloud.visible=false;
  }
  function update(dt,camera,reduced){
    const previous=elapsed;elapsed+=dt;
    const puff=kind==='smoke'||kind==='hookah';
    if(!puff || previous>6)return false;
    if(kind==='smoke'){
      for(const [at,cue] of cues)if(previous<at && elapsed>=at)playCue?.(cue);
      plume.update(elapsed,camera,reduced);
    }
    for(let i=0;i<clouds.length;i++){
      const ob=clouds[i],age=elapsed-(kind==='smoke'?exhaleAt+.26:.83)-i*.34;
      if(age<0 || age>2.45 || ((reduced||kind==='smoke') && i>0)){ob.visible=false;continue;}
      if(i>=count){
        count=i+1;
        camera.getWorldDirection(axis);axis.y=Math.max(-.12,axis.y*.6);axis.normalize();
        right.set(-axis.z,0,axis.x).normalize();
        ob.userData.from=camera.position.clone().addScaledVector(axis,.31).addScaledVector(right,.066*(i-1));
        ob.userData.from.y-=.092;
        ob.userData.axis=axis.clone();ob.quaternion.copy(camera.quaternion);
      }
      ob.visible=true;
      const t=reduced?.44:age;
      ob.position.copy(ob.userData.from).addScaledVector(ob.userData.axis,t*.94);
      ob.position.y+=t*.21+t*t*.104;
      ob.scale.setScalar(.047+t*.173);
      ob.material.size=.046+.088*t;
      ob.material.opacity=.37*Math.pow(1-age/2.45,1.38);
      if(!reduced)ob.rotateZ(dt*.32);
    }
    const breath=kind==='smoke'?exhaleAt:.83;
    return previous<breath && elapsed>=breath;
  }
  function render(renderer,wallet,reduced){
    const inhale=kind==='hookah' && elapsed<1.12;
    if(!wallet.bong && !inhale)return;
    eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
    const t=kind==='smoke'?elapsed:-1;
    const present=ease(t,0,.48)*(1-ease(t,2.12,2.65));
    const lift=inhale?(reduced?0:Math.sin(elapsed*Math.PI/1.1)):ease(t,.98,1.76)*(1-ease(t,2.16,2.65));
    let cough=0;
    for(const at of coughs)cough+=ease(t,at-.06,at+.07)*(1-ease(t,at+.07,at+.29));
    if(reduced)cough*=.22;
    mouthpiece.visible=inhale;grip.visible=!inhale;
    mouthpiece.position.set(.055*(1-lift),-.053*(1-lift),0);
    load.visible=wallet.bud==='packed'||(t>=0&&t<2.35);
    const heat=ease(t,.66,.97)*(1-ease(t,1.97,2.32));
    load.material.emissive.copy(cold).lerp(ember,heat);
    load.scale.setScalar(1-.52*ease(t,1.40,2.35));
    pipe.rotation.y=-1.60*present;
    bowl.copy(load.position).applyQuaternion(pipe.quaternion);
    lighter(t,bowl,cough,reduced);
    const fill=ease(t,1.03,1.83)*(1-ease(t,2.0,2.25));
    milk.visible=fill>0;milk.material.opacity=.76*fill;
    const scale=Math.min(.74,.89*eye.aspect);
    grip.scale.setScalar(scale);
    grip.position.set(Math.min(.46,.235*eye.aspect)*(1-.81*lift),-.378+lift*.052+(1-scale/.74)*.204,-.82+lift*.36);
    grip.rotation.set(.17+lift*.91,-.65,-.19+lift*.12);
    grip.position.y+=.057*present-.037*cough;
    grip.position.z+=.085*present;
    grip.rotation.z+=.12*present-.14*cough;
    if(kind==='pack'&&elapsed<.5&&!reduced)grip.rotation.z+=.26*Math.sin(elapsed*6.28);
    const auto=renderer.autoClear;
    renderer.autoClear=false;renderer.clearDepth();renderer.render(stage,eye);renderer.autoClear=auto;
  }
  return {start,update,render,rings,get elapsed(){return elapsed;},get kind(){return kind;}};
}
