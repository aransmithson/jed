import { lineup as wall, machines as layout } from '../street/arcade-lineup.js?v=centre';
export { rowSpacing } from '../street/arcade-lineup.js?v=centre';

// Keep every multiplayer seat at its original index. Sunwake still has its
// wall cabinet; Street II uses its second, entrance-side seat for the meadow.
const slot = layout.find(game => game.cabinetId === 'centre-sunwake');
const meadow = {
  title: 'Bumblebee Meadow', asset: 'fat-bee-meadow', cabinetId: 'fat-bee-meadow',
  url: 'https://fat-bee-meadow.pages.dev/', color: '#ffcc42',
  tagline: 'Gather pollen. Fly home.', focusX: .46,
  x: slot.x, z: slot.z, rot: slot.rot,
};
export const lineup = [...wall, meadow];
export const machines = layout.map(game => game === slot ? meadow : game);
