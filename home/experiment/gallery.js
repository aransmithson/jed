const games = [
  { name: 'Tidekeepers', art: 'tidekeepers', genre: 'Seafaring sim', summary: 'Take the helm in the Driftwater Isles.', color: '#fbc363', url: 'https://tidekeepers.pages.dev/' },
  { name: 'Sông Hoa', art: 'song-hoa', genre: 'River adventure', summary: 'Follow the River of Blossoms by lantern light.', color: '#ffb3c5', url: 'https://lantern-boat.pages.dev/' },
  { name: 'Forest Forage', art: 'forest-forage', genre: 'Woodland exploration', summary: 'Look closer at what grows off the trail.', color: '#d1dc87', url: 'https://forest-forage.pages.dev/' },
  { name: 'Wildframe', art: 'wildframe', genre: 'Wildlife photography', summary: 'Go quietly and catch the woods in a single frame.', color: '#a7cfed', url: 'https://wildlife-photographer.pages.dev/' },
  { name: 'Jed in Space', art: 'jed-in-space', genre: 'Space adventure', summary: 'Leave familiar ground behind with Jed.', color: '#f5a591', url: 'https://jedin.space/' },
  { name: 'Zen Pond', art: 'zen-pond', genre: 'Relaxing pond sim', summary: 'Feed the koi and watch the ripples spread.', color: '#f6bb9f', url: 'https://zenfish.pages.dev/' },
];

const stage = document.querySelector('.stage');
const viewport = stage.querySelector('.viewport');
const fallback = viewport.querySelector('.fallback-art');
const genre = stage.querySelector('.genre');
const title = stage.querySelector('h1');
const summary = stage.querySelector('.summary');
const details = stage.querySelector('.details');
const position = stage.querySelector('.position');
const play = stage.querySelector('.launch');
const tour = stage.querySelector('.tour');
const expand = stage.querySelector('.expand');
const dock = document.querySelector('.dock');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = index => ((index % games.length) + games.length) % games.length;
const offset = value => wrap(value + games.length / 2) - games.length / 2;
const number = value => String(value).padStart(2, '0');
const artPath = game => new URL(`../art/${game.art}.webp`, import.meta.url).href;
let selected = 0;
let destination = 0;
let timer;
let gesture;

const buttons = games.map((game, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  const artwork = new Image();
  artwork.src = artPath(game);
  artwork.alt = '';
  button.append(artwork, game.name);
  button.addEventListener('click', () => select(index));
  dock.append(button);
  return button;
});

function select(index) {
  destination += offset(index - selected);
  selected = wrap(index);
  const game = games[selected];
  document.documentElement.style.setProperty('--accent', game.color);
  title.textContent = game.name;
  genre.textContent = game.genre;
  summary.textContent = game.summary;
  position.firstChild.nodeValue = `${number(selected + 1)} `;
  position.lastChild.nodeValue = ` ${number(games.length)}`;
  play.href = game.url;
  if (!stage.classList.contains('rendered')) fallback.src = artPath(game);
  buttons.forEach((button, index) => button.setAttribute('aria-current', index === selected));
}

function setTour(active) {
  clearInterval(timer);
  tour.setAttribute('aria-pressed', active);
  details.setAttribute('aria-live', active ? 'off' : 'polite');
  timer = active ? setInterval(() => {
    if (!document.hidden && !gesture && stage.getBoundingClientRect().bottom > 0
      && document.activeElement !== play && !dock.contains(document.activeElement)) select(selected + 1);
  }, 6500) : undefined;
}

stage.querySelector('.prev').addEventListener('click', () => select(selected - 1));
stage.querySelector('.next').addEventListener('click', () => select(selected + 1));
tour.addEventListener('click', () => setTour(!timer));
if (document.fullscreenEnabled && stage.requestFullscreen) {
  expand.hidden = false;
  expand.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      expand.hidden = true;
    }
  });
  document.addEventListener('fullscreenchange', () => {
    expand.setAttribute('aria-label', document.fullscreenElement === stage ? 'Exit fullscreen' : 'Enter fullscreen');
  });
}
motion.addEventListener('change', () => { if (motion.matches) setTour(false); });
document.addEventListener('keydown', event => {
  const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target instanceof Element && event.target.closest('#partnerships, input, select, textarea, [contenteditable]')) return;
  event.preventDefault();
  select(selected + direction);
  if (dock.contains(document.activeElement)) buttons[selected].focus();
});
stage.classList.add('interactive');
select(0);

async function mountGallery() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.183.2/build/three.module.min.js');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101811');
  scene.fog = new THREE.FogExp2('#101811', .028);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 95);
  const focus = new THREE.Vector3(0, -.55, 0);
  const mouse = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const tint = new THREE.Color();
  const light = new THREE.Color('#fbc363');
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const glowContext = glowCanvas.getContext('2d');
  const gradient = glowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#ffffff70');
  gradient.addColorStop(.34, '#ffffff40');
  gradient.addColorStop(1, '#ffffff00');
  glowContext.fillStyle = gradient;
  glowContext.fillRect(0, 0, 128, 128);
  const haloMap = new THREE.CanvasTexture(glowCanvas);
  const haloMaterial = new THREE.SpriteMaterial({
    map: haloMap, color: light, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .34,
  });
  const halo = new THREE.Sprite(haloMaterial);
  halo.position.set(0, .45, -4.3);
  halo.scale.set(27, 14, 1);
  scene.add(halo);
  const loader = new THREE.TextureLoader();
  const artGeometry = new THREE.PlaneGeometry(6.5, 2.89);
  const frameGeometry = new THREE.BoxGeometry(6.67, 3.06, .17);
  const lipGeometry = new THREE.BoxGeometry(2.7, .036, .09);
  const guideVertices = [];
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      guideVertices.push(
        x * 3.56, y * 1.28, .13, x * 3.56, y * 1.74, .13,
        x * 3.56, y * 1.74, .13, x * 3.02, y * 1.74, .13,
      );
    }
  }
  const guideGeometry = new THREE.BufferGeometry();
  guideGeometry.setAttribute('position', new THREE.Float32BufferAttribute(guideVertices, 3));
  const guides = new THREE.LineSegments(guideGeometry, new THREE.LineBasicMaterial({ color: light }));
  scene.add(guides);
  const grid = new THREE.GridHelper(130, 100, '#6d8f70', '#314736');
  grid.position.y = -2.75;
  scene.add(grid);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: light, side: THREE.DoubleSide, transparent: true, opacity: .45,
  });
  const rings = [3.7, 4.2, 5.6].map(radius => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + .025, 96), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -2.72;
    scene.add(ring);
    return ring;
  });
  const scanGeometry = new THREE.RingGeometry(5.85, 5.9, 96, 1, 0, Math.PI * .58);
  const scanner = new THREE.Mesh(scanGeometry, ringMaterial.clone());
  scanner.rotateX(-Math.PI / 2);
  scanner.position.y = -2.7;
  scene.add(scanner);

  const dust = new Float32Array(300 * 3);
  for (let i = 0; i < dust.length; i += 3) {
    dust[i] = (Math.random() - .5) * 74;
    dust[i + 1] = Math.random() * 17 - 2;
    dust[i + 2] = -Math.random() * 54;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMaterial = new THREE.PointsMaterial({ color: '#d0deb3', size: .075, transparent: true, opacity: .52 });
  scene.add(new THREE.Points(dustGeometry, dustMaterial));

  const cards = await Promise.all(games.map(async (game, index) => {
    const group = new THREE.Group();
    const border = new THREE.Mesh(frameGeometry, new THREE.MeshBasicMaterial({ color: game.color }));
    const trim = new THREE.Mesh(lipGeometry, new THREE.MeshBasicMaterial({ color: game.color }));
    trim.position.set(0, -1.69, 0);
    const texture = await loader.loadAsync(artPath(game));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const cover = new THREE.Mesh(artGeometry, new THREE.MeshBasicMaterial({ map: texture }));
    cover.position.z = .092;
    cover.userData.index = index;
    group.add(border, cover, trim);
    const reflection = new THREE.Mesh(artGeometry, new THREE.MeshBasicMaterial({
      map: texture, color: '#8d9ba0', transparent: true, depthWrite: false, opacity: .16,
    }));
    reflection.scale.y = -1;
    scene.add(group, reflection);
    return { group, border, cover, trim, reflection };
  }));
  const hitTargets = cards.map(card => card.cover);

  let current = destination;
  let aspect = 1;
  let dragOffset = 0;
  let needsRender = true;
  let pointedAt = -1;
  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(width, height, false);
    needsRender = true;
  }

  function pointAt(event) {
    const box = canvas.getBoundingClientRect();
    mouse.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
  }
  function pickPanel() {
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(hitTargets)[0]?.object.userData.index ?? -1;
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { x: event.clientX, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary) return;
    pointAt(event);
    if (gesture) dragOffset = THREE.MathUtils.clamp((gesture.x - event.clientX) / 220, -1.2, 1.2);
    else {
      pointedAt = pickPanel();
      canvas.classList.toggle('pointing', pointedAt !== -1);
      needsRender = true;
    }
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.set(0, 0);
    pointedAt = -1;
    canvas.classList.remove('pointing');
    needsRender = true;
  });
  canvas.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const delta = gesture.x - event.clientX;
    if (Math.abs(delta) > 35) {
      select(selected + Math.sign(delta));
    } else {
      pointAt(event);
      const index = pickPanel();
      if (index !== -1) select(index);
    }
  });
  canvas.addEventListener('lostpointercapture', () => {
    gesture = null;
    dragOffset = 0;
    canvas.classList.remove('dragging');
  });

  function frame(now) {
    if (document.hidden) return;
    const still = motion.matches;
    const target = destination + dragOffset;
    if (still && !needsRender && current === target) return;
    needsRender = false;
    const t = still ? 0 : now / 1000;
    current += (target - current) * (still ? 1 : .12);
    const parallax = still ? 0 : 1;
    camera.position.set(mouse.x * .34 * parallax, 1.15 + mouse.y * .22 * parallax, Math.max(11.9, 10.4 / aspect));
    camera.lookAt(focus);
    light.lerp(tint.set(games[selected].color), still ? 1 : .08);
    ringMaterial.color.copy(light);
    scanner.material.color.copy(light);
    scanner.material.opacity = .76;
    scanner.rotation.z = t * .34;
    haloMaterial.color.copy(light);
    haloMaterial.opacity = .47 + Math.sin(t * .75) * .05;
    rings[2].scale.setScalar(1 + Math.sin(t * 1.05) * .025);

    cards.forEach(({ group, border, cover, trim, reflection }, index) => {
      const distance = offset(index - current);
      const depth = Math.abs(distance);
      const hover = pointedAt === index && !gesture;
      group.position.set(distance * 5.3, .37 + Math.sin(t * 1.3 + index) * .10 - depth * .13, -depth * 2.9);
      group.rotation.y = Math.atan(distance) * -.51;
      group.scale.setScalar(hover && !still ? 1.035 : 1);
      cover.material.color.setScalar(THREE.MathUtils.lerp(1, .42, Math.min(depth * (hover ? .25 : .45), 1)));
      border.material.color.set(games[index].color).multiplyScalar(depth < .5 || hover ? .92 : .31);
      trim.material.color.copy(border.material.color);
      reflection.position.copy(group.position);
      reflection.position.y = 2 * grid.position.y - group.position.y;
      reflection.rotation.y = group.rotation.y;
      reflection.material.opacity = Math.max(0, .16 - depth * .065);
    });
    const featured = cards[selected].group;
    guides.position.copy(featured.position);
    guides.rotation.copy(featured.rotation);
    guides.scale.copy(featured.scale);
    guides.material.color.copy(light);
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(resize);
  motion.addEventListener('change', () => { needsRender = true; });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    observer.disconnect();
    canvas.hidden = true;
    fallback.src = artPath(games[selected]);
    fallback.hidden = false;
    stage.classList.remove('rendered');
  }, { once: true });
  viewport.append(canvas);
  resize();
  frame(0);
  fallback.hidden = true;
  stage.classList.add('rendered');
  observer.observe(viewport);
  renderer.setAnimationLoop(frame);
}

// The game picker and launch links still work if WebGL or the engine is unavailable.
mountGallery().catch(error => console.info('Showing the flat gallery:', error.message));
