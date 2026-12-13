export function makeCabinetBuilder(T, { scene, sprite, sign, box, materials }) {
  const { enamel: powdercoat, plastic, aluminium } = materials;
  const black = new T.MeshStandardMaterial({
    color: '#8f6a9c', bumpMap: plastic, bumpScale: .010, roughness: .66,
  });
  const rubber = new T.MeshStandardMaterial({ color: '#634d78', roughness: .79 });
  const metal = new T.MeshStandardMaterial({ color: '#e9cad5', map: aluminium, metalness: .34, roughness: .48 });
  const plate = new T.MeshStandardMaterial({ color: '#a17fa6', metalness: .14, roughness: .68 });
  const blush = new T.MeshStandardMaterial({ color: '#ee9abe', roughness: .72 });
  const icing = new T.MeshStandardMaterial({ color: '#fff0db', roughness: .72 });
  const buttonBase = new T.CylinderGeometry(1, 1, 1, 18);
  const roundKnob = new T.SphereGeometry(1, 18, 12);
  const frontPlane = new T.PlaneGeometry();
  const glazing = sprite(128, 96, ctx => {
    const gradient = ctx.createLinearGradient(22, 4, 99, 89);
    gradient.addColorStop(0, '#eeeeff32');
    gradient.addColorStop(.30, '#b7e1ff08');
    gradient.addColorStop(.49, '#ffffff00');
    gradient.addColorStop(.53, '#ffffff18');
    gradient.addColorStop(.66, '#ffffff00');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 96);
  });
  const glass = new T.MeshBasicMaterial({
    map: glazing, transparent: true, depthWrite: false, opacity: .7, toneMapped: false,
  });

  function roundPath(path, x, y, w, h, r) {
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y);
    path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r);
    path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h);
    path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r);
    path.quadraticCurveTo(x, y, x + r, y);
    return path;
  }

  function roundedPlate(w, h, depth, r, hole) {
    const outline = roundPath(new T.Shape(), -w / 2, -h / 2, w, h, r);
    if (hole) outline.holes.push(roundPath(new T.Path(), -hole[0] / 2, -hole[1] / 2, ...hole));
    return new T.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSegments: 2, bevelSize: .01, bevelThickness: .01, curveSegments: 5 });
  }

  function profile(w) {
    const shape = new T.Shape();
    shape.moveTo(-.43, .04);
    shape.lineTo(.45, .04);
    shape.lineTo(.46, 1.99);
    shape.quadraticCurveTo(.46, 2.24, .28, 2.32);
    shape.lineTo(-.27, 2.32);
    shape.quadraticCurveTo(-.40, 2.31, -.40, 2.21);
    shape.lineTo(-.39, 2.05);
    shape.lineTo(-.31, 1.89);
    shape.lineTo(-.39, 1.24);
    shape.quadraticCurveTo(-.40, 1.19, -.47, 1.17);
    shape.lineTo(-.57, 1.14);
    shape.quadraticCurveTo(-.64, 1.12, -.63, 1.03);
    shape.lineTo(-.46, .96);
    shape.lineTo(-.43, .04);
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: w, bevelEnabled: true, bevelSegments: 3, bevelSize: .024, bevelThickness: .024, curveSegments: 6,
    });
    geometry.translate(0, 0, -w / 2);
    geometry.rotateY(Math.PI / 2);
    return geometry;
  }

  function add(group, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.receiveShadow = material.isMeshStandardMaterial;
    group.add(mesh);
    return mesh;
  }

  const shapes = new Map();
  function partsFor(w) {
    if (!shapes.has(w)) {
      const screenW = w - .32;
      const screenH = .68;
      const geometry = new T.PlaneGeometry(1, 1, 24, 14);
      const pos = geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) * 2;
        const y = pos.getY(i) * 2;
        pos.setZ(i, .037 * Math.max(0, 1 - .68 * x * x - .70 * y * y));
      }
      geometry.computeVertexNormals();
      shapes.set(w, {
        body: profile(w),
        screen: geometry,
        bezel: roundedPlate(w - .13, .84, .039, .075, [screenW, screenH, .064]),
        marquee: roundedPlate(w - .14, .25, .026, .034),
      });
    }
    return shapes.get(w);
  }
  const coinGeometry = roundedPlate(.26, .34, .017, .026);

  return function buildCabinet({ x, z, rot, color, name, texture, active }) {
    const cab = new T.Group();
    cab.position.set(x, .055, z);
    cab.rotation.y = rot;
    scene.add(cab);
    const w = active ? 1.50 : 1.18;
    const parts = partsFor(w);
    const accent = active ? '#fff0b9' : color;
    const enamel = new T.MeshStandardMaterial({
      color, bumpMap: powdercoat, bumpScale: .014, roughness: .47, metalness: .13,
    });
    const trim = new T.MeshStandardMaterial({
      color: accent, emissive: accent, emissiveIntensity: active ? .68 : .08, roughness: .39, metalness: .14,
    });
    add(cab, parts.body, enamel, 0, 0, 0).castShadow = true;
    box(0, .095, .016, w + .012, .12, .87, rubber, cab);
    const glassGroup = new T.Group();
    glassGroup.position.set(0, 1.61, .365);
    glassGroup.rotation.x = -.11;
    cab.add(glassGroup);
    add(glassGroup, parts.bezel, black, 0, 0, .038);
    const screen = add(glassGroup, parts.screen, new T.MeshBasicMaterial({ map: texture, toneMapped: false }), 0, 0, .035, w - .32, .68);
    add(glassGroup, parts.screen, glass, 0, 0, .038, w - .33, .67);
    add(cab, parts.marquee, black, 0, 2.174, .405);
    add(cab, frontPlane, new T.MeshBasicMaterial({
      map: sign(name, '#764b7c', active ? '#fff0d8' : '#f6dae9', 288), toneMapped: false,
    }), 0, 2.172, .451, w - .20, .198);

    for (const side of [-1, 1]) {
      box(side * (w / 2 - .04), 1.58, .411, .035, .94, .03, trim, cab).rotation.x = -.11;
      box(side * (w / 2 - .055), .55, .451, .036, .69, .023, trim, cab);
      for (let slot = 0; slot < 4; slot++) {
        box(side * (w / 2 - .18), 1.95 + slot * .015, .376, .11, .005, .013, rubber, cab);
      }
    }
    box(0, 1.13, .465, w + .025, .076, .32, black, cab).rotation.x = -.15;
    add(cab, buttonBase, rubber, -.28, 1.19, .475, .085, .024, .085);
    add(cab, buttonBase, metal, -.29, 1.25, .475, .023, .115, .023).rotation.z = .15;
    add(cab, roundKnob, trim, -.30, 1.32, .475, .064, .064, .064);
    for (let i = 0; i < 3; i++) {
      const bx = .105 + i * .113;
      const bz = i === 1 ? .48 : .525;
      add(cab, buttonBase, metal, bx, 1.177, bz, .047, .024, .047);
      const cap = new T.MeshStandardMaterial({ color: ['#c95378', '#dfad55', '#5caf9c'][i], roughness: .34 });
      add(cab, buttonBase, cap, bx, 1.195, bz, .040, .021, .040);
    }
    add(cab, coinGeometry, plate, 0, .61, .450);
    box(-.048, .658, .477, .067, .039, .017, metal, cab);
    box(-.048, .658, .487, .029, .008, .004, rubber, cab);
    box(.054, .657, .478, .051, .036, .018, trim, cab);
    box(0, .545, .480, .10, .035, .018, rubber, cab);
    if (active) {
      for (const side of [-1, 1]) {
        add(cab, roundKnob, icing, side * .40, 2.46, -.06, .154, .34, .14).rotation.z = side * -.26;
        add(cab, roundKnob, blush, side * .40, 2.48, .057, .087, .248, .054).rotation.z = side * -.26;
        add(cab, roundKnob, blush, side * .43, .83, .457, .132, .075, .027);
      }
    }
    return screen;
  };
}
