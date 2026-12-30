// Stable public links shared by the homepage and Street II, independent of game hosting.
const slugs = {
  'tidekeepers': 'Tidekeepers',
  'song-hoa': 'SongHoa',
  'forest-forage': 'ForestForage',
  'clawmania': 'Clawmania',
  'jed-in-space': 'JedInSpace',
  'zen-pond': 'ZenPond',
  'sunwake': 'Sunwake',
  'off-road-racer': 'OffRoadRacer',
  'fat-bee-meadow': 'BumblebeeMeadow',
  'sunwake-sail': 'SunwakeSail',
  'peak-ballz': 'PeakBallz',
  'shepherds-whistle': 'ShepherdsWhistle',
};

export function arcadeUrl(asset) {
  return 'https://jedin.space/arcade/' + slugs[asset];
}
