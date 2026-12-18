// Both addresses at the join describe the same cross-section of one passage.
// Keep the player and traffic on a shared, periodic street coordinate.
export const tunnelMouth = 27.45;
export const tunnelBay = 4.08;
export const tunnelSeam = tunnelMouth + 2 * tunnelBay;
export const loopLength = tunnelSeam * 2;
export const wrapX = x => x - loopLength * Math.floor((x + tunnelSeam) / loopLength);
export const deltaX = (x,origin) => wrapX(x-origin);
const insideBore = z => z >= 3.25 && z < 13.65;

export function inBounds(x,z) {
  const distance = Math.abs(x);
  if (distance < 17.8) return true;
  if (distance < tunnelMouth - .65) return z >= 2.15 && z < 13.65;
  return distance < tunnelSeam + .5 && insideBore(z);
}

export function wrapTunnel(player) {
  if (insideBore(player.z)) player.x = wrapX(player.x);
}
