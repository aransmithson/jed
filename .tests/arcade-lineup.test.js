import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { machines as original, lineup as classic } from '../home/street/arcade-lineup.js';
import { machines, lineup } from '../home/street2/arcade-lineup.js';
import { createFloor } from '../home/street2/floor.js';

test('the 3D floor seats all NPCs and leaves the meadow available on arrival', () => {
  const cabinets = machines.map(game => ({game}));
  const floor = createFloor(cabinets);
  assert.equal(floor.people.length, 8);
  assert.ok(floor.people.every(person => person.cabinet.occupant === person));
  assert.ok(!cabinets.find(c => c.game.asset === 'fat-bee-meadow').occupant);
});

test('Street II adds Bumblebee Meadow without moving multiplayer slots or losing any title', () => {
  const bee = lineup.find(game => game.asset === 'fat-bee-meadow');
  assert.equal(bee.title, 'Bumblebee Meadow');
  assert.equal(bee.url, 'https://fat-bee-meadow.pages.dev/');
  assert.ok(!classic.some(game => game.asset === bee.asset));
  assert.equal(lineup.length, classic.length + 1);
  assert.equal(new Set(lineup.map(game => game.asset)).size, lineup.length);
  assert.equal(new Set(machines.map(game => game.cabinetId)).size, original.length);
  const pose = ({x,z,rot}) => [x,z,rot];
  assert.deepEqual(machines.map(pose), original.map(pose));
  for (const game of lineup) {
    assert.ok(machines.includes(game), game.title + ' must launch from a physical cabinet');
    assert.ok(existsSync(new URL('../home/art/' + game.asset + '.webp', import.meta.url)));
  }
});
