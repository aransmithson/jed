// The equipment is baked separately from the street. It can be culled as one
// unit, while the twelve video inputs remain independently addressable.
import { batchStaticScenery } from '../street/scenery-batching.js';

const halfPi = Math.PI / 2;
const sides = [-1, 1];

function deckPrint(ctx) {
  // Raised access tiles, recessed catches, and the spill from the video wall.
  ctx.fillStyle = '#0a101c';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = i * 128, y = j * 128;
    ctx.fillStyle = '#384457';
    ctx.fillRect(x + 2, y + 2, 125, 125);
    ctx.fillStyle = (i * 13 + j * 7) % 5 ? '#1c2636' : '#202b3d';
    ctx.fillRect(x + 2, y + 3, 125, 124);
    ctx.fillStyle = '#0d1321';
    for (const dx of [9, 120]) for (const dy of [9, 120]) ctx.fillRect(x + dx, y + dy, 3, 3);
    if ((i + j * 3) % 5 === 1) for (let k = 0; k < 7; k++) ctx.fillRect(x + 42 + 7 * k, y + 100, 3, 17);
  }
  for (const [x, y, rx, ry, tint] of [[510, 322, 550, 385, '#168bab69'], [89, 630, 236, 458, '#c1563c55'],
    [942, 550, 231, 460, '#225ede4a'], [503, 195, 458, 100, '#020411dd'], [295, 429, 105, 78, '#020411df']]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const light = ctx.createRadialGradient(0, 0, .06, 0, 0, 1);
    light.addColorStop(0, tint);
    light.addColorStop(1, tint.slice(0, 7) + '00');
    ctx.fillStyle = light;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.fillStyle = '#de8153';
  for (let y = 398; y < 913; y += 22) {
    ctx.beginPath();
    ctx.moveTo(146, y);
    ctx.lineTo(159, y - 10);
    ctx.lineTo(159, y);
    ctx.lineTo(146, y + 10);
    ctx.fill();
  }
  ctx.strokeStyle = '#64c3cd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(109, 389);
  ctx.lineTo(137, 361);
  ctx.lineTo(887, 361);
  ctx.lineTo(915, 389);
  ctx.stroke();
  ctx.fillStyle = '#88c1c9';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('OPS  /  01', 470, 380);
  for (const side of sides) for (let n = 0; n < 5; n++) ctx.fillRect(503 + side * (64 + n * 24), 370, 16, 3);
}

function fascia(ctx) {
  ctx.fillStyle = '#0a1320';
  ctx.fillRect(0, 0, 1024, 80);
  ctx.strokeStyle = '#61f5ea';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(21, 40);
  ctx.quadraticCurveTo(67, -8, 113, 40);
  ctx.quadraticCurveTo(67, 88, 21, 40);
  ctx.stroke();
  ctx.fillStyle = '#61f5ea';
  ctx.beginPath();
  ctx.arc(67, 40, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '900 51px Arial, sans-serif';
  ctx.fillStyle = '#daffff';
  ctx.fillText('S E C U R I T Y', 147, 58, 423);
  ctx.font = 'bold 27px monospace';
  ctx.fillStyle = '#72abb9';
  ctx.fillText('JEDIN  /  CCTV', 612, 51, 228);
  ctx.fillStyle = '#ff8459';
  ctx.fillRect(872, 13, 141, 54);
  ctx.fillStyle = '#241527';
  ctx.font = 'bold 31px monospace';
  ctx.fillText('12 CH', 897, 52);
}

function rackPrint(ctx) {
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, 256, 768);
  for (let i = 0; i < 15; i++) {
    const y = i * 51;
    ctx.fillStyle = '#344055';
    ctx.fillRect(3, y, 250, 47);
    ctx.fillStyle = '#1b2536';
    ctx.fillRect(3, y + 2, 250, 45);
    for (let j = 0; j < 22; j++) {
      ctx.fillStyle = '#080e19';
      ctx.fillRect(15 + j * 6, y + 10, 3, 26);
    }
    for (let j = 0; j < 8; j++) {
      ctx.fillStyle = (i * 5 + j * 7) % 4 ? '#355371' : i % 3 ? '#48fbc9' : '#ff9555';
      ctx.fillRect(156 + j * 11, y + 12, 7, 4);
    }
    ctx.fillStyle = '#0d1426';
    ctx.fillRect(156, y + 21, 60, 16);
    ctx.fillStyle = '#8196a9';
    ctx.fillRect(159, y + 26, 24, 5);
  }
}

// An etched routing diagram opposite the server banks, not a thirteenth feed.
function switchboard(ctx) {
  ctx.fillStyle = '#0c1b2d';
  ctx.fillRect(0, 0, 768, 384);
  ctx.fillStyle = '#173249';
  for (let x = 0; x < 768; x += 16) for (let y = 0; y < 384; y += 16) ctx.fillRect(x, y, 2, 2);
  ctx.fillStyle = '#a4faf5';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('JEDIN   /   VIDEO MATRIX', 25, 37);
  ctx.fillStyle = '#ff9367';
  ctx.fillText('SEC-01', 664, 37);
  for (let i = 0; i < 12; i++) {
    const y = 83 + (i % 6) * 48, s = i < 6 ? -1 : 1;
    const color = i % 4 ? '#4ed7db' : '#ed855d';
    const channel = String(i + 1).padStart(2, '0');
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(s < 0 ? 26 : 632, y - 16, 110, 32);
    ctx.fillStyle = color;
    ctx.font = 'bold 17px monospace';
    ctx.fillText('CAM ' + channel, s < 0 ? 48 : 654, y + 6);
    ctx.beginPath();
    ctx.moveTo(384 + s * 248, y);
    ctx.lineTo(384 + s * 190, y);
    ctx.lineTo(384 + s * 104, 203 + (y - 203) * .36);
    ctx.lineTo(384 + s * 77, 203 + (y - 203) * .36);
    ctx.stroke();
  }
  ctx.strokeStyle = '#4ed7db';
  for (const r of [74, 66, 43, 26]) {
    ctx.beginPath();
    ctx.arc(384, 203, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#bdfbf8';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('12', 370, 211);
}

export function buildSecurityRoom(T, scene, {box, face, sprite, solid, lit, glow, obstacles}) {
  const root = new T.Group();
  root.name = 'JEDIN security control room';
  scene.add(root);
  const ink = '#0c1120', steel = '#3b4f67', slate = '#23334a', black = '#060b13';
  const ice = lit('#b8ffff'), cyan = lit('#46e4df'), teal = lit('#287a90');
  const amber = lit('#ff8553'), red = lit('#ff485c'), dim = lit('#34536d');
  const part = (x, y, z, w, h, d, mat, parent = root) => box(x, y, z, w, h, d, mat, parent);
  const barrier = (x, z, w, d) => obstacles.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
  const labels = new Map();
  function print(x, y, z, w, h, map, yaw = 0) {
    const mesh = face(x, y, z, w, h, map, root);
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    mesh.material.toneMapped = false;
    if (!labels.has(map)) labels.set(map, mesh.material);
    mesh.material = labels.get(map);
    mesh.rotation.y = yaw;
    return mesh;
  }
  function spill(...args) {
    const light = glow(...args);
    root.add(light);
    return light;
  }
  const round = new T.CylinderGeometry(1, 1, 1, 12);
  function cylinder(x, y, z, r, length, mat, parent = root) {
    const m = new T.Mesh(round, typeof mat === 'string' ? solid(mat) : mat);
    m.position.set(x, y, z);
    m.scale.set(r, length, r);
    parent.add(m);
    return m;
  }
  // Short lengths of the same mould batch with the dials and chair hardware.
  const up = new T.Vector3(0, 1, 0);
  function loom(points, r, mat) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    const joints = curve.getPoints(14);
    for (let i = 1; i < joints.length; i++) {
      const a = joints[i - 1], b = joints[i], mid = a.clone().lerp(b, .5);
      const rod = cylinder(mid.x, mid.y, mid.z, r, a.distanceTo(b) + r * .4, mat);
      rod.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    }
  }

  part(1.5, -.005, -12.53, 7, .12, 6.54, ink);
  print(1.5, .058, -12.53, 7, 6.54, sprite(1024, 1024, deckPrint)).rotation.x = -halfPi;
  part(1.5, 3.71, -12.53, 7, .12, 6.54, ink);
  part(1.5, 1.84, -15.73, 7, 3.66, .14, slate);
  barrier(1.5, -15.59, 7, .42);
  for (const s of sides) {
    const x = 1.5 + s * 3.43;
    part(x, 1.84, -12.53, .14, 3.66, 6.54, ink);
    barrier(x, -12.53, .14, 6.54);
    for (let i = 0; i < 6; i++) {
      const z = -9.805 - i * 1.09;
      part(x - s * .085, 1.81, z, .05, 3.45, 1.056, i % 2 ? '#212d41' : slate);
      part(x - s * .12, .35, z, .075, .58, 1.054, ink);
      part(x - s * .17, .22, z, .04, .025, .99, teal);
      for (let j = 0; j < 5; j++) part(x - s * .125, 2.89 + j * .055, z, .04, .029, .68, ink);
    }
    for (let i = 0; i < 3; i++) {
      const pipe = cylinder(x - s * (.27 + i * .12), 3.404, -12.53, .044, 6.5, i === 1 ? '#af553d' : steel);
      pipe.rotation.x = halfPi;
    }
  }
  for (const z of [-11.34, -13.45]) {
    part(1.5, 3.56, z, 6.74, .16, .25, slate);
    part(1.5, 3.474, z, 5.72, .045, .18, black);
    for (const s of sides) {
      part(1.5 + s * 1.74, 3.442, z, 1.91, .028, .081, ice);
      part(1.5 + s * 3.02, 3.29, z, .74, .13, .26, steel).rotation.z = -s * .71;
      part(1.5 + s * 3.01, 3.19, z, .56, .03, .16, cyan).rotation.z = -s * .71;
    }
  }

  // Each monitor has a deep case, gasket, trim, and a tiny physical tally light.
  part(1.5, 2.048, -15.584, 6.12, 2.65, .14, ink);
  part(1.5, 3.461, -15.533, 6.12, .274, .214, black);
  print(1.5, 3.461, -15.414, 3.16, .247, sprite(1024, 80, fascia));
  const displayPositions = [];
  for (let row = 0; row < 3; row++) {
    const y = 2.888 - row * .84;
    for (let col = 0; col < 4; col++) {
      const x = -.66 + col * 1.44;
      displayPositions.push([x, y]);
      part(x, y, -15.479, 1.425, .824, .154, steel);
      part(x, y, -15.402, 1.398, .808, .021, black);
      part(x + .62, y - .392, -15.388, .059, .011, .01, cyan);
      part(x - .573, y - .392, -15.388, .163, .008, .01, dim);
    }
  }
  for (const s of sides) {
    const x = 1.5 + s * 3.005;
    part(x, 2.04, -15.438, .187, 2.57, .17, slate);
    for (let i = 0; i < 3; i++) part(x, 1.208 + i * .84, -15.343, .038, .734, .028, cyan);
    for (let i = 0; i < 7; i++) part(1.5 + s * (1.78 + i * .18), 3.462, -15.41, .086, .142, .035, i < 3 ? amber : teal).rotation.z = -.32;
    part(x, .43, -15.515, .17, .74, .22, steel);
    spill(x, 2.04, -15.316, .56, 3.9, '#2bdbff', .21);
  }
  part(1.5, .57, -15.506, 5.89, .29, .19, slate);
  part(1.5, .616, -15.392, 5.8, .028, .04, teal);

  // Server fronts have engraved vents, sockets and handles. The status lights
  // are separate so that traffic can ripple down the banks at very low cost.
  const rackMap = sprite(256, 768, rackPrint);
  const lamps = [];
  for (let bank = 0; bank < 3; bank++) {
    const z = -10.204 - bank * 1.039;
    part(-1.535, 1.512, z, .63, 2.9, 1.01, ink);
    part(-1.207, 1.546, z, .05, 2.663, .949, steel);
    print(-1.175, 1.545, z, .863, 2.555, rackMap, halfPi);
    part(-1.185, 2.914, z, .079, .053, .79, bank === 1 ? amber : cyan);
    for (const s of sides) part(-1.157, 1.54, z + s * .456, .058, 2.53, .037, ink);
    for (let i = 0; i < 15; i++) lamps.push([-1.165, 2.725 - i * .17, z - .34]);
    for (let j = 0; j < 3; j++) {
      const pz = z + .24 - j * .119;
      loom([[-1.74, 3.37, pz], [-1.4, 3.236, pz + .16], [-1.284, 3.038, pz], [-1.31, 2.93, pz - .15]], .022, j === 1 ? '#b65842' : steel);
    }
  }
  barrier(-1.495, -11.243, .75, 3.12);
  part(4.765, 1.907, -12.62, .145, 1.635, 3.073, ink);
  part(4.691, 1.907, -12.62, .036, 1.522, 2.964, steel);
  print(4.664, 1.907, -12.62, 2.874, 1.437, sprite(768, 384, switchboard), -halfPi);
  part(4.674, 1.044, -12.62, .065, .024, 2.74, teal);
  barrier(4.806, -12.62, .31, 3.073);

  // Low mixer desk: even its rear edge clears the sightline to the bottom row.
  barrier(1.5, -14.093, 5.12, .956);
  for (const s of sides) {
    const x = 1.5 + s * 2.09;
    part(x, .387, -14.095, .626, .651, .786, ink);
    part(x, .409, -13.696, .557, .47, .04, slate);
    for (let j = 0; j < 5; j++) part(x, .293 + j * .057, -13.67, .393, .021, .02, black);
    part(x, .168, -13.683, .51, .027, .03, amber);
    for (let j = 0; j < 3; j++) {
      const offset = j * .081;
      loom([[x, .63, -14.29], [x - s * (.48 + offset), .174, -14.16],
        [x - s * (.99 + offset), .202 + offset, -14.94], [x - s * 1.2, .49, -15.48]], .019, j === 1 ? '#b15139' : black);
    }
  }
  part(1.5, .729, -14.093, 5.12, .133, .956, slate);
  part(1.5, .801, -14.093, 5.037, .032, .91, ink);
  part(1.5, .731, -13.602, 4.97, .034, .031, cyan);
  spill(1.5, .062, -13.65, 6.45, 2.095, '#26edf6', .194, true);
  // Illuminated channel selectors, jog wheels and gain sliders.
  for (const s of sides) {
    const x = 1.5 + s * 1.48;
    part(x, .825, -14.087, 1.705, .033, .763, steel);
    part(x, .844, -14.087, 1.654, .012, .716, black);
    for (let j = 0; j < 6; j++) {
      const px = x + s * (j * .122 - .691);
      part(px, .856, -14.17, .022, .012, .348, dim);
      part(px, .874, -14.246 + (j * 37 % 9) * .029, .091, .037, .057, '#c1ced3');
      part(px, .863, -13.868, .087, .024, .088, [cyan, amber, cyan, teal, ice, red][j]);
    }
    const dial = x + s * .505;
    for (const [r, y, mat] of [[.237, .855, steel], [.203, .864, teal], [.19, .878, slate], [.123, .891, ink]]) {
      cylinder(dial, y, -14.112, r, .022, mat);
    }
    part(dial, .904, -14.266, .018, .008, .047, amber);
    for (let i = 0; i < 4; i++) cylinder(x + s * .131, .873, -14.332 + .155 * i, .049, .064, i === 3 ? amber : steel);
  }
  part(1.5, .831, -13.985, 1.086, .053, .421, steel);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 15; i++) {
    if (row === 4 && i >= 4 && i <= 9) continue;
    part(1.029 + i * .067, .865, -14.133 + row * .074, .057, .024, .058, i === 14 ? amber : row ? '#7e90a6' : dim);
  }
  part(1.465, .865, -13.837, .387, .024, .058, '#8597ae');
  for (let j = 0; j < 12; j++) part(1.017 + j * .088, .839, -14.348, .064, .039, .085, j % 4 === 0 ? amber : teal);

  // A swivel stool tucked to one side keeps the centre position open.
  const chair = new T.Group();
  chair.position.set(.024, 0, -13.028);
  chair.rotation.y = -.41;
  root.add(chair);
  barrier(.024, -13.028, .79, .756);
  cylinder(0, .32, 0, .069, .43, steel, chair);
  cylinder(0, .207, 0, .097, .18, ink, chair);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * .4 * i;
    part(.17 * Math.sin(a), .161, .17 * Math.cos(a), .055, .057, .348, slate, chair).rotation.y = a;
    cylinder(.314 * Math.sin(a), .111, .314 * Math.cos(a), .05, .094, black, chair);
  }
  part(0, .503, 0, .66, .1, .611, ink, chair);
  part(0, .572, 0, .642, .084, .593, '#39445a', chair);
  part(0, .779, .268, .551, .46, .113, ink, chair).rotation.x = .155;
  part(0, .845, .332, .472, .209, .042, slate, chair).rotation.x = .155;
  part(0, .896, .363, .269, .028, .018, amber, chair);

  batchStaticScenery(T, root);
  const display = sprite(16, 9, ctx => {
    ctx.fillStyle = '#0d2431';
    ctx.fillRect(0, 0, 16, 9);
  });
  const screens = displayPositions.map(([x, y], i) => {
    const panel = face(x, y, -15.388, 1.344, .756, display, root);
    panel.name = 'Security feed ' + String(i + 1).padStart(2, '0');
    Object.assign(panel.material, {toneMapped: false, fog: false});
    return panel;
  });
  const traffic = new T.InstancedMesh(new T.BoxGeometry(.012, .015, .051), new T.MeshBasicMaterial({toneMapped: false}), lamps.length);
  const transform = new T.Matrix4();
  lamps.forEach((position, index) => traffic.setMatrixAt(index, transform.makeTranslation(...position)));
  root.add(traffic);
  let lastTick = -1;
  function update(time, dt, reduced) {
    if (!root.visible) return;
    const tick = reduced ? 0 : Math.floor(time * 5);
    if (tick === lastTick) return;
    lastTick = tick;
    for (let i = 0; i < lamps.length; i++) {
      const on = (i * 17 + (tick + 3) * (i % 5 + 1)) % 13 < 5;
      traffic.setColorAt(i, (on ? i % 3 ? cyan : amber : dim).color);
    }
    traffic.instanceColor.needsUpdate = true;
  }
  update(0, 0, true);
  return {root, screens, update};
}
