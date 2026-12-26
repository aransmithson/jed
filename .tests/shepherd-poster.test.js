import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
test('Jedin home and the Street II window use the illustrated Shepherd poster', () => {
  assert.match(read('home/launcher.js'), /art: 'shepherds-whistle', poster: 'shepherds-whistle-poster'/);
  assert.match(read('home/launcher.js'), /game\.poster \|\| game\.art/);
  assert.match(read('home/street2/world.js'), /shepherds-whistle-poster\.webp/);
  assert.match(read('home/street2/world.js'), /if \(illustrated\) \{\s*ctx\.drawImage\(illustrated, 0, 0, 960, 600\);\s*return;/);
  assert.ok(existsSync(new URL('../home/art/shepherds-whistle-poster.webp',import.meta.url)));
  assert.match(read('home/style.css'), /\.tile\[data-game="shepherds-whistle"\] img \{ object-fit: contain;/);
  assert.match(read('home/style.css'), /\.hero-art img\[data-game="shepherds-whistle"\][^}]*object-fit: contain/);
});
