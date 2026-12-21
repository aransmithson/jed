// The Deep: a secret passage linking Low Tide (beneath Relax) with Velvet Vice
// (beneath Copper Spur), descending to a hexagonal observatory between them.
// Everything here is pure geometry and state, in district metres, so it can be
// tested without a renderer. The passage is a separate layer: its footprint
// crosses streets and venues, so the player is only "in" it after walking
// through one of the two doors.
import { origin } from './club-floor.js';

const tau = Math.PI*2;
// Doors sit in the room walls. (nx,nz) points out of the room into the passage.
export const lowTideDoor = {id:'lowTide',x:origin.x+4.15,z:origin.z+6.89,nx:0,nz:1,half:.55,height:2.3,y:origin.y,wall:.095};
export const cellarDoor = {id:'cellar',x:16.94,z:40.5,nx:-1,nz:0,half:.5,height:2.2,y:-3.3,wall:.065};
export const doors = [lowTideDoor,cellarDoor];
// Gaps in each room's own wall, in that room's local coordinates.
export const lowTideGap = {z:lowTideDoor.x-origin.x,half:lowTideDoor.half,height:lowTideDoor.height};
export const cellarGap = {z:cellarDoor.z,half:cellarDoor.half,height:cellarDoor.height};

export const halfWidth = 1.1, ceiling = 2.7, hubY = -9, wallHeight = 3.4;
export const radius = 7.5, apothem = radius*Math.sqrt(3)/2, domeRise = 4.4;
export const playerRadius = .25;
const stub = 2.2;
const landing = d => ({x:d.x+d.nx*stub,z:d.z+d.nz*stub});
const A1 = landing(lowTideDoor), B1 = landing(cellarDoor);
// Centring the hub on the line between the landings keeps both long
// passages straight and square to opposite walls of the hexagon.
export const hub = {x:(A1.x+B1.x)/2,z:(A1.z+B1.z)/2};
const reach = Math.hypot(A1.x-hub.x,A1.z-hub.z);
export const axis = {x:(A1.x-hub.x)/reach,z:(A1.z-hub.z)/reach};
export const heading = Math.atan2(axis.z,axis.x);
export const corners = Array.from({length:6},(_,k)=>{
  const a = heading+Math.PI/6+k*Math.PI/3;
  return {x:hub.x+radius*Math.cos(a),z:hub.z+radius*Math.sin(a)};
});

function route(door,sign) {
  const ux = axis.x*sign, uz = axis.z*sign, land = landing(door);
  const gate = {x:hub.x+ux*apothem,z:hub.z+uz*apothem};
  return [
    {x:door.x,z:door.z,y:door.y},
    {x:land.x,z:land.z,y:door.y},
    {x:land.x-ux*2,z:land.z-uz*2,y:door.y},
    {x:gate.x+ux*2.5,z:gate.z+uz*2.5,y:hubY},
    {x:gate.x,z:gate.z,y:hubY},
  ];
}
export const corridors = [
  {door:lowTideDoor,points:route(lowTideDoor,1),name:'Low Tide'},
  {door:cellarDoor,points:route(cellarDoor,-1),name:'Velvet Vice'},
];

// Hexagon test: distance from the centre along each wall normal.
export function inHub(x,z,margin=0) {
  const dx = x-hub.x, dz = z-hub.z;
  for (let k=0;k<6;k++) {
    const a = heading+k*Math.PI/3;
    if (dx*Math.cos(a)+dz*Math.sin(a) > apothem-margin) return false;
  }
  return true;
}

// Four reclining loungers face the projector, clear of both entrances.
export const loungers = [60,120,240,300].map((deg,i)=>{
  const a = heading+deg*Math.PI/180;
  const out = {x:Math.cos(a),z:Math.sin(a)};
  return {i,a,out,x:hub.x+out.x*4.3,z:hub.z+out.z*4.3,
    // Head at the outer end; looking up and in towards the centre.
    seat:{x:hub.x+out.x*4.95,z:hub.z+out.z*4.95,yaw:Math.atan2(out.x,out.z),pitch:.92}};
});
export const projectorRadius = 1.05;
function hubBlocked(x,z,r) {
  if (Math.hypot(x-hub.x,z-hub.z) < projectorRadius+r) return true;
  return loungers.some(({x:lx,z:lz,out})=>{
    const along = (x-lx)*out.x+(z-lz)*out.z, side = Math.abs((x-lx)*out.z-(z-lz)*out.x);
    return Math.abs(along) < .98+r && side < .40+r;
  });
}

function nearest(c,x,z) {
  let best = null;
  for (let i=0;i<c.points.length-1;i++) {
    const a = c.points[i], b = c.points[i+1], ex = b.x-a.x, ez = b.z-a.z;
    const t = Math.max(0,Math.min(1,((x-a.x)*ex+(z-a.z)*ez)/(ex*ex+ez*ez)));
    const d = Math.hypot(x-a.x-ex*t,z-a.z-ez*t);
    if (!best || d < best.d) best = {d,y:a.y+(b.y-a.y)*t,i,t};
  }
  return best;
}
export const doorDepth = (door,x,z) => (x-door.x)*door.nx+(z-door.z)*door.nz;
export const doorSide = (door,x,z) => (x-door.x)*door.nz-(z-door.z)*door.nx;

export function inCorridor(c,x,z,r=playerRadius) {
  const depth = doorDepth(c.door,x,z);
  if (depth <= 0) return false;
  // The end wall either side of the narrow doorway.
  if (depth < .3+r && Math.abs(doorSide(c.door,x,z)) > c.door.half-r) return false;
  return nearest(c,x,z).d < halfWidth-r;
}
// A strip straddling the doorway, either side of the wall plane.
export function inMouth(c,x,z,r=playerRadius) {
  const depth = doorDepth(c.door,x,z);
  return depth > -.55 && depth <= .6 && Math.abs(doorSide(c.door,x,z)) < c.door.half-r;
}
export function walkable(x,z,r=playerRadius) {
  if (inHub(x,z,r) && !hubBlocked(x,z,r)) return true;
  return corridors.some(c=>inCorridor(c,x,z,r));
}
// Strictly beyond the door planes, ignoring obstacles.
export function footprint(x,z) {
  if (inHub(x,z)) return true;
  return corridors.some(c=>doorDepth(c.door,x,z) > 0 && nearest(c,x,z).d < halfWidth);
}
export function deepFloor(x,z) {
  if (inHub(x,z,-.4)) return hubY;
  let best = null;
  for (const c of corridors) {
    const n = nearest(c,x,z);
    if (!best || n.d < best.d) best = n;
  }
  return best.y;
}
export function sector(x,z) {
  if (inHub(x,z)) return 'hub';
  const [a,b] = corridors.map(c=>nearest(c,x,z).d);
  return a <= b ? 'lowTide' : 'cellar';
}
// Distance walked from a door along its passage, for fading room sound.
export function fromDoor(c,x,z) {
  const n = nearest(c,x,z);
  let sum = 0;
  for (let i=0;i<n.i;i++) {
    const a = c.points[i], b = c.points[i+1];
    sum += Math.hypot(b.x-a.x,b.z-a.z);
  }
  const a = c.points[n.i], b = c.points[n.i+1];
  return sum+n.t*Math.hypot(b.x-a.x,b.z-a.z);
}

// null leaves the room and street collision in charge.
export function deepBounds(x,z,player,inside,open) {
  if (inside) {
    if (walkable(x,z)) return true;
    return corridors.some(c=>open[c.door.id] && inMouth(c,x,z));
  }
  for (const c of corridors) {
    if (!open[c.door.id]) continue;
    const depth = doorDepth(c.door,player.x,player.z);
    const close = depth > -2.2 && depth <= .6 && Math.abs(doorSide(c.door,player.x,player.z)) < 2;
    if (!close) continue;
    if (inMouth(c,x,z) || (inCorridor(c,x,z) && doorDepth(c.door,x,z) < .9)) return true;
  }
  return null;
}

// Which layer the player is on. Entering needs a step from a doorway; a
// jump of more than a stride (a teleport to the arcade or casino) leaves it.
export function deepLayer() {
  let inside = false, last = null;
  return {
    get inside(){return inside;},
    leave(){inside = false;},
    snap(p){last = {x:p.x,z:p.z};},
    settle(p,open) {
      const moved = last ? Math.hypot(p.x-last.x,p.z-last.z) : Infinity;
      if (moved > 1.2) inside = false;
      else if (inside) inside = footprint(p.x,p.z);
      else inside = footprint(p.x,p.z) && corridors.some(c=>open[c.door.id] && inMouth(c,last.x,last.z,0));
      last = {x:p.x,z:p.z};
      return inside;
    }
  };
}

// Invisible pressure pads right in front of each tunnel door, plus hidden
// switches beside them: a decoy glass bong in Low Tide and a brass ring in Velvet Vice.
export const lowTidePad = {x:lowTideDoor.x,z:lowTideDoor.z-.95,rx:.56,rz:.56};
export const cellarPad = {x:cellarDoor.x+.82,z:cellarDoor.z,rx:.48,rz:.52};
export const lowTideSwitch = {x:lowTideDoor.x+1.05,y:lowTideDoor.y+1.0,z:lowTideDoor.z-.45};
export const cellarSwitch = {x:cellarDoor.x+.18,y:cellarDoor.y+1.35,z:cellarDoor.z+.85};

// Two ordered events followed by a fresh footfall on the door's pressure pad.
export function eventLock(pad,first,second,unlocked=false) {
  let open = unlocked, progress = 0, over = false;
  return {
    get open(){return open;}, get armed(){return progress === 2;}, get progress(){return progress;},
    unlock(){open = true;progress = 0;},
    trigger(event) {
      if (open) return false;
      if (event === first) {progress = 1;return true;}
      if (event === second && progress === 1) {progress = 2;return true;}
      if (event === second) progress = 0;
      return false;
    },
    step(p) {
      const on = Math.abs(p.x-pad.x) < pad.rx && Math.abs(p.z-pad.z) < pad.rz;
      const clicked = on && !over && progress === 2;
      over = on;
      if (clicked) {open = true;progress = 0;}
      return clicked;
    }
  };
}
export { tau };
