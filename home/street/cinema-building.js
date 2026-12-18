export const cinemaDoor = { x: 12.075, z: 2.03 };

// All artwork is painted in the lightboxes, not in a screen-space overlay.
function star(ctx, x, y, size) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = size * (i % 2 ? .23 : 1);
    ctx.lineTo(x + .72 * Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

function marquee(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#110f27');
  sky.addColorStop(.54, '#332158');
  sky.addColorStop(1, '#0e0d25');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 256);
  ctx.strokeStyle = '#bf96ea';
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, 2030, 238);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ebbb76';
  ctx.strokeRect(18, 18, 2012, 220);
  ctx.fillStyle = '#ffe4a3';
  for (const x of [104, 1944]) {
    star(ctx, x, 128, 54);
    star(ctx, x - 38, 96, 12);
    star(ctx, x + 38, 160, 12);
  }
  const ink = ctx.createLinearGradient(0, 46, 0, 210);
  ink.addColorStop(0, '#fff2ce');
  ink.addColorStop(.45, '#fffbdf');
  ink.addColorStop(1, '#ffc873');
  ctx.font = 'bold 201px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '10px';
  ctx.fillStyle = '#ae6285';
  ctx.fillText('SLEEPY CINEMA', 1024, 143, 1668);
  ctx.shadowColor = '#ffb154';
  ctx.shadowBlur = 18;
  ctx.fillStyle = ink;
  ctx.fillText('SLEEPY CINEMA', 1024, 137, 1668);
}

function moonDial(ctx) {
  const sky = ctx.createRadialGradient(384, 300, 40, 384, 300, 400);
  sky.addColorStop(0, '#745194');
  sky.addColorStop(.5, '#342757');
  sky.addColorStop(1, '#141328');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 768, 600);
  ctx.strokeStyle = '#cca8ec';
  ctx.lineWidth = 3;
  for (const r of [246, 257]) {
    ctx.beginPath();
    ctx.arc(384, 300, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#fbe9bd';
  for (let i = 1; i < 100; i++) {
    const x = i * 197 % 752, y = i * i * 17 % 570;
    ctx.fillRect(8 + x, 15 + y, 2 + i % 3, 2 + i % 3);
  }
  ctx.shadowColor = '#ffc05d';
  ctx.shadowBlur = 16;
  for (const [x, y, r] of [[480, 224, 71], [383, 292, 22], [573, 322, 28], [88, 297, 47], [680, 297, 47]]) {
    star(ctx, x, y, r);
  }
}

function poster(ctx, title, subtitle, image) {
  ctx.fillStyle = '#17213a';
  ctx.fillRect(0, 0, 480, 640);
  if (image) {
    const width = image.height * .75;
    ctx.drawImage(image, (image.width - width) / 2, 0, width, image.height, 0, 0, 480, 640);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 640);
  shade.addColorStop(0, '#0a0926bd');
  shade.addColorStop(.22, '#0a092600');
  shade.addColorStop(.61, '#0a092600');
  shade.addColorStop(.92, '#0a0926e8');
  shade.addColorStop(1, '#0a0926');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 480, 640);
  ctx.strokeStyle = '#ffdba7';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 456, 616);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdfa4';
  ctx.font = 'bold 23px Arial, sans-serif';
  ctx.letterSpacing = '5px';
  ctx.fillText('NOW SHOWING', 240, 58);
  ctx.letterSpacing = '1px';
  ctx.fillStyle = '#fff2ce';
  ctx.font = 'italic 43px Georgia, serif';
  ctx.fillText(title, 240, 511, 416);
  ctx.font = 'bold 55px Georgia, serif';
  ctx.fillText(subtitle, 240, 574, 416);
  star(ctx, 240, 603, 13);
}

function etchedGlass(ctx) {
  const glass = ctx.createLinearGradient(0, 0, 224, 512);
  for (const [at, color] of [[0, '#86588a'], [.26, '#45325a'], [.62, '#231930'], [1, '#100f21']]) {
    glass.addColorStop(at, color);
  }
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, 224, 512);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 ? '#edc0ee0d' : '#130f2d17';
    ctx.fillRect(i * 10, 0, 5, 512);
  }
  ctx.strokeStyle = '#ebbc89';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 200, 488);
  for (const dy of [0, 23, 46]) {
    ctx.beginPath();
    ctx.moveTo(12, 88 + dy);
    ctx.lineTo(112, 162 + dy);
    ctx.lineTo(212, 88 + dy);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe3b1';
  star(ctx, 112, 97, 39);
  star(ctx, 112, 426, 22);
}

export function buildCinema(T, scene, { box, wall, face, sprite, lit, bulb, glow, obstacles }) {
  const cx = cinemaDoor.x;
  const navy = '#211d39', slate = '#494269', bronze = '#a47757', brass = '#e4b47a';
  const violet = lit('#b88af9'), honey = lit('#ffdf9b'), pearl = lit('#fff1cb');
  const part = (x, ...args) => box(cx + x, ...args);
  function panel(x, y, z, w, h, map) {
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    const mesh = face(cx + x, y, z, w, h, map);
    mesh.material.toneMapped = false;
    return mesh;
  }
  // The player can walk under the projecting marquee, right up to the handles.
  wall(cx, 2.44, -1.76, 11.12, 4.88, 7.2, navy);
  obstacles.push([cx - 5.56, cx + 5.56, 1.84, 2.15]);
  part(0, .18, 1.96, 11.17, .32, .28, slate);
  part(0, .34, 2.09, 11.17, .035, .04, bronze);

  // Stepped parapet, with the vertical neon fins carried up into each tier.
  for (const [w, bottom, top] of [[11.2, 4.77, 4.94], [8.65, 4.89, 5.26],
    [6.36, 5.22, 5.67], [4.53, 5.63, 6.19], [3.1, 6.14, 6.78]]) {
    part(0, (bottom + top) / 2, 1.17, w, top - bottom, 1.42, slate);
    part(0, top, 1.2, w + .04, .09, 1.54, bronze);
    part(0, top - .08, 1.975, w, .04, .055, violet);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - .18);
      part(x, (top + 4.03) / 2, 1.98, .26, top - 4.03, .28, slate);
      part(x, (top + 4.12) / 2, 2.13, .052, top - 4.24, .04, w > 6 ? violet : honey);
    }
  }
  part(0, 5.56, 2.04, 2.83, 2.31, .33, bronze);
  panel(0, 5.56, 2.213, 2.76, 2.16, sprite(768, 600, moonDial));
  const crescent = new T.Shape();
  crescent.moveTo(.26, .67);
  crescent.bezierCurveTo(-.71, .96, -1.12, -.46, -.19, -.71);
  crescent.bezierCurveTo(.24, -.82, .61, -.55, .7, -.15);
  crescent.bezierCurveTo(.22, -.58, -.42, .21, .26, .67);
  const moon = new T.Mesh(new T.ExtrudeGeometry(crescent, {
    depth: .095, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 24,
  }), honey);
  moon.position.set(cx, 5.57, 2.24);
  scene.add(moon);
  glow(cx, 5.58, 2.37, 2.15, 2.15, '#ffc269', .16);

  // Shared molds keep the rows of tungsten bulbs in one instanced draw.
  const globe = new T.SphereGeometry(1, 8, 6);
  function lamp(x, y, z, r) {
    const m = new T.Mesh(globe, pearl);
    m.position.set(cx + x, y, z);
    m.scale.setScalar(r);
    scene.add(m);
  }
  part(0, 3.52, 2.56, 8.92, 1.36, 1.76, navy);
  part(0, 3.52, 3.452, 8.67, 1.085, .046, bronze);
  panel(0, 3.52, 3.484, 8.58, 1.035, sprite(2048, 256, marquee));
  for (const y of [2.88, 4.16]) {
    part(0, y, 2.63, 9.06, .16, 1.77, bronze);
    part(0, y, 3.52, 9.04, .115, .055, navy);
    for (let i = -20; i <= 20; i++) lamp(.218 * i, y, 3.56, .044);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) lamp(s * 4.54, y, 2.03 + i * .22, .044);
    }
  }
  for (const y of [2.765, 4.277]) part(0, y, 2.63, 9.03, .045, 1.76, violet);
  part(0, 2.74, 2.62, 8.92, .072, 1.7, slate);
  for (let i = -7; i <= 7; i++) {
    for (const z of [2.38, 3.1]) lamp(i * .56, 2.71, z, .065);
  }

  const glass = sprite(224, 512, etchedGlass);
  const loader = new T.ImageLoader();
  part(0, 1.37, 1.88, 2.7, 2.72, .18, bronze);
  for (const s of [-1, 1]) {
    for (const x of [1.81, 4.98]) {
      part(s * x, 1.46, 1.93, .64, 2.78, .28, slate);
      for (const dx of [-.19, 0, .19]) part(s * x + dx, 1.49, 2.079, .04, 2.32, .047, bronze);
      part(s * x, 1.73, 2.114, .27, 1.08, .125, bronze);
      part(s * x, 1.73, 2.18, .194, .91, .08, honey);
      part(s * x, 1.73, 2.226, .036, .92, .03, brass);
      for (const y of [1.33, 2.13]) part(s * x, y, 2.228, .21, .032, .028, bronze);
      glow(cx + s * x, 1.74, 2.26, 1.07, 1.73, '#ffba74', .23);
    }
    for (let i = 0; i < 3; i++) {
      part(s * 5.03, 3.27 + i * .25, 1.94, 1.07, .052, .15, i === 1 ? honey : violet);
    }

    // Bronze double doors with fluted violet glass, kick plates and offset pulls.
    part(s * .616, 1.34, 1.986, 1.216, 2.55, .082, navy);
    part(s * .616, 1.46, 2.032, 1.035, 2.14, .038, brass);
    panel(s * .616, 1.46, 2.055, .974, 2.078, glass);
    part(s * .616, .22, 2.038, 1.11, .211, .028, bronze);
    part(s * .056, 1.35, 2.047, .043, 2.45, .055, brass);
    for (const y of [.98, 1.43]) part(s * .192, y, 2.104, .075, .05, .118, bronze);
    part(s * .192, 1.205, 2.165, .055, .565, .062, brass);

    const px = s * 3.378;
    part(px, 1.5, 1.934, 1.78, 2.27, .21, bronze);
    part(px, 1.5, 2.05, 1.68, 2.17, .07, navy);
    part(px, 2.61, 2.07, 1.82, .074, .27, brass);
    part(px, 2.56, 2.16, 1.6, .03, .06, pearl);
    const [id, title, subtitle] = s < 0
      ? ['5hOQQKkCB3I', 'Snowy', 'Steam Train']
      : ['F7rAMg7YG5U', 'Under a', 'Meteor Shower'];
    const print = sprite(480, 640, ctx => poster(ctx, title, subtitle));
    panel(px, 1.5, 2.093, 1.54, 2.045, print);
    loader.load(new URL('./thumbnails/' + id + '.webp', import.meta.url).href, image => {
      poster(print.image.getContext('2d'), title, subtitle, image);
      print.needsUpdate = true;
    });
  }

  // Velvet runner and pools of reflected light; only the foyer needs a real lamp.
  part(0, .053, 3.18, 2.72, .021, 2.43, '#8a284b');
  for (const s of [-1, 1]) {
    for (const x of [1.21, 1.28]) part(s * x, .066, 3.18, .017, .006, 2.42, brass);
  }
  bulb('#ffd2a0', 8.2, cx, 2.49, 3.02, 4.7);
  glow(cx, .073, 3.51, 5.39, 4.1, '#ffd09a', .22, true);
  glow(cx, .046, 4.16, 10.86, 3.07, '#a079ff', .27, true);
  glow(cx, -.031, 7.46, 7.1, 3.72, '#aa71ff', .21, true);
  glow(cx, -.03, 7.03, 3.23, 2.9, '#ffd280', .18, true);
}
