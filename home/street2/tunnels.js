// Crossing halfway between two ribs puts the next rib at the same distance
// on the far side. The intervening bay also keeps a reversal from bouncing.
export const tunnelMouth = 27.45;
export const tunnelBay = 4.08;
export const tunnelSeam = tunnelMouth + 1.5 * tunnelBay;
const landing = tunnelMouth + .5 * tunnelBay;
const insideBore = z => z >= 3.25 && z < 13.65;

export function inBounds(x, z) {
  const distance = Math.abs(x);
  if (distance < 17.8) return true;
  if (distance < tunnelMouth - .65) return z >= 2.15 && z < 13.65;
  // Include a full movement step beyond the seam, not a wall on the seam.
  return distance < tunnelSeam + .5 && insideBore(z);
}

export function wrapTunnel(player, cars) {
  if (Math.abs(player.x) < tunnelSeam || !insideBore(player.z)) return false;
  const direction = Math.sign(player.x);
  player.x -= direction * (tunnelSeam + landing);

  // Keep the same line unless we would emerge in a car or its braking zone.
  // Neither footway overlaps a lane, even when the cars pass one another.
  if (cars.some(({car}) => car.visible && Math.abs(player.x - car.position.x) < 5.45
      && Math.abs(player.z - car.position.z) < 1.48)) {
    player.z = player.z < 9.1 ? 4.9 : 13.05;
  }
  return direction > 0 ? 'west' : 'east';
}
