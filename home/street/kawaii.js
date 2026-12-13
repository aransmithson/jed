const cream = '#fff3d8';
const candy = '#ed80ad';
const mint = '#91dbc6';
const lilac = '#ba9be3';
const outline = '#593754';
const gold = '#ffcd73';

export function decorateKawaii(T, scene) {
  const sphere = new T.SphereGeometry(1, 18, 12);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
  const mats = new Map();
  function clay(color, glow = false) {
    const key = color + glow;
    if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({
      color, roughness: .66, emissive: glow ? color : '#000000', emissiveIntensity: glow ? .25 : 0,
    }));
    return mats.get(key);
  }
  function part(base, geo, color, x, y, z, w, h, d, glow = false) {
    const mesh = new T.Mesh(geo, clay(color, glow));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    base.add(mesh);
    return mesh;
  }
  const blob = (base, color, x, y, z, w, h, d, glow) => part(base, sphere, color, x, y, z, w, h, d, glow);
  const pill = (base, color, x, y, z, w, h, d) => part(base, cylinder, color, x, y, z, w, h, d);
  const starPath = new T.Shape();
  for (let point = 0; point < 10; point++) {
    const a = Math.PI / 2 + point * Math.PI / 5;
    const r = point % 2 ? .51 : 1;
    if (point) starPath.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else starPath.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starPath.closePath();
  const starGeo = new T.ExtrudeGeometry(starPath, { depth: .11, bevelSize: .08, bevelThickness: .06, bevelSegments: 3, curveSegments: 1 });
  function star(base, color, x, y, z, size, spin = 0) {
    const mesh = part(base, starGeo, color, x, y, z, size, size, size, true);
    mesh.rotation.z = spin;
    return mesh;
  }
  function group(x, y, z, scale = 1, parent = scene) {
    const toy = new T.Group();
    toy.position.set(x, y, z);
    toy.scale.setScalar(scale);
    parent.add(toy);
    return toy;
  }
  function cloud(x, y, z, size, color = cream) {
    const toy = group(x, y, z, size);
    blob(toy, color, -.47, -.08, 0, .49, .29, .28, true);
    blob(toy, color, -.11, .10, .02, .50, .43, .34, true);
    blob(toy, color, .32, .01, 0, .53, .33, .26, true);
    blob(toy, color, .66, -.10, .01, .32, .24, .25, true);
    return toy;
  }
  function eyes(toy, y, z, spread) {
    for (const side of [-1, 1]) {
      blob(toy, outline, side * spread, y, z, .044, .059, .032);
      blob(toy, '#fff7f2', side * spread - .013, y + .019, z + .027, .013, .015, .008);
      blob(toy, candy, side * (spread + .102), y - .071, z - .085, .073, .042, .033);
    }
    blob(toy, outline, 0, y - .073, z + .025, .031, .020, .022);
  }
  function plush(x, z, scale, kind, color, foot, yaw) {
    const stand = group(x, .055, z, scale);
    stand.rotation.y = yaw;
    pill(stand, foot, 0, .103, 0, .70, .20, .60);
    pill(stand, cream, 0, .213, 0, .66, .045, .56);
    blob(stand, color, 0, .65, 0, .49, .49, .37);
    blob(stand, cream, 0, .65, .298, .30, .29, .115);
    blob(stand, color, 0, 1.145, .01, .574, .45, .432);
    for (const side of [-1, 1]) {
      blob(stand, color, side * .34, .39, .245, .25, .18, .258);
      blob(stand, candy, side * .35, .40, .471, .10, .084, .032);
      blob(stand, color, side * .40, .73, .15, .18, .24, .19).rotation.z = side * .36;
      if (kind === 'bunny') {
        blob(stand, color, side * .265, 1.69, -.06, .15, .435, .162).rotation.z = side * -.20;
        blob(stand, candy, side * .265, 1.71, .067, .086, .326, .05).rotation.z = side * -.20;
      } else {
        blob(stand, color, side * .40, 1.46, -.038, .22, .22, .17);
        blob(stand, candy, side * .427, 1.48, .084, .126, .13, .05);
      }
    }
    eyes(stand, 1.17, .421, .156);
    star(stand, gold, 0, .72, .448, .18, .19);
  }

  // A candy-striped canopy, doorway lettering topper and little street planters.
  for (let i = 0; i < 18; i++) {
    const x = (i - 8.5) * .53;
    const color = i % 2 ? candy : cream;
    const scallop = part(scene, cylinder, color, x, 2.735, 2.30, .263, .60, .212);
    scallop.rotation.x = Math.PI / 2;
  }
  const arch = new T.TorusGeometry(1.37, .087, 10, 36, Math.PI);
  part(scene, arch, cream, 0, 1.27, 2.08, 1, 1, 1);
  for (const side of [-1, 1]) {
    pill(scene, cream, side * 1.37, .665, 2.08, .085, 1.21, .085);
    for (let i = 0; i < 3; i++) pill(scene, candy, side * 1.37, .24 + i * .31, 2.08, .091, .12, .091);
    const x = side * 4.24;
    pill(scene, side > 0 ? mint : lilac, x, .20, 3.63, .38, .30, .34);
    pill(scene, cream, x, .36, 3.63, .40, .12, .36);
    pill(scene, '#886b64', x, .64, 3.63, .058, .53, .058);
    blob(scene, '#9bd1a5', x, .91, 3.63, .42, .46, .39);
    blob(scene, '#bce4a9', x + side * .21, 1.0, 3.66, .24, .26, .24);
    for (let i = 0; i < 3; i++) blob(scene, i % 2 ? gold : candy, x - .24 + i * .21, .90 + i * .10, 3.98, .068, .064, .054);
    for (const border of [4.9, 7.3]) star(scene, gold, side * (border - .12), 4.85 - (border - 4.9) * .88, 2.1, .24, side * .19);
  }
  cloud(0, 4.91, 2.14, .86);
  star(scene, gold, .38, 4.97, 2.56, .235, -.18);

  for (const [i, z] of [-.6, -2.86, -5.05].entries()) {
    cloud(i % 2 ? 1.90 : -1.85, 3.35, z, .72, i % 2 ? '#ffe4ed' : cream);
    star(scene, i % 2 ? mint : gold, i % 2 ? -1.52 : 1.59, 3.13, z, .27, i * .25);
    pill(scene, '#dcabc8', i % 2 ? -1.52 : 1.59, 3.50, z, .013, .54, .013);
  }
  plush(-2.36, -7.80, 1.06, 'bunny', '#f9bbd0', lilac, .23);
  plush(2.42, -7.83, 1.09, 'bear', '#d3b8f2', mint, -.25);
  // Plush prizes frame the centerpiece without blocking the aisle.
  for (const side of [-1, 1]) {
    const shelf = group(side * 4.25, 2.71, -7.87);
    pill(shelf, side < 0 ? mint : lilac, 0, -.25, 0, .53, .13, .4);
    for (let i = 0; i < 3; i++) {
      const color = [cream, candy, '#aee1d3'][i];
      const x = (i - 1) * .29;
      blob(shelf, color, x, -.04 + i * .02, 0, .18, .20, .155);
      blob(shelf, color, x - .087, .106, 0, .068, .082, .073);
      blob(shelf, color, x + .087, .106, 0, .068, .082, .073);
      blob(shelf, outline, x - .055, -.035, .145, .016, .022, .014);
      blob(shelf, outline, x + .055, -.035, .145, .016, .022, .014);
    }
  }
  return [
    [-4.64, -3.84, 3.28, 3.98], [3.84, 4.64, 3.28, 3.98],
    [-3.1, -1.65, -8.45, -7.14], [1.63, 3.18, -8.51, -7.14],
  ];
}
