import { buildQuietRoom, shopCenterX, threshold, insideRetreat } from '../street/quiet-room.js?v=smooth';
import { entrance,underground } from './club-floor.js';
import { buildEntrance } from './club-entrance.js?v=sequence';
import { buildClub } from './club.js?v=hidden';
import { buildSaloon } from './saloon.js?v=bar2p';
import { buildDeep } from './deep.js?v=sealed';
import { buildCity } from './city.js?v=metro';
import { buildCasino } from './casino.js?v=physical';
import { makePassage } from './passage.js?v=sequence';
import { buildSecurity } from './surveillance.js?v=spur';
import { buildPigeons } from './pigeons.js?v=forage';
import { buildTheatre } from './theatre.js?v=signal';
import { populate } from './district.js?v=shepherds-whistle';
import { arcadeView } from './arcade-view.js';
import { buildRainway } from './rainway.js?v=spur';
import { weather } from './weather.js?v=spur';
import { buildCashMachine } from './atm.js?v=metro';
import { cashier, coinsPerNote } from '../street/cash-floor.js?v=ten-coins';
import { makeChangeScene } from '../street/change-scene.js?v=jed-idle';
import { makeCabinetBuilder } from '../street/cabinet.js?v=stepped-deck';
import { lineup, machines, rowSpacing, windowPromos } from './arcade-lineup.js';
import { cover, gamePoster, cabinetPrints, chromeSign, horizonMural, arcadeCarpet } from '../street/neon-art.js?v=regatta';
import { batchStaticScenery } from '../street/scenery-batching.js';

export async function buildStreet(T, mobile = false, onProgress = () => {}) {
  const tick = () => new Promise(r => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(r) : r()));
  const report = async (p, label) => { onProgress(p, label); await tick(); };
  await report(.14, 'Loading materials…');
  const scene = new T.Scene();
  scene.background = new T.Color('#121125');
  scene.fog = new T.FogExp2('#143555', .023);
  scene.add(new T.HemisphereLight('#a7d4ec', '#b692b4', 1.32));
  const moon = new T.DirectionalLight('#aed9ff', 1.25);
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
  const textureNames = ['night-sky', 'enamel', 'plastic', 'aluminium', 'plaster', 'asphalt', 'concrete', 'brick', 'carpet'];
  let loadedTex = 0;
  const totalTex = textureNames.length + 1;
  const assets = await Promise.all(textureNames.map(async name => {
    try {
      const texture = await loader.loadAsync(new URL(`../street/materials/${name}.webp`, import.meta.url).href);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
      onProgress(.14 + (++loadedTex / totalTex) * .28, 'Loading materials…');
      return [name, texture];
    } catch {
      onProgress(.14 + (++loadedTex / totalTex) * .28, 'Loading materials…');
      return [name, null];
    }
  }));
  const materials = Object.fromEntries(assets);
  try {
    const skyTex = await loader.loadAsync(new URL('../street/materials/observatory-sky.jpg', import.meta.url).href);
    skyTex.colorSpace = T.SRGBColorSpace;
    skyTex.wrapS = T.RepeatWrapping;
    skyTex.wrapT = T.ClampToEdgeWrapping;
    skyTex.minFilter = T.LinearMipmapLinearFilter;
    skyTex.magFilter = T.LinearFilter;
    skyTex.anisotropy = 4;
    materials['observatory-sky'] = skyTex;
  } catch {}
  await report(.44, 'Building Metro Centre…');
  if (materials['night-sky']) {
    const sky = new T.Mesh(new T.SphereGeometry(77, 32, 18), new T.ShaderMaterial({
      uniforms: { skyMap: { value: materials['night-sky'] } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 direction;
        void main() {
          direction = position;
          // Centre the sky on each observer, even at the tunnel portals.
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
          gl_Position.z = gl_Position.w;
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
          // Fade the vanishing point into the same haze as the road.
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.007, .036, .091), smoothstep(.973, .996, abs(dir.x)));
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

  const kit = {box,wall,face,sign,sprite,solid,lit,bulb,glow,obstacles,materials};
  const city = buildCity(T,scene,kit);
  // The entry is a real opening in the facade, not a teleport.
  const pink = lit('#ff3183');
  const mint = lit('#3bebfa');
  const frame = '#2c2945';
  const frosting = '#22192f';
  const plaster = solid('#253449');
  plaster.bumpMap = materials.brick;
  if (materials.brick) materials.brick.repeat.set(4,2);
  plaster.bumpScale = .012;
  wall(-5.13, 2.02, -3.6, .25, 4.0, 11.1, plaster);
  wall(5.13, 2.02, -3.6, .25, 4.0, 11.1, plaster);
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

  // Relax has its own shell, always visible from the street even with its doors shut.
  const front = threshold.z, left = shopCenterX-6.1, right = shopCenterX+6.1;
  wall(right,2.23,front-7.4,.18,4.48,14.8,'#243640');
  for(const [a,b] of [[front-14.8,entrance.z-entrance.half],[entrance.z+entrance.half,front]])
    wall(left,2.23,(a+b)/2,.18,4.48,b-a,'#243640');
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

  const passage = makePassage(T,scene,kit,horizonMural(sprite));
  const arcadeCabinet = makeCabinetBuilder(T, { scene, sprite, box, materials });
  let loadedArt = 0;
  const artwork = await Promise.all(lineup.map(game => {
    const url = new URL('../art/' + game.asset + '.webp', import.meta.url);
    return new T.ImageLoader().loadAsync(url.href).catch(() => null).then(img => {
      onProgress(.48 + (++loadedArt / lineup.length) * .18, 'Loading arcade cabinets…');
      return img;
    });
  }));
  const prints = new Map();
  lineup.forEach((game,index) => {
    prints.set(game.asset, cabinetPrints(sprite, game, artwork[index]));
    // The centre island has no wall behind it for another poster.
    if (Math.abs(game.x) < 1) return;
    const side = Math.sign(game.x), pz = game.z - rowSpacing / 2;
    box(side*4.93,1.81,pz,.055,1.02,.72,'#211c30');
    // Advertise a different game on the opposite wall.
    const poster = (index + 3) % lineup.length;
    const ad=face(side*4.89,1.81,pz,.67,.94,gamePoster(sprite,lineup[poster],artwork[poster]));
    ad.rotation.y=-side*Math.PI/2;ad.material.toneMapped=false;
  });
  for (const {side, asset} of windowPromos) {
    const promoIndex = lineup.findIndex(game => game.asset === asset);
    if (promoIndex < 0) continue;
    const promo = lineup[promoIndex], promoImage = artwork[promoIndex];
    const illustrated = asset === 'shepherds-whistle'
      ? await new T.ImageLoader().loadAsync(new URL('../art/shepherds-whistle-poster.webp', import.meta.url).href).catch(() => null)
      : null;
    const windowPoster = sprite(960, 600, ctx => {
      if (illustrated) {
        ctx.drawImage(illustrated, 0, 0, 960, 600);
        return;
      }
      ctx.fillStyle = '#e7f1fb';
      ctx.fillRect(0, 0, 960, 600);
      ctx.save();
      ctx.beginPath();
      ctx.rect(14, 14, 932, 572);
      ctx.clip();
      ctx.fillStyle = '#0c1528';
      ctx.fillRect(14, 14, 932, 572);
      ctx.save();
      ctx.translate(14, 14);
      cover(ctx, promoImage, 932, 572, asset === 'shepherds-whistle' ? promo.focusX : .56);
      ctx.restore();
      const scrim = ctx.createLinearGradient(0, 320, 0, 586);
      scrim.addColorStop(0, '#070d1e00');
      scrim.addColorStop(.45, '#070d1e98');
      scrim.addColorStop(.82, '#070d1ee6');
      scrim.addColorStop(1, '#070d1ef5');
      ctx.fillStyle = scrim;
      ctx.fillRect(14, 320, 932, 266);
      const sheen = ctx.createLinearGradient(0, 0, 460, 340);
      sheen.addColorStop(0, '#ffffff14');
      sheen.addColorStop(.45, '#ffffff06');
      sheen.addColorStop(.55, '#ffffff00');
      ctx.fillStyle = sheen;
      ctx.fillRect(14, 14, 932, 572);
      ctx.strokeStyle = promo.color;
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, 920, 560);
      // Top-left promo ribbon.
      ctx.fillStyle = '#09132ae6';
      ctx.fillRect(36, 36, 268, 48);
      ctx.fillStyle = promo.color;
      ctx.fillRect(36, 36, 8, 48);
      ctx.strokeStyle = promo.color;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(36, 36, 268, 48);
      ctx.font = 'bold 23px monospace';
      ctx.fillStyle = '#e0f2fe';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEW CABINET', 60, 61);
      // Hero title and tagline along the lower left.
      ctx.textBaseline = 'alphabetic';
      ctx.font = 'italic 900 ' + (promo.title.length > 14 ? 72 : 104) + 'px "Arial Black", Arial, sans-serif';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#071126';
      ctx.strokeText(promo.title.toUpperCase(), 38, 496, 610);
      ctx.lineWidth = 4;
      ctx.strokeStyle = promo.color;
      ctx.strokeText(promo.title.toUpperCase(), 38, 496, 610);
      const titleFill = ctx.createLinearGradient(0, 412, 0, 502);
      titleFill.addColorStop(0, '#ffffff');
      titleFill.addColorStop(.55, '#eaf7ff');
      titleFill.addColorStop(1, '#bae6fd');
      ctx.fillStyle = titleFill;
      ctx.fillText(promo.title.toUpperCase(), 38, 496, 610);
      ctx.fillStyle = promo.color;
      ctx.fillRect(42, 511, 148, 6);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(198, 511, 56, 6);
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(promo.tagline.toUpperCase(), 42, 554, 608);
      // Bottom-right play callout.
      ctx.fillStyle = '#09132aeb';
      ctx.fillRect(692, 488, 228, 72);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      ctx.strokeRect(692, 488, 228, 72);
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px monospace';
      ctx.fillStyle = promo.color;
      ctx.fillText('PLAY INSIDE', 806, 515);
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillStyle = '#fff9df';
      ctx.fillText('1 COIN / PLAY', 806, 547);
      ctx.restore();
    });
    windowPoster.magFilter = T.LinearFilter;
    windowPoster.anisotropy = 4;
    const posterFrontMaterial = new T.MeshStandardMaterial({
      map: windowPoster, emissiveMap: windowPoster, emissive: 0xffffff, emissiveIntensity: .52, roughness: .42,
    });
    const posterBackMaterial = solid('#cad3df');
    const py = 1.28, pz = 1.802, pw = 1.18, ph = .74;
    {
      const px = side * 4.00;
      const posterFront = new T.Mesh(plane, posterFrontMaterial);
      posterFront.position.set(px, py, pz);
      posterFront.scale.set(pw, ph, 1);
      scene.add(posterFront);
      const posterBack = new T.Mesh(plane, posterBackMaterial);
      posterBack.position.set(px, py, pz - .005);
      posterBack.scale.set(pw, ph, 1);
      posterBack.rotation.y = Math.PI;
      scene.add(posterBack);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const tape = box(px + sx * (pw / 2 - .015), py + sy * (ph / 2 - .015), pz - .007, .09, .026, .003, '#dce5ef');
          tape.rotation.z = -sx * sy * Math.PI / 4;
        }
      }
    }
  }
  const cabinets = machines.map(game => {
    const { screen, slot } = arcadeCabinet(game, prints.get(game.asset));
    const { x, z, rot, color } = game;
    // The control shelf projects further into the aisle than the back panel.
    const center = x + .14 * Math.sin(rot);
    obstacles.push([center - .65, center + .65, z - .79, z + .79]);
    glow(x + Math.sin(rot) * .56, .069, z + Math.cos(rot) * .56, 2.65, 2.18, color, .25, true);
    return { game, screen, slot };
  });
  // Inset track lights along the two playable lanes, and raised ribbed metal fascia.
  for (const side of [-1,1]) {
    for (const lane of [1.40, 3.60]) {
      box(side*lane,.068,-3.91,.072,.017,7.94,'#100f22');
      for(let k=0;k<17;k++)box(side*lane,.08,-.2-k*.46,.026,.009,.308,side>0?pink:mint);
    }
    for(let j=0;j<12;j++)box(side*(1.79+j*.258),2.52,2.04,.125,.127,.11,'#3d465f').rotation.z=-.35;
    for(const z of [-.1,-2.45,-4.8,-7.15]){
      box(side*2.37,3.871,z,1.05,.09,1.82,'#12101a');
      for(let n=0;n<6;n++)box(side*2.37,3.813,z+n*.27-.68,.92,.035,.063,'#343446');
    }
  }
  if (materials.carpet) {
    materials.carpet.repeat.set(6,7);
    const fabric=new T.MeshBasicMaterial({map:materials.carpet,opacity:.16,transparent:true,depthWrite:false});
    ground(0,.062,-3.59,10.1,11,fabric);
  }
  batchStaticScenery(T, scene);
  await report(.70, 'Furnishing venues…');
  const arcade=arcadeView(T,scene);
  let first=scene.children.length;
  const saloon=buildSaloon(T,scene,kit);
  arcade.register(first,arcade.box(9,-5,12,29,6,45));
  first=scene.children.length;
  const casino=buildCasino(T,scene,kit);
  arcade.register(first,arcade.box(-15,-1,10,15,7,33));
  scene.add(passage.panel,passage.can,passage.tracks);
  first=scene.children.length;
  const pigeons = buildPigeons(T,scene,kit);
  arcade.register(first,arcade.box(-38,-1,1.1,38,8,18));
  const theatre = buildTheatre(T,scene,kit);
  const crowd = populate(T,scene,cabinets,kit,mobile);
  const rainway = buildRainway(T,scene,materials,mobile);
  const rain = weather(T,scene,sprite,mobile);
  const security = buildSecurity(T,scene,kit,passage,mobile,rainway);
  const atm = buildCashMachine(T, scene, {box, face, sign, sprite, lit, glow, obstacles});
  await report(.82, 'Opening hidden rooms…');
  const secret=buildEntrance(T,scene,kit);
  const quietRoom = await buildQuietRoom(T,scene,{box,face,sprite,solid,lit,westWall:secret.westWall});
  const club=buildClub(T,scene,kit,artwork,secret);
  const deep=buildDeep(T,scene,kit);
  // The lounge normally culls itself and its candles behind closed doors.
  // When viewed remotely the camera is the observer, not the visitor at the console.
  const observer = {x:shopCenterX, z:-5};
  const updateLounge = quietRoom.update;
  quietRoom.update = (dt,player,reduced) => {
    const below=underground(player.x,player.z);
    updateLounge(dt,security.live || below ? observer : player,reduced);
    const visible=security.live || below || insideRetreat(player.x,player.z) ||
      Math.hypot(player.x-threshold.x,player.z-threshold.z)<3.55;
    secret.update(dt,player,reduced,visible);
  };
  const changeScene = makeChangeScene(T, scene, sprite, cashier, coinsPerNote);
  scene.updateMatrixWorld(true);
  return { scene, obstacles, cabinets, changeScene, quietRoom, atm, city, crowd, theatre, casino, rain, rainway, passage, security, pigeons, club, saloon, deep, arcade };
}
