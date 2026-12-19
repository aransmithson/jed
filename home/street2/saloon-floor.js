// Metres in district coordinates; the cellar is physically behind and below the bar.
export const front = 15.65, back = 30, stairEnd = 36, stairX = 24.5;
export const ampKnob={x:13.23,z:18.63};
export const insideSaloon = (x,z) => x>=11.2 && x<=26.6 && z>=front && z<=42;
export function saloonFloor(x,z) {
  if (!insideSaloon(x,z)) return 0;
  return .065 - 3.365 * Math.min(1, Math.max(0,(z-back)/(stairEnd-back)));
}

// null leaves ordinary street, casino and tunnel collision in charge.
export function saloonBounds(x,z,doorTravel) {
  if (x<11.2 || x>26.6 || z<13.55) return null;
  if (z<front-.28) return true;
  if (z<front+.28) return Math.abs(x-14.7)<.89;
  if (z<back-.28) return x>11.52 && x<26.28;
  if (z<stairEnd+.28) return doorTravel>.92 && Math.abs(x-stairX)<.68;
  return z<41.70 && x>17.32 && x<25.18;
}

// 1 = paid, 2 = horseshoe, 3 = already open in existing saved sessions.
export function turnSaloonSwitch(wallet,kind) {
  if (kind==='switch' && wallet.spurLatch===1) wallet.spurLatch=2;
  else if (kind==='amp' && wallet.spurLatch===2) wallet.spurLatch='armed';
  else return false;
  return true;
}

// Persist only earned progress. Standing on the pad before the switch fires
// doesn't count: there must be a new footfall once it is armed.
export function makeCellarPad() {
  let over=false;
  return (player,wallet) => {
    const on=Math.abs(player.x-23)<.53 && Math.abs(player.z-28.3)<.49;
    const clicked=on && !over && wallet.spurLatch==='armed';
    over=on;
    if (clicked) wallet.spurLatch=3;
    return clicked;
  };
}
