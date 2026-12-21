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
// Each bird forages within `roam` of its home and never strays further.
const floor = .028, tau = Math.PI*2, roam = .5;
const {sin,cos,atan2,hypot} = Math;
const wrap = a => atan2(sin(a),cos(a));
// Seeded per bird so a flock behaves the same way on every visit.
function rng(seed) {
  return () => {
    seed = seed+0x6d2b79f5|0;
    let t = Math.imul(seed^seed>>>15,1|seed);
    t = t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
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
      bounds.expandByPoint(point.set(b.x-roam,floor,b.z-roam));
      bounds.expandByPoint(point.set(b.x+roam,floor,b.z+roam));
      bounds.expandByPoint(point.set(b.ledge-.2,b.height,b.depth));
      bounds.expandByPoint(point.set(b.ledge+.2,b.height,b.depth));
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
  const blocked=(x,z,m=.35)=>obstacles.some(([left,right,front,back])=>
    x+m>left && x-m<right && z+m>front && z-m<back);
  const flocks=colonies.map(([height,depth,...spots])=>{
    const flock=spots.filter(([x,z])=>!blocked(x,z)).map(([x,z,ledge])=>{
      const id=birds.length, rand=rng(id*7919+13);
      // Every bird has its own temperament: pace, nerve and wing speed.
      const bird={...model.pigeon(id),id,x,z,ledge,height,depth,rand,
        state:'grounded',u:0,delay:0,phase:id*2.37+.41,
        duration:(1.14+.052*(id*3%5))*(.88+.24*rand()),size:1.04+.045*(id*3%4),
        gx:x,gz:z,tx:x,tz:z,heading:rand()*tau,act:'stand',actT:rand()*2,
        pecks:0,peckLen:.3,peckT:0,lookT:0,look:0,headYaw:0,peck:0,preen:0,wary:0,
        walk:0,step:0,speed:.24+.14*rand(),nerve:2.05+1.15*rand(),
        calm:0,patience:3,perch:ledge,perchYaw:0,startled:false};
      birds.push(bird);
      return bird;
    });
    for(const b of flock) b.mates=flock;
    return {flock};
  });

  // A free patch of pavement near home, clear of street furniture and mates.
  function roamSpot(b,fromX,fromZ,reach) {
    for(let tries=0;tries<8;tries++) {
      const a=b.rand()*tau, r=reach*Math.sqrt(b.rand());
      let x=fromX+r*sin(a), z=fromZ+r*cos(a);
      const out=hypot(x-b.x,z-b.z);
      if(out>roam){x=b.x+(x-b.x)*roam/out;z=b.z+(z-b.z)*roam/out;}
      if(blocked(x,z,.12))continue;
      if(b.mates.some(o=>o!==b && hypot(o.tx-x,o.tz-z)<.17))continue;
      return [x,z];
    }
    return [b.gx,b.gz];
  }
  for(const b of birds) {
    [b.gx,b.gz]=roamSpot(b,b.x,b.z,roam);
    b.tx=b.gx;b.tz=b.gz;
  }
  const shadows=model.finish(birds), patch=new T.Matrix4(), scale=new T.Vector3();

  // Pick the next thing to do. Perched birds can only look about or preen.
  function choose(b,perched) {
    const r=b.rand();
    b.peckT=0;b.lookT=0;b.speedUp=1;
    if(perched) {
      b.act=r<.25 ? 'preen' : r<.65 ? 'look' : 'stand';
      b.actT=.8+b.rand()*2.4;
    } else if(r<.36) {
      [b.tx,b.tz]=roamSpot(b,b.gx,b.gz,.38);
      b.act='walk';b.actT=4;
    } else if(r<.68) {
      b.act='peck';b.pecks=1+Math.floor(b.rand()*4);
      b.peckLen=.24+.14*b.rand();b.actT=b.pecks*b.peckLen+.1;
    } else if(r<.83) {
      b.act='look';b.actT=.7+1.6*b.rand();
    } else if(r<.88) {
      b.act='preen';b.actT=1.1+2*b.rand();
    } else {
      b.act='stand';b.actT=.4+2*b.rand();
    }
    if(b.act==='preen') b.look=(b.rand()<.5 ? -1 : 1)*1.85;
    else if(b.act!=='look') b.look=0;
  }

  // Shuffle away from the player on foot instead of taking flight.
  function flee(b,px,pz) {
    const dx=b.gx-px, dz=b.gz-pz, d=hypot(dx,dz)||1;
    const jink=(b.rand()-.5)*.9, a=atan2(dx/d,dz/d)+jink;
    let x=b.gx+.42*sin(a), z=b.gz+.42*cos(a);
    const out=hypot(x-b.x,z-b.z);
    if(out>roam){x=b.x+(x-b.x)*roam/out;z=b.z+(z-b.z)*roam/out;}
    if(!blocked(x,z,.12)){b.tx=x;b.tz=z;}
    b.act='flee';b.actT=1.6;b.speedUp=2.1;
  }

  function think(b,dt,px,pz,reduced) {
    const ease=(v,goal,rate)=>v+(goal-v)*(dt ? -Math.expm1(-dt*rate) : 1);
    const perched=b.state==='perched' && !b.meal, grounded=b.state==='grounded' && !b.meal;
    if(reduced || !(perched || grounded)) {
      // In the air, at a meal, or waiting to bolt: no foraging.
      const bolting=b.state==='takingOff' && b.u===0;
      b.walk=ease(b.walk,0,12);b.peck=0;b.preen=ease(b.preen,0,10);
      b.wary=ease(b.wary,bolting ? 1 : 0,8);b.headYaw=ease(b.headYaw,0,8);
      return;
    }
    const bx=perched ? b.perch : b.gx, bz=perched ? b.depth : b.gz;
    const dx=px-bx, dz=pz-bz, d=hypot(dx,dz);
    const rest=perched ? b.perchYaw : b.heading;
    const uneasy=grounded && (d<b.nerve+1.5 || b.startled);
    if(grounded && b.act!=='flee' && (b.startled || d<b.nerve+.75)) flee(b,px,pz);
    else if(uneasy && (b.act==='peck' || b.act==='preen')) {b.act='look';b.actT=.6+b.rand();}
    b.startled=false;
    b.actT-=dt;
    let moving=false, peck=0;
    if(b.act==='walk' || b.act==='flee') {
      const mx=b.tx-b.gx, mz=b.tz-b.gz, gap=hypot(mx,mz);
      if(gap<.01 || b.actT<=0) choose(b,false);
      else {
        const stride=Math.min(gap,b.speed*b.speedUp*dt);
        b.gx+=mx/gap*stride;b.gz+=mz/gap*stride;
        b.heading=atan2(mx,mz);
        b.step+=stride/.11*Math.PI;
        moving=true;
      }
    } else if(b.actT<=0) choose(b,perched);
    else if(b.act==='peck') {
      b.peckT+=dt;
      const local=b.peckT/b.peckLen;
      if(local<b.pecks) peck=sin(Math.PI*(local%1))**2;
    } else if(b.act==='look') {
      b.lookT-=dt;
      if(b.lookT<=0){b.look=(b.rand()*2-1)*1.05;b.lookT=.25+.85*b.rand();}
    }
    // Keep a little personal space from flockmates on the ground.
    if(grounded) for(const o of b.mates) {
      if(o===b || o.state!=='grounded')continue;
      const sx=b.gx-o.gx, sz=b.gz-o.gz, s=hypot(sx,sz);
      if(s>1e-4 && s<.16){const push=(.16-s)*Math.min(1,dt*6)/s;b.gx+=sx*push;b.gz+=sz*push;}
    }
    // An uneasy bird stops what it's doing and keeps one eye on the player.
    let look=b.look;
    if(uneasy) look=Math.max(-1.25,Math.min(1.25,wrap(atan2(dx,dz)-rest)));
    b.walk=ease(b.walk,moving ? 1 : 0,10);
    b.peck=peck;
    b.preen=ease(b.preen,b.act==='preen' && !uneasy ? 1 : 0,5);
    b.wary=ease(b.wary,uneasy ? 1 : 0,6);
    b.headYaw=ease(b.headYaw,look,b.act==='look' || uneasy ? 14 : 6);
  }

  // Take flight. A spooked bird usually sets most of its colony off too,
  // each mate reacting a beat later the further away it was standing.
  function launch(b,spread) {
    if(b.state==='takingOff' || b.state==='perched')return false;
    if(b.u===0) {
      b.perch=b.ledge+(b.rand()-.5)*.36;
      b.perchYaw=(b.depth>b.gz ? Math.PI : 0)+(b.rand()-.5)*1.5;
    }
    b.state='takingOff';b.delay=b.u>0 ? 0 : b.rand()*.07;
    b.calm=0;b.patience=1.3+b.rand()*5.5;b.act='stand';b.actT=b.rand();
    if(spread) for(const o of b.mates) {
      if(o===b || o.state!=='grounded' || o.meal)continue;
      if(o.rand()<.82) {
        launch(o,false);
        o.delay=.05+hypot(o.gx-b.gx,o.gz-b.gz)*.12+o.rand()*.3;
      } else o.startled=true;
    }
    return true;
  }

  // Drift back down to a fresh spot, not the one it left.
  function land(b) {
    [b.gx,b.gz]=roamSpot(b,b.x,b.z,roam);
    b.tx=b.gx;b.tz=b.gz;
    b.heading=atan2(b.gx-b.perch,b.gz-b.depth);
    b.state='returning';b.delay=b.rand()*.3;b.calm=0;
    b.act='stand';b.actT=.3+b.rand();
  }

  // A food flight temporarily overrides the natural pose, not the bird's
  // state. Birds can return to a ledge if the player is still nearby.
  function feed(piece) {
    const point=piece.mesh.position;
    const count=3+Math.floor(Math.random()*3);
    const nearest=birds.filter(b=>!b.meal).sort((a,b)=>
      a.root.position.distanceToSquared(point)-b.root.position.distanceToSquared(point)).slice(0,count);
    if(!nearest.length)return false;
    nearest.forEach((b,i)=>{
      const a=i*tau/nearest.length+piece.phase+(b.rand()-.5)*.6;
      const reach=.2+.08*b.rand();
      const start=b.root.position.clone();
      const target=point.clone().set(point.x+reach*sin(a),floor,point.z+reach*cos(a));
      b.meal={start,target,piece,elapsed:-i*.072-b.rand()*.12,
        travel:(.42+start.distanceTo(target)/6.5)*(.9+.25*b.rand()),stay:1.6+.8*b.rand(),
        rate:11.5+4*b.rand()};
    });
    return true;
  }

  function pose(b,t,dt,reduced) {
    const {root,body,head,u,phase}=b;
    const x=b.gx, z=b.gz;
    const walk=reduced ? 0 : b.walk, step=b.step;
    let spread=smooth(0,.10,u)*(1-smooth(.84,1,u));
    let peck=b.state==='grounded' && !reduced ? b.peck : 0;
    const preen=b.preen*(1-spread), wary=b.wary*(1-spread);
    const idle=reduced ? phase : t*2.28+phase;

    // A steep first beat clears the pedestrians before the birds cross their
    // path. Reversing u also lets a returning bird abort a landing in place.
    // Far-side homes sit close to the canopy: clear its lip before moving in.
    const across=smooth(b.depth>z ? .54 : .20,.96,u);
    const launch=b.depth<z ? z+(5.85-z)*smooth(0,.072,u) : z;
    const lift=u*(2.15-u*(.46+.69*u));
    let y=floor+(b.height-floor)*lift;
    root.position.set(x+(b.perch-x)*u, y, launch+(b.depth-launch)*across);
    root.scale.setScalar(b.size);
    const dir=b.state==='returning' ? -1 : 1;
    const flyYaw=atan2((b.perch-x)*dir,(b.depth-z)*dir*4*u*(1-u));
    const restYaw=u>.5 ? b.perchYaw : b.heading;
    let yaw=spread>.17 ? flyYaw : restYaw;
    if (b.meal) {
      const m=b.meal;
      m.elapsed+=dt;
      const atFood=m.elapsed-m.travel;
      if(atFood>=0 && atFood<m.stay) {
        root.position.copy(m.target);
        const food=m.piece.mesh.position;
        yaw=atan2(food.x-m.target.x,food.z-m.target.z)+.25*sin(atFood*2.1+phase);
        spread=0;peck=(.5-.5*cos(atFood*m.rate))**2;
        if(atFood>.96 && peck>.7)m.piece.eaten=true;
      } else {
        const outbound=atFood<0;
        const ratio=outbound ? m.elapsed/m.travel : (atFood-m.stay)/m.travel;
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
    const calm=(1-peck)*(1-wary);
    const bob=.004*walk*sin(2*step)+.002*sin(idle)*calm;
    body.position.set(0,.133+bob+.009*flap+.006*wary,0);
    body.rotation.set(.35*peck+spread*(dir*(u-.6)*.53-.09)-.12*wary+.1*preen,0,
      -.15*sin(turn)*spread+.12*preen*Math.sign(b.look));
    head.position.set(0,.019+.003*sin(idle)*calm+.014*wary,.052+.012*walk*cos(2*step)-.03*preen);
    head.rotation.set(1.38*peck+.82*spread+.05*sin(idle)*calm-.25*wary+.6*preen,
      (b.headYaw+.25*sin(idle*.67)*cos(idle*.37)*calm*(1-preen))*(1-peck)*(1-spread),
      .07*cos(idle)*(1-spread));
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

  // Birds judge the player individually: how close, and how fast they're
  // closing in. Someone striding straight at a flock flushes it from further.
  let last=null;
  function update(time,dt,player,reduced) {
    let flutter=false, vx=0, vz=0;
    if(last && dt>0) {
      vx=(player.x-last.x)/dt;vz=(player.z-last.z)/dt;
      if(hypot(vx,vz)>12)vx=vz=0;
    }
    last={x:player.x,z:player.z};
    for(const {flock} of flocks) for(const b of flock) {
      const air=b.state!=='grounded';
      const dx=(air ? b.x : b.gx)-player.x, dz=(air ? b.z : b.gz)-player.z;
      const d=hypot(dx,dz)||1e-6;
      const closing=Math.max(0,(vx*dx+vz*dz)/d);
      const flushAt=b.nerve*(1+Math.min(.7,closing/3.2));
      if((b.state==='grounded' || b.state==='returning') && d<flushAt) flutter=launch(b,true) || flutter;
      else if(b.state==='grounded' && !b.meal && !reduced && d>b.nerve+2.5 && b.rand()<dt/120)
        flutter=launch(b,false) || flutter;
      if(b.state==='perched') {
        b.calm=d>b.nerve+.9 ? b.calm+dt : 0;
        if(b.calm>b.patience) land(b);
      }
      b.delay-=dt;
      if(b.delay<=0 && b.state==='takingOff') {
        b.u=Math.min(1,b.u+dt/b.duration);
        if(b.u===1) {b.state='perched';choose(b,true);}
      } else if(b.delay<=0 && b.state==='returning') {
        b.u=Math.max(0,b.u-dt/(b.duration*1.29));
        if(b.u===0) {b.state='grounded';b.actT=.2+b.rand()*.6;}
      }
      think(b,dt,player.x,player.z,reduced);
      pose(b,time,dt,reduced);
    }
    shadows.instanceMatrix.needsUpdate=true;
    return flutter;
  }
  for(const b of birds) pose(b,0,0,false);
  return {birds,update,feed};
}
