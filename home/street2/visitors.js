import { makePerson } from './people.js?v=attitude';
import { clubFloor,seatAt,underground } from './club-floor.js';
import { tint, duration } from './cast.js?v=attitude';
import { insideSaloon, saloonFloor } from './saloon-floor.js';
import { insideCasino } from './casino-floor.js?v=signal';
import { wrapX, deltaX } from './tunnels.js?v=through';


// The tag lives in the scene, so it can't reveal someone behind a wall.
// It shares the same depth, camera, portal and reflection passes as the rig.
function nameTag(T, peer) {
  const board=document.createElement('canvas');
  board.width=768; board.height=240;
  const pen=board.getContext('2d');
  const map=new T.CanvasTexture(board);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearFilter;
  map.generateMipmaps=false;
  const material=new T.SpriteMaterial({map,depthWrite:false,toneMapped:false});
  const tag=new T.Sprite(material);
  tag.center.set(.5,0);
  tag.position.y=1.89;
  const accent=tint(peer);

  function paint(text='',symbol=false) {
    pen.clearRect(0,0,768,240);
    pen.textBaseline='middle';
    pen.textAlign='center';
    pen.font='bold 46px Barlow, sans-serif';
    const w=Math.min(360,pen.measureText(peer.name).width/2+43);
    pen.fillStyle='#02111efa';
    pen.fillRect(384-w,147,w*2,71);
    pen.fillStyle=accent;
    pen.fillRect(384-w,147,w*2,5);
    pen.beginPath(); pen.moveTo(368,218);pen.lineTo(400,218);pen.lineTo(384,237);pen.fill();
    pen.fillText(peer.name,384,184,655);
    if (symbol) {
      pen.font='107px "Segoe UI Emoji","Apple Color Emoji",sans-serif';
      pen.fillText(text,384,78);
    } else if (text) {
      pen.font='600 39px Barlow, sans-serif';
      const chars=Array.from(text), lines=[''];
      for (const char of chars) {
        const i=lines.length-1;
        if (pen.measureText(lines[i]+char).width<=678) lines[i]+=char;
        else if (i===0) lines.push(char);
        else { lines[i]+='…';break; }
      }
      const width=Math.min(762,Math.max(...lines.map(l=>pen.measureText(l).width))+56);
      pen.fillStyle='#031120f7';
      pen.fillRect(384-width/2,117-lines.length*48,width,22+lines.length*48);
      pen.fillStyle='#edf9ff';
      lines.forEach((line,i)=>pen.fillText(line,384,128-(lines.length-i-.5)*48,714));
    }
    map.needsUpdate=true;
  }
  paint();
  return {tag,paint,dispose(){map.dispose();material.dispose();}};
}

export function visitors(T, scene, crowd, cabinets, theatre, saloonSeats=[]) {
  const rigs=new Map();

  function assignMachines() {
    for (const b of cabinets) b.visitor=null;
    for (const rig of rigs.values()) {
      const b=rig.machine;
      if (b && !b.visitor) b.visitor=rig.peer;
    }
    for (const b of cabinets) if (b.visitor && b.occupant) crowd.floor.clearFor(b.game);
  }

  function pose(peer) {
    if (!peer.pose) return;
    let rig=rigs.get(peer.id);
    if (rig && rig.peer!==peer) {remove(peer.id);rig=null;}
    if (!rig) {
      const body=makePerson(T,peer.look);
      body.root.userData.look=peer.look;
      const label=nameTag(T,peer);
      body.root.name='Player · '+peer.name;
      body.root.add(label.tag);
      scene.add(body.root);
      rig={peer,body,label,sync:crowd.seamImage(body.root),phase:0,until:0,snap:true};
      rigs.set(peer.id,rig);
    }
    const machine=cabinets[peer.pose.cabinet];
    if (machine!==rig.machine) {
      rig.machine=machine;
      rig.snap=true;
      assignMachines();
    }
    const game=machine?.game;
    const offset=machine && machine.visitor!==peer ? .62 : 0;
    rig.goal=game ? {x:game.x+Math.sin(game.rot)*1.045,z:game.z+offset,yaw:game.rot} : peer.pose;
  }

  function remove(id) {
    const rig=rigs.get(id);
    if (!rig) return;
    scene.remove(rig.body.root);
    rig.sync.dispose();
    rig.label.dispose();
    rig.body.dispose();
    rigs.delete(id);
    if (rig.machine) assignMachines();
  }

  function chat(id,text) {
    const rig=rigs.get(id);
    if (!rig) return;
    rig.label.paint(text);
    rig.until=performance.now()+6200;
  }

  function emote(id,gesture) {
    const rig=rigs.get(id);
    if (!rig) return;
    rig.gesture=gesture?.kind || '';
    rig.started=performance.now();
    rig.label.paint(gesture?.icon || '',!!gesture);
    rig.until=gesture ? rig.started+duration : 0;
  }

  function update(dt,player,reduced) {
    const now=performance.now();
    const k=-Math.expm1(-dt*15);
    for (const rig of rigs.values()) {
      const {body,goal,label}=rig, root=body.root, p=root.position;
      const dx=deltaX(goal.x,p.x), dz=goal.z-p.z;
      const distance=Math.hypot(dx,dz);
      const snap=rig.snap || distance>3.6;
      const step=snap ? 1 : k;
      p.x=wrapX(p.x+dx*step);
      p.z+=dz*step;
      const seated=underground(goal.x,goal.z) ? seatAt(goal) : insideSaloon(goal.x,goal.z) && saloonSeats.some(s=>Math.hypot(goal.x-s.x,goal.z-s.z)<.055);
      p.y=underground(p.x,p.z) ? clubFloor(p.x,p.z)
        : insideSaloon(p.x,p.z) ? saloonFloor(p.x,p.z) : (p.z<1.98 || insideCasino(p.x,p.z) ? .064 : .032)+theatre.floor(p.x,p.z);
      label.tag.position.y=seated?1.5:1.89;
      const turn=goal.yaw-(goal.headYaw ?? 0)+Math.PI-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*step;
      rig.snap=false;
      const speed=snap ? 0 : distance*k/Math.max(.001,dt);
      const range=Math.hypot(deltaX(player.x,p.x),player.z-p.z);
      root.visible=range>.38;
      const walking=speed>.16;
      rig.phase+=dt*(walking ? Math.min(2.15,.85+speed*.41) : 1);
      const progress=(now-rig.started)/duration;
      if (progress>=1) rig.gesture='';
      body.animate(dt,{
        look:goal.headYaw,pitch:goal.pitch,
        gesture:rig.gesture || '',progress:rig.gesture ? (reduced ? .4 : progress) : 0,
        mode:rig.machine ? 'play' : seated ? 'sit' : walking ? 'walk' : 'idle',
        phase:reduced ? 0 : rig.phase, move:Math.min(1,speed/1.4)
      });
      // Match the perspective camera's vertical field on narrow touch screens.
      const size=Math.max(.115,96/(innerHeight*.755),96*.98/innerWidth);
      const h=Math.min(1.85, Math.max(.25,range*size));
      label.tag.scale.set(h*3.2,h,1);
      if (rig.until && now>rig.until) { label.paint(); rig.until=0; }
      rig.sync();
    }
  }
  return {pose,remove,chat,emote,update,clear(){for (const id of rigs.keys()) remove(id);}};
}
