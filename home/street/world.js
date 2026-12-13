import { buildQuietRoom, shopCenterX, streetStart, threshold } from './quiet-room.js?v=exit-sign';
import { buildCashMachine } from './cash-machine.js';
import { furnishArcade, cashier, coinsPerNote } from './cash-floor.js?v=ten-coins';
import { makeChangeScene } from './change-scene.js?v=jed-idle';
import { makeCabinetBuilder } from './cabinet.js?v=change';
import { lineup } from './arcade-lineup.js?v=clawmania';
import { gamePoster, cabinetPrints, chromeSign, horizonMural, arcadeCarpet } from './neon-art.js?v=relax';
import { batchStaticScenery } from './scenery-batching.js';

export async function buildStreet(T, mobile = false) {
  const scene = new T.Scene();
  scene.background = new T.Color('#121125');
  scene.fog = new T.FogExp2('#25213d', .016);
  scene.add(new T.HemisphereLight('#dfd9ff', '#69608b', 1.02));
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
  const textureNames = ['night-sky', 'enamel', 'plastic', 'aluminium', 'plaster', 'asphalt'];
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
  if (materials['night-sky']) {
    const sky = new T.Mesh(new T.SphereGeometry(77, 32, 18), new T.ShaderMaterial({
      uniforms: { skyMap: { value: materials['night-sky'] } },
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
          vec3 stars = texture2D(skyMap, uv).rgb;
          gl_FragColor = vec4(stars * vec3(.67, .62, .98) + vec3(.014, .004, .032) * (1. - skyHeight), 1.);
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

  const concrete = solid('#706c80');
  const roadMap = materials.asphalt;
  if (roadMap) roadMap.repeat.set(9, 2);
  const road = new T.MeshStandardMaterial({ color: '#494157', map: roadMap, roughness: .56 });
  const pipe = new T.CylinderGeometry(.065, .065, 1, 9);

  // The street sits on a raised, model-like slab.
  box(0, -.7, 4, 38, 1.1, 31, '#383047');
  box(0, -.15, 8.2, 37, .22, 10, '#60546c');
  ground(0, -.037, 8.57, 37, 8.15, road);
  box(0, -.04, 3.8, 37, .15, 3.8, '#595867');
  ground(0, .038, 3.8, 37, 3.8, concrete);
  box(0, .02, 5.65, 37, .12, .2, '#ffe6d2');
  ground(0, .024, 13.13, 37, 1.19, concrete);
  for (let x = -17; x <= 17; x += 2.25) {
    box(x, .040, 3.78, .024, .005, 3.53, '#d6aeaf');
    box(x, -.034, 10.1, .83, .012, .064, '#f0cbb6');
  }
  for (let i = 0; i < 6; i++) box(streetStart.x, -.031, 6.3 + i * .60, 2.7, .01, .30, '#9f98a2');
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
  for (const x of [-12.4, 7.3]) {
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

  for (const [x, w, h, color] of [[8, 3.7, 5.3, '#35505b'], [13.5, 7, 7.1, '#48394f']]) {
    wall(x, h / 2, -.66, w, h, 5.45, color);
    box(x, h + .05, -.53, w + .28, .24, 5.7, '#58566d');
    box(x, 1.3, 2.1, w - .4, 2.1, .10, '#373d53');
    box(x, 2.42, 2.18, w - .2, .14, .43, '#60556a');
    const drain = new T.Mesh(pipe, solid('#b58caf'));
    drain.position.set(x + w / 2 - .17, h / 2, 2.23);
    drain.scale.y = h - .4;
    scene.add(drain);
    if (w < 4) {
      box(x, 1.18, 2.174, w - .6, 1.9, .087, '#414152');
      for (let i = 0; i < 10; i++) box(x, .35 + i * .165, 2.23, w - .71, .034, .035, '#56576a');
      box(x, .65, 2.258, .16, .042, .045, '#f3e0e1');
    } else {
      const glass = '#343749';
      for (const offset of [-w * .24, w * .24]) {
        box(x + offset, 1.31, 2.164, w * .41, 1.64, .064, glass);
        box(x + offset, 1.56, 2.214, w * .43, .049, .061, '#6a6573');
        box(x + offset, .45, 2.203, w * .44, .094, .17, '#f5c9ce');
      }
    }
    for (let lx = x - w / 2 + .66; lx < x + w / 2 - .4; lx += .97) {
      for (let y = 3.14; y < h - .36; y += 1.13) {
        box(lx, y, 2.1, .51, .64, .055, '#807688');
        box(lx, y, 2.138, .38, .51, .03, lit(random() > .49 ? '#f5c685' : '#64608a'));
        box(lx, y - .33, 2.16, .58, .075, .16, '#786e80');
        box(lx, y, 2.16, .025, .54, .03, '#837c86');
        box(lx, y + .035, 2.16, .43, .024, .03, '#837c86');
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = (random() - .5) * 88;
    const z = -13 - random() * 24;
    if (z > -18 && (Math.abs(x)<9 || Math.abs(x-shopCenterX)<8)) continue;
    const h = 2 + random() * 11;
    box(x, h / 2 - 1, z, 1 + random() * 4, h, 2.5, ['#685a7a', '#7d647d', '#625b79'][i % 3]);
  }

  // The entry is a real opening in the facade, not a teleport.
  const pink = lit('#ff3183');
  const mint = lit('#3bebfa');
  const frame = '#2c2945';
  const frosting = '#22192f';
  const plaster = solid('#27203d');
  plaster.bumpMap = materials.plaster;
  plaster.bumpScale = .012;
  wall(-5.13, 2.02, -3.6, .25, 4.0, 11.1, plaster);
  wall(5.13, 2.02, -3.6, .25, 4.0, 11.1, plaster);
  const mural=horizonMural(sprite);
  wall(0,2.02,-9.13,10.3,4,.25,'#33234a');
  face(0,2.015,-8.994,10.3,3.98,mural).material.toneMapped=false;
  box(0, 4.02, -3.59, 10.6, .29, 11.53, '#201a31').castShadow = true;
  box(0, 4.25, 1.98, 10.83, .37, .42, '#46315d');
  box(0, 4.48, 2.06, 10.9, .13, .47, pink);
  box(0, 2.95, 1.84, 10.45, .83, .35, frosting);
  box(0, 2.61, 2.03, 10.5, .09, .45, '#6e3674');
  for (const direction of [-1, 1]) {
    wall(direction * 3.35, .38, 1.84, 3.82, .72, .25, frosting);
    wall(direction * 1.47, 1.55, 1.84, .25, 3.08, .36, frame);
    wall(direction * 5.05, 1.55, 1.84, .38, 3.08, .39, frame);
    // Window glazing is passable to light and sight but not to the player.
    const glass = new T.MeshBasicMaterial({ color: '#cbe8ef', transparent: true, opacity: .11, depthWrite: false });
    wall(direction * 3.23, 1.68, 1.84, 3.45, 1.8, .04, glass);
    box(direction * 3.23, 1.73, 1.88, 3.45, .062, .083, frame);
    box(direction * 3.23, 1.68, 1.88, .082, 1.8, .083, frame);
    box(direction * 3.23, .82, 2.005, 3.59, .087, .26, '#54475f').castShadow = true;
    box(direction * 3.23, 2.38, 1.913, 3.45, .031, .045, '#8e8eac');
    box(direction * 4.77, 1.63, 2.03, .1, 2.5, .11, '#69667d');
    box(direction * 1.39, 1.36, 2.045, .042, 2.66, .048, mint);
    for (let i = 0; i < 4; i++) box(direction * (2.05 + i * .86), .55, 1.976, .65, .02, .035, '#a87280');
  }
  box(0, 2.69, 2.07, 2.77, .071, .14, mint);

  bulb('#f67ed2', 11, 0, 3.2, 3.48, 8);

  glow(0, .045, 3.85, 8.3, 4.1, '#ec8ac3', .29, true);
  glow(0, .046, 2.48, 4.32, 3.38, '#83fadb', .21, true);

  const pavementSign = new T.Group();
  pavementSign.position.set(-2.3, 0, 3.18);
  pavementSign.rotation.y = .13;
  scene.add(pavementSign);
  box(0, .55, 0, .75, .96, .10, '#393549', pavementSign);
  box(0, .38, -.15, .64, .67, .08, '#353343', pavementSign).rotation.x = .28;
  face(0, .62, .056, .62, .63, sign('OPEN', '#ff6298', '#1a1c32', 168), pavementSign);
  obstacles.push([-2.76, -1.84, 2.95, 3.39]);


  // The inset lightbox and three luminous fascia rails silhouette the entrance.
  box(0, 3.55, 2.18, 7.8, 1.46, .29, '#0c0c19');
  face(0, 3.55, 2.34, 7.61, 1.40, chromeSign(sprite)).material.toneMapped = false;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box(side * 4.58, 3.77 - i * .21, 2.11, 1.35, .045, .10, i === 2 ? mint : pink);
    }
    box(side * 3.27, .55, 2.0, 3.47, .054, .06, pink);
    box(side * 3.27, .43, 2.0, 3.47, .025, .05, mint);
  }
  face(8,2.66,2.23,2.76,.40,sign('RECORDS','#51dcf0','#161527')).material.toneMapped=false;

  // Relax has its own shell, always visible from the street even with its doors shut.
  const front = threshold.z, left = shopCenterX-6.1, right = shopCenterX+6.1;
  for (const side of [-1,1]) wall(shopCenterX+side*6.1,2.23,front-7.4,.18,4.48,14.8,'#243640');
  wall(shopCenterX,2.23,front-15.04,12.2,4.48,.18,'#243640');
  for (const [a,b] of [[left,threshold.x-threshold.halfWidth],[threshold.x+threshold.halfWidth,right]]) {
    wall((a+b)/2,2.2,front,b-a,4.4,.22,'#283d46');
    box((a+b)/2,.31,front+.13,b-a,.59,.09,'#344e53');
    for(let x=a+.12; x<b-.05; x+=.22) box(x,2.21,front+.12,.035,4.32,.055,'#3d5659');
  }
  box(threshold.x,3.56,front,threshold.halfWidth*2,1.65,.22,'#283d46');
  box(shopCenterX,4.42,front-.02,12.45,.22,.7,'#486265');
  box(shopCenterX,4.39,front+.35,12.32,.028,.03,lit('#9ccabd'));
  const windowX = shopCenterX-1.9;
  box(windowX,2.06,front+.18,6.35,2.46,.11,'#647e7e');
  const windowArt = sprite(768,288,ctx=>{
    const sky=ctx.createLinearGradient(0,0,0,288);
    sky.addColorStop(0,'#112635');sky.addColorStop(.67,'#38545d');sky.addColorStop(1,'#85847f');
    ctx.fillStyle=sky;ctx.fillRect(0,0,768,288);
    const halo=ctx.createRadialGradient(180,105,16,180,105,100);
    halo.addColorStop(0,'#e6e1b955');halo.addColorStop(1,'#e6e1b900');
    ctx.fillStyle=halo;ctx.fillRect(80,5,200,200);
    ctx.fillStyle='#dfddbd';ctx.beginPath();ctx.arc(180,105,26,0,Math.PI*2);ctx.fill();
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,288);
      for(let x=0;x<=768;x+=4)ctx.lineTo(x,180+i*27+23*Math.sin(x*.009+i*1.1)+11*Math.sin(x*.021+i));
      ctx.lineTo(768,288);ctx.closePath();ctx.fillStyle=['#456570','#334f5c','#213b48'][i];ctx.fill();}
  });
  face(windowX,2.06,front+.24,6.16,2.27,windowArt).material.toneMapped=false;
  for(const dx of [-1.04,1.04])box(windowX+dx,2.06,front+.26,.05,2.29,.035,'#475f63');
  glow(threshold.x,.047,front+1.38,3.4,2.6,'#90ccb6',.27,true);
  const carpet = arcadeCarpet(sprite);
  carpet.wrapS = carpet.wrapT = T.RepeatWrapping;
  carpet.repeat.set(7, 7.6);
  ground(0, .058, -3.59, 10.12, 11, new T.MeshStandardMaterial({ map: carpet, roughness: .99 }));
  for (const side of [-1, 1]) {
    const x = side * 4.97;
    box(x, .39, -3.54, .15, .67, 10.82, '#1d1a2e');
    for (const [y, lamp] of [[.77, mint], [2.68, pink], [2.77, pink], [2.92, mint]]) {
      box(x, y, -3.54, .105, .037, 10.82, lamp);
    }
  }
  // A runway of recessed, angular neon ribs leads the eye to the sunset wall.
  for (const z of [.80, -1.88, -4.56, -7.24]) {
    box(0, 3.82, z, 9.96, .14, .24, '#1c1832');
    box(0, 3.72, z, 7.48, .040, .12, mint);
    for (const side of [-1, 1]) {
      box(side * 4.12, 3.31, z, 1.16, .060, .12, mint).rotation.z = -side * Math.PI / 4;
      box(side * 4.54, 2.67, z, .055, .55, .11, pink);
    }
  }
  bulb('#a2ceff', 22, -2.0, 2.9, -.55, 8.2);
  bulb('#ffa9cf', 21, 2.45, 2.89, -3.35, 8.4);
  bulb('#cfbaff', 18, 0, 2.98, -6.05, 8.7);

  furnishArcade(T, { scene, box, face, sign, sprite, solid, lit, bulb, obstacles });
  const arcadeCabinet = makeCabinetBuilder(T, { scene, sprite, box, materials });
  const artwork = await Promise.all(lineup.map(game => {
    const url = new URL('../art/' + game.asset + '.webp', import.meta.url);
    return new T.ImageLoader().loadAsync(url.href).catch(() => null);
  }));
  const posterOrder = [3, 4, 5, 0, 1, 2];
  const taglines = ['Weather the isles.','Follow the lanterns.','Find the forest harvest.','Grab a plush prize.','Beyond the atmosphere.','Drift among the koi.'];
  const cabinets = lineup.map((game,index) => {
    const side=index%2?1:-1, pz=game.z-1.42;
    box(side*4.93,1.81,pz,.055,1.36,.92,'#211c30');
    const poster = posterOrder[index];
    const ad=face(side*4.89,1.81,pz,.85,1.28,gamePoster(sprite,lineup[poster],artwork[poster],taglines[poster]));
    ad.rotation.y=-side*Math.PI/2;ad.material.toneMapped=false;
    const prints = cabinetPrints(sprite, game, artwork[index]);
    const { screen, slot } = arcadeCabinet(game, prints);
    const { x, z, rot, color } = game;
    obstacles.push([x - .63, x + .63, z - .79, z + .79]);
    glow(x + Math.sin(rot) * .56, .069, z + Math.cos(rot) * .56, 2.65, 2.18, color, .25, true);
    return { game, screen, slot };
  });
  batchStaticScenery(T, scene);
  const atm = buildCashMachine(T, scene, {box, face, sign, sprite, lit, glow, obstacles});
  const quietRoom = await buildQuietRoom(T,scene,{box,face,sprite,solid,lit});
  const changeScene = makeChangeScene(T, scene, sprite, cashier, coinsPerNote);
  scene.updateMatrixWorld(true);
  return { scene, obstacles, cabinets, changeScene, quietRoom, atm };
}
