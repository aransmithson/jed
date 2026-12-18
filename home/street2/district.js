import { makePerson } from './people.js';
import { createFloor } from './floor.js';
import { makeDemos } from './demos.js?v=loop';

export function populate(T,scene,cabinets,{box,lit,solid,glow},mobile) {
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
    return {person,index:i,name,passer:true,mode:'walk',cooldown:0,until:0,phase:i,direction:i%2?-1:1, distance:i*(mobile?9.88:5.62)+3, pace:.72+(i*5%7)*.077};
  });

  let now=0;
  function passerAt(player) {
    if(player.z<2.72 || player.z>7.15) return null;
    let closest=null, score=1.86;
    for(const p of pedestrians) {
      const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);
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
    p.angle=Math.atan2(player.x-p.x,player.z-p.z);
    if (yes) p.direction=p.x>=player.x?1:-1;
    return {yes,name:p.name,line:yes?'Sure, go ahead.':'Get lost! I’m walking here.'};
  }

  function buildCar(index) {
    const car=new T.Group(),dir=index?-1:1;
    car.position.z=index?10.76:7.38;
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
    const light=glow(0,.04,car.position.z,4.6,1.65,'#99eaff',.48,true);
    const tail=glow(0,.04,car.position.z,2.4,1.4,'#ff1b44',.47,true);
    return {car,dir,light,tail,progress:index?-35:-12,speed:0};
  }
  const cars=[buildCar(0),buildCar(1)];
  function update(t,dt,player,reduced,monitoring) {
    now=t;
    floor.update(dt,player);
    demos(t,player,reduced,monitoring);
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
      const stops=Math.abs(player.z-z)<.49 && (player.x-person.x)*direction>0 && (player.x-person.x)*direction<.9;
      const moving=!reacting && !stops && (!reduced || t<person.cooldown);
      if(moving)person.distance+=dt*pace*direction;
      const x=((person.distance+17)%76+76)%76-38;
      person.x=x;person.z=z;
      rig.root.position.set(x,.032,z);
      const yaw=reacting?person.angle:direction*Math.PI/2;
      rig.root.rotation.y+=Math.atan2(Math.sin(yaw-rig.root.rotation.y),Math.cos(yaw-rig.root.rotation.y))*Math.min(1,dt*9);
      rig.root.visible=monitoring || player.z>-2.4 || Math.abs(player.x)<3;
      if(rig.root.visible)rig.animate(dt,{mode:reacting?person.mode:moving?'walk':'idle',phase:person.phase*pace,look:Math.sin(t*.8+index)*.12,move:moving?1:0});
    }
    for(const car of cars) {
      const root=car.car,dir=car.dir;
      const ahead=player.x*dir-car.progress;
      const stop=Math.abs(player.z-root.position.z)<1.48 && ahead>1.5 && ahead<5.45;
      const desired = stop ? 0 : dir>0 ? 6.2 : 7.6;
      car.speed+=Math.max(-19*dt,Math.min(2.4*dt,desired-car.speed));
      // Stop clear of the player even when a frame spans the braking point.
      if(!reduced)car.progress+=stop ? Math.min(dt*car.speed,Math.max(0,ahead-2.41)) : dt*car.speed;
      if(car.progress>54)car.progress=-56;
      root.position.x=car.progress*dir;
      root.visible=car.light.visible=car.tail.visible=!reduced && Math.abs(root.position.x)<52;
      car.light.position.x=root.position.x+dir*2.38;
      car.tail.position.x=root.position.x-dir*1.98;
    }
  }
  return {floor,update,cars,passerAt,askPasser,canAsk:p=>p.passer ? p.cooldown<=now : floor.canAsk(p)};
}
