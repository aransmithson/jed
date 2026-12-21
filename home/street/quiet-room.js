// World-space shop entrance. Interior geometry is local to the shop's front wall.
export const shopCenterX = -11.52;
const entranceOffset = 3.04;
export const threshold = { x: shopCenterX + entranceOffset, z: 1.84, halfWidth: .91 };
export const streetStart = { x: 0, z: 13.12, yaw: 0, pitch: .035 };
export const insideRetreat = (x, z) => Math.abs(x - shopCenterX) < 6.1 && z < threshold.z && z > threshold.z - 14.9;
const smooth = t => t*t*(3-2*t);

export async function buildQuietRoom(T,scene,{box,face,sprite,solid,lit,westWall}) {
  const door = {x: entranceOffset, z: 0}, room = new T.Group(), entry = new T.Group();
  room.position.set(shopCenterX, 0, threshold.z);
  entry.position.copy(room.position);
  scene.add(room, entry);
  const doorObject={kind:'door'};
  const pearl=solid('#3c485b'), metal=solid('#283446'), mint=lit('#649f99'), lilac=lit('#a18daf');
  const ball=new T.SphereGeometry(1,32,20), cylinder=new T.CylinderGeometry(1,1,1,48);
  function part(parent,geometry,surface,x,y,z,w,h,d){
    const m=new T.Mesh(geometry,surface);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function rect(x,y,z,w,h,d,surface,parent=room){return box(x,y,z,w,h,d,surface,parent);}
  function oval(parent,surface,x,y,z,w,h,d){return part(parent,ball,surface,x,y,z,w,h,d);}
  function ribbon(parent,points,surface,r){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const tube=new T.Mesh(new T.TubeGeometry(curve,48,r,7,false),surface);parent.add(tube);return tube;
  }
  try { await document.fonts.load('100px Allura'); } catch { /* Cursive fallback remains legible. */ }
  function lettering(word,script=false){
    return sprite(640,192,ctx=>{
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=script?'142px Allura, cursive':'500 74px Georgia, serif';
      ctx.shadowColor=script?'#b1ffe4':'#98cec9';ctx.shadowBlur=script?21:5;
      ctx.fillStyle='#f3fff3';ctx.fillText(word,320,script?107:94,604);
      if(script){ctx.shadowBlur=4;ctx.fillText(word,320,107);}
    });
  }
  function inscription(parent,x,y,z,w,h,map){
    const print=face(x,y,z,w,h,map,parent);
    Object.assign(print.material,{transparent:true,depthWrite:false,toneMapped:false});return print;
  }
  for(const side of [-1,1]){
    rect(door.x+side*.98,1.37,door.z,.13,2.74,.31,metal,entry);
    rect(door.x+side*.913,1.37,door.z+.16,.027,2.70,.035,mint,entry);
  }
  rect(door.x,2.76,door.z,2.1,.13,.32,metal,entry);
  rect(door.x,3.34,door.z+.14,4.0,1.13,.12,'#162735',entry);
  inscription(entry,door.x,3.35,door.z+.211,3.88,1.06,lettering('Relax',true));
  const leaves=[-1,1].map(side=>{
    const leaf=new T.Group();entry.add(leaf);leaf.position.set(door.x+side*.454,0,door.z);
    rect(0,1.36,0,.90,2.69,.11,'#506978',leaf);
    rect(0,1.49,.059,.72,2.18,.014,'#305053',leaf);
    for(let i=0;i<5;i++)rect(0,.65+i*.34,.073,.66,.013,.01,'#82b4aa',leaf);
    rect(-side*.416,1.36,.066,.026,2.61,.025,mint,leaf);
    return leaf;
  });

  // A low moon and a faint aurora are the only bright points on the horizon.
  const vista=sprite(1536,512,ctx=>{
    const sky=ctx.createLinearGradient(0,0,0,512);
    [[0,'#070d1b'],[.39,'#111d31'],[.66,'#283747'],[.82,'#494152'],[1,'#172435']].forEach(([n,c])=>sky.addColorStop(n,c));
    ctx.fillStyle=sky;ctx.fillRect(0,0,1536,512);
    for(let i=0;i<320;i++){const x=i*521%1536,y=(i*i*21+i*7)%296;ctx.fillStyle=i%6?'#c0daea80':'#fff3e2';ctx.fillRect(x,y,i%9?1.8:4,1.8);}
    for(let i=0;i<74;i++){
      ctx.beginPath();ctx.moveTo(-12,105+i);
      ctx.bezierCurveTo(470,320+i*.52,760,-120+i*.80,1100,97+i*.52);ctx.bezierCurveTo(1300,162+i*.48,1430,88+i*.70,1550,68+i*.88);
      ctx.strokeStyle=i<43?'#719a9710':'#ad8eb210';ctx.lineWidth=2;ctx.stroke();
    }
    for(let n=0;n<5;n++){
      ctx.beginPath();ctx.moveTo(0,512);
      for(let x=0;x<=1536;x+=8){
        const y=315+n*31+Math.sin(x*.006+n*2)*25+Math.sin(x*.015+n)*11+Math.sin(x*.048+n*1.7)*3;
        ctx.lineTo(x,y);
      }
      ctx.lineTo(1536,512);ctx.closePath();ctx.fillStyle=['#31394b','#293247','#202c3c','#182636','#111e29'][n];ctx.fill();
    }
  });
  rect(0,.00,-7.37,12.2,.13,14.8,'#526a78');
  const tiles=sprite(1024,1024,ctx=>{
    const g=ctx.createLinearGradient(0,0,1024,1024);
    g.addColorStop(0,'#182433');g.addColorStop(.46,'#121d2a');g.addColorStop(1,'#202738');ctx.fillStyle=g;ctx.fillRect(0,0,1024,1024);
    for(let i=0;i<130;i++){ctx.beginPath();const y=i*9-64;
      for(let x=0;x<=1024;x+=6){const v=y+Math.sin(x*.008+y*.021)*13+Math.sin(x*.016-y*.017)*6;
        if(x===0)ctx.moveTo(x,v);else ctx.lineTo(x,v);}
      ctx.strokeStyle=i%3===0?'#858f9c17':'#7186960c';ctx.lineWidth=i%5===0?2:.8;ctx.stroke();}
    for(const [x,y,tint] of [[228,683,'83c7b7'],[796,610,'b19abc'],[224,261,'b19abc'],[796,212,'83c7b7']]){
      const light=ctx.createRadialGradient(x,y,16,x,y,200);light.addColorStop(0,'#'+tint+'70');light.addColorStop(.56,'#'+tint+'27');light.addColorStop(1,'#'+tint+'00');
      ctx.fillStyle=light;ctx.fillRect(x-200,y-200,400,400);}
  });
  const mosaic=face(0,.073,-7.42,12.1,14.7,tiles,room);mosaic.rotation.x=-Math.PI/2;
  const nebula = sprite(896,1024,ctx=>{
    ctx.fillStyle='#090b1b';ctx.fillRect(0,0,896,1024);
    ctx.globalCompositeOperation='screen';
    const colors=['8060bf','478ba7','b45b9d','506db4'];
    for(let i=0;i<150;i++){
      const t=i/149, x=52+782*t+80*Math.sin(i*3.41);
      const y=785-556*t+103*Math.sin(t*8)+120*Math.cos(i*2.37);
      const radius=47+(i*53)%142;
      const color=colors[i%colors.length];
      const cloud=ctx.createRadialGradient(x,y,0,x,y,radius);
      cloud.addColorStop(0,'#'+color+(i%7===0?'25':'10'));
      cloud.addColorStop(.45,'#'+color+'0a');cloud.addColorStop(1,'#'+color+'00');
      ctx.fillStyle=cloud;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    for(let i=0;i<390;i++){
      const x=(i*367)%896,y=(i*i*17+i*39)%1024;
      ctx.fillStyle=i%27===0?'#e7ddf3':'#c4cbe465';
      const radius=i%27===0?1.7:.65;
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
    }
  });
  nebula.magFilter=T.LinearFilter;
  const skyPanel=face(0,4.39,-7.42,12.1,14.7,nebula,room);
  skyPanel.rotation.x=Math.PI/2;skyPanel.material.toneMapped=false;
  rect(0,4.48,-7.37,12.3,.14,14.9,'#303a59');
  rect(0,2.21,-14.83,12.2,4.5,.16,'#405165');
  const back=face(0,2.27,-14.72,12.18,4.43,vista,room);back.material.toneMapped=false;
  for(const s of [-1,1]){
    if(s<0 && westWall)westWall(room,vista,mint);
    else {
      rect(s*6.09,2.21,-7.37,.18,4.5,14.9,'#445369');
      const window=face(s*5.985,2.25,-7.37,14.8,4.4,vista,room);window.rotation.y=-s*Math.PI/2;window.material.toneMapped=false;
      rect(s*5.98,.20,-7.37,.1,.07,14.7,mint);
    }
    rect(s*5.94,2.25,-14.62,.17,4.38,.18,'#788e99');
    for(let i=0;i<3;i++){
      const pz=-2.37-i*4.65;
      ribbon(room,[[s*5.91,.13,pz],[s*5.76,2.81,pz],[s*4.48,4.01,pz],[s*2.08,4.32,pz],[0,4.32,pz]],pearl,.042);
    }
  }
  // Backlit exit box on the inside of the doorway.
  rect(door.x,3.19,door.z-.145,1.69,.46,.13,'#172c29');
  const exitPanel=sprite(512,144,ctx=>{
    const backlight=ctx.createLinearGradient(0,0,0,144);
    backlight.addColorStop(0,'#125144');
    backlight.addColorStop(.52,'#18755a');
    backlight.addColorStop(1,'#104c3b');
    ctx.fillStyle=backlight;
    ctx.fillRect(0,0,512,144);
    ctx.strokeStyle='#8ff4b7';ctx.lineWidth=4;ctx.strokeRect(8,8,496,128);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 96px Arial,sans-serif';
    ctx.shadowColor='#70ffa3';ctx.shadowBlur=14;ctx.fillStyle='#e4ffe9';
    ctx.fillText('EXIT',256,75);
  });
  exitPanel.magFilter=T.LinearFilter;
  inscription(room,door.x,3.19,door.z-.216,1.6,.39,exitPanel).rotation.y=Math.PI;
  const moonMap=sprite(512,512,ctx=>{
    const haze=ctx.createRadialGradient(256,256,0,256,256,254);
    haze.addColorStop(0,'#d4d7ca99');haze.addColorStop(.28,'#b2c4c94a');
    haze.addColorStop(.56,'#8bb1c114');haze.addColorStop(1,'#778eae00');
    ctx.fillStyle=haze;ctx.fillRect(0,0,512,512);
    const disc=ctx.createRadialGradient(229,226,8,257,255,77);
    disc.addColorStop(0,'#e5dfc9');disc.addColorStop(.72,'#ced0c1');disc.addColorStop(1,'#8599ab');
    ctx.fillStyle=disc;ctx.beginPath();ctx.arc(256,256,74,0,2*Math.PI);ctx.fill();
  });
  moonMap.magFilter=T.LinearFilter;
  inscription(room,.1,3.02,-14.59,3.8,3.8,moonMap);
  const moonFill=new T.PointLight('#a1bfd8',0,7,2);
  moonFill.position.set(shopCenterX+.1,3,threshold.z-13.77);scene.add(moonFill);
  // Reeds and seed lights at the margins break up the horizon without blocking the aisle.
  const frond=new T.SphereGeometry(1,9,6);
  const stems=[], seeds=[];
  for(const side of [-1,1])for(let bed=0;bed<4;bed++)for(let j=0;j<15;j++){
    const n=bed*15+j, x=side*(5.44+.26*Math.sin(n*1.86)),z=-1.82-bed*3.49+.62*Math.cos(n*2.2);
    if(side<0 && westWall && westWall.clear(z))continue;
    const height=.28+.54*(.5+.5*Math.sin(n*4.18));
    const leaf=new T.Object3D();leaf.position.set(x,.10+height*.5,z);leaf.scale.set(.046,height*.5,.023);
    leaf.rotation.set(.32*Math.cos(n),n*.73,side*.28*Math.sin(n*1.6));leaf.updateMatrix();stems.push(leaf.matrix);
    if(j%3===0){const tip=new T.Object3D();tip.position.set(x,height+.09,z);tip.scale.setScalar(.038);tip.updateMatrix();seeds.push(tip.matrix);}
  }
  for(const [mat,poses] of [[solid('#475f5b'),stems],[lit('#bfaf85'),seeds]]){
    const group=new T.InstancedMesh(frond,mat,poses.length);poses.forEach((m,i)=>group.setMatrixAt(i,m));room.add(group);
  }
  const specks=new Float32Array(132*3);
  for(let i=0;i<132;i++){specks[i*3]=((i*397)%101)/101*11.1-5.55;specks[i*3+1]=1.3+((i*173)%109)/109*2.9;specks[i*3+2]=-0.97-((i*131)%103)/103*13.1;}
  const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(specks,3));
  const motes=new T.Points(dustGeo,new T.PointsMaterial({size:.019,color:'#afc4cb',transparent:true,opacity:.44,depthWrite:false}));room.add(motes);

  const shellGeo=new T.SphereGeometry(1,40,24,Math.PI,Math.PI,0,Math.PI*.62);
  const shieldGeo=new T.SphereGeometry(1,40,20,0,Math.PI,0,Math.PI*.48);
  const shell=new T.MeshStandardMaterial({color:'#435166',side:T.DoubleSide,emissive:'#203045',emissiveIntensity:.18,roughness:.58});
  const candlePositions=[];
  const pods=[[-3.35,-4.97,.61,'Meditate'],[3.35,-6.02,-.53,'Sleep'],[-3.40,-11.02,.57,'Sleep'],[3.35,-11.72,-.55,'Meditate'],[0,-12.3,0,'Calm Moments']].map(([x,z,rot,label])=>{
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;room.add(g);
    const meditation=label==='Meditate';
    const color=label==='Calm Moments' ? lit('#dcbd83') : meditation ? mint : lilac;
    part(g,cylinder,metal,0,.17,0,1.34,.22,1.48);
    part(g,cylinder,color,0,.292,0,1.28,.026,1.42);
    oval(g,pearl,0,.51,0,1.30,.32,1.45);
    oval(g,solid(meditation?'#385958':'#514a61'),0,.72,.03,1.10,.20,1.21);
    oval(g,solid(meditation?'#526c68':'#655c75'),0,.98,-.82,.85,.39,.39).rotation.x=-.18;
    for(const side of [-1,1]) oval(g,pearl,side*.93,.86,.06,.16,.15,.64);
    const pillow=oval(g,solid('#7c8087'),0,.91,-.62,.71,.20,.36);pillow.rotation.x=.29;
    part(g,shellGeo,shell,0,.93,0,1.30,1.18,1.45);
    const hinge=new T.Group();hinge.position.y=.93;g.add(hinge);
    const glass=new T.MeshStandardMaterial({color:meditation?'#76bbb9':'#b7a1d4',transparent:true,opacity:.42,side:T.DoubleSide,roughness:.25,depthWrite:false});
    part(hinge,shieldGeo,glass,0,0,0,1.31,1.19,1.46);
    const rimPoints=[];
    for(let i=0;i<=24;i++){const a=i*Math.PI/24;rimPoints.push([-1.31*Math.cos(a),.075,1.46*Math.sin(a)]);}
    ribbon(hinge,rimPoints,color,.029);
    rect(0,.59,1.46,1.02,.32,.12,'#273946',g);
    inscription(g,0,.59,1.527,.98,.32,lettering(label));
    // Leave the front arc clear so the player can approach the pod.
    for(let i=0;i<10;i++){
      const a=.98+i*(2*Math.PI-1.96)/9;
      const cx=1.57*Math.sin(a), cz=1.67*Math.cos(a), height=.13+(i%3)*.035;
      candlePositions.push([x+cx*Math.cos(rot)+cz*Math.sin(rot),z-cx*Math.sin(rot)+cz*Math.cos(rot),height]);
    }
    return {kind:'pod', x: shopCenterX+x, z: threshold.z+z, rot,label,hinge,open:0};
  });
  const wax = new T.InstancedMesh(cylinder, solid('#e0bc91'), candlePositions.length);
  const flames = new T.InstancedMesh(ball, lit('#ffd49b'), candlePositions.length);
  const candle = new T.Object3D();
  candlePositions.forEach(([x,z,height],index)=>{
    candle.position.set(x,.073+height/2,z);candle.scale.set(.047,height,.047);
    candle.updateMatrix();wax.setMatrixAt(index,candle.matrix);
  });
  function flicker(time) {
    candlePositions.forEach(([x,z,height],index)=>{
      const phase=index*2.39;
      const shimmer=1+.19*Math.sin(time*8+phase)+.10*Math.sin(time*13.7-phase);
      candle.position.set(x+.006*Math.sin(time*6+phase),.099+height,z);
      candle.scale.set(.023,.037*shimmer,.023);
      candle.updateMatrix();flames.setMatrixAt(index,candle.matrix);
    });
    flames.instanceMatrix.needsUpdate=true;
  }
  flicker(0);
  room.add(wax,flames);
  let doorOpen=false, slide=0, active=null, time=0;
  const from=new T.Vector3(),seat=new T.Vector3(),qFrom=new T.Quaternion(),qSeat=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ');
  return {
    target(p){
      const dx=p.x-threshold.x,dz=p.z-threshold.z;
      if(!doorOpen && Math.abs(dx)<1.40 && Math.abs(dz)<2.30 && (dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))>0) return doorObject;
      if(!insideRetreat(p.x,p.z))return null;
      let best=null, nearest=Infinity;
      for(const pod of pods){
        const x=p.x-pod.x,z=p.z-pod.z,d=Math.hypot(x,z);
        if(d>3.35||d>=nearest||x*Math.sin(pod.rot)+z*Math.cos(pod.rot)<.24)continue;
        if((x*Math.sin(p.yaw)+z*Math.cos(p.yaw))/d>.42){best=pod;nearest=d;}
      }
      return best;
    },
    canStand(x,z,previousZ){
      if (Math.abs(x-threshold.x)<threshold.halfWidth &&
          (Math.abs(z-threshold.z)<.4 || (z-threshold.z)*(previousZ-threshold.z)<0)) {
        return slide>.87 && Math.abs(x-threshold.x)<threshold.halfWidth-.25;
      }
      return !insideRetreat(x,z) || pods.every(p=>Math.hypot(x-p.x,z-p.z)>1.61);
    },
    openDoor(){doorOpen=true;},
    update(dt,p,reduced){
      if(Math.hypot(p.x-threshold.x,p.z-threshold.z)>3.5)doorOpen=false;
      slide=T.MathUtils.clamp(slide+(doorOpen?1:-1)*(reduced?1:dt*2.25),0,1);
      leaves.forEach((leaf,i)=>leaf.position.x=door.x+(i?1:-1)*(.454+smooth(slide)*.93));
      room.visible=slide>0||insideRetreat(p.x,p.z);
      moonFill.intensity=room.visible?10:0;
      if(room.visible&&!reduced){time+=dt;motes.position.y=Math.sin(time*.32)*.065;flicker(time);}
      for(const pod of pods){
        pod.open=T.MathUtils.clamp(pod.open+(pod===active?1:-1)*(reduced?1:dt*1.85),0,1);
        pod.hinge.rotation.x=-smooth(pod.open)*1.50;
      }
    },
    enter(pod,camera){
      active=pod;from.copy(camera.position);qFrom.copy(camera.quaternion);
      seat.set(pod.x,1.24,pod.z);
      qSeat.setFromEuler(euler.set(-.04,pod.rot+Math.PI,0));
    },
    seatCamera(camera,t){
      const f=smooth(T.MathUtils.clamp((t-.35)/.85,0,1));
      camera.position.lerpVectors(from,seat,f);camera.quaternion.slerpQuaternions(qFrom,qSeat,f);
    },
    exit(){active=null;}
  };
}
