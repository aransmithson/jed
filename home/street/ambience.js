// Local edits of CC0 field recordings. No synthetic noise beds or generated notes.
// Night traffic: ericnorcross81 / Freesound 555734; room tone: Kinoton / https://freesound.org/s/393574/.
// Controls: portwain / 261178; bank machine: malisz99 / 405302; coin mechanisms: ToniTobe / 233288.
// Lounge: sonicalypse / 733004 and SoundsLikeYukon / 758708.
import { lineup } from './arcade-lineup.js?v=change';
import { cashier } from './cash-floor.js?v=relax';
import { atmPosition } from './cash-machine.js?v=afterhours';

import { streetStart, threshold } from './quiet-room.js?v=twin-shops';

const unit = n => Math.min(1, Math.max(0, n));

export function makeAmbience() {
  let context, main, street, arcade, filter, effects, lounge, creek, lake;
  let enabled = false, quiet = false, video = false;
  let { x, z, yaw } = streetStart;
  let nextClick = 0, nextMachine = 0;
  const buffers = new Map(), loops = new Map(), emitters = new Map();

  function gain(value, destination) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(destination);
    return node;
  }

  function emitter(point, bus) {
    const pan = context.createStereoPanner();
    pan.connect(bus);
    emitters.set(point, { pan, volume: gain(0, pan) });
  }

  function initialise() {
    context = new AudioContext();
    main = gain(0, context.destination);
    street = gain(0, main);
    filter = context.createBiquadFilter();
    filter.type = 'lowpass'; filter.Q.value = .55; filter.connect(main);
    arcade = gain(0, filter);
    effects = gain(0, main);
    const softWater = context.createBiquadFilter();
    softWater.type = 'lowpass'; softWater.frequency.value = 2600; softWater.Q.value = .5;
    softWater.connect(main);
    lounge = gain(0, softWater);
    creek = gain(.74, lounge); lake = gain(.4, lounge);
    for (const game of lineup) emitter(game, effects);
    emitter(cashier, effects); emitter(atmPosition, effects);
  }

  function load(name) {
    if (!buffers.has(name)) {
      const pending = fetch(new URL('./audio/' + name + '.mp3', import.meta.url))
        .then(response => {
          if (!response.ok) throw new Error('Missing recording: ' + name);
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .catch(error => { buffers.delete(name); console.warn(error); return null; });
      buffers.set(name, pending);
    }
    return buffers.get(name);
  }

  async function loop(name, output) {
    if (loops.has(name)) return;
    loops.set(name, null);
    const buffer = await load(name);
    if (!buffer) { loops.delete(name); return; }
    const source = context.createBufferSource();
    source.buffer = buffer; source.loop = true; source.connect(output); source.start();
    loops.set(name, source);
  }

  async function play(name, point, volume, slice) {
    if (!enabled || quiet || document.hidden) return;
    const buffer = await load(name);
    if (!buffer || !enabled || quiet || document.hidden) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const envelope = gain(volume, point ? emitters.get(point).volume : effects);
    source.connect(envelope);
    source.onended = () => { source.disconnect(); envelope.disconnect(); };
    if (slice) {
      const duration = Math.min(slice, buffer.duration);
      const now = context.currentTime;
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(volume, now + .04);
      envelope.gain.setValueAtTime(volume, now + duration - .1);
      envelope.gain.linearRampToValueAtTime(0, now + duration);
      source.start(0, Math.random() * (buffer.duration - duration), duration);
    } else source.start();
  }

  function mix() {
    if (!context) return;
    const now = context.currentTime;
    const hallway = unit((4.65 - z) / 4.8) * unit((7 - Math.abs(x)) / 2);
    const depth = unit((threshold.z - z - 1) / 11);
    const audible = enabled && !document.hidden && !video;
    main.gain.setTargetAtTime(audible ? .86 : 0, now, audible ? .2 : .07);
    street.gain.setTargetAtTime(quiet ? 0 : .68 * (1 - .95 * hallway), now, .25);
    arcade.gain.setTargetAtTime(quiet ? 0 : .035 + .55 * hallway, now, .45);
    filter.frequency.setTargetAtTime(440 + 10500 * hallway * hallway, now, .2);
    effects.gain.setTargetAtTime(quiet ? 0 : .92, now, .15);
    lounge.gain.setTargetAtTime(quiet ? .47 : 0, now, .75);
    creek.gain.setTargetAtTime(.60 - .36 * depth, now, .5);
    lake.gain.setTargetAtTime(.38 + .32 * depth, now, .5);
    for (const [point, nodes] of emitters) {
      const dx = point.x - x, dz = point.z - z;
      const distance = Math.max(.3, Math.hypot(dx, dz));
      const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance;
      nodes.pan.pan.setTargetAtTime(side * .87, now, .08);
      nodes.volume.gain.setTargetAtTime(1 / (1 + .27 * Math.max(0, distance - 1)), now, .1);
    }
  }

  function loadZone() {
    if (!enabled) return;
    if (quiet) {
      loop('evening-creek', creek); loop('marsh-lake', lake);
    } else {
      loop('night-traffic', street); loop('after-hours-room', arcade);
      for (const name of ['cabinet-controls', 'cash-feed', 'coin-slot', 'coin-tray']) load(name);
    }
  }

  async function enable() {
    if (!context) initialise();
    await context.resume();
    if (enabled) return true;
    enabled = true;
    nextClick = context.currentTime + 8;
    loadZone(); mix();
    return true;
  }

  document.addEventListener('visibilitychange', mix);
  return {
    enable,
    async toggle() {
      if (!enabled) return enable();
      enabled = false;
      mix(); return false;
    },
    position(px, pz, heading) {
      const changed = px !== x || pz !== z || heading !== yaw;
      x = px; z = pz; yaw = heading;
      if (!enabled) return;
      if (changed) mix();
      if (!quiet && !document.hidden && z < 2 && context.currentTime >= nextClick) {
        const game = lineup[nextMachine];
        nextMachine = (nextMachine + 1 + Math.floor(Math.random() * (lineup.length - 1))) % lineup.length;
        nextClick = context.currentTime + 9 + Math.random() * 8;
        play('cabinet-controls', game, .14, .7 + Math.random() * .55);
      }
    },
    setQuiet(next) { if (quiet !== next) { quiet = next; loadZone(); mix(); } },
    podAudio(playing) { if (video !== playing) { video = playing; mix(); } },
    change(atCounter) { play('coin-tray', atCounter ? cashier : null, .55); },
    cashFeed() { play('cash-feed', atmPosition, .92); },
    insertCoin(game, fromLibrary) { play('coin-slot', fromLibrary ? null : game, .62); }
  };
}
