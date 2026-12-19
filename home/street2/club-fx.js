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
  const hose=new T.CatmullRomCurve3([new T.Vector3(.14,-.88,-.5),new T.Vector3(.21,-.28,-.43),
    new T.Vector3(.13,-.128,-.28),new T.Vector3(.055,-.054,-.16)]);
  mouthpiece.add(new T.Mesh(new T.TubeGeometry(hose,25,.014,10,false),glove));
  for(const t of [.67,.75,.87,.92]){
    const p=hose.getPoint(t);part(mouthpiece,p.x,p.y,p.z,.018,.016,.018,kit.lit(t===.87?'#59ffe1':'#efbc6d'));
  }
  const rings=new T.Group();scene.add(rings);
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
  let kind='',elapsed=10,count=0;
  const axis=new T.Vector3(),right=new T.Vector3();
  function start(action){
    kind=action;elapsed=0;count=0;
    for(const cloud of clouds)cloud.visible=false;
  }
  function update(dt,camera,reduced){
    elapsed+=dt;
    const puff=kind==='smoke'||kind==='hookah';
    if(!puff)return;
    for(let i=0;i<clouds.length;i++){
      const ob=clouds[i],age=elapsed-.83-i*.34;
      if(age<0 || age>2.45 || (reduced && i>0)){ob.visible=false;continue;}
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
  }
  function render(renderer,wallet,reduced){
    const inhale=kind==='hookah' && elapsed<1.12;
    if(!wallet.bong && !inhale)return;
    eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
    const draw=(kind==='smoke'||inhale) && elapsed<1.1;
    const lift=draw&&!reduced?Math.sin(elapsed*Math.PI/1.1):0;
    mouthpiece.visible=inhale;grip.visible=!inhale;
    mouthpiece.position.set(.055*(1-lift),-.053*(1-lift),0);
    pipe.userData.load.visible=wallet.bud==='packed'||(kind==='smoke'&&elapsed<.5);
    const scale=Math.min(.74,.89*eye.aspect);
    grip.scale.setScalar(scale);
    grip.position.set(Math.min(.46,.235*eye.aspect)*(1-.81*lift),-.378+lift*.052+(1-scale/.74)*.204,-.82+lift*.36);
    grip.rotation.set(.17+lift*.91,-.65,-.19+lift*.12);
    if(kind==='pack'&&elapsed<.5&&!reduced)grip.rotation.z+=.26*Math.sin(elapsed*6.28);
    const auto=renderer.autoClear;
    renderer.autoClear=false;renderer.clearDepth();renderer.render(stage,eye);renderer.autoClear=auto;
  }
  return {start,update,render,rings,get elapsed(){return elapsed;},get kind(){return kind;}};
}
