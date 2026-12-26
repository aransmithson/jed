import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { machines as original, lineup as classic } from '../home/street/arcade-lineup.js';
import { machines, lineup, windowPromos } from '../home/street2/arcade-lineup.js';
import { createFloor } from '../home/street2/floor.js';

test('the 3D floor seats all NPCs and leaves the meadow, Sunwake Sail and Peak Ballz available on arrival', () => {
  const cabinets = machines.map(game => ({game}));
  const floor = createFloor(cabinets);
  assert.equal(floor.people.length, 8);
  assert.ok(floor.people.every(person => person.cabinet.occupant === person));
  for (const asset of ['fat-bee-meadow', 'sunwake-sail', 'peak-ballz', 'shepherds-whistle']) {
    const seat = cabinets.find(c => c.game.asset === asset);
    assert.ok(seat && !seat.occupant, asset + ' is available on arrival');
  }
});

test('Street II adds Bumblebee Meadow, Sunwake Sail and Peak Ballz without moving multiplayer slots or losing any title', () => {
  const bee = lineup.find(game => game.asset === 'fat-bee-meadow');
  assert.equal(bee.title, 'Bumblebee Meadow');
  assert.equal(bee.url, 'https://jedin.space/arcade/BumblebeeMeadow');
  assert.ok(!classic.some(game => game.asset === bee.asset));
  const sail = lineup.find(game => game.asset === 'sunwake-sail');
  assert.equal(sail?.title, 'Sunwake Sail');
  assert.equal(sail.url, 'https://jedin.space/arcade/SunwakeSail');
  assert.equal(machines[original.findIndex(game => game.cabinetId === 'centre-zen-pond')], sail);
  const peak = lineup.find(game => game.asset === 'peak-ballz');
  assert.equal(peak?.title, 'Peak Ballz');
  assert.equal(peak.url, 'https://jedin.space/arcade/PeakBallz');
  assert.equal(machines[original.findIndex(game => game.cabinetId === 'centre-jed-in-space')], peak);
  for (const entry of classic) assert.ok(lineup.some(game => game.asset === entry.asset));
  const sheep = lineup.find(game => game.asset === 'shepherds-whistle');
  assert.equal(sheep?.title, "Shepherd's Whistle");
  assert.equal(sheep.url, 'https://shepherds-whistle.pages.dev/');
  assert.match(sheep.frameAllow, /fullscreen https:\/\/shepherds-whistle\.pages\.dev/);
  assert.equal(machines[original.findIndex(game => game.cabinetId === 'centre-off-road-racer')], sheep);
  assert.deepEqual(windowPromos,[{side:-1,asset:'peak-ballz'},{side:1,asset:'shepherds-whistle'}]);
  assert.equal(lineup.length, classic.length + 4);
  assert.deepEqual(lineup.slice(-4).map(g=>g.asset), ['fat-bee-meadow','sunwake-sail','peak-ballz','shepherds-whistle']);
  assert.equal(new Set(lineup.map(game => game.asset)).size, lineup.length);
  assert.equal(new Set(machines.map(game => game.cabinetId)).size, original.length);
  const pose = ({x,z,rot}) => [x,z,rot];
  assert.deepEqual(machines.map(pose), original.map(pose));
  for (const game of lineup) {
    assert.ok(machines.includes(game), game.title + ' must launch from a physical cabinet');
    assert.ok(existsSync(new URL('../home/art/' + game.asset + '.webp', import.meta.url)));
  }
});
