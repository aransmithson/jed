// Controller for The Deep: diegetic event-sequence locks on both ends,
// invisible pressure pads, sliding doors, underground layer state, and loungers.
import {
  doors, corridors, loungers, lowTidePad, cellarPad, lowTideSwitch, cellarSwitch,
  eventLock, deepLayer, deepBounds, deepFloor, inHub, sector, fromDoor, doorDepth
} from './deep-floor.js?v=lounger';
import { buildDeepRoom } from './deep-room.js?v=hidden';

const savePrefix = 'jedin.street2.deep.v2.';

function readSaved(id) {
  try { return sessionStorage.getItem(savePrefix + id) === 'open'; } catch { return false; }
}
function writeSaved(id) {
  try { sessionStorage.setItem(savePrefix + id, 'open'); } catch {}
}

export function buildDeep(T, scene, kit) {
  const locks = {
    lowTide: eventLock(lowTidePad, 'hookah', 'bongSwitch', readSaved('lowTide')),
    cellar: eventLock(cellarPad, 'throne', 'ringSwitch', readSaved('cellar')),
  };
  const layer = deepLayer();
  const room = buildDeepRoom(T, scene, kit);

  let seated = null, returnTo = null;

  function openState() {
    return {
      lowTide: room.doorTravel('lowTide') > .92,
      cellar: room.doorTravel('cellar') > .92,
    };
  }

  function stand(p) {
    if (!seated) return;
    Object.assign(p, returnTo);
    layer.snap(p);
    seated = null;
    returnTo = null;
  }

  function facingPoint(p, eyeY, pt, reach, minAim) {
    const dx = pt.x - p.x, dy = pt.y - eyeY, dz = pt.z - p.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > reach || d < .05) return false;
    const cp = Math.cos(p.pitch);
    const fx = -Math.sin(p.yaw) * cp, fy = Math.sin(p.pitch), fz = -Math.cos(p.yaw) * cp;
    return (dx * fx + dy * fy + dz * fz) / d > minAim;
  }

  function target(p, playerY) {
    if (seated) return { deep: true, kind: 'stand', label: 'Stand up' };
    const eyeY = playerY + 1.63;

    if (!layer.inside) {
      if (!locks.lowTide.open && facingPoint(p, eyeY, lowTideSwitch, 1.95, .65)) {
        return { deep: true, kind: 'switch', doorId: 'lowTide', label: 'Inspect glass bong' };
      }
      if (!locks.cellar.open && facingPoint(p, eyeY, cellarSwitch, 1.95, .65)) {
        return { deep: true, kind: 'switch', doorId: 'cellar', label: 'Pull brass ring' };
      }
      return null;
    }

    // Tunnel-side manual latch so you can unlatch the far door after crossing The Deep
    for (const latch of room.latches) {
      if (locks[latch.doorId].open) continue;
      if (facingPoint(p, eyeY, latch, 2.1, .65)) {
        return { deep: true, kind: 'latch', doorId: latch.doorId, label: 'Unlatch stone door' };
      }
    }

    // Observatory loungers
    if (inHub(p.x, p.z)) {
      let bestBed = null, bedDist = 1.9;
      for (const l of loungers) {
        const dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz);
        if (d > bedDist) continue;
        const aim = (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / Math.max(d, .01);
        if (aim > .45) { bedDist = d; bestBed = l; }
      }
      if (bestBed) {
        return { deep: true, kind: 'recline', lounger: bestBed, label: 'Recline under the dome' };
      }
    }
    return null;
  }

  function record(doorId, event) {
    return locks[doorId]?.trigger(event) || false;
  }

  function interact(selected, p, sound, notify) {
    if (!selected?.deep) return;
    if (selected.kind === 'stand') { stand(p); return; }
    if (selected.kind === 'recline') {
      returnTo = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch };
      seated = selected.lounger;
      Object.assign(p, seated.seat);
      layer.snap(p);
      return;
    }
    if (selected.kind === 'switch') {
      const id = selected.doorId;
      const ev = id === 'lowTide' ? 'bongSwitch' : 'ringSwitch';
      room.nudge(id);
      if (locks[id].trigger(ev)) {
        sound.clubSound('switch');
        notify('A soft click.');
      } else {
        notify(id === 'lowTide' ? 'The glass tilts slightly, then settles.' : 'The brass ring shifts against the stone.');
      }
      return;
    }
    if (selected.kind === 'latch') {
      locks[selected.doorId].unlock();
      writeSaved(selected.doorId);
      sound.latch();
      notify('The stone seal slides open.');
    }
  }

  function checkPads(p, sound, notify) {
    if (layer.inside) return;
    for (const id of ['lowTide', 'cellar']) {
      if (locks[id].step(p)) {
        writeSaved(id);
        sound.latch();
        notify('A heavy stone latch releases.');
      }
    }
  }

  function bounds(x, z, player) {
    return deepBounds(x, z, player, layer.inside, openState());
  }

  function update(dt, p, reduced, nearLowTide, nearCellar) {
    layer.settle(p, openState());
    if (!layer.inside && seated) { seated = null; returnTo = null; }
    room.panelsGroup.visible = layer.inside || nearLowTide || nearCellar;
    room.update(dt, locks, layer.inside, nearLowTide || nearCellar, reduced);
  }

  function hint(p) {
    if (!layer.inside) return '';
    if (seated) return 'Look up at the cosmos · Move to stand';
    const zone = sector(p.x, p.z);
    if (zone === 'hub') return 'The Deep   /   Celestial Observatory · Recline on a lounger';
    return 'The Deep   /   Secret passage between Low Tide and Velvet Vice';
  }

  function clubBleed(p) {
    if (!layer.inside) return 0;
    const d = fromDoor(corridors[0], p.x, p.z);
    return Math.max(0, 1 - d / 10) * .75;
  }
  function saloonBleed(p) {
    if (!layer.inside) return 0;
    const d = fromDoor(corridors[1], p.x, p.z);
    return Math.max(0, 1 - d / 10) * .25;
  }

  return {
    get inside() { return layer.inside; },
    get seated() { return !!seated; },
    get locks() { return locks; },
    leave: () => { layer.leave(); seated = null; returnTo = null; },
    record,
    checkPads,
    bounds,
    floor: (x, z) => layer.inside ? deepFloor(x, z) : 0,
    target,
    interact,
    stand,
    update,
    hint,
    clubBleed,
    saloonBleed,
    nearDoor(id, p) {
      const d = doors.find(item => item.id === id);
      return Math.abs(doorDepth(d, p.x, p.z)) < 5;
    }
  };
}
