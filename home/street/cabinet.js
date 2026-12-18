export function makeCabinetBuilder(T, { scene, sprite, box, materials }) {
  const { enamel: powdercoat, plastic, aluminium } = materials;
  const black = new T.MeshStandardMaterial({
    color: '#15141e', bumpMap: plastic, bumpScale: .008, roughness: .50,
  });
  const rubber = new T.MeshStandardMaterial({ color: '#1a1722', roughness: .79 });
  const metal = new T.MeshStandardMaterial({ color: '#acb5c7', map: aluminium, metalness: .34, roughness: .48 });
  const plate = new T.MeshStandardMaterial({ color: '#3f4253', metalness: .14, roughness: .68 });
  const doorMetal = new T.MeshStandardMaterial({ color: '#292937', roughness: .72 });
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
    // Deep monitor recess under the hood, with a separate projecting control shelf.
    shape.lineTo(-.39, 2.07);
    shape.lineTo(-.16, 2.01);
    shape.lineTo(-.30, 1.12);
    shape.lineTo(-.35, .965);
    shape.lineTo(-.66, .89);
    shape.quadraticCurveTo(-.70, .83, -.61, .80);
    shape.lineTo(-.45, .77);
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
        deck: roundedPlate(w - .012, .45, .092, .055),
        bezel: roundedPlate(w - .13, .84, .039, .075, [screenW, screenH, .064]),
        marquee: roundedPlate(w - .14, .25, .026, .034),
      });
    }
    return shapes.get(w);
  }
  const coinGeometry = roundedPlate(.26, .34, .017, .026);

  const caps = ['#ff3467', '#ffb12c', '#13dae5'].map(color => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .22, roughness: .27 }));
  function controlDeck(cab, parts, color, trim) {
    // Y is normal to the sloped panel: all the controls sit on the same surface.
    const deck = new T.Group();
    deck.position.set(0, .96, .535);
    deck.rotation.x = .14;
    cab.add(deck);
    add(deck, parts.deck, black, 0, -.102, 0).rotation.x = -Math.PI / 2;
    const inlay = sprite(960, 268, ctx => {
      ctx.fillStyle = '#212236';
      ctx.fillRect(0, 0, 960, 268);
      ctx.lineWidth = 4; ctx.strokeStyle = color;
      ctx.strokeRect(5, 5, 950, 258);
      ctx.beginPath(); ctx.arc(260, 134, 86, 0, 2 * Math.PI); ctx.stroke();
      ctx.fillStyle = color;
      for (const x of [48, 76, 104, 844, 872, 900]) {
        ctx.beginPath(); ctx.moveTo(x, 69); ctx.lineTo(x + 14, 69);
        ctx.lineTo(x - 9, 199); ctx.lineTo(x - 23, 199); ctx.fill();
      }
      ctx.fillStyle = '#edefff'; ctx.textAlign = 'center'; ctx.font = 'bold 26px monospace';
      ctx.fillText('1', 540, 226); ctx.fillText('2', 645, 203); ctx.fillText('3', 750, 226);
    });
    add(deck, frontPlane, new T.MeshBasicMaterial({map:inlay, toneMapped:false}), 0, .002, 0, 1.40, .39).rotation.x = -Math.PI / 2;
    box(0, -.055, .236, 1.36, .017, .009, trim, deck);
    // Ball top, steel shaft and two concentric rubber dust collars.
    add(deck, buttonBase, rubber, -.32, .013, 0, .097, .022, .097);
    add(deck, buttonBase, plate, -.32, .028, 0, .068, .012, .068);
    add(deck, buttonBase, metal, -.32, .077, 0, .017, .10, .017);
    add(deck, roundKnob, trim, -.32, .152, 0, .055, .055, .055);
    for (let i = 0; i < caps.length; i++) {
      const x = .088 + i * .153, z = i === 1 ? -.032 : .004;
      add(deck, buttonBase, rubber, x, .012, z, .066, .021, .066);
      add(deck, buttonBase, metal, x, .025, z, .058, .009, .058);
      add(deck, buttonBase, caps[i], x, .039, z, .048, .023, .048);
    }
  }

  return function buildCabinet({ x, z, rot, color }, prints) {
    const cab = new T.Group();
    cab.position.set(x, .055, z);
    cab.rotation.y = rot;
    scene.add(cab);
    const w = 1.50;
    const parts = partsFor(w);
    const enamel = new T.MeshStandardMaterial({
      color: new T.Color(color).multiplyScalar(.39), bumpMap: powdercoat, bumpScale: .014, roughness: .47, metalness: .13,
    });
    const trim = new T.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: .52, roughness: .39, metalness: .14,
    });
    add(cab, parts.body, enamel, 0, 0, 0).castShadow = true;
    const decal = new T.MeshStandardMaterial({ map: prints.side, emissiveMap: prints.side, emissive: 0xffffff, emissiveIntensity: .37, roughness: .55 });
    for (const side of [-1, 1]) {
      const panel = add(cab, frontPlane, decal, side * (w / 2 + .026), 1.05, -.125, .55, 1.62);
      panel.rotation.y = side * Math.PI / 2;
    }
    // The steel service door and printed kick plate break up the broad lower shell.
    const serviceDoor = new T.Group();
    serviceDoor.position.z = .044;
    cab.add(serviceDoor);
    box(0, .55, .451, w - .23, .68, .025, doorMetal, serviceDoor);
    add(serviceDoor, frontPlane, decal, -.23, .55, .469, .35, .51);
    box(0, .095, .016, w + .012, .12, .87, rubber, cab);
    const glassGroup = new T.Group();
    glassGroup.position.set(0, 1.61, .258);
    glassGroup.rotation.x = -.16;
    cab.add(glassGroup);
    add(glassGroup, parts.bezel, black, 0, 0, .038);
    const screen = add(glassGroup, parts.screen, new T.MeshBasicMaterial({ map: prints.screen, toneMapped: false }), 0, 0, .035, w - .32, .68);
    add(glassGroup, parts.screen, glass, 0, 0, .038, w - .33, .67);
    add(cab, parts.marquee, black, 0, 2.174, .405);
    add(cab, frontPlane, new T.MeshBasicMaterial({
      map: prints.marquee, toneMapped: false,
    }), 0, 2.172, .451, w - .20, .198);

    for (const side of [-1, 1]) {
      box(side * (w / 2 - .042), 0, .058, .033, .87, .03, trim, glassGroup);
      box(side * (w / 2 - .055), .46, .453, .036, .55, .023, trim, cab);
    }
    // Speaker rail divides the CRT surround from the controls below.
    box(0, 1.095, .331, w - .09, .185, .076, plate, cab);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        box(side * .43, 1.045 + i * .024, .372, .36, .012, .008, rubber, cab);
      }
    }
    box(0, 1.095, .373, .21, .018, .012, trim, cab);
    controlDeck(cab, parts, color, trim);
    add(serviceDoor, coinGeometry, plate, .20, .61, .467);
    // A vertical mouth and a shallow projecting guide let the token roll in on edge.
    const slot = new T.Group();
    slot.position.set(.152, .678, .515);
    serviceDoor.add(slot);
    box(0, 0, -.015, .096, .15, .021, metal, slot);
    box(0, 0, .001, .024, .116, .007, rubber, slot);
    box(0, -.060, .104, .054, .011, .217, metal, slot);
    for (const side of [-1,1]) box(side*.023, -.054, .105, .006, .014, .218, metal, slot);
    box(.254, .657, .495, .051, .036, .018, trim, serviceDoor);
    box(.20, .545, .497, .10, .035, .018, rubber, serviceDoor);
    return { screen, slot };
  };
}
