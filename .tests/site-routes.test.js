import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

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

test('/play is the original Jed in Space game, and game launchers point to it', () => {
  const game = read('play.html');
  assert.match(game, /<title>Jed in Space<\/title>/);
  assert.match(game, /new Audio\('loop\.mp3'\)/);
  assert.equal(new URL('loop.mp3', host + '/play').pathname, '/loop.mp3');
  assert.match(read('home.html'), /href="\/play">Jed in Space/);
  assert.match(read('home/launcher.js'), /art: 'jed-in-space'[\s\S]*?url: '\/play'/);
  assert.match(read('home/street/arcade-lineup.js'), /asset: 'jed-in-space', url: '\/play'/);
});

test('/home remains the flat homepage and existing Street II bookmarks still work', () => {
  assert.match(read('home.html'), /<title>JEDIN — Play another world/);
  assert.match(read('home.html'), /href="\/">3D Arcade/);
  assert.match(read('_redirects'), /^\/home\/street2 \/ 302$/m);
  assert.match(read('_redirects'), /^\/home\/street2\.html \/ 302$/m);
});
