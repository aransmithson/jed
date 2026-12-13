// Articulated counter attendant, modelled in counter-local coordinates (+Z faces the player).
export function makeAttendant(T, root, sprite) {
  const skins = '#b77755', lips = '#864638', hair = '#3e3039', silver = '#786471';
  const shirt = '#277582', trim = '#eaa878', collar = '#1a4756';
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
    const m=mesh(parent,new T.ShapeGeometry(shape),color,0,0,.174);m.material.side=T.DoubleSide;return m;
  }
  const body=new T.Group();body.position.set(.06,0,-.47);root.add(body);
  form(body,shirt,[[.90,.21,.13],[1.07,.23,.16],[1.31,.25,.174],[1.46,.295,.167],[1.51,.25,.125],[1.54,.105,.10]],0,0,0);
  oval(body,skins,0,1.56,0,.088,.12,.093);
  polygon(body,'#ecdfbd',[[-.107,1.50],[0,1.36],[.094,1.50]]);
  for(const side of [-1,1]){
    polygon(body,collar,[[side*.082,1.527],[side*.157,1.486],[side*.087,1.397],[side*.010,1.451]]);
    seam(body,trim,[[side*.195,1.454,.122],[side*.173,1.38,.135],[side*.173,1.29,.136]],.006);
  }
  for(const y of [1.34,1.265,1.19])oval(body,'#e4d4b9',0,y,.173,.009,.009,.004);
  const badge=sprite(256,96,ctx=>{
    ctx.fillStyle='#f3ddaf';ctx.fillRect(0,0,256,96);ctx.fillStyle='#55334c';ctx.textAlign='center';
    ctx.font='bold 56px monospace';ctx.fillText('RAY',128,70);
  });
  const tag=new T.Mesh(new T.PlaneGeometry(.093,.037),new T.MeshBasicMaterial({map:badge}));tag.position.set(-.106,1.365,.16);tag.rotation.y=-.22;body.add(tag);
  const head=new T.Group();head.position.set(0,1.79,.025);body.add(head);
  form(head,skins,[[-.205,.037,.055,.026],[-.182,.092,.095,.023],[-.12,.119,.119,.012],[-.045,.145,.137,.004],[.052,.151,.146],[.134,.14,.132],[.185,.09,.087],[.20,.001,.001]],0,0,0);
  oval(head,hair,0,.111,-.037,.155,.115,.135);
  const eyes=[];
  for(const side of [-1,1]){
    oval(head,skins,side*.145,-.005,0,.032,.047,.029);
    oval(head,'#945b47',side*.156,-.006,.022,.014,.025,.01);
    oval(head,hair,side*.136,.054,-.018,.026,.071,.052);
    const eye=new T.Group();eye.position.set(side*.061,.027,.14);head.add(eye);eyes.push(eye);
    oval(eye,'#f7e3ca',0,0,0,.028,.012,.009);
    oval(eye,'#3f302e',0,.001,.009,.010,.010,.004);
    oval(eye,'#fff3d6',-.003,.004,.013,.003,.003,.002);
    oval(head,hair,side*.062,.063,.133,.046,.012,.012).rotation.z=side*.10;
    // Amber acetate aviators: open rims keep the eyes legible under the neon.
    const rx=side*.064;
    seam(head,'#693e35',[[rx-.050,.045,.156],[rx-.037,.061,.156],[rx+.036,.061,.156],[rx+.051,.042,.154],[rx+.041,.001,.153],[rx+.012,-.013,.158],[rx-.031,-.011,.158],[rx-.047,.007,.156]],.007,true);
    seam(head,'#ce955d',[[side*.111,.039,.142],[side*.145,.038,.072],[side*.155,.020,.003]],.006);
    oval(head,'#48303a',side*.040,-.075,.140,.046,.014,.015).rotation.z=-side*.13;
  }
  seam(head,'#c59566',[[-.018,.037,.155],[0,.046,.168],[.018,.037,.155]],.006);
  oval(head,skins,0,-.006,.142,.027,.048,.028);
  oval(head,'#bd8061',0,-.034,.163,.037,.025,.025);
  seam(head,lips,[[-.041,-.106,.123],[0,-.112,.143],[.04,-.102,.124]],.004);
  // Silver-streaked waves and a curved two-tone arcade visor.
  const coiffure = form(head,hair,[[.111,.152,.145,-.006],[.147,.162,.15,-.005],
    [.184,.151,.144,-.014],[.211,.131,.12,-.013],[.235,.085,.087,-.008],[.248,.003,.003]],0,0,0);
  coiffure.rotation.z=-.085;
  // A single swept forelock, with fine silver comb lines following the same flow.
  oval(head,hair,-.037,.167,.092,.118,.042,.067).rotation.z=.29;
  for(let i=0;i<5;i++){
    const x=i*.018;
    seam(head,i%2?silver:'#61505b',[[.088-x*.22,.204+x*.2,.087],
      [.043-x*.75,.211+x*.13,.108],[-.038-x*.6,.185+x*.15,.143-x*.22],
      [-.105-x*.22,.154+x*.12,.111-x*.28]],.0025);
  }
  const band=mesh(head,new T.CylinderGeometry(.159,.159,.040,40,1,true),'#206b76',0,.110,0);band.scale.z=.94;
  oval(head,'#f29272',0,.111,.111,.168,.015,.120).rotation.x=.08;
  oval(head,'#285866',0,.118,.111,.165,.012,.117).rotation.x=.08;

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
    return (x,y,z)=>{
      // Hand destinations are in counter space; a bent elbow stays outboard of the torso.
      wrist.set(x-body.position.x,y,z-body.position.z);
      elbow.copy(shoulder).lerp(wrist,.51);
      elbow.x+=side*.086;elbow.y-=.115;
      hem.copy(shoulder).lerp(elbow,.89);seamEnd.copy(hem).lerp(elbow,.28);
      link(upper,shoulder,hem);link(cuff,hem,seamEnd);link(fore,seamEnd,wrist);
      hand.position.copy(wrist);
    };
  }
  const receive=arm(-1), give=arm(1);
  return {
    pose(t,reach,pass,sweep) {
      const breath=Math.sin(t*1.75)*.003;
      const blink=t%4.9;
      eyes.forEach(eye=>eye.scale.y=blink<.14?Math.max(.1,Math.abs(blink-.07)/.07):1);
      head.rotation.x=.022+reach*.16+sweep*.15+breath;
      head.rotation.y=.07-reach*.22+sweep*.22;
      head.position.y=1.79+breath;
      receive(-.21-.10*reach-.19*pass,1.207+.107*reach+.22*pass,-.14+.37*reach+.07*pass);
      give(.36+.24*sweep,1.205+.12*sweep,-.135+.24*sweep);
    }
  };
}
