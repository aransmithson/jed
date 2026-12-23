import { lineup as wall, machines as layout } from '../street/arcade-lineup.js?v=centre';
export { rowSpacing } from '../street/arcade-lineup.js?v=centre';

// Reuse duplicate centre seats while preserving every multiplayer index,
// cabinet position and original wall title.
function centreGame(previous, game) {
  const { x, z, rot } = layout.find(item => item.cabinetId === 'centre-' + previous);
  return { ...game, cabinetId: game.asset, x, z, rot };
}
const replacements = new Map([
  ['centre-sunwake', centreGame('sunwake', {
    title: 'Bumblebee Meadow', asset: 'fat-bee-meadow',
    url: 'https://fat-bee-meadow.pages.dev/', color: '#ffcc42',
    tagline: 'Gather pollen. Fly home.', focusX: .46,
  })],
  ['centre-zen-pond', centreGame('zen-pond', {
    title: 'Sunwake Sail', asset: 'sunwake-sail',
    url: 'https://sunwake-sail.pages.dev/', color: '#48e0cf',
    tagline: 'Race the Ionian wind.', focusX: .64,
  })],
  ['centre-jed-in-space', centreGame('jed-in-space', {
    title: 'Peak Ballz', asset: 'peak-ballz',
    url: 'https://peakballz2.pages.dev/', color: '#38bdf8',
    tagline: 'Drop the summit. Hit the ramps.', focusX: .62,
  })],
]);
export const lineup = [...wall, ...replacements.values()];
export const machines = layout.map(game => replacements.get(game.cabinetId) || game);
