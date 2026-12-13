import { shopMarquee, games } from './parlor-art.js';

const cream = '#fff0cb';
const rose = '#db708d';
const ink = '#573849';
const mint = '#94cbb7';
const berry = '#a95070';

export function dressParlor(T, { scene, sprite, face, box, sign, solid, lit, obstacles }) {
  const ball = new T.SphereGeometry(1, 16, 12);
  const disc = new T.CylinderGeometry(1, 1, 1, 28);
  const wire = new T.CylinderGeometry(1, 1, 1, 8);
  const cone = new T.CylinderGeometry(.43, 1, 1, 28, 1, true);
  const arch = new T.TorusGeometry(1, .079, 10, 48, Math.PI);
  const flat = new T.PlaneGeometry();
  const bulb = lit('#ffedba');
  const milk = solid(cream);
  function part(parent, geometry, material, x, y, z, w, h, d) {
    const mesh = new T.Mesh(geometry, typeof material === 'string' ? solid(material) : material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.receiveShadow = mesh.material.isMeshStandardMaterial;
    parent.add(mesh);
    return mesh;
  }
  function group(x, y, z, angle = 0) {
    const g = new T.Group();
    g.position.set(x, y, z); g.rotation.y = angle;
    scene.add(g);
    return g;
  }
  function roundedBlock(w, h, d, r) {
    const shape = new T.Shape(), x = -w / 2, y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(-x - r, y); shape.quadraticCurveTo(-x, y, -x, y + r);
    shape.lineTo(-x, -y - r); shape.quadraticCurveTo(-x, -y, -x - r, -y);
    shape.lineTo(x + r, -y); shape.quadraticCurveTo(x, -y, x, -y - r);
    shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
    return new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSegments: 2, bevelSize: .035, bevelThickness: .035, curveSegments: 6 });
  }

  // The marquee face is printed enamel, inset in a thick double-lipped housing.
  const header = group(0, 3.56, 2.31);
  part(header, roundedBlock(6.74, 1.48, .13, .34), berry, 0, 0, -.16, 1, 1, 1);
  part(header, roundedBlock(6.64, 1.40, .10, .32), '#f6ac99', 0, 0, -.03, 1, 1, 1);
  part(header, roundedBlock(6.46, 1.24, .10, .25), milk, 0, 0, .07, 1, 1, 1);
  const lettering = face(0, 0, .212, 5.98, 1.20, shopMarquee(sprite), header);
  lettering.material.toneMapped = false;

  function lantern(parent, x, y, z, scale) {
    const ribs = sprite(128, 112, ctx => {
      ctx.fillStyle = '#ffb49f'; ctx.fillRect(0, 0, 128, 112);
      for (let i = 0; i < 11; i++) { ctx.fillStyle = '#cf7a75'; ctx.fillRect(0, 3 + i * 10, 128, 1.6); }
      for (const x of [32, 96]) { ctx.fillStyle = '#fff1ce'; ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('★', x, 69); }
    });
    const paper = new T.MeshStandardMaterial({ map: ribs, emissiveMap: ribs, emissive: '#fff1d2', emissiveIntensity: .65, roughness: .9 });
    part(parent, wire, ink, x, y + .52 * scale, z, .012, .38 * scale, .012);
    part(parent, ball, paper, x, y, z, .255 * scale, .34 * scale, .255 * scale);
    for (const s of [-1, 1]) part(parent, disc, ink, x, y + s * .305 * scale, z, .155 * scale, .045 * scale, .155 * scale);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) lantern(scene, side * (3.82 + i * .68), 2.13, 2.36, .83);
  }
  // A perpendicular ticket-shaped sign makes the storefront read from down the street.
  const blade = group(-5.10, 3.74, 2.48, -.62);
  box(0, .36, -.22, .12, .09, .67, ink, blade);
  box(0, -.47, -.22, .12, .09, .67, ink, blade);
  part(blade, roundedBlock(.86, 2.16, .17, .28), '#bc647b', 0, 0, 0, 1, 1, 1);
  const bladePrint = sprite(128, 326, ctx => {
    ctx.fillStyle = '#fae8be'; ctx.fillRect(0, 0, 128, 326);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 44px sans-serif';
    for (const [i, letter] of [...'PLAY'].entries()) ctx.fillText(letter, 64, 58 + i * 57);
    ctx.fillStyle = '#b34d70'; ctx.fillText('★', 64, 280);
  });
  face(0, 0, .21, .66, 1.89, bladePrint, blade);

  // Rear proscenium: a solid alcove behind the hero machine, not an image of one.
  const stage = group(0, .06, -8.55);
  part(stage, roundedBlock(3.30, 3.37, .15, .84), '#9b5275', 0, 1.69, 0, 1, 1, 1);
  part(stage, roundedBlock(2.99, 3.15, .12, .81), '#5d496d', 0, 1.64, .15, 1, 1, 1);
  part(stage, arch, '#ffd697', 0, 1.87, .35, 1.47, 1.47, 1.3);
  for (const side of [-1, 1]) {
    part(stage, wire, '#ffd697', side * 1.47, .94, .35, .115, 1.88, .115);
    for (let i = 0; i < 4; i++)
      part(stage, ball, bulb, side * 1.47, .43 + i * .40, .46, .06, .06, .04);
  }
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * i / 10;
    part(stage, ball, bulb, Math.cos(a) * 1.47, 1.87 + Math.sin(a) * 1.47, .46, .063, .063, .04);
  }
  const crest = group(0, 3.17, -7.98);
  part(crest, roundedBlock(1.93, .40, .06, .15), berry, 0, 0, 0, 1, 1, 1);
  face(0, 0, .10, 1.68, .26, sign('GAME LIBRARY', cream, '#9e4c70'), crest);
  for (let i = 0; i < 3; i++) {
    const z = -.18 - i * 2.92;
    for (const side of [-1, 1]) {
      const x = side * 2.08;
      part(scene, disc, '#eaa888', x, 3.84, z, .13, .08, .13);
      part(scene, wire, ink, x, 3.63, z, .013, .37, .013);
      part(scene, cone, i === 1 ? mint : rose, x, 3.40, z, .29, .23, .29);
      part(scene, ball, bulb, x, 3.30, z, .236, .099, .236);
    }
  }

  // A real prize crane occupies the front-left window bay.
  const crane = group(-3.47, .065, -.24, .67);
  const shell = solid('#e9859a'), trim = solid('#ffddac');
  const width = 1.74, depth = 1.24;
  const base = roundedBlock(width, .80, depth, .085);
  part(crane, base, shell, 0, .45, -depth / 2, 1, 1, 1);
  part(crane, roundedBlock(width, .30, depth, .09), shell, 0, 2.37, -depth / 2, 1, 1, 1);
  box(0, 1.55, -.57, 1.62, 1.57, .065, '#adb6b5', crane);
  box(0, .88, 0, 1.72, .13, 1.20, trim, crane);
  for (const x of [-.82, .82]) for (const z of [-.57, .57])
    box(x, 1.54, z, .065, 1.57, .064, trim, crane);
  const glass = new T.MeshBasicMaterial({ color: '#d6fffc', transparent: true, opacity: .095, depthWrite: false, side: T.DoubleSide });
  part(crane, flat, glass, 0, 1.55, .58, 1.59, 1.37, 1);
  for (const side of [-1, 1])
    part(crane, flat, glass, side * .82, 1.55, 0, 1.08, 1.37, 1).rotation.y = side * Math.PI / 2;
  face(0, 2.38, .668, 1.42, .19, sign('MOCHI CATCH', '#663b56', '#ffe7a9'), crane);
  box(.40, .62, .702, .62, .10, .32, trim, crane);
  part(crane, wire, ink, .26, .72, .73, .025, .12, .025);
  part(crane, ball, mint, .26, .79, .73, .057, .057, .057);
  part(crane, disc, shell, .54, .685, .75, .057, .024, .057);
  box(-.36, .37, .652, .59, .30, .055, ink, crane);
  box(-.36, .45, .69, .57, .091, .04, berry, crane);
  face(.36, .33, .666, .40, .15, sign('100', '#653c50', '#fbcc88'), crane);
  box(0, 2.14, 0, 1.6, .049, .07, '#766073', crane);
  box(.12, 1.96, 0, .025, .31, .027, '#6e6278', crane);
  part(crane, ball, '#a5adae', .12, 1.80, 0, .085, .065, .085);
  for (const s of [-1, 1]) {
    box(.12 + s * .061, 1.74, 0, .026, .14, .04, '#807381', crane).rotation.z = s * .56;
    box(.12 + s * .077, 1.646, 0, .022, .085, .04, '#807381', crane).rotation.z = -s * .43;
  }
  for (let i = 0; i < 7; i++) {
    const front = i < 4;
    const x = front ? -.57 + i * .375 : -.40 + (i - 4) * .41;
    const z = front ? .20 : -.18, y = front ? 1.10 + (i % 2) * .055 : 1.30;
    const fur = [milk, solid('#d4afdb'), solid('#f4aaad'), solid('#a9cebc')][i % 4];
    part(crane, ball, fur, x, y, z, .214, .19, .17);
    for (const s of [-1, 1]) {
      part(crane, ball, fur, x + s * .097, y + .16, z, .064, i % 2 ? .074 : .12, .069);
      part(crane, ball, ink, x + s * .066, y + .008, z + .159, .016, .021, .009);
    }
    part(crane, ball, rose, x, y - .021, z + .171, .017, .012, .008);
  }
  obstacles.push([-4.52, -2.42, -1.35, .87]);
}

export function stationWall(sprite, side) {
  const themes = side < 0 ? ['rally', 'orbit'] : ['pop', 'wave', 'bloom'];
  return sprite(1024, 300, ctx => {
    ctx.fillStyle = '#d88b97'; ctx.fillRect(0, 0, 1024, 300);
    ctx.strokeStyle = '#edb1a9'; ctx.lineWidth = 2;
    for (let x = 0; x < 1024; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 300); ctx.stroke(); }
    ctx.fillStyle = '#853f60'; ctx.fillRect(0, 0, 1024, 17); ctx.fillRect(0, 279, 1024, 21);
    for (let i = 0; i < themes.length; i++) {
      const center = (i + .5) * 1024 / themes.length, g = games[themes[i]];
      ctx.fillStyle = cream; ctx.beginPath(); ctx.roundRect(center - 106, 37, 212, 136, 65); ctx.fill();
      ctx.fillStyle = g.color; ctx.beginPath(); ctx.roundRect(center - 100, 43, 200, 124, 62); ctx.fill();
      ctx.fillStyle = ink; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(g.title, center, 117); ctx.font = '21px sans-serif'; ctx.fillText('★', center, 87);
    }
    ctx.fillStyle = '#ffe9cc'; ctx.fillRect(0, 200, 1024, 13);
    ctx.fillStyle = mint; ctx.fillRect(0, 217, 1024, 12);
  });
}
