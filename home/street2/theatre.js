import { buildCinema, cinemaDoor } from '../street/cinema-building.js';
import { batchStaticScenery } from '../street/scenery-batching.js';

const { x: cx, z: doorZ } = cinemaDoor;
const sides = [-1, 1];
const rows = [-1.63, -3.4, -5.17];
const inside = (x, z) => Math.abs(x - cx) < 5.56 && z < 1.84 && z > -9;
const smooth = t => t * t * (3 - 2 * t);
const clamp = t => Math.max(0, Math.min(1, t));

// The original marquee, artwork and lamps stay put. Split the plinth around
// the opening and keep each glass panel, pull and trim on one moving leaf.
function entrance(T, scene, kit) {
  const { box, face, obstacles, lit } = kit;
  const shell = new T.Group();
  const doors = sides.map(() => new T.Group());
  scene.add(shell, ...doors);
  const fixed = (x, ...args) => box(cx + x, ...args, shell);
  const jamb = 1.22, edge = 5.56;
  const panel = x => doors[x < cx ? 0 : 1];
  const doorPart = (x, y, z) => Math.abs(x - cx) < 1.25 && y < 2.7 && z > 1.76 && z < 2.25;
  function split(w, y, z, h, d, color) {
    const length = w / 2 - jamb;
    for (const s of sides) fixed(s * (jamb + length / 2), y, z, length, h, d, color);
  }
  buildCinema(T, shell, {
    ...kit,
    // Replace the solid shop and single threshold collider with a hollow shell.
    obstacles: [],
    wall(x, y, z, w, h, d, navy) {
      split(w, y, 1.73, h, .22, navy);
      fixed(0, 3.74, 1.73, 2.46, 2.28, .22, navy);
      for (const s of sides) {
        fixed(s * 1.925, 1.36, 1.90, 1.15, 2.72, .2, navy);
        const sx = cx + s * (edge - .09);
        fixed(sx - cx, y, -3.58, .18, h, 10.84, navy);
        obstacles.push([sx - .09, sx + .09, -9, 1.84]);
        const ends = [cx + s * jamb, cx + s * edge];
        obstacles.push([Math.min(...ends), Math.max(...ends), 1.60, 2.19]);
      }
      fixed(0, y, -8.91, w, h, .18, navy);
      fixed(0, 4.82, -3.58, w, .12, 10.84, navy).castShadow = true;
      obstacles.push([cx - edge, cx + edge, -9, -7.83]);
    },
    box(x, y, z, w, h, d, color) {
      if (!doorPart(x, y, z)) return box(x, y, z, w, h, d, color, shell);
      if (w > 2 * jamb) {
        split(w, y, z, h, d, color);
        if (h > 2.6) fixed(0, 2.67, z, 2.46, .12, d, color);
        return;
      }
      return box(x, y, z, w, h, d, color, panel(x));
    },
    face(x, y, z, w, h, map) {
      const moving = doorPart(x, y, z);
      if (moving) {
        // The same etched glass, brass pulls and kick plates face the lobby.
        face(x, y, 1.926, w, h, map, panel(x)).rotation.y = Math.PI;
        const pull = cx + Math.sign(x - cx) * .192;
        box(pull, 1.2, 1.897, .055, .56, .06, lit('#e0ac78'), panel(x));
        box(x, .22, 1.932, 1.11, .21, .023, '#a47757', panel(x));
      }
      return face(x, y, z, w, h, map, moving ? panel(x) : shell);
    },
  });
  fixed(0, .032, 1.87, 2.45, .06, .65, '#ad7849');
  // Close the 16 mm seam left between the original leaves.
  box(cx, 1.34, 1.98, .022, 2.55, .06, '#211d39', doors[0]);
  batchStaticScenery(T, shell);
  doors.forEach(leaf => batchStaticScenery(T, leaf));
  return doors;
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 4 * i, length = i % 2 ? r * .26 : r;
    ctx.lineTo(x + .74 * length * Math.cos(a), y + length * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
}

// Two planes share a handful of local film stills. Cross-fades and the slow
// camera drift only change opacity and UVs, never upload a canvas per frame.
function projection(T, sprite, print) {
  const curtain = sprite(1024, 576, ctx => {
    const night = ctx.createRadialGradient(512, 410, 20, 512, 340, 640);
    night.addColorStop(0, '#285677');
    night.addColorStop(.7, '#211739');
    night.addColorStop(1, '#0c101c');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, 1024, 576);
    ctx.fillStyle = '#fff4cf';
    for (let i = 0; i < 75; i++) star(ctx, i * 389 % 1024, i * i * 19 % 570, i % 5 + 2);
    ctx.textAlign = 'center';
    ctx.font = 'italic 96px Georgia, serif';
    ctx.fillText('Sleepy Cinema', 512, 310);
    star(ctx, 512, 185, 36);
  });
  const base = print(0, 2.48, -8.38, 7.36, 4.14, curtain);
  const next = print(0, 2.48, -8.374, 7.36, 4.14, curtain);
  next.material = base.material.clone();
  Object.assign(next.material, { transparent: true, depthWrite: false });
  next.visible = false;
  base.name = 'Sleepy Cinema projection';
  const stills = [];
  const loader = new T.TextureLoader();
  const features = ['F7rAMg7YG5U-hero', 'eaOlt_ugV3g', 'vnQxfkWIhfM', '7ETCIUTX6k4', '5hOQQKkCB3I'];
  function loadStill(i) {
    if (i === features.length) return;
    const url = new URL('../street/cinema-posters/' + features[i] + '.webp', import.meta.url);
    loader.load(url.href, texture => {
      texture.colorSpace = T.SRGBColorSpace;
      stills.push(texture);
      loadStill(i + 1);
    }, undefined, () => loadStill(i + 1));
  }
  let elapsed = 0, started = false, index = 0;
  const pan = (texture, progress) => {
    const zoom = .985 - .053 * progress;
    texture.repeat.set(zoom, zoom);
    texture.offset.set((1 - zoom) * .55, (1 - zoom) * .44);
  };
  return (dt, reduced) => {
    if (!started) { started = true; loadStill(0); }
    if (!stills.length) return;
    if (!reduced) elapsed += dt;
    if (elapsed >= 13) { elapsed %= 13; index = (index + 1) % stills.length; }
    base.material.map = stills[index];
    pan(base.material.map, (elapsed + 2) / 15);
    next.visible = elapsed > 11 && stills.length > 1;
    if (next.visible) {
      next.material.map = stills[(index + 1) % stills.length];
      pan(next.material.map, (elapsed - 11) / 15);
      next.material.opacity = smooth((elapsed - 11) / 2);
    }
  };
}

// Two shallow steps up from the foyer, then a terrace for each pair of banks.
const steps = [[-.36, .18], [-.83, .18], [-2.52, -.18], [-4.29, -.18]];
function floor(x, z) {
  if (!inside(x, z)) return 0;
  let height = 0;
  for (const [edge, rise] of steps) height += rise * smooth(clamp((edge + .16 - z) / .32));
  return height;
}

export function buildTheatre(T, scene, kit) {
  const { box, sprite, solid, lit, glow, obstacles } = kit;
  const doors = entrance(T, scene, kit);
  const room = new T.Group();
  room.name = 'Sleepy Cinema auditorium';
  room.visible = false;
  scene.add(room);
  const gold = lit('#edb576'), pearl = lit('#ffe7ac'), pink = lit('#ff458a');
  const aqua = lit('#69e3e7'), dimGold = lit('#a66b49'), ink = '#131629', petrol = '#164058';
  const part = (x, y, z, w, h, d, mat) => box(cx + x, y, z, w, h, d, mat, room);
  function prop(mold, mat, x, y, z, w, h, d) {
    const m = new T.Mesh(mold, typeof mat === 'string' ? solid(mat) : mat);
    m.position.set(cx + x, y, z);
    m.scale.set(w, h, d);
    room.add(m);
    return m;
  }
  // Repeated wall panels and carpet strips share one draw per design.
  const plane = new T.PlaneGeometry(), prints = new Map();
  function print(x, y, z, w, h, map, angle = 0) {
    if (!prints.has(map)) {
      map.magFilter = T.LinearFilter;
      map.anisotropy = 4;
      prints.set(map, new T.MeshBasicMaterial({ map, toneMapped: false }));
    }
    const mesh = prop(plane, prints.get(map), x, y, z, w, h, 1);
    mesh.rotation.y = angle;
    return mesh;
  }
  function haze(x, y, z, w, h, color, opacity, ground = false) {
    const mesh = glow(cx + x, y, z, w, h, color, opacity, ground);
    room.add(mesh);
    return mesh;
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 16);
  const ball = new T.SphereGeometry(1, 8, 6);

  // A woven star runner with paired selvage lines down the centre aisle.
  const rug = sprite(1024, 192, ctx => {
    const stripe = ctx.createLinearGradient(0, 0, 1024, 0);
    for (const [i, c] of [[0, '#26334b'], [.2, '#121729'], [.41, '#201534'], [.42, '#571734'],
      [.50, '#45142e'], [.58, '#571734'], [.59, '#201534'], [.80, '#121729'], [1, '#26334b']]) stripe.addColorStop(i, c);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, 1024, 192);
    for (let n = 0; n < 12; n++) {
      for (let i = 0; i < 32; i++) {
        const x = 8 + i * 32 + 16 * (n % 2);
        ctx.fillStyle = Math.abs(x - 512) < 86 ? '#f4819a50' : '#9cdedd30';
        star(ctx, x, 8 + n * 16, (i + n) % 3 ? 2 : 4);
      }
    }
    for (const s of sides) {
      ctx.fillStyle = '#d08c62';
      for (const shift of [79, 84, 466, 472]) ctx.fillRect(511 + s * shift, 0, 2, 192);
    }
  });
  const terraces = [1.72, ...steps.map(([z]) => z), -8.55];
  let height = .06;
  for (let i = 0; i < terraces.length - 1; i++) {
    const a = terraces[i], b = terraces[i + 1], z = (a + b) / 2;
    part(0, height / 2 - .04, z, 10.82, height + .08, a - b, ink);
    const carpet = print(0, height + .004, z, 10.82, a - b, rug);
    carpet.rotation.x = -Math.PI / 2;
    if (i < steps.length) {
      const lip = Math.max(height, height + steps[i][1]);
      for (const s of sides) {
        for (const [x, length] of [[.65, .46], [4.56, 1.09]]) {
          part(s * x, lip - .035, b, length, .024, .032, i < 2 ? gold : aqua);
        }
      }
      height += steps[i][1];
    }
  }

  // Gilt picture surround, a teal stage apron and gathered velvet drapes.
  part(0, 2.43, -8.69, 10.78, 4.77, .21, '#241324');
  part(0, 2.48, -8.54, 7.76, 4.42, .19, dimGold);
  part(0, 2.48, -8.43, 7.67, 4.34, .048, ink);
  part(0, 2.48, -8.41, 7.43, 4.21, .035, pearl);
  const project = projection(T, sprite, print);
  part(0, .16, -8.29, 10.73, .32, .86, petrol);
  part(0, .32, -8.28, 10.7, .038, .91, gold);
  part(0, .185, -7.85, 9.37, .039, .025, aqua);
  haze(0, .073, -7.58, 10.2, 3.4, '#3b9ddc', .35, true);
  for (const s of sides) {
    for (let i = 0; i < 9; i++) {
      const x = s * (3.92 + i * .172);
      prop(cylinder, i % 2 ? '#842147' : '#b03359', x, 2.54, -8.29, .148, 4.35, .187);
      prop(cylinder, i % 2 ? lit('#651936') : lit('#922049'), x, 2.54, -8.387, .14, 4.32, .3);
      for (const y of [1.17, 1.238]) part(x, y, -8.072, .175, .032, .05, gold);
    }
    for (const [i, h] of [4.35, 4.05, 3.74].entries()) {
      const x = s * (3.82 + i * .10);
      part(x, 2.47, -8.03, .061, h, .075, i === 0 ? pink : dimGold);
    }
    haze(s * 4.09, 2.5, -7.99, 2.7, 5.7, '#f5277d', .24);
  }

  // Star chart ceiling with fine orbital arcs, echoed by the sconce fans.
  const sky = sprite(1024, 1024, ctx => {
    const sky = ctx.createRadialGradient(512, 512, 30, 512, 512, 620);
    sky.addColorStop(0, '#233556');
    sky.addColorStop(.7, '#0b1022');
    sky.addColorStop(1, '#381231');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = '#e4a46670';
    ctx.lineWidth = 1.4;
    for (const r of [175, 183, 292, 392, 404, 515]) {
      ctx.beginPath();
      ctx.arc(512, 512, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = i % 3 ? '#bde5ff' : '#ffe0a6';
      star(ctx, (i * 251 + i * i * 83) % 1024, i * 197 % 1024, i % 29 ? i % 3 + 1 : 7);
    }
    ctx.fillStyle = '#f6c688';
    star(ctx, 512, 512, 85);
  });
  print(0, 4.745, -3.54, 10.77, 10.29, sky).rotation.x = Math.PI / 2;
  const panel = sprite(384, 704, ctx => {
    const light = ctx.createRadialGradient(192, 329, 18, 192, 329, 360);
    light.addColorStop(0, '#854264');
    light.addColorStop(.25, '#2b3552');
    light.addColorStop(.62, '#12354a');
    light.addColorStop(1, '#0a192d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 384, 704);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i === 0 ? '#b57f62' : '#387a90';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(16 + 13 * i, 22 + 13 * i, 352 - 26 * i, 660 - 26 * i, [180, 180, 5, 5]);
      ctx.stroke();
    }
    ctx.strokeStyle = '#dda464';
    for (let i = -6; i <= 6; i++) {
      const a = i * .22;
      ctx.beginPath();
      ctx.moveTo(192, 326);
      ctx.lineTo(192 + Math.sin(a) * 125, 326 - Math.cos(a) * 192);
      ctx.stroke();
    }
    ctx.fillStyle = '#fbd799';
    star(ctx, 192, 197, 25);
    star(ctx, 192, 537, 34);
    for (const x of [160, 224]) star(ctx, x, 516, 11);
  });
  for (const s of sides) {
    const turn = -s * Math.PI / 2;
    part(s * 5.3, 2.4, -3.5, .16, 4.7, 10.18, petrol);
    for (const [y, color] of [[.59, dimGold], [4.24, gold], [4.41, pink], [4.61, dimGold]]) {
      part(s * 5.12, y, -3.51, .24, .038, 10.22, color);
    }
    for (let i = 0; i < 5; i++) {
      const z = .55 - i * 2.02;
      print(s * 5.2, 2.415, z, 1.9, 3.57, panel, turn);
      for (const dz of [-.96, .96]) part(s * 5.16, 2.4, z + dz, .10, 3.81, .025, dimGold);
      part(s * 5.1, 2.48, z, .19, .77, .22, ink);
      for (let j = -1; j <= 1; j++) {
        prop(cylinder, j ? gold : pearl, s * 5.0, 2.52, z + j * .097, .046, j ? .48 : .72, .046);
      }
      haze(s * 4.93, 2.54, z, 1.7, 2.28, '#ffad63', .27).rotation.y = turn;
      part(s * 4.93, 4.39, z - .95, .72, .13, .17, petrol).rotation.z = -s * .8;
      part(s * 4.86, 4.33, z - .95, .69, .02, .046, aqua).rotation.z = -s * .8;
    }
  }

  // Soft, rounded chair shells with contrasting piping. All 18 chairs use the
  // same cushion mould; the static pass instances both the fabric and trim.
  const cushion = new T.Shape();
  cushion.moveTo(-.345, -.46);
  cushion.lineTo(.345, -.46);
  cushion.quadraticCurveTo(.46, -.46, .46, -.345);
  cushion.lineTo(.46, .28);
  cushion.quadraticCurveTo(.46, .46, .265, .46);
  cushion.lineTo(-.265, .46);
  cushion.quadraticCurveTo(-.46, .46, -.46, .28);
  cushion.lineTo(-.46, -.345);
  cushion.quadraticCurveTo(-.46, -.46, -.345, -.46);
  const pad = new T.ExtrudeGeometry(cushion, {
    depth: .84, bevelThickness: .08, bevelSize: .04, bevelSegments: 2, curveSegments: 4,
  });
  pad.translate(0, 0, -.42);
  const wine = solid('#aa224d'), velvet = solid('#df335e'), trim = lit('#d54978');
  const cupRing = new T.TorusGeometry(.047, .009, 5, 12);
  for (const [row, z] of rows.entries()) {
    const y = .06 + floor(cx, z);
    for (const s of sides) {
      const edge = cx + s * .91, end = cx + s * 3.95;
      obstacles.push([Math.min(edge, end), Math.max(edge, end), z - .40, z + .41]);
      for (let i = 0; i < 3; i++) {
        const x = s * (1.43 + i);
        part(x, y + .22, z, .73, .31, .54, ink);
        prop(pad, trim, x, y + .76, z + .237, .889, 1.01, .135).rotation.x = .105;
        prop(pad, wine, x, y + .75, z + .252, .85, .976, .172).rotation.x = .105;
        prop(pad, velvet, x, y + .79, z + .143, .765, .89, .186).rotation.x = .105;
        prop(pad, wine, x, y + .437, z - .103, .83, .625, .175).rotation.x = -Math.PI / 2;
        prop(pad, velvet, x, y + .486, z - .103, .78, .611, .102).rotation.x = -Math.PI / 2;
        // Golden lozenge and ribbed seat back, visible on entering the hall.
        part(x, y + 1.05, z + .38, .079, .079, .014, gold).rotation.z = Math.PI / 4;
        for (const dx of [-.24, 0, .24]) {
          part(x + dx, y + .686, z + .335, .012, .43, .02, '#801937').rotation.x = .105;
        }
      }
      for (let i = 0; i < 4; i++) {
        const x = s * (.93 + i);
        part(x, y + .338, z, .122, .52, .62, ink);
        part(x, y + .606, z - .012, .135, .065, .735, wine);
        prop(cylinder, ink, x, y + .638, z - .269, .046, .009, .046);
        prop(cupRing, dimGold, x, y + .646, z - .269, 1, 1, 1).rotation.x = Math.PI / 2;
        if (i === 0 || i === 3) {
          part(x, y + .195, z, .138, .034, .51, pink);
          part(x, y + .286, z + .32, .062, .13, .027, pearl);
        }
      }
    }
  }

  // Ticket kiosk faces across the aisle, so it is usable on the way in or out.
  function sign(title, color, background) {
    return sprite(512, 144, ctx => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 512, 144);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(7, 7, 498, 130);
      ctx.fillStyle = color;
      for (const x of [42, 470]) star(ctx, x, 72, 21);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 82px Georgia, serif';
      ctx.shadowColor = color;
      ctx.shadowBlur = 9;
      ctx.fillText(title, 256, 76, 375);
    });
  }
  const tickets = sign('TICKETS', '#ffe0a1', '#571537');
  const kiosk = sprite(448, 480, ctx => {
    const light = ctx.createLinearGradient(0, 0, 388, 480);
    light.addColorStop(0, '#155771');
    light.addColorStop(1, '#16162d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 448, 480);
    ctx.fillStyle = '#83f5f0';
    for (const [x, y, r] of [[104, 88, 20], [290, 180, 10], [347, 95, 31]]) star(ctx, x, y, r);
    ctx.fillStyle = '#ffdf9b';
    ctx.beginPath();
    ctx.arc(224, 111, 71, .4, 4.85);
    ctx.bezierCurveTo(167, 81, 214, 167, 289.4, 138.6);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'italic 46px Georgia, serif';
    ctx.fillStyle = '#fff4d2';
    ctx.fillText('Sleepy Cinema', 224, 258);
    ctx.fillStyle = '#91e5dc';
    ctx.fillRect(33, 336, 382, 93);
    ctx.fillStyle = '#0d293b';
    ctx.font = 'bold 42px Arial, sans-serif';
    ctx.fillText('Pick a film', 224, 398);
  });
  obstacles.push([cx - 2.84, cx - 1.81, -.10, 1.14]);
  part(-2.35, .18, .52, .97, .24, 1.26, ink);
  part(-2.36, .316, .52, .92, .043, 1.19, pink);
  part(-2.37, 1.20, .52, .77, 1.76, 1.11, petrol);
  part(-2.35, 2.16, .52, .91, .34, 1.23, dimGold);
  print(-1.884, 2.16, .52, 1.177, .28, tickets, Math.PI / 2);
  print(-2.35, 2.16, -.103, .86, .27, tickets, Math.PI);
  part(-1.958, 1.42, .52, .09, 1.02, .97, ink);
  print(-1.906, 1.42, .52, .85, .918, kiosk, Math.PI / 2);
  for (const z of [.012, 1.028]) part(-1.949, 1.18, z, .104, 1.51, .023, aqua);
  part(-1.935, .803, .52, .176, .094, .56, ink);
  part(-1.824, .807, .52, .086, .017, .27, pearl);
  haze(-1.62, .072, .52, 2.01, 2.11, '#3fcde9', .23, true);

  // A striped confectionery counter with individual popcorn tubs and sodas.
  obstacles.push([cx + 1.96, cx + 4.91, -.01, 1.6]);
  part(3.44, .54, .85, 2.82, .93, 1.43, '#6d1b39');
  for (let i = 0; i < 13; i++) part(2.126 + .218 * i, .536, .126, .088, .78, .03, dimGold);
  part(3.44, 1.045, .76, 2.95, .109, 1.5, ink);
  part(3.44, .958, .76, 2.91, .032, 1.47, pink);
  part(3.44, 2.16, 1.46, 2.72, .61, .19, dimGold);
  print(3.44, 2.16, 1.353, 2.64, .555, sign('POPCORN', '#ffe3aa', '#6c1b39'), Math.PI);
  const tub = new T.CylinderGeometry(.16, .10, .32, 12);
  for (let i = 0; i < 4; i++) {
    const x = 2.53 + .434 * i;
    prop(tub, '#e74b50', x, 1.26, .48, 1, 1, 1);
    prop(cylinder, pearl, x, 1.414, .48, .162, .024, .162);
    for (let n = 0; n < 8; n++) {
      const angle = n * 2.4;
      prop(ball, n % 3 ? '#fff2bc' : gold, x + .093 * Math.sin(angle), 1.45 + n % 3 * .02,
        .48 + .09 * Math.cos(angle), .057, .055, .058);
    }
  }
  for (const x of [4.266, 4.53]) {
    prop(cylinder, petrol, x, 1.26, .44, .107, .32, .107);
    prop(cylinder, pearl, x, 1.43, .44, .117, .024, .117);
    part(x, 1.53, .44, .019, .226, .019, pink).rotation.z = .19;
  }
  part(0, 2.996, 1.545, 1.62, .491, .145, ink);
  print(0, 3, 1.463, 1.526, .42, sign('EXIT', '#bcffdf', '#12604e'), Math.PI);
  for (const s of sides) {
    part(s * 1.26, 1.36, 1.585, .088, 2.62, .112, dimGold);
    part(s * 1.27, 1.36, 1.522, .026, 2.56, .022, gold);
  }
  // A projection port and a sparse shaft of dust high above the aisle.
  part(0, 3.92, 1.535, 1.28, .56, .15, ink);
  for (const s of sides) {
    prop(cylinder, dimGold, s * .31, 3.92, 1.43, .198, .15, .198).rotation.x = Math.PI / 2;
    prop(cylinder, aqua, s * .31, 3.92, 1.34, .142, .05, .142).rotation.x = Math.PI / 2;
  }
  haze(0, 3.92, 1.27, 2.11, 1.47, '#a0dfff', .39).rotation.y = Math.PI;
  const dust = new Float32Array(3 * 119);
  for (let i = 0; i < dust.length; i += 3) {
    const t = (i * 457 % 353) / 353;
    dust[i] = cx + Math.sin(i * 1.73) * (.32 + t * 3.28);
    dust[i + 1] = 3.87 - t * (1.22 + 1.65 * Math.cos(i * .81));
    dust[i + 2] = 1.28 - 9.45 * t;
  }
  const flecks = new T.BufferGeometry();
  flecks.setAttribute('position', new T.BufferAttribute(dust, 3));
  const motes = new T.Points(flecks, new T.PointsMaterial({
    color: '#b7daff', size: .014, transparent: true, opacity: .46, depthWrite: false,
  }));
  room.add(motes);
  batchStaticScenery(T, room);

  let opening = false, slide = 0;
  const enter = 'Open Sleepy Cinema doors', exit = 'Open doors to street';
  function target(player) {
    const x = player.x - cx, z = player.z, dz = z - doorZ;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    if (!opening && Math.abs(x) < 1.84 && Math.abs(dz) < 2.64 && x * sin + dz * cos > 0) {
      return dz > 0 ? enter : exit;
    }
    if (!inside(player.x, z)) return null;
    const kioskDistance = Math.hypot(x + 1.9, z - .52);
    if (kioskDistance < 1.98 && (x + 1.9) * sin + (z - .52) * cos > .32 * kioskDistance) {
      return 'Pick a film';
    }
    if (z < -6.11 && Math.abs(x) < 4.33 && cos > .25) return 'Browse films';
    if (Math.abs(x) < 4.98 && rows.some(row => Math.abs(z - row) < 1.04)) return 'Choose a film';
    return null;
  }
  return {
    inside, floor, target,
    interact(player) {
      const action = target(player);
      if (!action) return null;
      if (action !== enter && action !== exit) return 'browse';
      opening = true;
      return 'door';
    },
    canStand(x, z, previousZ = z) {
      const dx = Math.abs(x - cx), dz = z - doorZ;
      if (dx > 1.46 || (Math.abs(dz) >= .38 && dz * (previousZ - doorZ) >= 0)) return true;
      return dx + .25 < 1.22 * smooth(slide);
    },
    update(time, dt, player, reduced) {
      if (Math.hypot(player.x - cx, player.z - doorZ) > 3.52) opening = false;
      slide = clamp(slide + (opening ? 1 : -1) * (reduced ? 1 : dt * 2.04));
      const amount = smooth(slide);
      for (const [i, leaf] of doors.entries()) {
        leaf.position.x = sides[i] * 1.245 * amount;
        leaf.position.z = -.232 * smooth(clamp(slide * 3.5));
      }
      room.visible = slide > 0 || inside(player.x, player.z);
      if (!room.visible) return;
      project(dt, reduced);
      if (!reduced) motes.position.y = Math.sin(time * .34) * .081;
    },
  };
}
