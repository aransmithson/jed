export function buildStreet(T) {
  const scene = new T.Scene();
  scene.background = new T.Color('#302e49');
  scene.fog = new T.FogExp2('#302e49', .027);
  scene.add(new T.HemisphereLight('#c8dcff', '#716080', 2.15));
  const moon = new T.DirectionalLight('#bdceff', 1.45);
  moon.position.set(-12, 19, 8);
  scene.add(moon);

  const cube = new T.BoxGeometry();
  const plane = new T.PlaneGeometry();
  const materialCache = new Map();
  const solid = color => {
    if (!materialCache.has(color)) materialCache.set(color, new T.MeshStandardMaterial({ color, roughness: .9 }));
    return materialCache.get(color);
  };
  const lit = color => new T.MeshBasicMaterial({ color });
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
    parent.add(mesh);
    return mesh;
  }
  function wall(x, y, z, w, h, d, surface) {
    obstacles.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
    return box(x, y, z, w, h, d, surface);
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
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.strokeRect(5, 5, width - 10, 74);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 42px monospace';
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

  // The street sits on a raised, model-like slab.
  box(0, -.7, 4, 38, 1.1, 31, '#312f44');
  box(0, -.15, 8.2, 37, .22, 10, '#2a314a');
  box(0, -.04, 3.8, 37, .15, 3.8, '#73718b');
  box(0, .02, 5.65, 37, .12, .2, '#9a8da1');
  box(0, -.05, 13.2, 37, .14, 1.2, '#66637e');
  for (let x = -17; x <= 17; x += 2.25) {
    box(x, .039, 3.82, .018, .005, 3.53, '#575773');
    box(x, -.034, 10.1, .83, .012, .064, '#d6a76d');
  }
  for (let z = 6.3; z < 9.6; z += .6) {
    box(.2, -.031, z, 2.7, .01, .26, '#8f91a8');
  }
  for (let i = 0; i < 22; i++) {
    const x = (random() - .5) * 33;
    const z = 6 + random() * 6;
    glow(x, -.031, z, .6 + random() * 2.2, .15 + random() * .33, i % 3 ? '#7686bb' : '#ed708d', .19, true);
  }
  for (const x of [-7, 7.3]) {
    box(x, .16, 5.04, .56, .3, .58, '#3e3c51');
    box(x, 1.7, 5.04, .105, 3, .10, '#31314a');
    box(x - .21, 3.16, 5.04, .52, .13, .23, '#423f55');
    box(x - .36, 3.09, 5.04, .35, .049, .32, lit('#ffd593'));
    glow(x - .36, 3.1, 5.24, 1.55, 1.2, '#ffb261', .34);
    glow(x - .36, .041, 4.76, 4.7, 4.3, '#ffc982', .28, true);
  }

  for (const [x, w, h, color] of [[-13, 7, 6.4, '#41506a'], [-7.7, 3.4, 4.9, '#725365'], [8, 3.7, 5.3, '#4c6983'], [13.5, 7, 7.1, '#68556c']]) {
    wall(x, h / 2, -.66, w, h, 5.45, color);
    box(x, h + .05, -.53, w + .28, .24, 5.7, '#333550');
    box(x, 1.3, 2.1, w - .4, 2.1, .10, '#2b3549');
    box(x, 2.42, 2.18, w - .2, .14, .43, '#37364b');
    for (let lx = x - w / 2 + .66; lx < x + w / 2 - .4; lx += .97) {
      for (let y = 3.14; y < h - .36; y += 1.13) {
        box(lx, y, 2.1, .51, .64, .055, '#212c44');
        if (random() > .44) box(lx, y, 2.138, .38, .51, .03, lit(random() > .5 ? '#d99f83' : '#6f9aab'));
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = (random() - .5) * 88;
    const z = -13 - random() * 24;
    const h = 2 + random() * 11;
    box(x, h / 2 - 1, z, 1 + random() * 4, h, 2.5, ['#373a58', '#4c4865', '#46415d'][i % 3]);
  }
  const moonDisk = new T.Mesh(new T.CircleGeometry(2.2, 36), lit('#fff0cf'));
  moonDisk.position.set(-13, 11.5, -33);
  scene.add(moonDisk);
  glow(-13, 11.5, -32.9, 12, 12, '#fbc693', .21);
  const skySpeckles = [];
  for (let i = 0; i < 180; i++) skySpeckles.push((random() - .5) * 110, 7 + random() * 31, -38 - random() * 9);
  const sky = new T.BufferGeometry();
  sky.setAttribute('position', new T.Float32BufferAttribute(skySpeckles, 3));
  scene.add(new T.Points(sky, new T.PointsMaterial({ color: '#d8b8b2', size: .065, fog: false })));

  // The entry is a real opening in the facade, not a teleport.
  const pink = lit('#fb8dba');
  const mint = lit('#91ffe0');
  const amber = lit('#ffcd83');
  const frame = '#3f304c';
  const brick = '#80586e';
  wall(-5.13, 2.02, -3.6, .25, 4.0, 11.1, frame);
  wall(5.13, 2.02, -3.6, .25, 4.0, 11.1, frame);
  wall(0, 2.02, -9.13, 10.3, 4.0, .25, '#5a4362');
  box(0, 4.02, -3.59, 10.6, .29, 11.53, '#58415a');
  box(0, 4.25, 1.98, 10.83, .37, .42, '#7b5267');
  box(0, 4.48, 2.06, 10.9, .13, .47, pink);
  box(0, 2.95, 1.84, 10.45, .83, .35, brick);
  box(0, 2.61, 2.03, 10.5, .09, .45, '#392a45');
  for (const direction of [-1, 1]) {
    wall(direction * 3.35, .38, 1.84, 3.82, .72, .25, brick);
    wall(direction * 1.47, 1.55, 1.84, .25, 3.08, .36, frame);
    wall(direction * 5.05, 1.55, 1.84, .38, 3.08, .39, frame);
    // Window glazing is passable to light and sight but not to the player.
    const glass = new T.MeshBasicMaterial({ color: '#9ccce1', transparent: true, opacity: .13, depthWrite: false });
    wall(direction * 3.23, 1.68, 1.84, 3.45, 1.8, .04, glass);
    box(direction * 3.23, 1.73, 1.88, 3.45, .062, .083, frame);
    box(direction * 3.23, 1.68, 1.88, .082, 1.8, .083, frame);
    box(direction * 1.39, 1.36, 2.045, .042, 2.66, .048, mint);
    for (let i = 0; i < 4; i++) box(direction * (2.05 + i * .86), .55, 1.976, .65, .02, .035, '#a87280');
  }
  box(0, 2.69, 2.07, 2.77, .071, .14, mint);
  box(0, 3.52, 2.06, 6.63, 1.31, .24, '#392b45');
  face(0, 3.52, 2.188, 6.43, 1.22, sign('JEDIN ARCADE', '#ffcf8b', '#3b2543', 420));
  glow(0, 3.58, 2.22, 8.9, 2.8, '#ff8bb5', .18);
  glow(0, .045, 3.85, 8.3, 4.1, '#ec8ac3', .29, true);
  glow(0, .046, 2.48, 4.32, 3.38, '#83fadb', .21, true);

  const pavementSign = new T.Group();
  pavementSign.position.set(-2.3, 0, 3.18);
  pavementSign.rotation.y = .13;
  scene.add(pavementSign);
  box(0, .55, 0, .75, .96, .10, '#5c354c', pavementSign);
  box(0, .38, -.15, .64, .67, .08, '#4d3e55', pavementSign).rotation.x = .28;
  face(0, .62, .056, .62, .63, sign('OPEN', '#ffc482', '#3e293f', 168), pavementSign);
  obstacles.push([-2.76, -1.84, 2.95, 3.39]);
  wall(5.92, .92, 2.59, .81, 1.73, .63, '#3c657c');
  box(5.92, 1.78, 2.62, .9, .12, .69, '#272b45');
  face(5.92, 1.60, 2.913, .72, .26, sign('SODA', '#ffadbf', '#31364d', 168));
  box(5.92, 1.14, 2.91, .57, .52, .045, '#1f283d');
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 2; row++) {
      box(5.73 + column * .126, 1.02 + row * .19, 2.944, .073, .12, .028, [pink, mint, amber, pink][column]);
    }
  }
  box(5.92, .49, 2.918, .42, .105, .05, '#242638');
  glow(5.92, 1.21, 2.975, 1.75, 1.83, '#94f3e9', .18);

  const tiles = sprite(64, 64, ctx => {
    ctx.fillStyle = '#25354b';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#364359';
    ctx.fillRect(1, 1, 30, 30);
    ctx.fillRect(33, 33, 30, 30);
    ctx.fillStyle = '#48415a';
    ctx.fillRect(33, 1, 30, 30);
    ctx.fillRect(1, 33, 30, 30);
  });
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping;
  tiles.repeat.set(6, 7);
  const floor = new T.Mesh(plane, new T.MeshStandardMaterial({ map: tiles, roughness: .88 }));
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(10.12, 11, 1);
  floor.position.set(0, .055, -3.59);
  scene.add(floor);
  box(0, .067, -3.1, 2.23, .018, 9.2, '#4f3e65');
  for (let i = 0; i < 8; i++) {
    const z = 1.04 - i * 1.14;
    for (const x of [-1.12, 1.12]) box(x, .077, z, .045, .012, .54, i % 2 ? mint : pink);
  }
  for (const z of [.32, -2.6, -5.5, -8.32]) {
    box(0, 3.68, z, 9.9, .3, .18, '#433b55');
    box(0, 3.5, z, 2.17, .05, .16, amber);
    glow(0, 3.44, z + .1, 3.3, .58, '#ffbe89', .26);
  }
  face(0, 3.0, -8.982, 3.25, .62, sign('GAME SELECT', '#ffe1a2', '#503246'));
  bulb('#fd97bc', 24, 0, 3.04, -.9, 9);
  bulb('#8affdd', 32, 0, 2.4, -6.5, 7.5);

  const screenTexture = active => sprite(320, 200, ctx => {
    ctx.fillStyle = '#101b35';
    ctx.fillRect(0, 0, 320, 200);
    ctx.fillStyle = active ? '#18485a' : '#283658';
    for (let y = 0; y < 200; y += 5) ctx.fillRect(0, y, 320, 1);
    ctx.strokeStyle = active ? '#9dffe3' : '#7b88a5';
    ctx.lineWidth = 3;
    ctx.strokeRect(11, 11, 298, 178);
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#9dffe3' : '#b7afcb';
    ctx.font = '900 43px monospace';
    ctx.fillText(active ? 'JEDIN' : 'ARCADE', 160, 99);
    ctx.font = 'bold 20px monospace';
    ctx.fillText(active ? 'PRESS E TO PLAY' : 'STANDBY', 160, 144);
  });
  const standby = screenTexture(false);
  const activeScreen = screenTexture(true);
  function cabinet(x, z, rot, palette, active = false) {
    const cab = new T.Group();
    cab.position.set(x, .055, z);
    cab.rotation.y = rot;
    scene.add(cab);
    const w = active ? 1.63 : 1.27;
    box(0, .48, 0, w, .96, .88, palette, cab);
    box(0, 1.48, -.075, w, 1.41, .71, palette, cab);
    box(0, 2.22, -.055, w, .31, .78, '#29263c', cab);
    box(0, 1.05, .313, w + .018, .17, .56, '#29283d', cab).rotation.x = -.15;
    box(0, 1.58, .299, w - .15, .93, .071, '#171e32', cab);
    face(0, 2.224, .35, w - .10, .25, sign(active ? 'JEDIN' : 'ARCADE', active ? '#ffc478' : '#dec0ce', '#452943', 168), cab);
    const screen = face(0, 1.58, .34, w - .28, .76, active ? activeScreen : standby, cab);
    for (const side of [-1, 1]) {
      box(side * (w / 2 - .048), 1.53, .328, .052, 1.05, .046, active ? mint : pink, cab);
      box(side * (w / 2 - .055), .52, .446, .076, .76, .025, active ? mint : '#a76e95', cab);
    }
    box(-.28, 1.23, .46, .035, .122, .039, '#9b98ae', cab);
    box(-.28, 1.302, .46, .096, .066, .088, active ? amber : pink, cab);
    for (let i = 0; i < 3; i++) box(.15 + i * .105, 1.16, .46, .071, .04, .078, i % 2 ? pink : mint, cab);
    box(0, .62, .447, .30, .27, .025, '#212334', cab);
    box(0, .645, .462, .093, .033, .012, amber, cab);
    const half = Math.abs(rot) > 1 ? .63 : w / 2 + .12;
    const depth = Math.abs(rot) > 1 ? w / 2 : .63;
    obstacles.push([x - half, x + half, z - depth, z + depth]);
    return screen;
  }
  for (let i = 0; i < 3; i++) {
    cabinet(-4.35, -.3 - i * 2.5, Math.PI / 2, ['#a85878', '#5d5b83', '#4a6b8c'][i]);
    cabinet(4.35, -.6 - i * 2.5, -Math.PI / 2, ['#63608b', '#87715b', '#995477'][i]);
  }
  const screen = cabinet(0, -7.68, 0, '#417c78', true);
  const screenGlow = glow(0, 1.72, -7.31, 3.9, 3.35, '#72ffdc', .24);
  glow(0, .092, -6.84, 4.5, 3.2, '#68ffd4', .30, true);
  for (const x of [-2.83, 2.83]) {
    for (const z of [-1.7, -4.2, -6.7]) {
      box(x, .32, z, .14, .53, .14, '#55506b');
      box(x, .6, z, .5, .14, .5, '#af687c');
      obstacles.push([x - .23, x + .23, z - .23, z + .23]);
    }
  }
  scene.updateMatrixWorld(true);
  return { scene, obstacles, screen, screenGlow };
}
