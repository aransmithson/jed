import {tunnelMouth} from './tunnels.js?v=through';

const capacity=12;
const floor=.028;

// One kernel is an irregular cluster, both in the tub and in the air.
function kernelShape(T) {
  const geometry=new T.IcosahedronGeometry(.036,1);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.21*Math.sin(x*133)*Math.cos(y*123)+.18*Math.sin(z*165+y*94);
    p.setXYZ(i,x*r,y*r,z*r);
  }
  geometry.computeVertexNormals();
  return geometry;
}
export function buildPopcorn(T,scene,pigeons,theatre,obstacles) {
  const pieces=[],geometry=kernelShape(T);
  const butter=new T.MeshStandardMaterial({color:'#ffdb85',emissive:'#835125',roughness:.94});
  let remaining=0,elapsed=0,ready=0,held;
  function fill() {remaining=capacity;}
  function toss(player) {
    if(!remaining || elapsed<ready)return false;
    remaining--;ready=elapsed+.24;
    const {x,z,yaw,pitch}=player,dx=-Math.sin(yaw),dz=-Math.cos(yaw);
    const mesh=new T.Mesh(geometry,butter);
    mesh.position.set(x+dx*.16,1.39+theatre.floor(x,z),z+dz*.16);
    mesh.scale.setScalar(1.32);scene.add(mesh);
    const speed=4.8*Math.cos(pitch);
    pieces.push({mesh,vx:dx*speed,vz:dz*speed,vy:1.85+4.9*Math.sin(pitch),
      age:0,phase:elapsed*2.31,bounces:0,landed:false,eaten:false});
    return true;
  }
  function allowed(x,z,fromZ) {
    if(Math.abs(x)>35.4 || z>29.3 || z< -15.7)return false;
    if(z>15.4 && fromZ<=15.4 && Math.abs(x)>1.57)return false;
    if(z<15.7 && fromZ>=15.7 && Math.abs(x)>1.57)return false;
    if(!theatre.canStand(x,z,fromZ))return false;
    return !obstacles.some(([l,r,a,b])=>x>l-.045 && x<r+.045 && z>a-.045 && z<b+.045);
  }
  function update(dt) {
    elapsed+=dt;let flutter=false;
    for(let i=pieces.length-1;i>=0;i--){
      const k=pieces[i],p=k.mesh.position;
      k.age+=dt;
      if(k.eaten || k.age>14){
        scene.remove(k.mesh);pieces.splice(i,1);continue;
      }
      if(k.landed)continue;
      const steps=Math.max(1,Math.ceil(dt*80)),step=dt/steps;
      for(let j=0;j<steps && !k.landed;j++){
        const x=p.x+k.vx*step,z=p.z+k.vz*step;
        if(allowed(x,p.z,p.z))p.x=x;else k.vx*=-.38;
        if(allowed(p.x,z,p.z))p.z=z;else k.vz*=-.38;
        k.vy-=9.81*step;p.y+=k.vy*step;
        k.mesh.rotation.x+=step*11;k.mesh.rotation.z+=step*7;
        const surface=floor+theatre.floor(p.x,p.z)+.047+(p.z>15.55 || p.z<1.8?.034:0);
        if(p.y<=surface && k.vy<0){
          p.y=surface;k.vy*=-.26;k.vx*=.43;k.vz*=.43;
          if(++k.bounces===3)k.landed=true;
        }
      }
    }
    // If all birds were busy, let a waiting kernel attract the next group.
    for(const k of pieces) {
      const p=k.mesh.position;
      if(!k.landed || k.eaten || k.claimed || p.z<=2.24 || p.z>=14.45 || Math.abs(p.x)>=tunnelMouth)continue;
      if(pigeons.feed(k)) {k.claimed=true;flutter=true;}
    }
    return flutter;
  }
  function render(renderer,reduced) {
    if(!remaining)return;
    held??=makeTub(T,geometry,butter);
    const {stage,camera,tub,pile}=held;
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    const compact=camera.aspect<.96;
    const scale=Math.min(.94,camera.aspect*1.03);
    const lift=reduced ? 0 : Math.max(0,ready-elapsed)/.24;
    tub.scale.setScalar(scale);
    tub.position.set((compact ? .193 : .216)*camera.aspect,-.255+(compact ? .046 : 0)+.033*lift,-.72);
    tub.rotation.set(.24+.14*lift,-Math.atan2(tub.position.x,.72),.10);
    pile.position.y=(remaining/capacity-1)*.077;
    const auto=renderer.autoClear;renderer.autoClear=false;
    renderer.clearDepth();renderer.render(stage,camera);renderer.autoClear=auto;
  }
  return {fill,toss,update,render,pieces,get remaining(){return remaining;}};
}

function makeTub(T,geometry,butter) {
  const stage=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.02,3);
  const tub=new T.Group(),pile=new T.Group();
  stage.add(tub,new T.HemisphereLight('#fff6ea','#be85c8',2.05));
  const key=new T.DirectionalLight('#e1fbff',2);key.position.set(-1,3,2);stage.add(key);
  const wrapper=document.createElement('canvas');
  wrapper.width=768;wrapper.height=300;
  const c=wrapper.getContext('2d');
  for(let i=0;i<24;i++){c.fillStyle=i%2?'#64146f':'#161f47';c.fillRect(i*32,0,32,300);}
  c.fillStyle='#080f27';c.fillRect(0,66,768,140);
  for(const y of [65,201]){c.fillStyle='#71fff6';c.fillRect(0,y,768,5);}
  c.textAlign='center';c.fillStyle='#ff72be';c.font='italic 900 56px Arial';
  c.fillText('POP',385,134);c.fillStyle='#e2ffff';c.font='bold 29px Arial';c.fillText('C O R N',385,174);
  const map=new T.CanvasTexture(wrapper);map.colorSpace=T.SRGBColorSpace;
  const carton=new T.Mesh(new T.CylinderGeometry(.102,.072,.179,36,1,true),new T.MeshStandardMaterial({map,side:T.DoubleSide}));
  carton.rotation.y=Math.PI;tub.add(carton);
  const rim=new T.Mesh(new T.TorusGeometry(.102,.0045,8,40),new T.MeshBasicMaterial({color:'#70ffff'}));
  rim.rotation.x=Math.PI/2;rim.position.y=.09;tub.add(rim,pile);
  const kernels=new T.InstancedMesh(geometry,butter,68);
  const shape=new T.Object3D();
  for(let i=0;i<68;i++){
    const a=i*2.4,r=.082*Math.sqrt((i+.5)/68);
    shape.position.set(Math.sin(a)*r,.11+.022*Math.cos(13*i)-.015*r/.092,Math.cos(a)*r);
    shape.rotation.set(a,a*.12,a*.48);shape.scale.setScalar(.43+.085*Math.sin(7*i));
    shape.updateMatrix();kernels.setMatrixAt(i,shape.matrix);
  }
  pile.add(kernels);
  return {stage,camera,tub,pile};
}
