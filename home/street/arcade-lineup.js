// The wall cabinets double as the catalogue: one library entry per game.
export const rowSpacing = 2.35;
export const lineup = [
  { title: 'Tidekeepers', asset: 'tidekeepers', url: 'https://tidekeepers.pages.dev/', color: '#21deed', tagline: 'Weather the isles.' },
  { title: 'Sông Hoa', asset: 'song-hoa', url: 'https://lantern-boat.pages.dev/', color: '#ff629a', tagline: 'Follow the lanterns.' },
  { title: 'Forest Forage', asset: 'forest-forage', url: 'https://forest-forage.pages.dev/', color: '#a4e552', tagline: 'Find the forest harvest.' },
  { title: 'Clawmania', asset: 'clawmania', url: 'https://clawmania.pages.dev/', color: '#ff9b87', tagline: 'Grab a plush prize.' },
  { title: 'Jed in Space', asset: 'jed-in-space', url: 'https://jedin.space/', color: '#b993ff', tagline: 'Beyond the atmosphere.' },
  { title: 'Zen Pond', asset: 'zen-pond', url: 'https://zenfish.pages.dev/', color: '#7ff1c1', tagline: 'Drift among the koi.' },
  { title: 'Sunwake', asset: 'sunwake', url: 'https://sunwake-ekh.pages.dev/', color: '#ffd34e', tagline: 'Catch the wind.', focusX: .88 },
  { title: 'Off Road Racer', asset: 'off-road-racer', url: 'https://off-road-racer.pages.dev/', color: '#ff7338', tagline: 'Kick up the dust.', focusX: .63 },
].map((game, index) => {
  const side = index % 2 ? 1 : -1;
  return { ...game, cabinetId: game.asset, x: side * 4.49, z: -.30 - Math.floor(index / 2) * rowSpacing, rot: -side * Math.PI / 2 };
});

// The island faces out into the two aisles. Each shell extends .484 m behind
// its origin, so the opposing backs clear each other by just over 5 cm.
const island = [6, 7, 4, 5, 1, 0].map((index, position) => {
  const game = lineup[index], side = position % 2 ? 1 : -1;
  return {
    ...game, cabinetId: 'centre-' + game.asset, x: side * .51,
    z: -.97 - Math.floor(position / 2) * 1.64, rot: side * Math.PI / 2,
  };
});
export const machines = [...lineup, ...island];
