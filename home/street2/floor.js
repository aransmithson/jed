// Each aisle has a walking lane between two banks of controls.
// A reservation is not an occupant: people can still take an empty machine.
const names = ['Nova', 'Rin', 'Dex', 'Iris', 'Juno', 'Ash', 'Kit', 'Sol'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const side = b => Math.sign(b.game.x);
const spot = b => ({x: b.game.x + Math.sin(b.game.rot) * 1.045, z: b.game.z});
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const face = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);

export function createFloor(cabinets, random = Math.random) {
  const people = [];
  let now = 0;
  const pick = list => list[Math.floor(random() * list.length)];
  function sit(p, b) {
    Object.assign(p, spot(b), {cabinet:b, heading:b.game.rot + Math.PI, mode:'play', next:null, path:[], until:now + (p.id >= 6 ? 3 + random()*6 : 22 + random()*38)});
    p.yaw = p.heading;
    b.occupant = p;
  }

  function release(p, seconds) {
    if (p.cabinet) {
      p.cabinet.hold = now + seconds;
      p.cabinet.occupant = null;
      p.cabinet = null;
    }
    p.next = null;
  }

  function route(p, player) {
    const free = cabinets.filter(b => side(b) === p.side && !b.visitor && !b.occupant && !(b.hold > now)
      && !people.some(other => other.next === b) && dist(spot(b), player) > 1.25);
    p.next = pick(free.filter(b => Math.abs(b.game.z - p.z) > 1.5)) || pick(free);
    const lane = p.side * (2.38 + (p.id % 2) * .23);
    p.goal = p.next ? spot(p.next) : {x:lane,z:p.z < -3 ? -1.4 : -5.8};
    p.path = [{x:lane,z:p.z},{x:lane,z:p.goal.z},p.goal];
    p.mode='walk'; p.wait=0;
  }

  // Start with different games visible on the two sides of the entrance.
  const placements = ['centre-sunwake','centre-off-road-racer','forest-forage','clawmania',
    'jed-in-space','zen-pond','centre-song-hoa','centre-tidekeepers'];
  placements.forEach((id, i) => {
    const b = cabinets.find(item => item.game.cabinetId === id);
    const p = {id:i, name:names[i], side:side(b), cooldown:0, look:0, move:0, phase:random()*4};
    people.push(p);
    sit(p,b);
    if (i>=6) p.until = .5 + (i-6) * 4;
  });

  function target(player) {
    if (player.z > 1.66 || Math.abs(player.x)>5) return null;
    let best = null, score = 2.3;
    for (const p of people) {
      if (p.side * player.x < 1.13 || p.mode==='agree' || p.passing > now) continue;
      if (p.cabinet && (player.x - p.cabinet.game.x) * Math.sin(p.cabinet.game.rot) < .94) continue;
      const d = dist(p,player);
      const facing = ((player.x-p.x)*Math.sin(player.yaw)+(player.z-p.z)*Math.cos(player.yaw))/Math.max(.01,d);
      const value = d + (1-facing)*1.9;
      if (d < 1.95 && facing > .57 && value < score) { score=value; best=p; }
    }
    return best;
  }

  function ask(p, player) {
    if (p.cooldown > now || p.mode==='agree') return null;
    const yes = random() < .59;
    p.mode = yes ? 'agree' : 'refuse';
    p.heading = face(p,player);
    p.until = now + (yes ? .75 : 2.15);
    p.cooldown = now + (yes ? 6 : 4.4);
    p.phase = 0;
    const line = yes ? pick(['Sure. All yours.', 'No worries, go ahead.', 'I was just leaving.'])
      : pick(['Get lost. I’m on a streak.', 'Get lost! Not a chance.', 'Hey, get lost!']);
    return {yes, line, name:p.name};
  }

  // Only plan a detour when a normal straight route becomes occupied. A 9×32
  // grid covers an aisle; diagonal shortcuts are checked against body radii.
  function detour(p, walkers) {
    const frontier=[p], parents=new Map([[p,null]]), visited=new Set();
    const clear=(a,b) => {
      const dx=b.x-a.x, dz=b.z-a.z, len=dx*dx+dz*dz || 1;
      for(const q of walkers){
        const k=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.z-a.z)*dz)/len));
        if(k>0 && Math.hypot(a.x+k*dx-q.x,a.z+k*dz-q.z)<.55)return false;
      }
      return true;
    };
    for(let i=0;i<frontier.length;i++){
      const a=frontier[i];
      if(clear(a,p.goal)){
        const path=[p.goal];
        let node=a;
        while(node!==p){
          const parent=parents.get(node);
          if(!clear(parent,path[0]))path.unshift(node);
          node=parent;
        }
        return path;
      }
      for(const [dx,dz] of [[0,-1],[0,1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const col=Math.round((a.x*p.side-1.57)/.235)+dx, row=Math.round((a.z+7.44)/.235)+dz;
        const key=row*9+col;
        if(col<0||col>8||row<0||row>31||(row<4&&col<2)||visited.has(key))continue;
        const b={x:p.side*(1.57+col*.235),z:row*.235-7.44};
        if(!clear(a,b))continue;
        visited.add(key);parents.set(b,a);frontier.push(b);
      }
    }
    return null;
  }

  function walk(p, dt, player) {
    const waypoint = p.path[0];
    if (!waypoint) {
      if (p.next && !p.next.visitor && !p.next.occupant && !(p.next.hold > now) && dist(spot(p.next),player) > .72) sit(p,p.next);
      else { p.next = null; p.mode = 'idle'; p.until = now+1.3; }
      return;
    }
    const distance = dist(p,waypoint);
    if (distance < .04) { p.path.shift(); return; }
    const step = Math.min(distance,dt*(.96+.07*(p.id%4)));
    const dx=(waypoint.x-p.x)/distance, dz=(waypoint.z-p.z)/distance;
    const next={x:p.x+dx*step,z:p.z+dz*step};
    const blockers = [player,...people].filter(q=>q!==p && Math.sign(q.x)===p.side);
    if(blockers.some(q=>dist(next,q)<.49 && dist(next,q)<dist(p,q))) {
      p.wait+=dt;
      if(p.wait>.1+p.id*.024) {
        const path=detour(p,blockers);
        if(path) p.path=path;
        else route(p,player);
        p.wait=0;
      }
      return;
    }
    p.wait=0;p.heading=Math.atan2(dx,dz);
    p.x=next.x;p.z=next.z;p.move=1;
  }

  function update(dt, player) {
    now += dt;
    for (const p of people) {
      p.phase += dt;
      p.move = 0;
      if (p.mode==='walk') walk(p,dt,player);
      else if (now >= p.until) {
        if (p.mode==='refuse' && p.cabinet) {
          p.mode='play'; p.heading=p.cabinet.game.rot + Math.PI; p.until=now+18+random()*18;
        } else if (p.mode==='play' && dist(p,player)<1.8) p.until=now+5;
        else {
          const agreed = p.mode==='agree';
          if (agreed) p.passing=now+4;
          release(p,agreed ? 30 : 7);
          route(p,player);
        }
      }
      p.yaw += turn(p.heading-p.yaw)*Math.min(1,dt*8);
      p.look = Math.max(-.65,Math.min(.65,turn(p.heading-p.yaw)));
    }
  }

  function clearFor(game) {
    const b=cabinets.find(c=>c.game===game);
    if (!b) return;
    b.hold=now+25;
    for (const p of people) {
      if (p.cabinet !== b && p.next !== b) continue;
      release(p,25);
      const spare = cabinets.find(c => side(c)===p.side && !c.visitor && !c.occupant && c!==b && !people.some(other=>other.next===c) && !(c.hold>now));
      if (spare) sit(p,spare);
      else route(p,spot(b));
    }
  }
  return {people, target, ask, update, clearFor,
    canAsk: p => p.cooldown <= now && p.mode!=='agree' && p.mode!=='refuse',
    arrival(game) {
      const spots=[2.05,1.54,2.54,1.8,2.28].map(offset=>({x:game.x+Math.sin(game.rot)*offset,z:game.z}));
      const space=pos=>Math.min(...people.map(p=>dist(pos,p)));
      return spots.find(pos=>space(pos)>.53) || spots.sort((a,b)=>space(b)-space(a))[0];
    },
    blocked(x,z,player) {
      return people.some(p => p.cabinet && Math.hypot(x-p.x,z-p.z)<.44 && Math.hypot(x-p.x,z-p.z)<dist(player,p));
    },
  };
}
