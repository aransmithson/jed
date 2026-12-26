import { makePerson } from './people.js?v=signal';
import { createFloor } from './floor.js?v=shepherds-whistle';
import { makeDemos } from './demos.js?v=shepherds-whistle';
import { deltaX, loopLength, tunnelSeam, wrapX } from './tunnels.js?v=through';

export function populate(T,scene,cabinets,{box,lit,solid,glow},mobile) {
  // Both cameras need the part of a traveller that straddles the join. Only
  // the original moves, animates, makes sound or participates in collisions.
  function seamImage(root,reach=3) {
    const image=new T.Group();
    for(const part of root.children) {
      const copy=part.clone(!part.isSkinnedMesh);
      if(part.isSkinnedMesh) {
        // The shared skeleton's bones are in the original mesh's world space.
        copy.onBeforeRender=()=>copy.bindMatrixInverse.copy(part.bindMatrixInverse);
      }
      image.add(copy);
    }
    image.visible=false;
    scene.add(image);
    function sync() {
      const x=root.position.x;
      image.visible=root.visible && Math.abs(x)>tunnelSeam-reach;
      if(!image.visible)return;
      image.position.copy(root.position);
      image.position.x-=Math.sign(x)*loopLength;
      image.quaternion.copy(root.quaternion);
      for (let i=0;i<root.children.length;i++) if (root.children[i].isSprite) image.children[i].scale.copy(root.children[i].scale);
    }
    sync.dispose=()=>scene.remove(image);
    return sync;
  }

  const floor = createFloor(cabinets);
  const demos = makeDemos(T,cabinets);
  const patrons = floor.people.map(p => {
    const person=makePerson(T,p.id);
    scene.add(person.root);
    return person;
  });
  const pedestrians = Array.from({length:mobile?4:7},(_,i)=>{
    const person=makePerson(T,i+3,{pedestrian:true});
    scene.add(person.root);
    const name=['Echo','Theo','Pax','Ray','Kai','Suki','Max'][i];
    return {person,syncImage:seamImage(person.root),index:i,name,passer:true,mode:'walk',cooldown:0,until:0,
      phase:i,direction:i%2?-1:1,x:i*(mobile?9.88:5.62)-18,pace:.72+(i*5%7)*.077};
  });

  let now=0;
  function passerAt(player) {
    if(player.z<2.72 || player.z>7.15) return null;
    let closest=null, score=1.86;
    for(const p of pedestrians) {
      const dx=deltaX(player.x,p.x),dz=player.z-p.z,d=Math.hypot(dx,dz);
      const aim=(dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw))/Math.max(d,.01);
      if (d<score && aim>.67) {closest=p;score=d;}
    }
    return closest;
  }
  function askPasser(p,player){
    if (p.cooldown>now)return;
    const yes=Math.random()<.59;
    p.mode=yes?'agree':'refuse';p.until=now+(yes ? .82 : 2.25);p.phase=0;
    p.cooldown=now+4;
    const dx=deltaX(player.x,p.x);
    p.angle=Math.atan2(dx,player.z-p.z);
    if (yes) p.direction=dx<=0?1:-1;
    return {yes,name:p.name,line:yes?'Sure, go ahead.':'Get lost! I’m walking here.'};
  }

  function buildCar(index) {
    const car=new T.Group(),dir=index?-1:1;
    car.position.set(index?35:-12,0,index?10.76:7.38);
    car.rotation.y=index?Math.PI:0;
    scene.add(car);
    const body=new T.MeshStandardMaterial({color:index?'#d04734':'#1c5661',metalness:.45,roughness:.3});
    const window=solid('#071222'),edge=lit(index?'#ffa535':'#5ff6ff'),rear=lit('#ff2045');
    const rubber=solid('#0a0d18'),trim=solid('#627588');
    const rect=(x,y,z,w,h,d,m)=>box(x,y,z,w,h,d,m,car);
    // Extrude the wedge profile across the car; windscreens follow the roofline.
    function wedge(coords,width,m){
      const outline=new T.Shape(coords.map(([x,y])=>new T.Vector2(x,y)));
      const geo=new T.ExtrudeGeometry(outline,{depth:width,bevelSize:.032,bevelThickness:.032,bevelSegments:2});
      geo.translate(0,0,-width/2);
      const panel=new T.Mesh(geo,m);car.add(panel);
    }
    wedge([[-2.08,.27],[1.98,.27],[2.2,.46],[2.1,.62],[.93,.75],[-1.94,.83],[-2.16,.68]],1.7,body);
    wedge([[-1.65,.81],[-.9,1.24],[.27,1.23],[1.04,.755]],1.48,window);
    rect(-.35,1.255,0,1.33,.064,1.52,body);
    rect(-1.98,.95,0,.27,.065,1.84,rubber);
    rect(-2.14,.63,0,.07,.084,1.64,rear);
    rect(2.14,.54,0,.09,.056,1.6,lit('#e9ffff'));
    rect(2.15,.41,0,.05,.081,1.16,rubber);
    rect(0,.25,0,3.94,.075,1.72,rubber);
    const tire=new T.CylinderGeometry(.319,.319,.17,22);
    const wheel=new T.CylinderGeometry(.21,.21,.19,22);
    const rim=new T.TorusGeometry(.166,.012,5,22);
    for(const side of [-1,1]) {
      rect(0,.4,side*.89,3.97,.04,.028,edge);
      rect(-.45,1,side*.783,.08,.45,.045,body).rotation.z=-.12;
      rect(.12,.795,side*.785,2.23,.035,.057,trim);
      rect(-1.23,1.01,side*.77,.12,.83,.05,body).rotation.z=-1.06;
      rect(.68,1,side*.77,.07,.88,.04,body).rotation.z=.99;
      rect(-1.91,.85,side*.62,.065,.15,.06,rubber);
      rect(.72,.87,side*.891,.24,.091,.14,body);
      rect(-.31,.67,side*.888,.23,.026,.02,trim);
      rect(1.84,.57,side*.89,.44,.042,.022,lit('#ddffff'));
      for(const x of [-1.36,1.36]){
        for(const [geometry,material,z] of [[tire,rubber,.851],[wheel,trim,.866],[rim,edge,.968]]){
          const mesh=new T.Mesh(geometry,material);
          mesh.rotation.x=geometry===rim?0:Math.PI/2;
          mesh.position.set(x,.34,z*side);car.add(mesh);
        }
      }
    }
    car.add(glow(2.38,.04,0,4.6,1.65,'#99eaff',.48,true),
      glow(-1.98,.04,0,2.4,1.4,'#ff1b44',.47,true));
    // Include the full pool of light ahead of the bonnet.
    return {car,dir,speed:0,syncImage:seamImage(car,4.7)};
  }
  const cars=[buildCar(0),buildCar(1)];
  function update(t,dt,player,reduced,monitoring,camera) {
    now=t;
    floor.update(dt,player);
    demos(t,player,reduced,monitoring,camera);
    for(const p of floor.people) {
      const rig=patrons[p.id];
      rig.root.position.set(p.x,.063,p.z);
      rig.root.rotation.y=p.yaw;
      rig.root.visible=player.z<9.8 && Math.abs(player.x)<10;
      if(rig.root.visible)rig.animate(dt,p);
    }
    for(const person of pedestrians) {
      const {index,pace,direction,person:rig}=person;
      if(t>=person.until)person.mode='walk';
      person.phase+=dt;
      const reacting=person.mode!=='walk';
      const z=(index%2?4.22:5.03)+.09*Math.sin(t*.54+index);
      const ahead=deltaX(player.x,person.x)*direction;
      const stops=Math.abs(player.z-z)<.49 && ahead>0 && ahead<.9;
      const moving=!reacting && !stops && (!reduced || t<person.cooldown);
      if(moving)person.x=wrapX(person.x+dt*pace*direction);
      person.z=z;
      rig.root.position.set(person.x,.032,z);
      const yaw=reacting?person.angle:direction*Math.PI/2;
      rig.root.rotation.y+=Math.atan2(Math.sin(yaw-rig.root.rotation.y),Math.cos(yaw-rig.root.rotation.y))*Math.min(1,dt*9);
      rig.root.visible=monitoring || player.z>-2.4 || Math.abs(player.x)<3;
      if(rig.root.visible)rig.animate(dt,{mode:reacting?person.mode:moving?'walk':'idle',phase:person.phase*pace,look:Math.sin(t*.8+index)*.12,move:moving?1:0});
      person.syncImage();
    }
    for(const car of cars) {
      const root=car.car,dir=car.dir;
      const ahead=deltaX(player.x,root.position.x)*dir;
      const stop=Math.abs(player.z-root.position.z)<1.48 && ahead>1.5 && ahead<5.45;
      const desired = stop ? 0 : dir>0 ? 6.2 : 7.6;
      car.speed+=Math.max(-19*dt,Math.min(2.4*dt,desired-car.speed));
      // Stop clear of the player even when a frame spans the braking point.
      const step=stop ? Math.min(dt*car.speed,Math.max(0,ahead-2.41)) : dt*car.speed;
      if(!reduced)root.position.x=wrapX(root.position.x+step*dir);
      root.visible=!reduced;
      car.syncImage();
    }
  }
  return {floor,update,cars,seamImage,passerAt,askPasser,canAsk:p=>p.passer ? p.cooldown<=now : floor.canAsk(p)};
}
