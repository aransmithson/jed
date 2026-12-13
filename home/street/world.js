import { makeCabinetBuilder } from './cabinet.js';
import { decorateKawaii } from './kawaii.js';
import { attractScreen } from './parlor-art.js';
import { dressParlor, stationWall } from './parlor.js';
import { batchStaticScenery } from './scenery-batching.js';

export async function buildStreet(T, mobile = false) {
  const scene = new T.Scene();
  scene.background = new T.Color('#54466e');
  scene.fog = new T.FogExp2('#736084', .016);
  scene.add(new T.HemisphereLight('#ffe2da', '#a08baa', 1.02));
  const moon = new T.DirectionalLight('#d7daff', 1.08);
  moon.position.set(-12, 17, 5);
  moon.castShadow = true;
  moon.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 17, bottom: -17, far: 65 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = .04;
  moon.shadow.bias = -.00012;
  scene.add(moon);

  const cube = new T.BoxGeometry();
  const plane = new T.PlaneGeometry();
  const materialCache = new Map();
  const loader = new T.TextureLoader();
  const textureNames = ['cotton-sky', 'cloud-mural', 'enamel', 'plastic', 'aluminium', 'plaster'];
  const assets = await Promise.all(textureNames.map(async name => {
    try {
      const texture = await loader.loadAsync(new URL(`./materials/${name}.webp`, import.meta.url).href);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
      return [name, texture];
    } catch {
      return [name, null];
    }
  }));
  const materials = Object.fromEntries(assets);
  if (materials['cotton-sky']) {
    const sky = new T.Mesh(new T.SphereGeometry(77, 32, 18), new T.ShaderMaterial({
      uniforms: { skyMap: { value: materials['cotton-sky'] } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 direction;
        void main() {
          direction = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D skyMap;
        varying vec3 direction;
        void main() {
          vec3 dir = normalize(direction);
          float azimuth = atan(dir.x, -dir.z);
          float altitude = asin(dir.y);
          float skyHeight = 0.24 + 0.76 * (1.0 - exp(-3.65 * max(altitude, 0.0)));
          vec2 uv = vec2(0.54 + azimuth * 0.41, skyHeight);
          vec3 cotton = texture2D(skyMap, uv).rgb;
          float starlight = smoothstep(.75, .97, min(cotton.r, cotton.g));
          vec3 dusk = cotton * mix(vec3(.16, .078, .21), vec3(.060, .063, .22), skyHeight);
          gl_FragColor = vec4(mix(dusk, cotton, starlight * .78), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    sky.renderOrder = -10;
    sky.position.y = 1.63;
    scene.add(sky);
  }
  const solid = color => {
    if (!materialCache.has(color)) materialCache.set(color, new T.MeshStandardMaterial({ color, roughness: .9 }));
    return materialCache.get(color);
  };
  const lightMaterials = new Map();
  const lit = color => {
    if (!lightMaterials.has(color)) lightMaterials.set(color, new T.MeshBasicMaterial({ color, toneMapped: false }));
    return lightMaterials.get(color);
  };
  const obstacles = [];
  const random = (() => {
    let seed = 39211;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  })();

  function box(x, y, z, w, h, d, surface, parent = scene) {
    const mesh = new T.Mesh(cube, typeof surface === 'string' ? solid(surface) : surface);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.receiveShadow = mesh.material.isMeshStandardMaterial;
    parent.add(mesh);
    return mesh;
  }
  function wall(x, y, z, w, h, d, surface) {
    obstacles.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
    const mesh = box(x, y, z, w, h, d, surface);
    mesh.castShadow = mesh.material.isMeshStandardMaterial && h > .5;
    return mesh;
  }
  function sprite(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'));
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.magFilter = T.NearestFilter;
    return texture;
  }
  function face(x, y, z, w, h, texture, parent = scene) {
    const mesh = new T.Mesh(plane, new T.MeshBasicMaterial({ map: texture }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    parent.add(mesh);
    return mesh;
  }
  function sign(text, color, background, width = 320) {
    return sprite(width, 84, ctx => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, 84);
    ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.strokeRect(5, 5, width - 10, 74);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    ctx.font = '900 42px Arial, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(text, width / 2, 44, width - 22);
    });
  }
  const bloom = sprite(96, 96, ctx => {
    const gradient = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
    gradient.addColorStop(0, '#ffffffff');
    gradient.addColorStop(.3, '#ffffff80');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
  });
  function glow(x, y, z, w, h, color, opacity, ground = false) {
    const material = new T.MeshBasicMaterial({
      color, map: bloom, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending,
    });
    const mesh = new T.Mesh(plane, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    if (ground) mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return mesh;
  }
  function bulb(color, intensity, x, y, z, reach) {
    const light = new T.PointLight(color, intensity, reach);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  }
  function ground(x, y, z, w, d, material) {
    const patch = new T.Mesh(plane, material);
    patch.position.set(x, y, z);
    patch.scale.set(w, d, 1);
    patch.rotation.x = -Math.PI / 2;
    patch.receiveShadow = true;
    scene.add(patch);
    return patch;
  }

  const concrete = solid('#bf9ba3');
  const lavenderRoad = solid('#635671');
  const pipe = new T.CylinderGeometry(.065, .065, 1, 9);

  // The street sits on a raised, model-like slab.
  box(0, -.7, 4, 38, 1.1, 31, '#9b84af');
  box(0, -.15, 8.2, 37, .22, 10, '#60546c');
  ground(0, -.037, 8.57, 37, 8.15, lavenderRoad);
  box(0, -.04, 3.8, 37, .15, 3.8, '#d7aab1');
  ground(0, .038, 3.8, 37, 3.8, concrete);
  box(0, .02, 5.65, 37, .12, .2, '#ffe6d2');
  ground(0, .024, 13.13, 37, 1.19, concrete);
  for (let x = -17; x <= 17; x += 2.25) {
    box(x, .040, 3.78, .024, .005, 3.53, '#d6aeaf');
    box(x, -.034, 10.1, .83, .012, .064, '#f0cbb6');
  }
  for (const [i, color] of ['#eab1cc', '#f8d5b8', '#ffe6a7', '#c4e5c7', '#b5dee0', '#d4bced'].entries()) {
    box(.2, -.031, 6.3 + i * .60, 2.7, .01, .30, color);
  }
  for (const x of [-3.35, 3.55]) {
    box(x, -.024, 5.91, .72, .026, .30, '#4a4c53');
    for (let slat = 0; slat < 8; slat++) {
      box(x - .29 + slat * .083, -.009, 5.91, .037, .006, .23, '#23262e');
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = (random() - .5) * 33;
    const z = 6 + random() * 6;
    glow(x, -.031, z, .6 + random() * 2.2, .15 + random() * .33, i % 3 ? '#7686bb' : '#ed708d', .19, true);
  }
  // Break up the reflected light with narrow horizontal ripples in the wet road.
  for (const [x, z, color, width] of [[-7.4, 7.2, '#f4a867', 2.8], [7, 7.2, '#f4a867', 2.8], [0, 6.97, '#d880b1', 4.2], [0, 8.1, '#8acdc0', 1.9]]) {
    glow(x, -.031, z, width, 3.4, color, .17, true);
    for (let i = 0; i < 11; i++) {
      glow(x + (random() - .5) * width * .6, -.030, z + (random() - .5) * 2.7, .3 + random() * width * .48,
        .032 + random() * .07, color, .12 + random() * .20, true);
    }
  }
  for (const x of [-7, 7.3]) {
    box(x, .16, 5.04, .56, .3, .58, '#cf9fcb');
    box(x, 1.7, 5.04, .105, 3, .10, '#8a74ae');
    box(x - .21, 3.16, 5.04, .52, .13, .23, '#d69fc6');
    const globe = new T.Mesh(new T.SphereGeometry(.23, 16, 10), lit('#fff1c2'));
    globe.position.set(x - .36, 3.0, 5.04);
    scene.add(globe);
    glow(x - .36, 3.1, 5.24, 1.55, 1.2, '#ffb261', .34);
    glow(x - .36, .041, 4.76, 4.7, 4.3, '#ffc982', .28, true);
    bulb('#ffba74', 29, x - .36, 2.94, 5.04, 8);
  }

  for (const [x, w, h, color] of [[-13, 7, 6.4, '#9c82aa'], [-7.7, 3.4, 4.9, '#bf978c'], [8, 3.7, 5.3, '#87a49e'], [13.5, 7, 7.1, '#aa85a1']]) {
    wall(x, h / 2, -.66, w, h, 5.45, color);
    box(x, h + .05, -.53, w + .28, .24, 5.7, '#f4d9e8');
    box(x, 1.3, 2.1, w - .4, 2.1, .10, '#a488b4');
    box(x, 2.42, 2.18, w - .2, .14, .43, '#f4d1dc');
    const drain = new T.Mesh(pipe, solid('#b58caf'));
    drain.position.set(x + w / 2 - .17, h / 2, 2.23);
    drain.scale.y = h - .4;
    scene.add(drain);
    if (w < 4) {
      box(x, 1.18, 2.174, w - .6, 1.9, .087, '#b59cc4');
      for (let i = 0; i < 10; i++) box(x, .35 + i * .165, 2.23, w - .71, .034, .035, '#cab5d9');
      box(x, .65, 2.258, .16, .042, .045, '#f3e0e1');
    } else {
      const glass = '#ad9bbe';
      for (const offset of [-w * .24, w * .24]) {
        box(x + offset, 1.31, 2.164, w * .41, 1.64, .064, glass);
        box(x + offset, 1.56, 2.214, w * .43, .049, .061, '#f2d2dc');
        box(x + offset, .45, 2.203, w * .44, .094, .17, '#f5c9ce');
      }
    }
    for (let lx = x - w / 2 + .66; lx < x + w / 2 - .4; lx += .97) {
      for (let y = 3.14; y < h - .36; y += 1.13) {
        box(lx, y, 2.1, .51, .64, .055, '#f6deca');
        box(lx, y, 2.138, .38, .51, .03, lit(random() > .49 ? '#ffe3ac' : '#a799c7'));
        box(lx, y - .33, 2.16, .58, .075, .16, '#fce1db');
        box(lx, y, 2.16, .025, .54, .03, '#fff1db');
        box(lx, y + .035, 2.16, .43, .024, .03, '#fff1db');
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = (random() - .5) * 88;
    const z = -13 - random() * 24;
    const h = 2 + random() * 11;
    box(x, h / 2 - 1, z, 1 + random() * 4, h, 2.5, ['#685a7a', '#7d647d', '#625b79'][i % 3]);
  }

  // The entry is a real opening in the facade, not a teleport.
  const pink = lit('#ff9ece');
  const mint = lit('#a2f2d6');
  const amber = lit('#fff0bc');
  const frame = '#92658e';
  const frosting = '#f6bcd2';
  const plaster = solid('#f2c4d9');
  plaster.bumpMap = materials.plaster;
  plaster.bumpScale = .012;
  wall(-5.13, 2.02, -3.6, .25, 4.0, 11.1, plaster);
  wall(5.13, 2.02, -3.6, .25, 4.0, 11.1, plaster);
  wall(0, 2.02, -9.13, 10.3, 4.0, .25, '#e4c7ef');
  if (materials['cloud-mural']) {
    const mural = face(0, 2.015, -8.994, 10.14, 3.98, materials['cloud-mural']);
    mural.material.toneMapped = false;
    mural.material.color.set('#e9cdd6');
  }
  box(0, 4.02, -3.59, 10.6, .29, 11.53, '#aa7987').castShadow = true;
  box(0, 4.25, 1.98, 10.83, .37, .42, '#d889b6');
  box(0, 4.48, 2.06, 10.9, .13, .47, pink);
  box(0, 2.95, 1.84, 10.45, .83, .35, frosting);
  box(0, 2.61, 2.03, 10.5, .09, .45, '#c685af');
  for (const direction of [-1, 1]) {
    wall(direction * 3.35, .38, 1.84, 3.82, .72, .25, frosting);
    wall(direction * 1.47, 1.55, 1.84, .25, 3.08, .36, frame);
    wall(direction * 5.05, 1.55, 1.84, .38, 3.08, .39, frame);
    // Window glazing is passable to light and sight but not to the player.
    const glass = new T.MeshBasicMaterial({ color: '#cbe8ef', transparent: true, opacity: .11, depthWrite: false });
    wall(direction * 3.23, 1.68, 1.84, 3.45, 1.8, .04, glass);
    box(direction * 3.23, 1.73, 1.88, 3.45, .062, .083, frame);
    box(direction * 3.23, 1.68, 1.88, .082, 1.8, .083, frame);
    box(direction * 3.23, .82, 2.005, 3.59, .087, .26, '#f5d5ce').castShadow = true;
    box(direction * 3.23, 2.38, 1.913, 3.45, .031, .045, '#f5dfd3');
    box(direction * 4.77, 1.63, 2.03, .1, 2.5, .11, '#deb0c5');
    box(direction * 1.39, 1.36, 2.045, .042, 2.66, .048, mint);
    for (let i = 0; i < 4; i++) box(direction * (2.05 + i * .86), .55, 1.976, .65, .02, .035, '#a87280');
  }
  box(0, 2.69, 2.07, 2.77, .071, .14, mint);

  bulb('#ffceb4', 11, 0, 3.2, 3.48, 8);

  glow(0, .045, 3.85, 8.3, 4.1, '#ec8ac3', .29, true);
  glow(0, .046, 2.48, 4.32, 3.38, '#83fadb', .21, true);

  const pavementSign = new T.Group();
  pavementSign.position.set(-2.3, 0, 3.18);
  pavementSign.rotation.y = .13;
  scene.add(pavementSign);
  box(0, .55, 0, .75, .96, .10, '#dba0c4', pavementSign);
  box(0, .38, -.15, .64, .67, .08, '#be89af', pavementSign).rotation.x = .28;
  face(0, .62, .056, .62, .63, sign('OPEN', '#754665', '#ffebcd', 168), pavementSign);
  obstacles.push([-2.76, -1.84, 2.95, 3.39]);
  wall(5.92, .92, 2.59, .81, 1.73, .63, '#88cbbd');
  box(5.92, 1.78, 2.62, .9, .12, .69, '#f3d9bd');
  face(5.92, 1.60, 2.913, .72, .26, sign('SODA', '#705178', '#ffebd7', 168));
  box(5.92, 1.14, 2.91, .57, .52, .045, '#9b86ad');
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 2; row++) {
      box(5.73 + column * .126, 1.02 + row * .19, 2.944, .073, .12, .028, [pink, mint, amber, pink][column]);
    }
  }
  box(5.92, .49, 2.918, .42, .105, .05, '#8e7395');
  glow(5.92, 1.21, 2.975, 1.75, 1.83, '#94f3e9', .18);

  dressParlor(T, { scene, sprite, face, box, sign, solid, lit, obstacles });
  const tiles = sprite(128, 128, ctx => {
    ctx.fillStyle = '#a98e94'; ctx.fillRect(0, 0, 128, 128);
    for (const [i, color] of ['#eed7bb', '#b6d3c2', '#b6d3c2', '#eed7bb'].entries()) {
      const x = i % 2 * 64, y = (i >> 1) * 64;
      ctx.fillStyle = color; ctx.fillRect(x + 1, y + 1, 62, 62);
      for (let fleck = 0; fleck < 29; fleck++) {
        ctx.fillStyle = fleck % 2 ? '#ffffff27' : '#543d5514';
        ctx.fillRect(x + random() * 60, y + random() * 60, 1.3, 1);
      }
    }
  });
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping;
  tiles.repeat.set(8, 9);
  ground(0, .055, -3.59, 10.12, 11, new T.MeshStandardMaterial({ map: tiles, roughness: .63 }));
  const runner = sprite(256, 256, ctx => {
    ctx.fillStyle = '#98516b'; ctx.fillRect(0, 0, 256, 256);
    for (const side of [0, 1]) {
      const edge = side ? 255 : 0, inward = side ? -1 : 1;
      for (const [offset, width] of [[9, 4], [18, 1]]) {
        ctx.fillStyle = '#f3c5a3'; ctx.fillRect(edge + inward * offset, 0, inward * width, 256);
      }
    }
    for (const [x, y, r] of [[72, 55, 4], [168, 147, 5], [125, 231, 3]]) {
      ctx.fillStyle = '#c68c91'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * .7, y);
      ctx.lineTo(x, y + r); ctx.lineTo(x - r * .7, y); ctx.fill();
    }
  });
  runner.wrapT = T.RepeatWrapping; runner.repeat.y = 4.4;
  ground(0, .071, -3.13, 2.48, 9.40, new T.MeshStandardMaterial({ map: runner, roughness: .97 }));
  for (const z of [1.42, -1.65, -4.6, -7.64]) {
    box(0, 3.84, z, 9.99, .16, .21, '#985f70');
    box(0, 3.75, z, 9.98, .035, .24, '#e8b49e');
  }
  for (const side of [-1, 1]) {
    const x = side * 4.96;
    box(x, .48, -3.52, .11, .86, 10.76, '#ac657b');
    box(x, .91, -3.52, .15, .10, 10.76, '#f4bb9b');
    box(x, 3.58, -3.52, .21, .22, 10.76, '#ab677e');
    box(x - side * .08, 3.47, -3.52, .13, .04, 10.76, amber);
    const band = face(x - side * .016, 2.50, -3.58, 10.76, 1.74, stationWall(sprite, side));
    band.rotation.y = -side * Math.PI / 2;
    band.material.color.set('#ebcdd0');
  }
  bulb('#ffdfba', 9.0, -2.42, 2.99, -.34, 8.5);
  bulb('#ffe4c8', 10.5, 2.02, 3.04, -3.12, 9);
  bulb('#ffe5b2', 10.0, -.62, 2.98, -6.25, 7.8);

  const arcadeCabinet = makeCabinetBuilder(T, { scene, sprite, sign, box, materials });
  const shadowMap = sprite(96, 96, ctx => {
    const g = ctx.createRadialGradient(48, 48, 7, 48, 48, 47);
    g.addColorStop(0, '#47324da6'); g.addColorStop(.60, '#5038516e'); g.addColorStop(1, '#50385100');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 96, 96);
  });
  const contact = new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, toneMapped: false });
  ground(-3.47, .067, -.24, 2.53, 2.42, contact);
  const stoolRim = new T.CylinderGeometry(.275, .256, .048, 28);
  const stoolSeat = new T.CylinderGeometry(.260, .273, .075, 28);
  const stoolBase = new T.CylinderGeometry(.205, .255, .055, 24);
  const lanes = [
    { x: -3.68, z: -2.98, rot: .82, theme: 'rally' },
    { x: -3.62, z: -5.46, rot: .77, theme: 'orbit' },
    { x: 3.68, z: -.26, rot: -.87, theme: 'pop' },
    { x: 3.68, z: -2.86, rot: -.82, theme: 'wave' },
    { x: 3.62, z: -5.46, rot: -.77, theme: 'bloom' },
  ];
  for (const lane of lanes) {
    arcadeCabinet({ ...lane, texture: attractScreen(sprite, lane.theme) });
    obstacles.push([lane.x - .75, lane.x + .75, lane.z - .78, lane.z + .78]);
    ground(lane.x, .064, lane.z, 2.16, 1.98, contact);
    const x = lane.x + Math.sin(lane.rot) * 1.15, z = lane.z + Math.cos(lane.rot) * 1.15;
    ground(x, .064, z, .83, .70, contact);
    box(x, .30, z, .10, .49, .10, '#9a777c');
    for (const [geo, y, color] of [[stoolBase, .115, '#947782'], [stoolRim, .54, '#f9d09e'], [stoolSeat, .601, '#bb6e80']]) {
      const seat = new T.Mesh(geo, solid(color)); seat.position.set(x, y, z); scene.add(seat);
    }
    obstacles.push([x - .24, x + .24, z - .24, z + .24]);
  }
  const screen = arcadeCabinet({ x: 0, z: -7.68, rot: 0, theme: 'luna', texture: attractScreen(sprite, 'luna', true), active: true });
  obstacles.push([-.88, .88, -8.33, -7.05], [-1.66, 1.66, -8.66, -8.11]);
  ground(0, .079, -7.69, 2.64, 2.30, contact);
  const screenGlow = glow(0, 1.67, -7.27, 2.28, 1.45, '#ffd4a0', .12);
  obstacles.push(...decorateKawaii(T, scene));
  batchStaticScenery(T, scene);
  scene.updateMatrixWorld(true);
  return { scene, obstacles, screen, screenGlow };
}
