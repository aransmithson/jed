import { arcadeUrl } from '../arcade-links.js?v=shepherds-whistle';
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
  ['centre-off-road-racer', centreGame('off-road-racer', {
    title: "Shepherd's Whistle", asset: 'shepherds-whistle',
    url: 'https://shepherds-whistle.pages.dev/', color: '#d6c66e',
    tagline: 'Guide Moss. Gather the flock.', focusX: .58,
  })],
]);
// Redirects change the iframe origin. Delegate permissions to the actual
// game host, not just the branded link, without granting them to every site.
function cabinet(game) {
  const origin = new URL(game.url, 'https://jedin.space').origin;
  const frameAllow = ['autoplay', 'fullscreen', 'gamepad', 'gyroscope', 'accelerometer', 'xr-spatial-tracking']
    .map(feature => feature + ' ' + origin).join('; ');
  return { ...game, url: arcadeUrl(game.asset), frameAllow };
}

// Preserve the existing left-hand Peak Ballz window advertisement.
export const windowPromos = [
  { side: -1, asset: 'peak-ballz' },
  { side: 1, asset: 'shepherds-whistle' },
];

export const machines = layout.map(game => cabinet(replacements.get(game.cabinetId) || game));
export const lineup = [...wall, ...replacements.values()].map(game =>
  machines.find(machine => machine.cabinetId === game.cabinetId)
);
