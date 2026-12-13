import { buildStreet } from './world.js?v=neon-86';
import { makeAmbience } from './ambience.js?v=neon-86';
import { lineup } from './arcade-lineup.js';

const $ = selector => document.querySelector(selector);
const world = $('.world');
const intro = $('.intro');
const start = $('.start');
const browse = $('.browse');
const sound = $('.sound');
const hud = $('.hud');
const objective = $('.objective');
const interact = $('.interact');
const touch = $('.touch');
const crosshair = $('.crosshair');
const menu = $('.cabinet');
const back = $('.back');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');

const cartridges = lineup.map(({ title, asset, url }) => {
  const link = document.createElement('a');
  link.className = 'cartridge';
  link.href = url;
  const image = new Image();
  image.alt = '';
  const label = document.createElement('span');
  label.textContent = title;
  link.append(image, label);
  $('.cartridges').append(link);
  image.addEventListener('load', () => {
    const pixel = document.createElement('canvas');
    pixel.width = 112;
    pixel.height = 50;
    const ctx = pixel.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, pixel.width, pixel.height);
    const data = ctx.getImageData(0, 0, pixel.width, pixel.height);
    for (let i = 0; i < data.data.length; i += 4) {
      for (let channel = 0; channel < 3; channel++) {
        data.data[i + channel] = Math.round(data.data[i + channel] / 24) * 24;
      }
    }
    ctx.putImageData(data, 0, 0);
    image.src = pixel.toDataURL();
  }, { once: true });
  image.src = new URL(`../art/${asset}.webp`, import.meta.url);
  return link;
});

let state = 'intro';
let previous = 'intro';
let selectedCabinet = null;
let runtime;
let drag;
const keys = new Set();
const movement = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const eyeHeight = 1.63;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const player = { x: .19, z: 11.75, yaw: .016, pitch: -.04 };
const ambience = makeAmbience();

sound?.addEventListener('click', async () => {
  sound.disabled = true;
  try {
    const active = await ambience.toggle(player.z < 1.65);
    sound.textContent = active ? 'Sound on' : 'Sound off';
    sound.setAttribute('aria-pressed', active);
  } catch {
    sound.textContent = 'Sound unavailable';
  } finally {
    sound.disabled = false;
  }
});

function guide() {
  if (state !== 'walk') return;
  let best = null;
  let bestScore = Infinity;
  for (const cabinet of runtime.cabinets) {
    const { x, z, rot } = cabinet.game;
    const dx = player.x - x, dz = player.z - z;
    const distance = Math.hypot(dx, dz);
    if (distance > 2.76 || dx * Math.sin(rot) + dz * Math.cos(rot) < .55) continue;
    const facing = (dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) / distance;
    if (facing < .44) continue;
    const score = distance + (1 - facing) * 2.5;
    if (score < bestScore) { best = cabinet; bestScore = score; }
  }
  if (selectedCabinet !== best) {
    selectedCabinet = best;
    if (best) interact.querySelector('span').textContent = 'Play ' + best.game.title;
  }
  const message = best ? '' : player.z < 1.67 ? 'Face a nearby cabinet to play.' : 'Go through the arcade entrance.';
  if (objective.textContent !== message) objective.textContent = message;
  objective.hidden = Boolean(best);
  interact.hidden = !best;
}

function walking(active) {
  hud.hidden = crosshair.hidden = !active;
  touch.hidden = !active || !coarse.matches;
  if (active) guide();
}

function resetInput() {
  keys.clear();
  drag = undefined;
}

function requestLook() {
  if (coarse.matches || !runtime?.canvas.requestPointerLock) return;
  try { runtime.canvas.requestPointerLock()?.catch(() => {}); } catch { /* Drag is always available. */ }
}

start.addEventListener('click', () => {
  if (!runtime) return;
  state = 'walk';
  intro.hidden = true;
  walking(true);
  requestLook();
});

function openMenu() {
  if (state === 'menu' || state === 'zoom') return;
  previous = state;
  state = 'menu';
  walking(false);
  resetInput();
  if (document.pointerLockElement) document.exitPointerLock();
  menu.showModal();
  cartridges[0].focus({ preventScroll: true });
}

function useCabinet() {
  if (state !== 'walk' || !selectedCabinet) return;
  state = 'zoom';
  walking(false);
  resetInput();
  if (document.pointerLockElement) document.exitPointerLock();
  if (reduceMotion.matches) location.assign(selectedCabinet.game.url);
  else runtime.zoomFrom = performance.now();
}

// Restore the arcade floor when returning via browser history, rather than launching twice.
window.addEventListener('pageshow', () => {
  if (state === 'zoom' && runtime) {
    state = 'walk';
    runtime.zoomFrom = null;
    walking(true);
  }
});

function closeMenu() {
  if (state !== 'menu') return;
  menu.close();
  state = previous;
  if (runtime) runtime.zoomFrom = null;
  resetInput();
  walking(state === 'walk');
  (state === 'walk' && !interact.hidden ? interact : browse).focus({ preventScroll: true });
}

browse.addEventListener('click', openMenu);
interact.addEventListener('click', useCabinet);
back.addEventListener('click', closeMenu);
menu.addEventListener('cancel', event => {
  event.preventDefault();
  closeMenu();
});
menu.addEventListener('keydown', event => {
  const focused = cartridges.indexOf(document.activeElement);
  if (focused < 0) return;
  const columns = matchMedia('(max-width: 620px)').matches ? 2 : 3;
  const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
  if (!direction) return;
  event.preventDefault();
  cartridges[(focused + direction + cartridges.length) % cartridges.length].focus();
});

document.addEventListener('keydown', event => {
  if (state !== 'walk' || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'KeyE' && !event.repeat && !interact.hidden) useCabinet();
  if (!movement.has(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', resetInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput(); });
for (const button of touch.querySelectorAll('button')) {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    keys.add(button.dataset.move);
  });
  button.addEventListener('lostpointercapture', () => keys.delete(button.dataset.move));
}

async function init() {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.183.2/build/three.module.min.js');
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const { scene, obstacles, cabinets } = await buildStreet(T, coarse.matches);
  const camera = new T.PerspectiveCamera(67, 1, .045, 100);
  const canvas = renderer.domElement;
  world.append(canvas);
  canvas.setAttribute('aria-hidden', 'true');
  const rotation = new T.Euler(0, 0, 0, 'YXZ');
  const zoomLook = new T.Vector3();
  const from = new T.Vector3();
  const normal = new T.Vector3();
  const work = new T.Vector3();
  const zoom = new T.Vector3();
  runtime = { canvas, cabinets, zoomFrom: null };

  function resize() {
    camera.aspect = innerWidth / Math.max(innerHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse.matches ? 1.45 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  window.addEventListener('resize', resize);
  resize();

  function turn(dx, dy) {
    player.yaw -= dx * .0034;
    player.pitch = clamp(player.pitch - dy * .0030, -1.24, 1.24);
  }
  canvas.addEventListener('click', () => {
    if (document.pointerLockElement === canvas) useCabinet();
  });
  canvas.addEventListener('pointerdown', event => {
    if (state !== 'walk' || !event.isPrimary || event.button !== 0 || document.pointerLockElement === canvas) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
  document.addEventListener('pointermove', event => {
    if (state !== 'walk' || !event.isPrimary) return;
    if (document.pointerLockElement === canvas) turn(event.movementX, event.movementY);
    else if (drag) {
      turn(event.clientX - drag.x, event.clientY - drag.y);
      drag = { x: event.clientX, y: event.clientY };
    }
  });

  function canStand(x, z) {
    const r = .25;
    return x > -17.8 && x < 17.8 && z > -8.85 && z < 13.65
      && !obstacles.some(([x1, x2, z1, z2]) => x + r > x1 && x - r < x2 && z + r > z1 && z - r < z2);
  }

  function move(dt) {
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    player.yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.8;
    if (!forward && !side) return;
    const rate = dt * 3.35 / (forward && side ? Math.SQRT2 : 1);
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const x = player.x + rate * (-sin * forward + cos * side);
    const z = player.z + rate * (-cos * forward - sin * side);
    if (canStand(x, player.z)) player.x = x;
    if (canStand(player.x, z)) player.z = z;
    ambience.setLocation(player.z < 1.65);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    walking(false);
    if (document.pointerLockElement) document.exitPointerLock();
    renderer.setAnimationLoop(null);
    runtime = undefined;
    if (state === 'menu') previous = 'intro';
    else state = 'intro';
    intro.hidden = false;
    $('.instructions').textContent = 'The 3D scene is unavailable, but you can still play the games.';
    start.textContent = 'Open game library';
  }, { once: true });

  let last;
  let idle = 0;
  function frame(now) {
    const dt = Math.min((now - (last ?? now)) / 1000, .09);
    last = now;
    if (document.hidden || state === 'menu') return;
    if (state === 'walk') { move(dt); guide(); }
    if (state === 'intro' && !reduceMotion.matches) idle += dt;
    if (state === 'zoom') {
      if (runtime.zoomFrom === null) return;
      const { screen, game } = selectedCabinet;
      screen.getWorldPosition(zoomLook);
      zoom.copy(zoomLook);
      zoom.x += .24 * Math.sin(game.rot);
      zoom.z += .24 * Math.cos(game.rot);
      const t = clamp((now - runtime.zoomFrom) / 490, 0, 1);
      const ease = t * t * (3 - 2 * t);
      from.set(player.x, eyeHeight, player.z);
      rotation.set(player.pitch, player.yaw, 0);
      normal.set(0, 0, -1).applyEuler(rotation).multiplyScalar(4).add(from);
      camera.position.lerpVectors(from, zoom, ease);
      camera.lookAt(work.lerpVectors(normal, zoomLook, ease));
      if (t === 1) {
        runtime.zoomFrom = null;
        location.assign(game.url);
      }
    } else {
      camera.position.set(player.x, eyeHeight, player.z);
      camera.rotation.copy(rotation.set(player.pitch, player.yaw + (state === 'intro' ? Math.sin(idle * .45) * .032 : 0), 0));
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
  frame(performance.now());
  start.disabled = false;
  start.textContent = 'Enter arcade';
}

start.addEventListener('click', () => { if (!runtime) openMenu(); });
init().catch(() => {
  $('.instructions').textContent = 'The 3D scene is unavailable, but you can still play the games.';
  start.disabled = false;
  start.textContent = 'Open game library';
});
