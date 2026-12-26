import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lineup, machines } from '../home/street2/arcade-lineup.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const host = 'https://jedin.space';

test('root serves Street II with assets resolving at the apex', () => {
  const page = read('index.html');
  assert.match(page, /<title>Arcade Street II/);
  assert.match(page, /href="\/home" class="wordmark"/);
  const assets = [...page.matchAll(/(?:src|href)="([^"]+\.(?:css|js)(?:\?[^"]*)?)"/g)]
    .map(([, path]) => new URL(path, host).pathname);
  assert.ok(assets.length > 5);
  assert.ok(assets.every(path => path.startsWith('/home/') && existsSync(new URL('..' + path, import.meta.url))));
  const imports = JSON.parse(page.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
  assert.equal(Object.keys(imports)[0], '/home/street2/arcade-lineup.js');
  assert.match(Object.values(imports)[0], /^\/home\/street2\/arcade-lineup\.js\?/);
});

test('/play still serves the original Jed in Space game', () => {
  const game = read('play.html');
  assert.match(game, /<title>Jed in Space<\/title>/);
  assert.match(game, /new Audio\('loop\.mp3'\)/);
  assert.equal(new URL('loop.mp3', host + '/play').pathname, '/loop.mp3');
});

test('all Street II cabinets and homepage links use the verified game addresses', () => {
  const expected = {
    tidekeepers: 'Tidekeepers', 'song-hoa': 'SongHoa', 'forest-forage': 'ForestForage',
    clawmania: 'Clawmania', 'jed-in-space': 'JedInSpace', 'zen-pond': 'ZenPond',
    sunwake: 'Sunwake', 'off-road-racer': 'OffRoadRacer', 'fat-bee-meadow': 'BumblebeeMeadow',
    'sunwake-sail': 'SunwakeSail', 'peak-ballz': 'PeakBallz', 'shepherds-whistle': 'ShepherdsWhistle',
  };
  const assets = Object.keys(expected).sort();
  assert.deepEqual(lineup.map(game => game.asset).sort(), assets);
  const launcher = read('home/launcher.js');
  const fallback = read('home.html').split('<noscript>')[1].split('</noscript>')[0];
  assert.deepEqual([...launcher.matchAll(/art: '([^']+)'/g)].map(m => m[1]).sort(), assets);
  assert.equal((fallback.match(/<a href=/g) || []).length, assets.length);
  for (const game of machines) {
    assert.equal(game.url, game.asset === 'shepherds-whistle' ? 'https://shepherds-whistle.pages.dev/' : host + '/arcade/' + expected[game.asset]);
    assert.ok(fallback.includes('<a href="' + game.url + '">' + game.title + '</a>'));
  }
});

test('existing central Off Road Racer cabinet bookmarks still open its original wall game', () => {
  assert.match(read('home/street2/player.js'), /\['sunwake', 'zen-pond', 'jed-in-space', 'off-road-racer'\]\.includes\(asset\)/);
});
test('Peak Ballz leads the homepage, the preload and the no-script game list', () => {
  const home = read('home.html');
  const launcher = read('home/launcher.js');
  assert.equal(launcher.match(/art: '([^']+)'/)[1], 'peak-ballz');
  assert.match(home, /rel="preload" href="\/home\/art\/peak-ballz.webp" as="image"/);
  assert.match(home, /<ul class="fallback">\s*<li><a href="https:\/\/jedin.space\/arcade\/PeakBallz">Peak Ballz/);
  assert.match(home, /aria-label="Start slideshow"/);
});

test('/home remains the flat homepage and existing Street II bookmarks still work', () => {
  assert.match(read('home.html'), /<title>JEDIN — Play another world/);
  assert.match(read('home.html'), /href="\/">3D Arcade/);
  assert.match(read('_redirects'), /^\/home\/street2 \/ 302$/m);
  assert.match(read('_redirects'), /^\/home\/street2\.html \/ 302$/m);
});
