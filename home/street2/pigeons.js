// Homes sit outside the two pedestrian tracks, clear of the traffic lanes.
// [perch height, perch depth, [home X, home Z, perch X] ...]
const colonies = [
  // Arcade coping, west end of the cinema marquee and Night Line canopy.
  [4.705, 2.10, [-1.12,5.65,-3.73], [-.42,5.95,-1.52], [.24,5.64,1.07], [1.01,5.83,3.50]],
  [4.30, 3.33, [7.14,5.80,7.85], [7.93,5.64,9.28], [8.69,5.90,10.78]],
  [3.57, 14.33, [-5.98,13.12,-8.36], [-5.23,13.48,-6.21], [-4.53,12.94,-4.03]],
  // Relax window, opposite end of the marquee and the east station benches.
  [4.67, 2.21, [-14.88,5.70,-16.36], [-13.95,5.87,-13.02], [-13.23,5.63,-11.65]],
  [4.30, 3.33, [14.34,5.63,13.90], [15.24,5.91,15.86]],
  [3.57, 14.33, [5.68,12.95,4.29], [6.41,13.48,6.94], [7.49,13.19,9.14]],
  // Shuttered bays on both footways approaching the west and east tunnels.
  [4.375, 2.22, [-22.21,5.67,-23.70], [-21.44,5.86,-20.95], [-20.57,5.68,-19.12]],
  [4.375, 2.22, [22.99,5.78,21.51], [23.74,5.62,24.96]],
  [4.375, 14.18, [-24.34,12.91,-25.09], [-23.48,13.24,-23.26]],
  [4.375, 14.18, [19.44,13.16,18.72], [20.35,12.81,20.42], [21.89,13.31,22.12]],
];
const floor = .028, tau = Math.PI*2;
const {sin,cos,atan2} = Math;
function smooth(a,b,t) {
  const u = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}

// All colonies share one skin, including the eyes and toes.
// Sections are drawn in their joint's local space; +Z is the bird's nose.
function makeFlock(T, scene) {
  const points=[], colors=[], indices=[], joints=[], weights=[], bones=[], hackles=[];
  const paint = new T.Color();
  function joint(parent) {
    const bone = new T.Bone();
    bone.slot = bones.length;
    bones.push(bone);
    parent?.add(bone);
    return bone;
  }
  // Elliptical rings: distance along axis, offset, two radii, dye, lateral offset.
  function loft(bone,axis,rows,n=8) {
    const start=points.length/3;
    for (const [d,offset,ru,rv,color,lateral=0,sheen=0] of rows) {
      paint.set(color);
      for (let i=0;i<n;i++) {
        const a=i*tau/n, u=cos(a)*ru, v=sin(a)*rv;
        if (axis==='z') points.push(u+lateral,v+offset,d);
        else if (axis==='y') points.push(u+lateral,d,offset-v);
        else points.push(axis*d,lateral+u,offset+axis*v);
        colors.push(paint.r,paint.g,paint.b);
        hackles.push(sheen);
        joints.push(bone.slot,0,0,0); weights.push(1,0,0,0);
      }
    }
    const end=start+(rows.length-1)*n;
    for(let row=start;row<end;row+=n) for(let i=0;i<n;i++) {
      const a=row+i,b=row+(i+1)%n;
      indices.push(a,b,a+n,b,b+n,a+n);
    }
    for(let i=1;i<n-1;i++) indices.push(start,start+i+1,start+i,end,end+i,end+i+1);
  }

  function pigeon(id) {
    const root=joint(), body=joint(root), head=joint(body);
    const [silver,slate,bar] = [
      [0xdde6ef,0x8795b1,0x283247], [0xb8c7d7,0x697897,0x222639],
      [0xf6ede5,0xc0b9bd,0x505066], [0x99a7c0,0x535975,0x171a2a],
    ][id%4];
    // The broad dark tail band, pearl rump and deep, rounded keel.
    loft(body,'z',[
      [-.229,-.056,.041,.004,bar],[-.20,-.051,.047,.009,bar],
      [-.193,-.049,.047,.010,slate],[-.105,-.028,.036,.020,slate],
      [-.077,-.020,.029,.018,silver],
    ]);
    loft(body,'z',[
      [-.137,-.030,.028,.014,slate],[-.094,-.018,.048,.038,silver],
      [-.044,-.009,.066,.060,silver],[.022,0,.074,.074,slate],
      [.068,.010,.063,.069,slate],[.101,.024,.043,.048,0x67527a],
      [.113,.027,.018,.025,0x534269],
    ],12);
    // Violet breast into green hackles, blue-grey crown and pale waxy cere.
    loft(head,'y',[
      [-.014,0,.057,.055,0x655576],[.026,.005,.058,.053,0x9f66a5,0,1],
      [.045,.012,.052,.049,0x456e82,0,1],[.061,.020,.045,.042,0x38b39d,0,1],
      [.077,.026,.040,.040,0x376176],[.094,.032,.040,.044,0x465674],
      [.113,.033,.037,.040,0x596886],[.130,.030,.025,.027,0x667893],
      [.136,.029,.010,.011,0x8092ae],
    ],12);
    loft(head,'z',[
      [.062,.086,.017,.014,0x3a3945],[.083,.086,.014,.012,0x554853],
      [.108,.080,.007,.007,0x262637],[.119,.073,.002,.002,0x151b2a],
    ]);
    loft(head,'z',[[.065,.095,.012,.009,0xf9ecde],[.081,.096,.013,.009,0xe7dbcf],
      [.090,.091,.011,.004,0xc9b7b5]]);

    const sides=[-1,1].map(s=>{
      const wing=joint(body), wrist=joint(wing), foot=joint(root);
      loft(head,s,[
        [.031,.048,.010,.010,0xe09250,.101],[.038,.048,.009,.009,0xffbd63,.101],
        [.039,.049,.006,.006,0x171523,.101],[.042,.049,.005,.005,0x121425,.101],
      ]);
      // Wing bars wrap around the coverts, so they stay visible both when
      // folded along the flank and when the wing rolls out on the upstroke.
      loft(wing,s,[
        [-.025,0,.008,.028,slate],[.004,0,.022,.057,silver],
        [.045,0,.027,.073,silver],[.067,-.004,.026,.075,silver],
        [.071,-.005,.026,.075,bar],[.085,-.006,.025,.074,bar],
        [.089,-.007,.024,.073,silver],[.110,-.009,.022,.071,silver],
        [.114,-.010,.021,.070,bar],[.129,-.012,.019,.068,bar],
        [.134,-.013,.018,.067,slate],[.150,-.015,.015,.063,slate],
      ],10);
      // Stagger the primary feathers and sweep their tips backwards.
      for(let j=0;j<6;j++) {
        const z=.034-j*.020, length=.186-.014*j-.0018*j*j;
        loft(wrist,s,[
          [-.015,z,.011,.017,slate],[length*.35,z-.010,.010,.021,slate],
          [length*.87,z-.039+.002*j,.006,.015,j%2?0x3a4660:bar],
          [length,z-.047+.003*j,.002,.005,bar],
        ],6);
      }
      const rose=0xe17583;
      loft(foot,'y',[[-.074,0,.005,.005,rose],[-.036,-.010,.006,.006,0xbd5667],
        [.012,.005,.010,.010,slate]],6);
      for(let j=-1;j<=1;j++) loft(foot,'z',[
        [-.009,-.073,.004,.004,rose],[.014,-.074,.004,.004,rose,j*.009],
        [j ? .031 : .043,-.076,.002,.002,0xb84e6a,j*.019],
      ],5);
      return {s,wing,wrist,foot};
    });
    return {root,body,head,sides};
  }
  function finish(birds) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('hackle',new T.Uint8BufferAttribute(hackles,1));
    // Nine joints per bird: a 29th bird would overflow an 8-bit index.
    const SkinIndex=bones.length>256 ? T.Uint16BufferAttribute : T.Uint8BufferAttribute;
    geo.setAttribute('skinIndex',new SkinIndex(joints,4));
    geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const plumage=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.06});
    // A neck feather turns from jade to violet as it glances past the eye.
    plumage.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float hackle; varying float vHackle;\n'+
        shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvHackle=hackle;');
      shader.fragmentShader='varying float vHackle;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float viewCos = max(0.,dot(normal,normalize(vViewPosition)));
        vec3 gloss = mix(vec3(.31,.065,.40),vec3(.015,.39,.29),smoothstep(.22,.81,viewCos));
        diffuseColor.rgb = mix(diffuseColor.rgb,gloss,.45*vHackle);
        totalEmissiveRadiance += diffuseColor.rgb*(.07+.10*vHackle);`);
    };
    const mesh=new T.SkinnedMesh(geo,plumage);
    mesh.name='District 07 / rock doves';
    mesh.add(...birds.map(b=>b.root));
    mesh.bind(new T.Skeleton(bones));
    // The bind pose is at the origin. Bound both ends of every flight once,
    // allowing for outstretched wings, the arc above the ledge and idle steps.
    const bounds=new T.Box3(), point=new T.Vector3();
    for(const b of birds) {
      bounds.expandByPoint(point.set(b.x,floor,b.z));
      bounds.expandByPoint(point.set(b.ledge,b.height,b.depth));
    }
    mesh.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    mesh.boundingSphere.radius+=1.1;
    scene.add(mesh);

    // The moon's shadow map is baked once, so animate a soft contact patch.
    const disc=new T.CircleGeometry(1,16);
    const rgba=new Float32Array(disc.attributes.position.count*4);
    rgba.set([.006,.008,.021,.82]);
    disc.setAttribute('color',new T.BufferAttribute(rgba,4));
    disc.rotateX(-Math.PI/2);
    const penumbra=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
    const shadows=new T.InstancedMesh(disc,penumbra,birds.length);
    shadows.boundingSphere=mesh.boundingSphere;
    scene.add(shadows);
    return shadows;
  }
  return {pigeon,finish};
}

export function buildPigeons(T,scene,{obstacles=[]}={}) {
  const model=makeFlock(T,scene), birds=[];
  const flocks=colonies.map(([height,depth,...spots])=>{
    const clear=spots.filter(([x,z])=>!obstacles.some(([left,right,front,back])=>
      x+.35>left && x-.35<right && z+.35>front && z-.35<back));
    const flock=clear.map(([x,z,ledge],i)=>{
      const id=birds.length;
      const bird={...model.pigeon(id),id,x,z,ledge,height,depth,
        state:'grounded',u:0,delay:0,phase:id*2.37+.41,clock:id*1.93,
        duration:1.14+.052*(id*3%5),size:1.04+.045*(id*3%4),order:i};
      birds.push(bird);
      return bird;
    });
    return {flock,alert:false,clear:0};
  });
  const shadows=model.finish(birds), patch=new T.Matrix4(), scale=new T.Vector3();

  // A food flight temporarily overrides the natural pose, not the colony's
  // alert state. Birds can return to a ledge if the player is still nearby.
  function feed(piece) {
    const point=piece.mesh.position;
    const nearest=birds.filter(b=>!b.meal).sort((a,b)=>
      a.root.position.distanceToSquared(point)-b.root.position.distanceToSquared(point)).slice(0,4);
    if(!nearest.length)return false;
    nearest.forEach((b,i)=>{
      const a=i*tau/nearest.length+piece.phase;
      const start=b.root.position.clone();
      const target=point.clone().set(point.x+.235*sin(a),floor,point.z+.235*cos(a));
      b.meal={start,target,piece,elapsed:-i*.072,travel:.42+start.distanceTo(target)/6.5};
    });
    return true;
  }

  function pose(b,t,dt,reduced) {
    const {root,body,head,u,phase}=b;
    const cycle=b.clock*.32, f=cycle%1;
    const progress=Math.floor(cycle)+smooth(.58,.96,f);
    const a=progress*tau/4+phase;
    const x=b.x+.123*sin(a), z=b.z+.070*cos(a);
    const walk=reduced ? 0 : sin(Math.PI*smooth(.58,.96,f));
    const step=tau*progress;
    let spread=smooth(0,.10,u)*(1-smooth(.84,1,u));
    let peck=b.state==='grounded' && !reduced ?
      Math.max(0,1-((f-.17)/.081)**2,1-((f-.34)/.062)**2)**2 : 0;
    const idle=reduced ? phase : t*2.28+phase;

    // A steep first beat clears the pedestrians before the birds cross their
    // path. Reversing u also lets a returning bird abort a landing in place.
    // Far-side homes sit close to the canopy: clear its lip before moving in.
    const across=smooth(b.depth>z ? .54 : .20,.96,u);
    const launch=b.depth<z ? z+(5.85-z)*smooth(0,.072,u) : z;
    const lift=u*(2.15-u*(.46+.69*u));
    let y=floor+(b.height-floor)*lift;
    root.position.set(x+(b.ledge-x)*u, y, launch+(b.depth-launch)*across);
    root.scale.setScalar(b.size);
    const dir=b.state==='returning' ? -1 : 1;
    const flyYaw=atan2((b.ledge-x)*dir,(b.depth-z)*dir*4*u*(1-u));
    const restYaw=u>.5 ? (b.depth>z ? Math.PI : 0)+.73*sin(phase) : atan2(.123*cos(a),-.070*sin(a));
    let yaw=spread>.17 ? flyYaw : restYaw;
    if (b.meal) {
      const m=b.meal;
      m.elapsed+=dt;
      const atFood=m.elapsed-m.travel;
      if(atFood>=0 && atFood<1.95) {
        root.position.copy(m.target);
        const food=m.piece.mesh.position;
        yaw=atan2(food.x-m.target.x,food.z-m.target.z);
        spread=0;peck=(.5-.5*cos(atFood*13.6))**2;
        if(atFood>.96 && peck>.7)m.piece.eaten=true;
      } else {
        const outbound=atFood<0;
        const ratio=outbound ? m.elapsed/m.travel : (atFood-1.95)/m.travel;
        const f=Math.max(0,Math.min(1,ratio));
        const origin=outbound?m.start:m.target,goal=outbound?m.target:root.position;
        const rise=Math.min(2.35,origin.distanceTo(goal)*.39);
        yaw=atan2(goal.x-origin.x,goal.z-origin.z);
        root.position.lerpVectors(origin,goal,smooth(0,1,f));
        root.position.y+=rise*4*f*(1-f);
        spread=smooth(0,.12,f)*(1-smooth(.76,1,f));peck=0;
        if(!outbound && f>=1)b.meal=null;
      }
      y=root.position.y;
    }
    const turn=yaw-root.rotation.y;
    root.rotation.y+=atan2(sin(turn),cos(turn))*(dt ? -Math.expm1(-dt*14) : 1);

    const beat=t*(reduced?19:40+b.id%4*1.8)+phase;
    const flap=(.17+sin(beat)*(reduced ? .46 : 1.06))*spread;
    const bob=.004*walk*sin(2*step)+.002*sin(idle)*(1-peck);
    body.position.set(0,.133+bob+.009*flap,0);
    body.rotation.set(.35*peck+spread*(dir*(u-.6)*.53-.09),0,-.15*sin(turn)*spread);
    head.position.set(0,.019+.003*sin(idle)*(1-peck),.052+.012*walk*cos(2*step));
    head.rotation.set(1.38*peck+.82*spread+.05*sin(idle)*(1-peck),
      .48*sin(idle*.67)*cos(idle*.37)*(1-peck)*(1-spread),.07*cos(idle)*(1-spread));
    for(const {s,wing,wrist,foot} of b.sides) {
      const fold=1-spread;
      wing.position.set(s*.053,.014,.056);
      wing.rotation.set(1.33*fold+.11*spread,s*(1.59*fold+.13*spread),s*(flap-.045*fold),'YZX');
      wing.scale.set(1-.14*fold,1,1-.21*fold);
      wrist.position.x=s*.141;
      wrist.rotation.set(0,s*(.14*spread-.4*fold),-s*(.48*cos(beat)*spread+.325*fold));
      wrist.scale.set(1-.26*fold,1,1-.36*fold);
      foot.position.set(s*.026,.079+.019*walk*Math.max(0,s*cos(step)),s*.026*walk*sin(step));
      foot.rotation.x=1.13*spread;
    }
    const contact=Math.max(0,1-(y-floor)*1.4)*b.size;
    scale.set(.164*contact,1,.261*contact);
    patch.makeRotationY(root.rotation.y).scale(scale).setPosition(root.position.x,.032,root.position.z);
    shadows.setMatrixAt(b.id,patch);
  }

  function update(time,dt,player,reduced) {
    let flutter=false;
    for(const group of flocks) {
      let nearest=Infinity;
      for(const b of group.flock) nearest=Math.min(nearest,Math.hypot(player.x-b.x,player.z-b.z));
      group.clear=nearest>3.55 ? group.clear+dt : 0;
      if(!group.alert && nearest<2.75) {
        group.alert=flutter=true;
        for(const b of group.flock) {
          b.delay=b.u>0 ? 0 : .048*((b.order*3+1)%4);
          b.state='takingOff';
        }
      } else if(group.alert && group.clear>1.65) {
        group.alert=false;
        for(const b of group.flock) {
          b.delay=.19*((b.order+1)%4);
          b.state='returning';
        }
      }
      for(const b of group.flock) {
        if(b.state==='grounded' && !reduced) b.clock+=dt;
        b.delay-=dt;
        if(b.delay<=0 && b.state==='takingOff') {
          b.u=Math.min(1,b.u+dt/b.duration);
          if(b.u===1) b.state='perched';
        } else if(b.delay<=0 && b.state==='returning') {
          b.u=Math.max(0,b.u-dt/(b.duration*1.29));
          if(b.u===0) b.state='grounded';
        }
        pose(b,time,dt,reduced);
      }
    }
    shadows.instanceMatrix.needsUpdate=true;
    return flutter;
  }
  for(const b of birds) pose(b,0,0,false);
  return {birds,update,feed};
}
