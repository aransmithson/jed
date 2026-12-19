// Copper Spur house bartender. All animation uses one station-local frame:
// +Z points from his boots toward the guest; a glass is anchored at its base.
const turn = Math.PI * 2;
const barTop = 1.07;
const slideEnd = 1.85;
const sipLength = 1.05;
const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => { t = clamp(t); return t*t*(3-2*t); };
const mix = (a,b,t) => a+(b-a)*t;

// Rigid colored pieces are combined once per moving joint, including all of
// the hat stitches and face detail. Nothing that animates joins the room batch.
export function workshop(T) {
  const paint = new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.055});
  const sphere = new T.SphereGeometry(1,16,12);
  const box = new T.BoxGeometry(1,1,1);
  const colors = new Map();
  const transform = new T.Object3D(), normal = new T.Matrix3();
  const v = new T.Vector3(), n = new T.Vector3();
  function casting() {
    const p=[], norm=[], rgb=[], indices=[];
    function add(geo,code,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0) {
      if (!colors.has(code)) colors.set(code,new T.Color(code));
      const color=colors.get(code), offset=p.length/3;
      transform.position.set(x,y,z); transform.scale.set(sx,sy,sz);
      transform.rotation.set(rx,ry,rz); transform.updateMatrix();
      normal.getNormalMatrix(transform.matrix);
      const point=geo.attributes.position, face=geo.attributes.normal;
      for(let i=0;i<point.count;i++) {
        v.fromBufferAttribute(point,i).applyMatrix4(transform.matrix); p.push(v.x,v.y,v.z);
        n.fromBufferAttribute(face,i).applyNormalMatrix(normal); norm.push(n.x,n.y,n.z);
        rgb.push(color.r,color.g,color.b);
      }
      if(geo.index) for(const i of geo.index.array) indices.push(offset+i);
      else for(let i=0;i<point.count;i++) indices.push(offset+i);
    }
    function oval(color,x,y,z,rx,ry,rz,tilt=0) {add(sphere,color,x,y,z,rx,ry,rz,0,0,tilt);}
    function block(color,x,y,z,w,h,d,tilt=0) {add(box,color,x,y,z,w,h,d,0,0,tilt);}
    // Rings bottom to top: y, half width, half depth, forward offset.
    function rings(color,rows,shape,sides=32) {
      const verts=[],idx=[];
      for(const [y,rx,rz,cz=0] of rows) {
        for(let j=0;j<sides;j++) {
          const a=j*turn/sides;
          verts.push(...(shape ? shape(y,rx,rz,cz,a) : [Math.sin(a)*rx,y,cz+Math.cos(a)*rz]));
        }
      }
      for(let r=1;r<rows.length;r++) for(let j=0;j<sides;j++){
        const a=(r-1)*sides+j,b=(r-1)*sides+(j+1)%sides;
        idx.push(a,b,a+sides,b,b+sides,a+sides);
      }
      const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      geo.setIndex(idx); geo.computeVertexNormals(); add(geo,color);
    }
    function cord(color,points,radius) {
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      add(new T.TubeGeometry(curve,Math.max(6,points.length*3),radius,6,false),color);
    }
    function finish(name) {
      const g=new T.BufferGeometry();
      for(const [key,list] of [['position',p],['normal',norm],['color',rgb]]) {
        g.setAttribute(key,new T.Float32BufferAttribute(list,3));
      }
      g.setIndex(indices); const mesh=new T.Mesh(g,paint);mesh.name=name; return mesh;
    }
    return {add,oval,block,rings,cord,finish};
  }
  return casting;
}

const dark='#34231f', leather='#563623', edging='#dbad69';
const shirt='#b8653c', shirtLight='#dd8550', vest='#305452', flesh='#b97851', faceLight='#d3986d';

function cowboy(T,cast) {
  const torso=cast(),head=cast(),belt=cast();
  torso.rings(vest,[[-.01,.11,.085],[.01,.177,.117],[.15,.179,.126],[.32,.203,.142],[.425,.216,.132],[.46,.198,.11],[.49,.091,.079]]);
  torso.rings(shirt,[[.44,.10,.09],[.465,.12,.097],[.51,.085,.085],[.53,.066,.066]]);
  torso.rings(flesh,[[.48,.064,.06],[.62,.062,.065]]);
  torso.block(shirtLight,0,.266,.139,.076,.339,.014);
  torso.oval(leather,0,.186,.16,.006,.066,.006);
  torso.oval('#67bdb5',0,.349,.158,.023,.028,.012);
  for(const s of [-1,1]) {
    torso.cord(edging,[[s*.101,.47,.078],[s*.082,.41,.126],[s*.048,.353,.144],[s*.045,.22,.144],[s*.067,.074,.13]],.006);
    torso.cord('#e8bf79',[[s*.19,.392,.065],[s*.148,.374,.110],[s*.127,.348,.128],[s*.096,.365,.135]],.0045);
    torso.cord(leather,[[s*.068,.475,.087],[s*.049,.41,.135],[0,.354,.149],[s*.013,.28,.151],[s*.018,.214,.153]],.004);
    torso.block(edging,s*.019,.202,.154,.007,.028,.008,s*.13);
    for(let i=0;i<3;i++)torso.oval(edging,s*.055,.12+i*.059,.14,.006,.006,.004);
  }
  belt.rings('#4a3e38',[[-.11,.14,.10],[.05,.165,.122],[.13,.165,.12]]);
  belt.rings(leather,[[.04,.169,.123],[.093,.17,.124]]);
  belt.oval(edging,0,.067,.126,.047,.029,.009);
  belt.oval('#977147',0,.067,.138,.036,.021,.005);

  // Angular cheeks, a high nose bridge, curled salt-and-pepper moustache.
  head.rings(faceLight,[[-.147,.032,.061,.005],[-.122,.074,.084,.008],[-.075,.096,.101],[-.003,.108,.109],[.070,.107,.111,-.006],[.131,.084,.096,-.011],[.146,.04,.052,-.012]]);
  head.oval('#9b6144',0,-.091,.091,.038,.005,.009);
  head.oval(flesh,0,-.008,.101,.021,.047,.020);head.oval(faceLight,0,-.039,.119,.027,.019,.023);
  for(const s of [-1,1]){
    head.oval(flesh,s*.105,-.011,0,.021,.038,.021,-s*.15);
    head.oval('#774732',s*.119,-.009,.003,.005,.020,.012);
    head.oval('#432c22',s*.032,-.064,.105,.043,.014,.013,s*.12);
    head.oval('#6a4835',s*.024,-.058,.114,.027,.006,.005,s*.17);
    head.cord('#432c22',[[s*.042,-.065,.105],[s*.067,-.066,.091],[s*.073,-.056,.084]],.007);
    head.cord(dark,[[s*.021,.032,.112],[s*.045,.038,.105],[s*.071,.034,.091]],.009);
    head.oval('#563c2f',s*.091,-.014,.037,.011,.041,.019,s*.14);
  }
  const eyes=cast();
  for(const s of [-1,1]){
    eyes.oval('#f2d9b2',s*.045,0,.103,.021,.008,.007);
    eyes.oval('#4a342c',s*.044,0,.11,.009,.008,.004);
    eyes.oval('#fff1d4',s*.041,.003,.114,.003,.002,.002);
  }
  // Upcurled edges, a cattleman crease and an oval brass clasp give the
  // silhouette its shape from the aisle, not just when seen head-on.
  const brim=(y,rx,rz,cz,a)=>[rx*Math.sin(a),y+.065*Math.pow(Math.sin(a),4)*Math.max(0,(rx-.10)/.145)-.016*Math.pow(Math.cos(a),6),rz*Math.cos(a)+cz];
  head.rings('#a96c38',[[.087,.002,.002],[.088,.108,.126],[.079,.192,.182],[.072,.246,.220],[.084,.247,.22],[.093,.19,.181],[.10,.107,.124]],brim,64);
  head.rings('#e4ac60',[[.075,.247,.221],[.081,.248,.222],[.085,.246,.22]],brim,64);
  head.rings('#bd8249',[[.09,.122,.142],[.126,.121,.137],[.188,.11,.117],[.215,.105,.107],[.237,.096,.099],[.246,.077,.076],[.228,.045,.058],[.219,.001,.001]],
    (y,rx,rz,cz,a)=>[rx*Math.sin(a),y-.016*Math.cos(a)**4*Math.max(0,(y-.13)/.11),rz*Math.cos(a)-.009],48);
  head.rings(dark,[[.099,.124,.143,-.009],[.123,.124,.14,-.009],[.132,.12,.138,-.009]]);
  head.rings(edging,[[.108,.125,.144,-.009],[.114,.124,.143,-.009]]);
  head.oval(edging,0,.118,.136,.016,.010,.005);
  const root=new T.Group(), body=torso.finish('Embroidered waistcoat'), face=head.finish('Cattleman hat and face'), pupils=eyes.finish('Eyes');
  face.add(pupils);pupils.position.y=.006; body.add(face);face.position.set(0,.665,.014);
  const waist=belt.finish('Belt and buckle');waist.position.y=.90;root.add(waist,body);
  // Only the boots and trousers show below either end of the bar.
  for(const s of [-1,1]){
    const leg=cast();leg.oval('#393736',0,.53,0,.10,.49,.102);leg.oval(dark,0,.116,.06,.09,.112,.15);
    const trouser=leg.finish('Trousers');trouser.position.set(s*.113,0,0);root.add(trouser);
  }

  const down=new T.Vector3(0,-1,0);
  const along=new T.Vector3(),elbow=new T.Vector3(),delta=new T.Vector3();
  function arm(s){
    const a=cast(),b=cast(),h=cast();
    a.rings(shirt,[[-.305,.064,.064],[-.244,.074,.071],[-.105,.085,.084],[-.018,.088,.091],[.04,.068,.071],[.068,.032,.037]]);
    a.rings(shirtLight,[[-.303,.065,.066],[-.285,.075,.077],[-.25,.077,.073]]);
    b.rings(flesh,[[-.259,.039,.038],[-.233,.043,.041],[-.123,.054,.057],[-.028,.059,.066],[.022,.052,.053]]);
    b.rings(shirtLight,[[-.044,.064,.069],[-.033,.068,.074],[.033,.064,.062]]);
    h.oval(faceLight,0,0,.004,.046,.054,.035,s*.18);
    // Bent fingertips turn around the front of the neck, cloth or glass.
    for(let j=0;j<4;j++) h.oval(faceLight,-s*(.018+.004*Math.sin(j)),.034-j*.022,.026,.041-j*.002,.011,.016,-s*.15);
    h.oval(flesh,s*.036,.026,.017,.019,.034,.019,s*.56);
    const upper=a.finish('Rolled sleeve'), fore=b.finish('Forearm'), hand=h.finish('Hand');
    root.add(upper,fore,hand);
    const start=new T.Vector3(),goal=new T.Vector3();
    function segment(mesh,from,to,length) {
      mesh.position.copy(from);delta.subVectors(to,from);
      mesh.scale.y=delta.length()/length;mesh.quaternion.setFromUnitVectors(down,delta.normalize());
    }
    return (x,y,z,roll=0)=>{
      start.set(s*.214,.431,0).applyQuaternion(body.quaternion).add(body.position);
      goal.set(x,y,z);
      along.subVectors(goal,start);
      const distance=Math.max(.001,along.length());along.divideScalar(distance);
      const d=Math.min(.557,distance),toBend=(.301**2-.259**2+d*d)/(2*d);
      elbow.set(s*.79,-.93,-.47);
      elbow.addScaledVector(along,-elbow.dot(along)).normalize().multiplyScalar(Math.sqrt(Math.max(.0001,.301**2-toBend**2)));
      elbow.addScaledVector(along,toBend).add(start);
      segment(upper,start,elbow,.30);segment(fore,elbow,goal,.259);
      hand.position.copy(goal);hand.rotation.set(.06,s*.32,roll);
    };
  }
  return {root,body,face,pupils,right:arm(-1),left:arm(1)};
}

function glassFactory(T,cast) {
  const facets=12, clear=new T.MeshStandardMaterial({color:'#e6f6f0',roughness:.12,metalness:.18,transparent:true,opacity:.24,depthWrite:false});
  const edge=new T.MeshStandardMaterial({color:'#e7ebd6',roughness:.2,metalness:.45});
  const whiskey=new T.MeshStandardMaterial({color:'#bf5c17',emissive:'#632800',emissiveIntensity:.27,roughness:.26});
  const top=new T.MeshStandardMaterial({color:'#e49636',roughness:.19});
  const frost=new T.MeshStandardMaterial({color:'#eed8a3',transparent:true,opacity:.71,roughness:.23});
  const outline=new T.LatheGeometry([[.001,0],[.050,0],[.055,.008],[.062,.115],[.061,.123],[.056,.123],[.053,.109],[.047,.014]].map(([x,y])=>new T.Vector2(x,y)),facets);
  const hoop=new T.TorusGeometry(.059,.0024,6,36), pour=new T.CylinderGeometry(.056,.050,.072,facets);
  const ice=new T.BoxGeometry(.035,.032,.032), surface=new T.CircleGeometry(.056,facets);
  const cut=cast();
  for(let i=0;i<facets;i++){
    const a=i*turn/facets;
    cut.cord(i%3?'#c2b796':'#ffe9b7',[[Math.sin(a)*.053,.009,Math.cos(a)*.053],
      [Math.sin(a)*.056,.037,Math.cos(a)*.056]],.0013);
  }
  const ribs=cut.finish('Cut crystal flutes');
  const lime=cast();
  lime.oval('#558840',0,0,0,.027,.027,.0045);
  lime.oval('#c5cd71',0,0,.0044,.024,.024,.0015);
  lime.oval('#94b853',0,0,.006,.021,.021,.001);
  for(let i=0;i<7;i++){
    const a=i*turn/7;
    lime.cord('#e6e4a7',[[0,0,.007],[Math.sin(a)*.020,Math.cos(a)*.020,.007]],.00065);
  }
  const wheel=lime.finish('Lime wheel');
  return (filled=true)=>{
    const group=new T.Group(),liquid=new T.Group(),icePile=new T.Group();
    const shell=new T.Mesh(outline,clear);shell.renderOrder=3;group.add(shell,ribs.clone());
    for(const [y,scale] of [[.12,1],[.009,.875]]){
      const rim=new T.Mesh(hoop,edge);rim.position.y=y;rim.rotation.x=Math.PI/2;rim.scale.setScalar(scale);group.add(rim);
    }
    const beverage=new T.Mesh(pour,whiskey);beverage.position.y=.046;liquid.add(beverage);
    const meniscus=new T.Mesh(surface,top);meniscus.rotation.x=-Math.PI/2;meniscus.position.y=.0825;liquid.add(meniscus);
    for(const [x,y,z,a] of [[-.017,.003,-.009,.3],[.017,0,.011,-.63]]){
      const cube=new T.Mesh(ice,frost);cube.position.set(x,y,z);cube.rotation.set(.31,a,.2);cube.renderOrder=2;icePile.add(cube);
    }
    const garnish=wheel.clone();garnish.position.set(-.047,.123,-.029);garnish.rotation.set(.11,-.46,-.21);
    liquid.visible=icePile.visible=garnish.visible=filled;group.add(liquid,icePile,garnish);
    function setLevel(fraction){
      liquid.scale.y=fraction;
      icePile.position.y=.032+.049*fraction;
    }
    setLevel(1);
    return {group,setLevel};
  };
}

function makeBottle(cast) {
  const b=cast(), glass='#427457';
  // Origin is at the grip, not at the bar top; spinning about the centre of
  // mass during the free flight doesn't change the release or catch points.
  b.rings(glass,[[-.168,.002,.002],[-.168,.046,.045],[-.15,.049,.048],[-.008,.05,.048],[.018,.047,.044],[.053,.018,.018],[.099,.016,.016],[.105,.021,.02],[.119,.02,.02]]);
  b.rings('#e9cc8a',[[-.13,.051,.049],[-.058,.051,.049]]);
  b.rings('#783d2d',[[-.119,.052,.050],[-.115,.052,.050],[-.115,.050,.049]]);
  b.rings(edging,[[.108,.021,.02],[.124,.021,.02],[.125,.001,.001]]);
  b.oval('#8d452e',0,-.093,.05,.017,.020,.003);b.oval('#f4c06e',0,-.093,.054,.009,.014,.002);
  return b.finish('Copper Spur bottle');
}

function makeCloth(cast) {
  const c=cast();c.oval('#edddbc',0,-.018,0,.061,.072,.034,-.19);
  c.oval('#e2cda7',-.025,-.070,0,.032,.054,.016,-.2);
  c.cord('#904b37',[[-.044,-.084,.010],[-.030,-.091,.015],[-.005,-.09,.008]],.0025);
  return c.finish('Striped polishing cloth');
}

function makeHeld(T,cast,makeGlass) {
  const stage=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.02,3);
  const hand=cast();
  // Glove and fingers are on the far/right side; the front stays readable.
  hand.oval('#976043',.062,-.016,.002,.043,.078,.047,-.40);
  hand.oval('#ad7250',.051,.018,-.017,.024,.061,.026,-.31);
  for(let j=0;j<3;j++) hand.oval('#bd815b',.043,.040-j*.024,.035,.034,.012,.017,.20);
  hand.oval('#493a37',.092,-.105,.016,.06,.083,.054,-.4);
  const glass=makeGlass(),grip=new T.Group();
  grip.add(glass.group,hand.finish('Guest hand'));stage.add(grip);
  stage.add(new T.HemisphereLight('#fff1cf','#93795f',1.65));
  const key=new T.DirectionalLight('#ffedbe',2.2);key.position.set(-1,2,2);stage.add(key);
  const fill=new T.DirectionalLight('#bbdcff',1.05);fill.position.set(2,.7,-1);stage.add(fill);
  return {stage,camera,grip,setLevel:glass.setLevel};
}

export function buildSaloonService(T,scene,kit) {
  const cast=workshop(T),man=cowboy(T,cast),makeGlass=glassFactory(T,cast);
  const bottle=makeBottle(cast),cloth=makeCloth(cast),polished=makeGlass(false).group,sold=makeGlass();
  polished.name='Polishing glass';sold.group.name='Ordered tumbler';
  const stream=new T.Mesh(new T.CylinderGeometry(.004,.003,1,6),
    new T.MeshStandardMaterial({color:'#e89b3f',emissive:'#6a2d07',roughness:.24}));
  stream.name='Pour';stream.visible=false;
  const root=man.root;
  root.name='Copper Spur bartender';root.position.set(17.5,0,27.64);root.rotation.y=Math.PI;
  root.add(bottle,cloth,polished,sold.group,stream);scene.add(root);root.visible=false;
  const r=new T.Vector3(),l=new T.Vector3(),park=new T.Vector3(-.29,barTop+.168,.68);
  const idleGlass=new T.Vector3(.26,barTop,.64);
  const v0=new T.Vector3(),v1=new T.Vector3(),up=new T.Vector3(0,1,0);
  let time=0,order=Infinity,sipping=Infinity,held,waiting=false,idleTime=0;
  function serve(){order=0;waiting=true;idleTime=0;}
  function sip(){sipping=0;}

  function positionBody(lean,nod,look,reduced) {
    const breath=reduced?0:Math.sin(time*2.1);
    man.body.position.set(.009*breath,.951+.004*breath,.03);
    man.body.rotation.set(lean,look*.15,.008*breath,'YXZ');
    man.face.rotation.set(nod-lean*.65,look,.016*breath,'YXZ');
    man.pupils.scale.y=time%3.8<.12 ? Math.max(.08,Math.abs(time%3.8-.06)/.06) : 1;
  }
  function homeProps() {
    bottle.position.copy(park);bottle.rotation.set(0,0,0);
    polished.position.copy(idleGlass);polished.rotation.set(0,0,0);
    cloth.visible=false;stream.visible=false;polished.visible=true;
    r.set(-.29,1.17,.37);l.set(.26,1.15,.36);
  }
  function idle(reduced) {
    const t=idleTime%9.3;
    positionBody(.09,.07,0,reduced);homeProps();
    if(reduced)return;
    if(t<4.25) {
      // Pick up, cock the wrist, release, then absorb the catch and set down.
      const take=ease(t/.64),wind=ease((t-.65)/.58),launch=ease((t-1.23)/.26);
      const flight=clamp((t-1.49)/.78),catchDown=ease((t-2.27)/.24);
      const reset=ease((t-2.77)/.95),home=ease((t-3.74)/.51);
      const x=-.29+.09*wind-.22*flight, y=1.27+.175*wind-.10*Math.sin(Math.PI*wind)+.12*launch-.047*catchDown;
      const z=mix(.50,.37,wind);
      bottle.position.set(mix(park.x,x,take),mix(park.y,y,take),mix(park.z,z,take));
      bottle.position.lerp(park,reset);
      r.copy(bottle.position);r.x-=.033;r.z-=.017;
      // The wrist stays down in the toss; the bottle alone follows the arc.
      if(flight>0 && flight<1) {
        r.x=mix(-.225,-.453,ease(flight));r.y-=.10*Math.sin(Math.PI*flight);
        bottle.position.y+=.57*4*flight*(1-flight);
      }
      bottle.rotation.z=-.25*Math.sin(Math.PI*wind)+turn*flight;
      r.lerp(v0.set(-.29,1.17,.37),home);
      l.set(.25,1.16+.06*Math.sin(Math.PI*flight),.38);
      man.face.rotation.x-=.23*Math.sin(Math.PI*flight);man.face.rotation.y+=.15*wind*(1-reset);
    } else {
      const u=t-4.25,lift=ease(u/.69)*(1-ease((u-3.95)/.65));
      const rub=ease((u-.56)/.43)*(1-ease((u-3.44)/.51));
      const beat=(u-.60)*8,stroke=Math.sin(beat)*rub;
      polished.position.lerp(v0.set(.10,1.31,.40),lift);
      polished.rotation.set(-.27*lift,.62*stroke,.13*lift);
      cloth.visible=lift>.05;
      l.set(polished.position.x+.047,polished.position.y+.045,polished.position.z-.012);
      l.lerp(v0.set(.26,1.15,.36),1-lift);
      r.lerp(v0.set(polished.position.x-.036+.014*stroke,polished.position.y+.12+.014*stroke,polished.position.z+.023),lift);
      cloth.position.copy(r);cloth.position.x+=.016;cloth.rotation.z=.25+.34*stroke;
      man.face.rotation.x+=.24*lift;man.face.rotation.y+=.09*lift;
    }
  }
  function servePose(reduced) {
    const t=order,tilt=ease((t-.09)/.25)*(1-ease((t-.70)/.29));
    const reach=ease(t/.27)*(1-ease((t-.95)/.27));
    positionBody(.12+.19*reach,.065+.17*reach,-.10*reach,reduced);homeProps();
    const g=sold.group;
    const push=ease((t-.89)/.30);
    const travel=clamp((t-1.19)/(slideEnd-1.19));
    const glide=1-(1-travel)**2;
    // Start by the near end of his right hand, then coast independently.
    g.position.set(mix(.10,.06,push)*(1-glide),barTop,mix(.62,.75,push)+.63*glide);
    g.rotation.set(0,-.18*glide,0);
    const level=.08+.92*ease((t-.19)/.57);
    sold.setLevel(level);
    bottle.position.lerp(v0.set(-.049,1.34,.57),reach);
    bottle.rotation.z=-1.99*tilt;
    stream.visible=tilt>.72;
    if(stream.visible){
      v0.set(0,.125,0).applyQuaternion(bottle.quaternion).add(bottle.position);
      v1.copy(g.position);v1.y+=.083*level;
      stream.position.lerpVectors(v0,v1,.5);
      v0.sub(v1);stream.scale.set(tilt,v0.length(),tilt);
      stream.quaternion.setFromUnitVectors(up,v0.normalize());
    }
    // Hold the body of the bottle under its centre while its neck leans
    // across the glass. The other palm cups and then pushes the tumbler.
    r.copy(bottle.position);r.x-=.027;r.z-=.018;
    l.set(g.position.x+.048,barTop+.063,g.position.z-.035);
    if(t>1.19) {
      l.set(.107,barTop+.07,.70).lerp(v0.set(.26,1.15,.36),ease((t-1.19)/.45));
    }
  }
  function update(dt,visible,reduced,glassState) {
    dt=Math.max(0,dt);time+=dt;sipping+=dt;order+=dt;
    // Actual callers supply persisted inventory, even when its value is
    // undefined (empty). Dropping outside never resets a running order.
    if(arguments.length>=4)waiting=glassState==='counter';
    root.visible=Boolean(visible);
    if(!visible)return;
    const serving=order<slideEnd;
    sold.group.visible=waiting;
    if(serving && waiting)servePose(reduced);
    else {
      idleTime+=dt;idle(reduced);
      sold.group.position.set(0,barTop,1.38);sold.group.rotation.set(0,-.18,0);
      sold.setLevel(1);
    }
    man.right(r.x,r.y,r.z,order<1.22 ? -.28 : -.10);
    man.left(l.x,l.y,l.z,.11);
  }
  function render(renderer,holding,reduced) {
    if(holding){ waiting=false;sold.group.visible=false; }
    if(!holding && sipping>=sipLength)return;
    held??=makeHeld(T,cast,makeGlass);
    const {camera,stage,grip,setLevel}=held;
    const aspect=renderer.domElement.clientWidth/Math.max(1,renderer.domElement.clientHeight);
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
    const p=clamp(sipping/sipLength);
    const lift=ease(p/.39)*(1-ease((p-.63)/.37)), compact=Math.min(1,aspect/1.05);
    const move=reduced ? .33 : 1;
    const scale=(.9+.10*compact)*Math.min(1,aspect*1.38);
    grip.scale.setScalar(scale);
    grip.position.set(mix(.20*aspect,.035,lift*move),mix(-.216,-.10,lift*move),mix(-.61,-.28,lift*move));
    if(!holding && p>.63)grip.position.y-=.22*ease((p-.63)/.37);
    grip.rotation.set(.09+lift*.91*move,-.20,.12+.06*lift);
    setLevel(sipping<sipLength ? 1-.94*ease((p-.37)/.37) : 1);
    const auto=renderer.autoClear;renderer.autoClear=false;
    renderer.clearDepth();renderer.render(stage,camera);renderer.autoClear=auto;
  }
  return {serve,sip,update,render};
}
