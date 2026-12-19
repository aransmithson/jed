// Local edits of CC0 field recordings, plus original synthesized cabinet chatter.
// Night traffic: ericnorcross81 / Freesound 555734; room tone: Kinoton / https://freesound.org/s/393574/.
// Controls: portwain / 261178; bank machine: malisz99 / 405302; coin mechanisms: ToniTobe / 233288.
// Lounge: SoundsLikeYukon / 758708, Marsh Lake shoreline.
import { machines } from '../street/arcade-lineup.js?v=centre';
import { cashier } from '../street/cash-floor.js?v=relax';
import { atmPosition } from '../street/cash-machine.js?v=afterhours';

import { streetStart } from '../street/quiet-room.js?v=cinema';
import { deltaX, tunnelMouth, tunnelSeam } from './tunnels.js?v=through';

const unit = n => Math.min(1, Math.max(0, n));
// At half a lap sound can arrive from either direction. Centre it there
// instead of flipping the pan and Doppler shift as the shorter path changes.
const directionality = dx => unit((tunnelSeam - Math.abs(dx)) / 4);

export function makeAmbience() {
  let context, main, world, street, arcade, filter, effects, lounge, lake;
  let rain, noise, engines, inTheatre = false;
  let enabled = false, quiet = false, video = false;
  let saloon = 0, honkyTonk, songStart;
  let club = 0, dub, loadingDub;
  const audible = () => enabled && !document.hidden && !video;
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
    // Keep the club and its close-up Foley outside the street/Relax crossfade,
    // but on the same master fader as every other sound.
    world = gain(saloon ? 0 : 1-club, main);
    honkyTonk = gain(0,main);
    street = gain(0, world);
    filter = context.createBiquadFilter();
    filter.type = 'lowpass'; filter.Q.value = .55; filter.connect(world);
    arcade = gain(0, filter);
    effects = gain(0, world);
    const softWater = context.createBiquadFilter();
    softWater.type = 'lowpass'; softWater.frequency.value = 2600; softWater.Q.value = .5;
    softWater.connect(world);
    lounge = gain(0, softWater);
    lake = gain(.58, lounge);
    // The same stereo field follows both traffic lanes and the open arcade door.
    const drops = context.createBuffer(2, context.sampleRate * 5, context.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const samples = drops.getChannelData(ch);
      let previous = 0;
      for (let i=0; i<samples.length; i++) {
        previous = previous*.74 + (Math.random()-.5)*.28;
        samples[i] = previous;
      }
    }
    noise=drops;
    const spray = context.createBufferSource();
    spray.buffer=drops; spray.loop=true;
    const awning = context.createBiquadFilter();
    awning.type='lowpass'; awning.frequency.value=4300;
    rain=gain(0,world);
    spray.connect(awning); awning.connect(rain); spray.start();
    engines=[0,1].map(i=>{
      const pan=context.createStereoPanner();pan.connect(world);
      const motor=context.createOscillator(), volume=gain(0,pan);
      motor.type='triangle';motor.frequency.value=52+18*i;motor.connect(volume);motor.start();
      return {pan,volume,motor};
    });
    for (const game of machines) emitter(game, effects);
    emitter(cashier, effects); emitter(atmPosition, effects);
  }

  function load(name) {
    if (!buffers.has(name)) {
      const pending = fetch(new URL('../street/audio/' + name + '.mp3', import.meta.url))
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
    source.buffer = buffer; source.loop = true; source.connect(output);
    const start=context.currentTime;
    if (output===honkyTonk) songStart=start;
    source.start(start);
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

  function loadDub() {
    if (!loadingDub) {
      loadingDub = import('./club-dub.js?v=rip').then(({ makeClubDub }) => {
        dub = makeClubDub(context, main, noise);
        dub.setLevel(audible() ? club : 0);
        return dub;
      }).catch(error => { console.warn('Club audio unavailable:', error); });
    }
    return loadingDub;
  }

  function mixClub() {
    const level = audible() ? club : 0;
    if (dub) dub.setLevel(level);
    else if (level) loadDub();
  }

  function mix() {
    if (!context) return;
    const now = context.currentTime;
    const casino = unit((z-14.2)/3.8);
    const hallway = Math.max(casino,unit((4.65 - z) / 4.8) * unit((7 - Math.abs(x)) / 2));
    const shelter = unit((Math.abs(x) - tunnelMouth) / 3);
    const inControl = z < -9.25 && Math.abs(x) < 5;
    const playing = audible();
    main.gain.setTargetAtTime(playing ? .86 : 0, now, playing ? .2 : .07);
    mixClub();
    honkyTonk.gain.setTargetAtTime(playing ? .52*saloon : 0,now,.32);
    if (playing && saloon) loop('western-breeze',honkyTonk);
    rain.gain.setTargetAtTime(quiet || inTheatre ? .009 : .12*(1-hallway*.91)*(1-shelter*.94),now,.4);
    street.gain.setTargetAtTime(quiet || inTheatre ? 0 : .68 * (1 - .95 * hallway), now, .25);
    arcade.gain.setTargetAtTime(quiet || inTheatre ? 0 : inControl ? .13 : .035 + .55 * hallway, now, .45);
    filter.frequency.setTargetAtTime(inControl ? 740 : 440 + 10500 * hallway * hallway, now, .2);
    effects.gain.setTargetAtTime(quiet ? 0 : .92, now, .15);
    lounge.gain.setTargetAtTime(quiet ? .47 : 0, now, .75);
    for (const [point, nodes] of emitters) {
      const dx = deltaX(point.x, x), dz = point.z - z;
      const distance = Math.max(.3, Math.hypot(dx, dz));
      const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance;
      nodes.pan.pan.setTargetAtTime(side * .87 * directionality(dx), now, .08);
      nodes.volume.gain.setTargetAtTime(1 / (1 + .27 * Math.max(0, distance - 1)), now, .1);
    }
  }

  function loadZone() {
    if (!enabled) return;
    if (quiet) {
      loop('marsh-lake', lake);
    } else {
      loop('night-traffic', street); loop('after-hours-room', arcade);
      loop('cabinet-chatter', arcade);
      for (const name of ['cabinet-controls', 'cash-feed', 'coin-slot', 'coin-tray']) load(name);
    }
  }

  function burst(delay,frequency,rate,duration,level) {
    const start=context.currentTime+delay;
    const sample=context.createBufferSource(), filter=context.createBiquadFilter();
    sample.buffer=noise;
    sample.playbackRate.value=rate;
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.9;
    const env=gain(0,effects);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(level,start+duration*.16);
    env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    sample.connect(filter);filter.connect(env);
    sample.start(start,Math.random()*2,duration);
    sample.onended=()=>{sample.disconnect();filter.disconnect();env.disconnect();};
  }
  function flutter() {
    if(!enabled || document.hidden || video)return;
    for(let i=0;i<13;i++)burst(i*.065+Math.random()*.025,630+Math.random()*960,.86+Math.random()*.51,.18,.42*(1-i/15));
  }
  function latch(){
    if(!enabled || document.hidden || video)return;
    burst(0,3600,1.35,.09,.87);burst(.04,1700,1.1,.39,.35);
    burst(.21,185,.46,1.58,.53);burst(1.74,110,.32,.36,.81);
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
    enable, flutter, latch,
    async toggle() {
      if (!enabled) return enable();
      enabled = false;
      mix(); return false;
    },
    position(px, pz, heading, cinema, cars) {
      const changed = cinema !== inTheatre || px !== x || pz !== z || heading !== yaw;
      x = px; z = pz; yaw = heading; inTheatre = cinema;
      if (!enabled) return;
      if (changed) mix();
      const now=context.currentTime;
      cars.forEach(({car,dir,speed},index)=>{
        const {pan,motor,volume}=engines[index];
        const dx=deltaX(car.position.x,x),dz=car.position.z-z,d=Math.max(.7,Math.hypot(dx,dz));
        const direct=directionality(dx);
        pan.pan.setTargetAtTime(direct*Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d)),now,.085);
        const amount=!car.visible||quiet||cinema?0:.036*(1-.95*unit((z-14.2)/3.8))/(1+.055*d*d);
        volume.gain.setTargetAtTime(amount,now,.18);
        motor.frequency.setTargetAtTime(44+17*index+speed*2.3-dir*dx/d*5*direct,now,.08);
      });
      if (!quiet && !inTheatre && !document.hidden && z < 2 && context.currentTime >= nextClick) {
        const game = machines[nextMachine];
        nextMachine = (nextMachine + 1 + Math.floor(Math.random() * (machines.length - 1))) % machines.length;
        nextClick = context.currentTime + 9 + Math.random() * 8;
        play('cabinet-controls', game, .14, .7 + Math.random() * .55);
      }
    },
    setQuiet(next) { if (quiet !== next) { quiet = next; loadZone(); mix(); } },
    performanceTime() {
      const recording=loops.get('western-breeze');
      return recording ? (context.currentTime-songStart) % recording.buffer.duration : null;
    },
    setSaloon(amount) {
      if (saloon===amount) return;
      saloon=amount;
      if (!context) return;
      world.gain.setTargetAtTime(saloon ? 0 : 1-club,context.currentTime,.3);
      mix();
    },
    setClub(amount) {
      const next = unit(amount || 0);
      if (club === next) return;
      club = next;
      if (!context) return;
      world.gain.setTargetAtTime(saloon ? 0 : 1-club, context.currentTime, .15);
      mixClub();
    },
    clubSound(kind) {
      if (!audible()) return;
      loadDub().then(track => { if (audible()) track?.sound(kind); });
    },
    podAudio(playing) { if (video !== playing) { video = playing; mix(); } },
    change(atCounter) { play('coin-tray', atCounter ? cashier : null, .55); },
    tableSound(kind) {
      if (!enabled || document.hidden || video) return;
      if (kind==='chips') { play('coin-tray',null,.31); return; }
      if (kind==='launch') {
        for(let i=0;i<8;i++)burst(i*.085,120+i*84,1,.33,.36-i*.026);
        return;
      }
      if (kind==='crash') {
        burst(0,160,.59,.85,.76);burst(.03,1180,.86,.57,.29);return;
      }
      if (kind==='spin') {
        for(let i=0;i<36;i++) burst(.024*i+.00135*i*i,1600+150*(i%3),1.2,.035,.24);
      } else for(let i=0;i<(kind==='deal'?4:1);i++) burst(i*.095,3200,.78,.12,.23);
    },
    cashFeed() { play('cash-feed', atmPosition, .92); },
    insertCoin(game, fromLibrary) { play('coin-slot', fromLibrary ? null : game, .62); }
  };
}
