export const front=15.55, back=29.65, halfWidth=10.95, door=1.68;
export const insideCasino=(x,z)=>z>front && z<back && Math.abs(x)<halfWidth;

// Face the crossing (-Z). Approaching from the arcade, +X is on the left.
// Keep the positions, table footprints, dealer space and prompts together.
export const stations=[
  {id:'cashier', title:'Cashier', x:4.75,z:19.15, rotation:1.05, width:3.5,depth:1, staff:3},
  {id:'roulette', title:'Roulette', x:0,z:21.45, width:3.4,depth:1.65, staff:5},
  {id:'blackjack', title:'Blackjack', x:5.55,z:24.45, width:2.75,depth:1.65, staff:0},
  {id:'poker', title:'Three-card poker', x:-5.55,z:24.45, width:2.75,depth:1.65, staff:7},
  {id:'bus', title:'Ride the Bus', x:-5.55,z:19.15, width:2.9,depth:1.65, staff:1},
  {id:'rocket', title:'Afterburn', x:0,z:27.86, width:3.4,depth:1.65},
];

const cashier=stations[0];
const sin=Math.sin(cashier.rotation), cos=Math.cos(cashier.rotation);
function deskSpace(x,z) {
  const dx=x-cashier.x,dz=z-cashier.z;
  return {along:Math.abs(dx*cos-dz*sin),depth:dx*sin+dz*cos};
}
export function casinoHint(player,chips) {
  if (chips) return 'Face a table to play · Cash in chips at the cashier.';
  const yaw=Math.atan2(player.x-cashier.x,player.z-cashier.z)-player.yaw;
  const bearing=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  const direction=Math.abs(bearing)<.42 ? 'ahead' : Math.abs(bearing)>2.54 ? 'behind you'
    : bearing>0 ? 'to your left' : 'to your right';
  return 'Cashier '+direction+' · Exchange notes for chips.';
}

export function casinoBounds(x,z) {
  if (z<13.65) return true;
  if (Math.abs(x)>halfWidth-.36 || z>back-.36) return false;
  if (Math.abs(z-front)<.4 && Math.abs(x)>door-.32) return false;
  return !stations.some(s=>{
    const dx=Math.abs(x-s.x),dz=z-s.z;
    if (s.id==='cashier') {
      const {along,depth}=deskSpace(x,z);
      return along<s.width/2+.29 && depth>-.8 && depth<1.69;
    }
    if (dx<.58 && dz>0 && dz<1.64) return true;
    return s.id==='roulette' || s.id==='rocket' ? dx<s.width/2+.24 && Math.abs(dz)<s.depth/2+.24
      : Math.hypot(dx/(s.width/2+.25),dz/(s.depth/2+.25))<1;
  });
}

export function casinoTarget(player) {
  if (!insideCasino(player.x,player.z)) return null;
  let best=null, score=Infinity;
  for(const s of stations) {
    const dx=player.x-s.x, dz=player.z-s.z, d=Math.hypot(dx,dz);
    if (s.id==='cashier') {
      const {along,depth}=deskSpace(player.x,player.z);
      if(depth>-.5 || along>2.1) continue;
    }
    const aim=(dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw))/d;
    if (d>2.95 || aim<.55 || d+2*(1-aim)>=score) continue;
    score=d+2*(1-aim);
    best=s;
  }
  return best;
}
