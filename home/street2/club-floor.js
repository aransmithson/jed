// The hidden stair runs west from Relax. Club space faces the bar (-Z),
// so its right-hand wall is north in the district. All distances in metres.
export const entrance={x:-17.52,z:-6.22,half:1.11};
export const origin={x:-29.35,y:-3.84,z:entrance.z};
export const stair={start:-18.12,end:-23.70,steps:18};
export const clubPoint=(x,z)=>({x:origin.x+z,z:origin.z-x});
export const clubSpace=p=>({x:origin.z-p.z,z:p.x-origin.x});
export const underground=(x,z)=>x<entrance.x && z<1;
export const depth=x=>Math.min(1,Math.max(0,(stair.start-x)/(stair.start-stair.end)));
export const clubFloor=(x,z)=>underground(x,z)?origin.y*depth(x):0;
export const streetPad={x:3.19,z:-8.09,rx:.48,rz:.5};
export const relaxPad={x:-16.45,z:entrance.z,rx:.54,rz:.63};
export const pots=[[-16.33,-1.22],[-12.78,-.13],[-6.8,-5.92],[-6.85,-11.96],[-16.53,-11.92]];

export function orderedLock(pad,first,second,unlocked=false) {
  let open=unlocked,progress=0,over=false;
  return {
    get open(){return open;},get armed(){return progress===2;},
    reset(){open=false;progress=0;},
    touch(item){
      if(open)return false;
      if(item===first)progress=1;
      else if(item===second && progress===1)progress=2;
      else progress=0;
      return progress!==0;
    },
    step(p){
      const on=Math.abs(p.x-pad.x)<pad.rx && Math.abs(p.z-pad.z)<pad.rz;
      const clicked=on && !over && progress===2;
      over=on;
      if(clicked){open=true;progress=0;}
      return clicked;
    }
  };
}

export const sofas=[
  {x:-5.92,z:0,rot:Math.PI/2},
  {x:-3.48,z:4.76,rot:Math.PI}
];
export const hookahs=[[-4.14,-1.58],[-4.14,1.58],[-2.55,3.14]];
export const cushions=[[3.12,4.39],[5.17,3.86]];
const seats=sofas.map(({x,z,rot})=>({kind:'sofa',x,z,yaw:rot-Math.PI/2,reach:2.26}));
export function seatAt(p){
  const {x,z}=clubSpace(p);
  return seats.find(s=>Math.hypot(s.x-x,s.z-z)<.06);
}
export const stations=[
  {kind:'buy',x:0,z:-3.03,reach:2.62},
  {kind:'take',x:-1.88,z:-3.04,reach:2.06},
  {kind:'grind',x:1.87,z:-3.04,reach:2.06},
  {kind:'console',x:6.26,z:0,reach:3.18},
  {kind:'stereo',x:-5.12,z:-4.45,reach:2.33},
  ...seats,
  ...hookahs.map(([x,z])=>({kind:'hookah',x,z,reach:1.75})),
  ...cushions.map(([x,z])=>({kind:'beanbag',x,z,reach:1.95}))
];

export function clubTarget(p) {
  if(!underground(p.x,p.z) || p.x>stair.end)return null;
  const {x,z}=clubSpace(p);
  let score=Infinity,target=null;
  for(const s of stations){
    const dx=s.x-x,dz=s.z-z,d=Math.hypot(dx,dz);
    if(d>s.reach)continue;
    const aim=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/d;
    const weight=d+3*(1-aim);
    if(aim>.64 && weight<score){target=s;score=weight;}
  }
  return target;
}

export function canEnter(x,z,travel){
  if(travel<.97 || z>1)return false;
  const u=origin.z-z,v=x-origin.x;
  if(x>stair.end-.28)return Math.abs(u)<entrance.half-.28;
  if(Math.abs(u)>6.48 || v< -5.33)return false;
  if(v< -2.54 && Math.abs(u)<2.93)return false; // counter and staff
  if(v< -4.04)return false;
  if(v>4.59 && (Math.abs(u-1.96)<.56 || u>5.66))return false;
  if(u>5.57 && Math.abs(v)<2.35)return false;
  if(u< -5.05 && Math.abs(v)<2.06 || v>3.91 && Math.abs(u+3.48)<2.06)return false;
  if(hookahs.some(([a,b])=>Math.hypot(u-a,v-b)<.71))return false;
  return !cushions.some(([a,b])=>Math.hypot(u-a,v-b)<.94);
}

// One fictional portion and a loaned piece of glass. Keep them in the
// existing session wallet so they survive exactly as long as the coin debit.
export function useItem(wallet,kind){
  switch(kind){
    case 'buy':
      if(wallet.bud || !wallet.coins)return false;
      wallet.coins--;wallet.bud='whole';break;
    case 'take':
      if(wallet.bong)return false;
      wallet.bong=true;break;
    case 'return':
      if(!wallet.bong || wallet.bud==='packed')return false;
      delete wallet.bong;break;
    case 'grind':
      if(wallet.bud!=='whole')return false;
      wallet.bud='ground';break;
    case 'pack':
      if(!wallet.bong || wallet.bud!=='ground')return false;
      wallet.bud='packed';break;
    case 'smoke':
      if(!wallet.bong || wallet.bud!=='packed')return false;
      delete wallet.bud;break;
    default:return false;
  }
  return true;
}
