import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
  lowTideDoor, cellarDoor, corridors, hub, hubY, wallHeight, domeRise,
  apothem, loungers, lowTidePad, cellarPad, eventLock, deepLayer, deepBounds,
  deepFloor, walkable, inHub, sector
} from '../home/street2/deep-floor.js';
import { buildDeep } from '../home/street2/deep.js';

test('event locks on both ends require ordered events plus a fresh pressure-pad footfall', () => {
  for (const [pad, first, second] of [
    [lowTidePad, 'hookah', 'bongSwitch'],
    [cellarPad, 'throne', 'ringSwitch'],
  ]) {
    const lock = eventLock(pad, first, second);
    const away = { x: pad.x + 2, z: pad.z };
    const stepOn = () => { lock.step(away); return lock.step(pad); };

    // Pressing the hidden switch before the first event does nothing
    assert.equal(lock.trigger(second), false);
    assert.equal(stepOn(), false);
    // First event arms stage 1, pad still does not open
    assert.equal(lock.trigger(first), true);
    assert.equal(stepOn(), false);
    // Second event arms stage 2
    assert.equal(lock.trigger(second), true);
    assert.equal(lock.armed, true);
    // Standing already on the pad requires a fresh step
    assert.equal(lock.step(pad), false);
    assert.equal(stepOn(), true);
    assert.equal(lock.open, true);
    assert.equal(stepOn(), false);
  }
});

test('underground hexagonal observatory sits completely below street level', () => {
  assert.ok(hubY < -5);
  assert.ok(hubY + wallHeight + domeRise < 0, 'dome apex must remain underground');
  assert.equal(inHub(hub.x, hub.z), true);
  assert.equal(inHub(hub.x + apothem + .5, hub.z), false);
  assert.equal(walkable(hub.x, hub.z), false);
  assert.equal(walkable(hub.x + 2.4, hub.z), true);
  for (const l of loungers) {
    assert.equal(inHub(l.x, l.z), true);
    assert.equal(walkable(l.x, l.z), false);
  }
});

test('player can walk continuously from Low Tide through the hexagonal hub to Velvet Vice', () => {
  const layer = deepLayer();
  const closed = { lowTide: false, cellar: false };
  const open = { lowTide: true, cellar: true };

  const start = { x: lowTideDoor.x, z: lowTideDoor.z - .4 };
  layer.settle(start, closed);
  assert.equal(layer.inside, false);
  assert.equal(deepBounds(lowTideDoor.x, lowTideDoor.z + .3, start, false, closed), null);

  const p = { ...start };
  const stepTo = (tx, tz) => {
    const sx = p.x, sz = p.z;
    const dist = Math.hypot(tx - sx, tz - sz);
    const steps = Math.max(1, Math.ceil(dist / .25));
    let prevY = layer.inside ? deepFloor(p.x, p.z) : lowTideDoor.y;
    for (let i = 1; i <= steps; i++) {
      const nx = sx + (tx - sx) * (i / steps);
      const nz = sz + (tz - sz) * (i / steps);
      const allowed = deepBounds(nx, nz, p, layer.inside, open);
      assert.equal(allowed, true, `blocked at (${nx.toFixed(2)}, ${nz.toFixed(2)})`);
      p.x = nx; p.z = nz;
      layer.settle(p, open);
      if (layer.inside) {
        const y = deepFloor(p.x, p.z);
        assert.ok(Number.isFinite(y));
        assert.ok(Math.abs(y - prevY) < .25, `floor jump ${prevY} -> ${y}`);
        prevY = y;
      }
    }
  };

  for (const pt of corridors[0].points.slice(1)) stepTo(pt.x, pt.z);
  assert.equal(layer.inside, true);
  assert.ok(Math.abs(deepFloor(p.x, p.z) - hubY) < .01);

  const gateB = corridors[1].points[4];
  const sideX = hub.x + (corridors[0].points[4].z - hub.z) * .35;
  const sideZ = hub.z - (corridors[0].points[4].x - hub.x) * .35;
  stepTo(sideX, sideZ);
  assert.equal(sector(p.x, p.z), 'hub');
  stepTo(gateB.x, gateB.z);

  for (const pt of [...corridors[1].points].reverse().slice(1)) stepTo(pt.x, pt.z);
  stepTo(cellarDoor.x + .4, cellarDoor.z);
  assert.equal(layer.inside, false);
});

test('buildDeep unlocks Low Tide via hookah -> bong switch -> pressure pad', () => {
  const scene = new T.Scene();
  const cube = new T.BoxGeometry();
  const plane = new T.PlaneGeometry();
  const kit = {
    solid: color => new T.MeshStandardMaterial({ color }),
    lit: color => new T.MeshBasicMaterial({ color }),
    box(x, y, z, w, h, d, m, parent = scene) {
      const mesh = new T.Mesh(cube, typeof m === 'string' ? kit.solid(m) : m);
      mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
    },
    face(x, y, z, w, h, tex, parent = scene) {
      const mesh = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex }));
      mesh.position.set(x, y, z); mesh.scale.set(w, h, 1); parent.add(mesh); return mesh;
    },
    sprite: () => new T.DataTexture(new Uint8Array(4), 1, 1),
    sign: () => new T.DataTexture(new Uint8Array(4), 1, 1),
  };
  const deep = buildDeep(T, scene, kit);
  const sound = { latch() {}, clubSound() {} };
  const notes = [];
  const notify = m => notes.push(m);

  // 1. Smoke hookah
  assert.equal(deep.record('lowTide', 'hookah'), true);
  // 2. Press hidden bong switch
  deep.interact({ deep: true, kind: 'switch', doorId: 'lowTide' }, { x: 0, z: 0 }, sound, notify);
  assert.equal(deep.locks.lowTide.armed, true);
  // 3. Step on invisible pressure pad in front of door
  deep.checkPads({ x: lowTidePad.x + 2, z: lowTidePad.z }, sound, notify);
  deep.checkPads({ x: lowTidePad.x, z: lowTidePad.z }, sound, notify);
  assert.equal(deep.locks.lowTide.open, true);
  assert.equal(deep.locks.cellar.open, false);
  assert.ok(notes.some(n => n.includes('stone latch releases')));

  deep.update(1.5, { x: lowTideDoor.x, z: lowTideDoor.z - .5, yaw: 0, pitch: 0 }, false, true, false);
  assert.equal(deep.bounds(lowTideDoor.x, lowTideDoor.z + .3, { x: lowTideDoor.x, z: lowTideDoor.z - .5 }), true);

  // Walk into the observatory and recline from >1.2m away; must stay underground
  const p = { x: lowTideDoor.x, z: lowTideDoor.z - .2, yaw: 0, pitch: 0 };
  deep.update(.05, p, false, true, false);
  for (const pt of corridors[0].points.slice(1)) {
    const sx = p.x, sz = p.z, steps = Math.max(1, Math.ceil(Math.hypot(pt.x - sx, pt.z - sz) / .3));
    for (let i = 1; i <= steps; i++) {
      p.x = sx + (pt.x - sx) * (i / steps);
      p.z = sz + (pt.z - sz) * (i / steps);
      deep.update(.05, p, false, false, false);
    }
  }
  assert.equal(deep.inside, true);
  const bed = loungers[0];
  // Walk to ~1.7m inward from the seat anchor so the recline snap exceeds 1.2m
  const gx = bed.seat.x - bed.out.x * 1.7, gz = bed.seat.z - bed.out.z * 1.7;
  const sx = p.x, sz = p.z, steps = Math.max(1, Math.ceil(Math.hypot(gx - sx, gz - sz) / .3));
  for (let i = 1; i <= steps; i++) {
    p.x = sx + (gx - sx) * (i / steps);
    p.z = sz + (gz - sz) * (i / steps);
    deep.update(.05, p, false, false, false);
  }
  assert.equal(deep.inside, true);
  deep.interact({ deep: true, kind: 'recline', lounger: bed }, p, sound, notify);
  deep.update(.05, p, false, false, false);
  assert.equal(deep.inside, true);
  assert.equal(deep.seated, true);
  assert.equal(deep.floor(p.x, p.z), hubY);
  deep.stand(p);
  deep.update(.05, p, false, false, false);
  assert.equal(deep.inside, true);
  assert.equal(deep.seated, false);
});
