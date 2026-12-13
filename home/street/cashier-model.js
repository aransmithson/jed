// Articulated counter attendant, modelled in counter-local coordinates (+Z faces the player).
export function makeAttendant(T, root, sprite) {
  const skins = '#b77755', lips = '#864638', hair = '#24243b', silver = '#66718c';
  const shirt = '#292b59', trim = '#40dbda', collar = '#17182b';
  const materials = new Map(), ball = new T.SphereGeometry(1, 22, 16), block = new T.BoxGeometry();
  function mesh(parent, geo, color, x=0,y=0,z=0) {
    if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.72}));
    const m=new T.Mesh(geo,materials.get(color));m.position.set(x,y,z);parent.add(m);return m;
  }
  function oval(parent,color,x,y,z,w,h,d) {
    const m=mesh(parent,ball,color,x,y,z);m.scale.set(w,h,d);return m;
  }
  // Stacked oval cross sections give the cheeks, jaw, shoulders and waist distinct silhouettes.
  function form(parent,color,rings,x,y,z) {
    const verts=[], indices=[], segments=32;
    for(const [height,rx,rz,offset=0] of rings) {
      for(let i=0;i<segments;i++) {
        const a=i*2*Math.PI/segments;verts.push(rx*Math.sin(a),height,offset+rz*Math.cos(a));
      }
    }
    for(let j=0;j<rings.length-1;j++) for(let i=0;i<segments;i++){
      const a=j*segments+i,b=j*segments+(i+1)%segments;
      indices.push(a,b,a+segments,b,b+segments,a+segments);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
    return mesh(parent,g,color,x,y,z);
  }
  function seam(parent,color,points,r=.006,closed=false){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
    return mesh(parent,new T.TubeGeometry(curve,closed?36:18,r,6,closed),color);
  }
  function polygon(parent,color,pts) {
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    const m=mesh(parent,new T.ShapeGeometry(shape),color,0,0,color===collar ? .178 : .174);m.material.side=T.DoubleSide;return m;
  }
  const body=new T.Group();body.position.set(.06,0,-.47);root.add(body);
  body.name='Jed';
  form(body,shirt,[[.90,.21,.13],[1.07,.23,.16],[1.31,.25,.174],[1.46,.295,.167],[1.51,.25,.125],[1.54,.105,.10]],0,0,0);
  oval(body,skins,0,1.56,0,.088,.12,.093);
  polygon(body,'#ecdfbd',[[-.107,1.50],[0,1.36],[.094,1.50]]);
  for(const side of [-1,1]){
    polygon(body,collar,[[side*.082,1.527],[side*.157,1.486],[side*.087,1.397],[side*.010,1.451]]);
    seam(body,trim,[[side*.195,1.454,.122],[side*.173,1.38,.135],[side*.173,1.29,.136]],.006);
  }
  // Slanted colour blocks, a chrome zipper and an embroidered lightning flash.
  for(const side of [-1,1]){
    polygon(body,trim,[[side*.252,1.436],[side*.212,1.478],[side*.133,1.399],[side*.148,1.373]]);
    polygon(body,'#e44f83',[[side*.22,1.477],[side*.199,1.489],[side*.123,1.415],[side*.132,1.404]]);
  }
  polygon(body,'#ffbb61',[[.099,1.349],[.036,1.284],[.077,1.291],[.055,1.239],[.124,1.315],[.084,1.304]]);
  seam(body,'#aba3b3',[[.012,1.373,.174],[.005,1.276,.179],[-.002,1.16,.166]],.003);
  const zip=mesh(body,block,'#d7bc92',.012,1.352,.18);zip.scale.set(.012,.028,.006);
  const badge=sprite(256,96,ctx=>{
    ctx.fillStyle='#151729';ctx.fillRect(0,0,256,96);ctx.strokeStyle='#52e4db';ctx.lineWidth=6;ctx.strokeRect(4,4,248,88);ctx.fillStyle='#fff0be';ctx.textAlign='center';
    ctx.font='italic 900 72px Arial';ctx.fillText('JED',128,76);
  });
  const tag=new T.Mesh(new T.PlaneGeometry(.139,.052),new T.MeshBasicMaterial({map:badge}));tag.position.set(-.108,1.322,.171);tag.rotation.y=-.22;body.add(tag);
  const head=new T.Group();head.position.set(0,1.79,.025);body.add(head);head.name='Jed head';head.rotation.order='YXZ';
  form(head,skins,[[-.205,.037,.055,.026],[-.182,.092,.095,.023],[-.12,.119,.119,.012],[-.045,.145,.137,.004],[.052,.151,.146],[.134,.14,.132],[.185,.09,.087],[.20,.001,.001]],0,0,0);
  oval(head,hair,0,.111,-.037,.155,.115,.135);
  const eyes=[], pupils=[];
  for(const side of [-1,1]){
    oval(head,skins,side*.145,-.005,0,.032,.047,.029);
    oval(head,'#945b47',side*.156,-.006,.022,.014,.025,.01);
    oval(head,hair,side*.136,.054,-.018,.026,.071,.052);
    const eye=new T.Group();eye.position.set(side*.061,.027,.14);head.add(eye);eyes.push(eye);
    oval(eye,'#f7e3ca',0,0,0,.028,.012,.009);
    const pupil=new T.Group();pupil.name='Jed pupil';eye.add(pupil);pupils.push(pupil);
    oval(pupil,'#396861',0,.001,.008,.012,.010,.004);
    oval(pupil,'#221f2b',0,.001,.011,.007,.008,.003);
    oval(pupil,'#fff3d6',-.003,.004,.013,.003,.003,.002);
    oval(head,hair,side*.062,.063,.133,.046,.012,.012).rotation.z=side*.10;
    // Slim neon wireframes leave the moving irises visible.
    const rx=side*.064;
    seam(head,'#209baf',[[rx-.050,.045,.156],[rx-.037,.061,.156],[rx+.036,.061,.156],[rx+.051,.042,.154],[rx+.041,.001,.153],[rx+.012,-.013,.158],[rx-.031,-.011,.158],[rx-.047,.007,.156]],.007,true);
    seam(head,'#daac62',[[side*.111,.039,.142],[side*.145,.038,.072],[side*.155,.020,.003]],.006);
    oval(head,'#413440',side*.029,-.074,.138,.031,.008,.008).rotation.z=-side*.12;
  }
  seam(head,'#c59566',[[-.018,.037,.155],[0,.046,.168],[.018,.037,.155]],.006);
  oval(head,skins,0,-.006,.142,.027,.048,.028);
  oval(head,'#bd8061',0,-.034,.163,.037,.025,.025);
  seam(head,lips,[[-.044,-.101,.123],[-.006,-.109,.142],[.030,-.103,.134],[.045,-.094,.121]],.004);
  // High swept quiff, silver temple streaks and padded cassette-deck headphones.
  // Shape the entire pompadour as one swept crown, dropping the hairline behind the ears.
  function crownPoint(a,u) {
    const front=(Math.cos(a)+1)/2, arch=Math.sin(u*Math.PI/2);
    const hairline=-.062+.181*front**2+.018*Math.sin(2*a)*front;
    const width=Math.cos(u*Math.PI/2)*(1+.13*Math.sin(u*Math.PI));
    return [
      .160*width*Math.sin(a)-.045*arch,
      hairline+(.267-hairline)*arch,
      .149*width*Math.cos(a)+.046*Math.sin(Math.PI*u)*front-.013
    ];
  }
  const crown=[], faces=[], around=44, rows=12;
  for(let row=0;row<=rows;row++) for(let i=0;i<around;i++){
    crown.push(...crownPoint(i*2*Math.PI/around,row/rows));
    if(row===rows) continue;
    const a=row*around+i,b=row*around+(i+1)%around;
    faces.push(a,b,a+around,b,b+around,a+around);
  }
  const scalp=new T.BufferGeometry();
  scalp.setAttribute('position',new T.Float32BufferAttribute(crown,3));scalp.setIndex(faces);scalp.computeVertexNormals();mesh(head,scalp,hair);
  for(let i=0;i<7;i++){
    const points=[];
    for(let j=0;j<=9;j++){
      const u=j/9, a=-1.54+i*.35+.85*u;
      points.push(crownPoint(a,.04+.77*u));
    }
    seam(head,i===1 || i===2?silver:'#433952',points,.0022);
  }
  const bandPath=[[-.166,.010,-.052],[-.164,.157,-.058],[-.104,.262,-.056],
    [.018,.281,-.053],[.127,.238,-.054],[.163,.140,-.055],[.166,.010,-.052]];
  seam(head,collar,bandPath,.018);
  seam(head,trim,bandPath.map(([x,y,z])=>[x,y+.009,z+.009]),.004);
  for(const side of [-1,1]){
    oval(head,collar,side*.155,.005,-.044,.043,.081,.069);
    oval(head,'#514862',side*.179,.008,-.044,.032,.070,.061);
    oval(head,trim,side*.202,.008,-.044,.011,.050,.045);
    oval(head,collar,side*.208,.008,-.044,.010,.037,.033);
    oval(head,'#ffb654',side*.215,.008,-.044,.007,.015,.014);
  }

  const axis=new T.Vector3(0,1,0), direction=new T.Vector3();
  function arm(side) {
    const upper=mesh(body,new T.CylinderGeometry(.078,.094,1,20),shirt);
    const cuff=mesh(body,new T.CylinderGeometry(.076,.080,1,20),trim);
    const fore=mesh(body,new T.CylinderGeometry(.045,.061,1,18),skins);
    const shoulder=new T.Vector3(side*.234,1.425,0);
    oval(body,shirt,shoulder.x,shoulder.y,shoulder.z,.097,.086,.092);
    const elbow=new T.Vector3(), wrist=new T.Vector3(), hem=new T.Vector3(), seamEnd=new T.Vector3();
    const hand=new T.Group();body.add(hand);
    oval(hand,skins,0,0,0,.048,.029,.061);
    for(let i=0;i<4;i++) oval(hand,skins,(i-1.5)*.019,-.009,.053,.011,.014,.035-Math.abs(i-1.5)*.005);
    oval(hand,skins,-side*.042,.003,.032,.018,.018,.033).rotation.y=-side*.45;
    function link(part,a,b) {
      direction.subVectors(b,a);part.scale.y=direction.length();
      part.position.copy(a).lerp(b,.5);part.quaternion.setFromUnitVectors(axis,direction.normalize());
    }
    const pinned=new T.Vector3();
    return (x,y,z,contact)=>{
      // Hand destinations are in counter space; a bent elbow stays outboard of the torso.
      wrist.set(x-body.position.x,y,z-body.position.z);
      // At rest the arms turn with the shoulders. While exchanging, pin the working
      // hand to the note or payout tray (specified in counter space).
      pinned.copy(wrist).applyAxisAngle(axis,-body.rotation.y);
      wrist.lerp(pinned,contact);
      elbow.copy(shoulder).lerp(wrist,.51);
      elbow.x+=side*.086;elbow.y-=.115;
      hem.copy(shoulder).lerp(elbow,.89);seamEnd.copy(hem).lerp(elbow,.28);
      link(upper,shoulder,hem);link(cuff,hem,seamEnd);link(fore,seamEnd,wrist);
      hand.position.copy(wrist);
    };
  }
  const receive=arm(-1), give=arm(1);
  const viewer=new T.Vector3(), eyeTarget=new T.Vector3();
  const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const clamp=T.MathUtils.clamp;
  let trackedPitch = 0;
  return {
    watch(worldPoint,dt) {
      root.worldToLocal(viewer.copy(worldPoint));
      const dx=viewer.x-body.position.x, dz=viewer.z-body.position.z;
      const yaw=Math.atan2(dx,dz);
      // The shirt follows more slowly than the face. Shortest-arc turning lets Jed
      // swivel right around rather than snapping or twisting his neck at the rear.
      const shoulderTarget=yaw-.54*Math.sin(yaw);
      body.rotation.y+=angleDelta(body.rotation.y,shoulderTarget)*(-Math.expm1(-4*dt));
      const neckYaw=clamp(angleDelta(body.rotation.y,yaw),-1.14,1.14);
      const pitch=clamp(Math.atan2(1.817-viewer.y,Math.max(.08,Math.hypot(dx,dz))),-.55,.62);
      const headStep=-Math.expm1(-10*dt);
      head.rotation.y+=(neckYaw-head.rotation.y)*headStep;
      trackedPitch+=(pitch-trackedPitch)*headStep;
      head.rotation.x=trackedPitch;
      head.rotation.z=-.045*Math.sin(head.rotation.y);
      head.worldToLocal(eyeTarget.copy(worldPoint));
      for(let i=0;i<eyes.length;i++){
        const origin=eyes[i].position;
        const eyeYaw=Math.atan2(eyeTarget.x-origin.x,eyeTarget.z-origin.z);
        const eyePitch=Math.atan2(eyeTarget.y-origin.y,Math.hypot(eyeTarget.x-origin.x,eyeTarget.z-origin.z));
        pupils[i].position.set(.012*Math.sin(clamp(eyeYaw,-1.15,1.15)),.005*Math.sin(clamp(eyePitch,-.78,.78)),0);
      }
    },
    pose(t,reach,pass,sweep,idleTime=0,greeting=0) {
      const breath=Math.sin(t*1.75)*.003;
      const blink=t%4.9;
      eyes.forEach(eye=>eye.scale.y=blink<.14?Math.max(.1,Math.abs(blink-.07)/.07):1);
      const sway = Math.sin(idleTime*.86);
      const fidgetPhase = idleTime % 9;
      // A short pair of fingertip taps, with a longer pause between bursts.
      const tapping = fidgetPhase > 5 && fidgetPhase < 5.65;
      const tap = tapping ? .027 * Math.sin((fidgetPhase-5)*Math.PI/.65) * Math.sin((fidgetPhase-5)*Math.PI/.325)**2 : 0;
      head.position.set(.018*sway,1.79+breath-.014*greeting,.025+.012*Math.sin(idleTime*.74));
      head.rotation.x=trackedPitch+.19*greeting;
      receive(-.21-.10*reach-.19*pass,1.207+.107*reach+.22*pass,-.14+.37*reach+.07*pass,Math.min(1,reach+pass));
      give(.36+.24*sweep+.023*sway,1.205+.12*sweep+tap,-.135+.24*sweep,sweep);
    }
  };
}
