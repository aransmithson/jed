// Builds the secret underground tunnel, both sequence lock panels, and the
// hexagonal domed observatory with a live procedural universe projection.
import { batchStaticScenery } from '../street/scenery-batching.js';
import { glassware } from './club-glass.js';
import {
  doors, corridors, hub, hubY, radius, apothem, wallHeight, domeRise,
  halfWidth, ceiling, heading, corners, loungers, lowTideSwitch, cellarSwitch, tau
} from './deep-floor.js';

const slate = '#151926', stone = '#1d2334', basalt = '#0e111b';
const brass = '#c59553', copper = '#9c6244', velvet = '#2b183a';

// Projects ESO's real 360° Milky Way panorama (ESO/S. Brunier, CC-BY 4.0) onto
// the domed ceiling, tilted so the galactic core and dust lanes arch across the zenith.
function makeUniverseMaterial(T, preloaded) {
  const placeholder = preloaded || new T.DataTexture(new Uint8Array([8, 10, 22, 255]), 1, 1);
  if (!preloaded) placeholder.needsUpdate = true;
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uSky: { value: placeholder },
      uHasMap: { value: preloaded ? 1 : 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uSky;
      uniform float uHasMap;
      varying vec3 vDir;

      const float PI = 3.14159265359;
      const float TAU = 6.28318530718;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        float t = uTime;
        vec3 d = normalize(vDir);

        // Slowly rotate the celestial sphere around the dome axis
        float cs = cos(t * 0.018), sn = sin(t * 0.018);
        vec3 rd = vec3(d.x * cs - d.z * sn, d.y, d.x * sn + d.z * cs);

        // Tilt the galactic plane ~62 deg so the Milky Way core arches overhead
        // instead of sitting flat along the horizon, and keep the poles off-dome.
        float ct = 0.4695, st = 0.8829;
        vec3 gal = vec3(rd.x, rd.y * ct - rd.z * st, rd.y * st + rd.z * ct);

        // Equirectangular UV lookup
        float u = fract(atan(gal.x, gal.z) / TAU + 0.5);
        float v = clamp(asin(clamp(gal.y, -1.0, 1.0)) / PI + 0.5, 0.002, 0.998);
        vec3 photo = texture2D(uSky, vec2(u, v)).rgb;

        // Planetarium exposure & contrast curve: deepen the cosmic black while
        // lifting the golden galactic core, dust rifts, and Magellanic Clouds.
        vec3 lifted = pow(max(photo, vec3(0.0)), vec3(0.86)) * 1.68;
        float lum = dot(photo, vec3(0.299, 0.587, 0.114));

        // Gentle atmospheric twinkle on bright stars only
        float cell = hash(floor(rd * 160.0));
        float twinkle = 0.86 + 0.28 * sin(t * (2.2 + cell * 3.5) + cell * TAU);
        lifted *= mix(1.0, twinkle, smoothstep(0.32, 0.78, lum));

        // Subtle deep-indigo cosmic base (also serves as clean fallback while loading)
        vec3 base = mix(vec3(0.018, 0.022, 0.052), vec3(0.007, 0.009, 0.024), clamp(d.y, 0.0, 1.0));
        vec3 col = mix(base, max(base * 0.45, lifted), uHasMap);

        // Faint golden celestial meridian & parallel lines (classic planetarium touch)
        float az = atan(rd.z, rd.x);
        float alt = asin(clamp(rd.y, -1.0, 1.0));
        float mer = smoothstep(0.994, 1.0, abs(cos(az * 6.0)));
        float par = smoothstep(0.995, 1.0, abs(cos(alt * 6.0)));
        float grid = max(mer * smoothstep(0.05, 0.20, d.y) * smoothstep(0.985, 0.91, d.y), par);
        col += vec3(0.76, 0.62, 0.36) * grid * 0.09;

        // Soft projector light wash along the lower cornice rim
        float rim = exp(-max(d.y, 0.0) * 11.0);
        col += vec3(0.11, 0.22, 0.34) * rim * 0.45;

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });

  if (!preloaded && typeof window !== 'undefined' && typeof Image !== 'undefined') {
    const loader = new T.TextureLoader();
    const url = new URL('../street/materials/observatory-sky.jpg', import.meta.url).href;
    loader.load(url, tex => {
      tex.colorSpace = T.SRGBColorSpace;
      tex.wrapS = T.RepeatWrapping;
      tex.wrapT = T.ClampToEdgeWrapping;
      tex.minFilter = T.LinearMipmapLinearFilter;
      tex.magFilter = T.LinearFilter;
      tex.anisotropy = 4;
      mat.uniforms.uSky.value = tex;
      mat.uniforms.uHasMap.value = 1;
      placeholder.dispose();
    });
  }
  return mat;
}

function floorTexture(sprite) {
  return sprite(1024, 1024, ctx => {
    ctx.fillStyle = '#0c101b';
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.translate(512, 512);
    const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 500);
    g.addColorStop(0, '#18243a');
    g.addColorStop(.55, '#101624');
    g.addColorStop(1, '#0a0d16');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 510, 0, tau);
    ctx.fill();
    // Concentric brass astrolabe rings and radial spokes
    for (const [r, w, col] of [
      [115, 5, '#c59553'], [138, 2, '#4ce2d2'], [230, 3, '#9a7444'],
      [330, 4, '#c59553'], [348, 2, '#5c4b7d'], [440, 5, '#c59553']
    ]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      ctx.strokeStyle = i % 2 === 0 ? '#a87d47' : '#2a354d';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 115, Math.sin(a) * 115);
      ctx.lineTo(Math.cos(a) * 440, Math.sin(a) * 440);
      ctx.stroke();
    }
    // Twelve constellation dots around the outer ring
    for (let i = 0; i < 36; i++) {
      const a = i * tau / 36;
      const r = 385 + (i % 3 - 1) * 18;
      ctx.fillStyle = i % 3 === 0 ? '#6cf7e8' : '#f2cf8d';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, i % 3 === 0 ? 4.5 : 2.5, 0, tau);
      ctx.fill();
    }
  });
}

// Tunnel-side brass latch plate so a player who walked through the observatory
// can unlatch the far door from inside the passage.
function buildTunnelLatch(T, kit, parent, door) {
  const { box } = kit;
  const tanX = door.nz, tanZ = -door.nx;
  const g = new T.Group();
  const lx = door.x + door.nx * (door.wall + .11) - tanX * (door.half + .26);
  const ly = door.y + 1.24;
  const lz = door.z + door.nz * (door.wall + .11) - tanZ * (door.half + .26);
  g.position.set(lx, ly, lz);
  g.rotation.y = Math.atan2(door.nx, door.nz);
  parent.add(g);
  box(0, 0, 0, .16, .28, .04, basalt, g);
  box(0, 0, .025, .04, .18, .05, brass, g);
  return { doorId: door.id, x: lx, y: ly, z: lz, nx: door.nx, nz: door.nz, group: g };
}

export function buildDeepRoom(T, scene, kit) {
  const { box, face, sprite, solid, lit } = kit;
  const glass = glassware(T, kit);
  const root = new T.Group();
  const shell = new T.Group(); // static batched architecture
  const dynamic = new T.Group(); // moving doors, orrery, dome, lights
  const panelsGroup = new T.Group(); // doors & hidden room switches
  root.name = 'The Deep · subterranean observatory';
  panelsGroup.name = 'The Deep · doors and switches';
  root.add(shell, dynamic);
  scene.add(root, panelsGroup);

  const teal = lit('#4ce8d8'), gold = lit('#ffcf78'), violet = lit('#a574ff');
  const drum = new T.CylinderGeometry(1, 1, 1, 24);
  const ball = new T.SphereGeometry(1, 18, 12);
  const hoop = new T.TorusGeometry(1, .028, 8, 48);

  function addMesh(geo, mat, x, y, z, sx, sy, sz, parent = shell) {
    const m = new T.Mesh(geo, typeof mat === 'string' ? solid(mat) : mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  }

  const lights = [];
  function addLight(color, base, distance, decay, x, y, z) {
    const light = new T.PointLight(color, 0, distance, decay);
    light.position.set(x, y, z);
    scene.add(light);
    lights.push({ light, base });
    return light;
  }
  // --- 1. Doorways, concealed sliding wall panels & tunnel-side latches ---
  const doorLeaves = {};
  const latches = [];

  for (const door of doors) {
    // Recess the stone-and-brass tunnel frame behind the room wall so it stays
    // completely invisible from inside Low Tide and Velvet Vice until opened.
    const tanX = door.nz, tanZ = -door.nx;
    const doorRot = Math.atan2(door.nx, door.nz);
    const frame = new T.Group();
    frame.position.set(door.x + door.nx * .22, door.y, door.z + door.nz * .22);
    frame.rotation.y = doorRot;
    shell.add(frame);
    for (const s of [-1, 1]) {
      box(s * (door.half + .06), door.height / 2, 0, .12, door.height + .08, .22, brass, frame);
      box(s * (door.half + .01), door.height / 2, .09, .025, door.height - .08, .025, teal, frame);
    }
    box(0, door.height + .05, 0, door.half * 2 + .24, .11, .22, brass, frame);
    box(0, .01, 0, door.half * 2 + .06, .03, .24, brass, frame);

    // Concealed sliding wall panel: the room-facing side matches the room's own
    // wall and trim seamlessly; the tunnel-facing side is stone and brass.
    const leaf = new T.Group();
    leaf.position.set(door.x, door.y, door.z);
    leaf.rotation.y = doorRot;
    panelsGroup.add(leaf);
    if (door.id === 'lowTide') {
      box(0, door.height / 2, 0, door.half * 2 + .02, door.height, .19, '#1e2734', leaf);
      // Continue Low Tide's vertical walnut slats, pink neon ribs, and amber floor strip.
      const wood = '#703e33', clubPink = lit('#ff5f86'), clubAmber = lit('#ffbc64');
      const gapZ = door.x - (-29.35);
      for (let i = 0; i < 24; i++) {
        const z = -5.44 + i * .47;
        if (Math.abs(z - gapZ) >= door.half - .03) continue;
        const localX = z - gapZ;
        box(localX, door.height / 2, -.17, .061, door.height, .11, wood, leaf);
        if (i % 3 === 1) box(localX, door.height / 2, -.24, .021, door.height, .029, clubPink, leaf);
      }
      box(0, .125, -.22, door.half * 2 + .02, .043, .04, clubAmber, leaf);
    } else {
      // Continue Velvet Vice's plum wall, iron skirting, brass bead, and pink pinstripe.
      const iron = '#241c2c', cellarBrass = '#d29453', cellarPink = lit('#ff1856');
      box(0, door.height / 2, 0, door.half * 2 + .02, door.height, .13, '#291424', leaf);
      for (const [y, h, m] of [[.15, .30, iron], [.28, .022, cellarBrass], [.058, .025, cellarPink]]) {
        box(0, y, -.12, door.half * 2 + .02, h, .08, m, leaf);
      }
    }
    // Tunnel-facing stone-and-brass backing on the +Z face of the sliding panel.
    box(0, door.height / 2, .11, door.half * 1.9, door.height - .08, .04, slate, leaf);
    box(0, door.height / 2, .135, .34, .34, .018, brass, leaf).rotation.z = Math.PI / 4;
    box(0, door.height / 2, .142, .16, .16, .016, teal, leaf).rotation.z = Math.PI / 4;
    doorLeaves[door.id] = {
      leaf, baseX: door.x, baseZ: door.z,
      nx: door.nx, nz: door.nz, slideX: tanX, slideZ: tanZ, half: door.half, travel: 0
    };
    latches.push(buildTunnelLatch(T, kit, dynamic, door));
  }

  // Hidden switch in Low Tide: a glass bong on a small dark-wood & brass plinth
  // beside the tunnel doorway. Tilting it engages the second stage of the lock.
  const plinth = new T.Group();
  plinth.position.set(lowTideSwitch.x, doors[0].y, lowTideSwitch.z);
  panelsGroup.add(plinth);
  addMesh(drum, '#281d25', 0, .40, 0, .24, .80, .24, plinth);
  addMesh(drum, brass, 0, .81, 0, .26, .028, .26, plinth);
  const bongPivot = new T.Group();
  bongPivot.position.set(0, .825, 0);
  plinth.add(bongPivot);
  bongPivot.add(glass.bong(2));

  // Hidden switch in Velvet Vice: an ornate brass wall ring beside the tunnel door.
  const ringMount = new T.Group();
  ringMount.position.set(cellarSwitch.x, cellarSwitch.y, cellarSwitch.z);
  ringMount.rotation.y = Math.PI / 2;
  panelsGroup.add(ringMount);
  box(0, 0, -.02, .18, .24, .04, basalt, ringMount);
  addMesh(drum, brass, 0, .03, .01, .045, .045, .045, ringMount).rotation.x = Math.PI / 2;
  const ringPivot = new T.Group();
  ringPivot.position.set(0, .03, .02);
  ringMount.add(ringPivot);
  const pullRing = addMesh(hoop, brass, 0, -.09, 0, .09, .09, .09, ringPivot);
  pullRing.rotation.z = Math.PI / 2;

  // --- 2. Two descending corridors ---
  for (const corridor of corridors) {
    const pts = corridor.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const horiz = Math.hypot(dx, dz);
      const len = Math.hypot(horiz, dy);
      const yaw = Math.atan2(dx, dz);
      const slope = Math.atan2(dy, horiz);

      const seg = new T.Group();
      seg.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      seg.rotation.y = yaw;
      shell.add(seg);

      // Sloped floor and ceiling
      const floorSlab = box(0, -.08, 0, halfWidth * 2 + .24, .16, len + .24, basalt, seg);
      floorSlab.rotation.x = -slope;
      const ceilSlab = box(0, ceiling + .08, 0, halfWidth * 2 + .36, .16, len + .24, basalt, seg);
      ceilSlab.rotation.x = -slope;

      // Side walls (tall enough to cover vertical drop)
      const wallH = ceiling + Math.abs(dy) * .5 + .4;
      for (const s of [-1, 1]) {
        const wMesh = box(s * (halfWidth + .09), ceiling / 2, 0, .18, wallH, len + .3, slate, seg);
        wMesh.rotation.x = -slope;
        // Glowing floor guide strip and brass handrail
        const strip = box(s * (halfWidth - .02), .09, 0, .035, .035, len, teal, seg);
        strip.rotation.x = -slope;
        const rail = box(s * (halfWidth - .08), .96, 0, .045, .045, len, brass, seg);
        rail.rotation.x = -slope;
      }

      // Ribbed stone arches & warm sconce lights spaced along the passage
      const ribs = Math.max(1, Math.floor(len / 2.6));
      for (let r = 0; r <= ribs; r++) {
        const t = (r + .5) / (ribs + 1) - .5;
        const rz = t * len;
        const ry = t * dy;
        for (const s of [-1, 1]) {
          box(s * (halfWidth - .02), ry + ceiling / 2, rz, .11, ceiling, .14, stone, seg);
          box(s * (halfWidth - .08), ry + 1.85, rz, .04, .28, .05, r % 2 === 0 ? gold : teal, seg);
        }
        box(0, ry + ceiling - .06, rz, halfWidth * 2, .12, .14, stone, seg);
      }

      // On the long ramp segment, add subtle brass traction strips and two corridor point lights
      if (Math.abs(dy) > 1) {
        const treads = Math.floor(len / .65);
        for (let k = 0; k < treads; k++) {
          const t = (k + .5) / treads - .5;
          box(0, t * dy + .01, t * len, halfWidth * 1.65, .016, .045, k % 3 === 0 ? brass : stone, seg);
        }
        for (const frac of [-.28, .28]) {
          const lx = a.x + dx * (.5 + frac), ly = a.y + dy * (.5 + frac) + 2.15, lz = a.z + dz * (.5 + frac);
          addLight('#68b8ff', 6.5, 9, 1.8, lx, ly, lz);
        }
      }
    }

    // Seal every bend and slope transition so no outer-corner wedges ever show through.
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1], p = pts[i], next = pts[i + 1];
      const u0x = p.x - prev.x, u0z = p.z - prev.z, l0 = Math.hypot(u0x, u0z) || 1;
      const u1x = next.x - p.x, u1z = next.z - p.z, l1 = Math.hypot(u1x, u1z) || 1;
      const d0x = u0x / l0, d0z = u0z / l0, d1x = u1x / l1, d1z = u1z / l1;
      const cross = d0x * d1z - d0z * d1x;
      // Enlarged floor & ceiling discs cover the outer miter corner.
      addMesh(drum, basalt, p.x, p.y - .08, p.z, halfWidth + .55, .18, halfWidth + .55);
      addMesh(drum, basalt, p.x, p.y + ceiling + .08, p.z, halfWidth + .55, .18, halfWidth + .55);
      if (Math.abs(cross) > .02) {
        // Horizontal bend: bridge the two outer wall endpoints flush with the passage.
        const s = cross > 0 ? 1 : -1;
        const n0x = s * d0z, n0z = -s * d0x;
        const n1x = s * d1z, n1z = -s * d1x;
        const wOff = halfWidth + .09;
        const c0x = p.x + n0x * wOff, c0z = p.z + n0z * wOff;
        const c1x = p.x + n1x * wOff, c1z = p.z + n1z * wOff;
        const bx = c1x - c0x, bz = c1z - c0z, blen = Math.hypot(bx, bz);
        const cap = new T.Group();
        cap.position.set((c0x + c1x) / 2, p.y + ceiling / 2, (c0z + c1z) / 2);
        cap.rotation.y = Math.atan2(bx, bz);
        shell.add(cap);
        box(0, 0, 0, .24, ceiling + .4, blen + .38, slate, cap);
      } else {
        // Vertical slope transition: add vertical side collars to close tilted wall wedges.
        const col = new T.Group();
        col.position.set(p.x, p.y + ceiling / 2, p.z);
        col.rotation.y = Math.atan2(d1x, d1z);
        shell.add(col);
        for (const s of [-1, 1]) box(s * (halfWidth + .10), 0, 0, .22, ceiling + .9, .95, slate, col);
      }
    }

    // End wall behind the doorway (either side of the narrow frame)
    const d = corridor.door;
    const endWall = new T.Group();
    endWall.position.set(d.x + d.nx * .08, d.y, d.z + d.nz * .08);
    endWall.rotation.y = Math.atan2(d.nx, d.nz);
    shell.add(endWall);
    const wing = Math.max(.05, halfWidth - d.half);
    for (const s of [-1, 1]) {
      box(s * (d.half + wing / 2), ceiling / 2, 0, wing + .16, ceiling + .2, .16, slate, endWall);
    }
    box(0, d.height + (ceiling - d.height) / 2, 0, halfWidth * 2 + .2, ceiling - d.height + .15, .16, slate, endWall);

    // Subtle entrance sign on the tunnel side of each door
    const signTex = kit.sign(corridor.name.toUpperCase(), '#c7f6ee', '#111b2a', 360);
    const signMesh = face(
      d.x + d.nx * .19, d.y + d.height + .42, d.z + d.nz * .19,
      1.05, .25, signTex, shell
    );
    signMesh.rotation.y = Math.atan2(d.nx, d.nz);
    signMesh.material.toneMapped = false;
  }

  // --- 3. Hexagonal Underground Observatory ---
  const obs = new T.Group();
  obs.position.set(hub.x, hubY, hub.z);
  shell.add(obs);

  // Hexagonal floor slab + inlaid astrolabe carpet/disc
  const hexGeo = new T.CylinderGeometry(radius + .25, radius + .25, .24, 6);
  const hexFloor = new T.Mesh(hexGeo, solid(basalt));
  hexFloor.position.set(0, -.12, 0);
  hexFloor.rotation.y = -heading + Math.PI / 6;
  obs.add(hexFloor);

  const floorTex = floorTexture(sprite);
  floorTex.magFilter = T.LinearFilter;
  floorTex.anisotropy = 4;
  const floorDisc = new T.Mesh(
    new T.CircleGeometry(apothem - .08, 48),
    new T.MeshStandardMaterial({ map: floorTex, roughness: .42, metalness: .22 })
  );
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = .008;
  obs.add(floorDisc);

  // Six hexagonal walls (k=0 and k=3 have corridor arches; others are solid panelled walls)
  const sideLen = radius; // regular hexagon side length equals circumradius
  for (let k = 0; k < 6; k++) {
    const a = heading + k * Math.PI / 3;
    const nx = Math.cos(a), nz = Math.sin(a);
    const wallGroup = new T.Group();
    wallGroup.position.set(nx * apothem, 0, nz * apothem);
    // Local +Z points inward toward the hub centre
    wallGroup.rotation.y = Math.atan2(-nx, -nz);
    obs.add(wallGroup);

    const isGate = k === 0 || k === 3;
    if (isGate) {
      const sideW = (sideLen - halfWidth * 2) / 2;
      for (const s of [-1, 1]) {
        box(s * (halfWidth + sideW / 2), wallHeight / 2, -.12, sideW + .12, wallHeight, .24, slate, wallGroup);
        box(s * (halfWidth + .06), ceiling / 2, .02, .14, ceiling + .1, .16, brass, wallGroup);
        box(s * (halfWidth + .01), ceiling / 2, .09, .028, ceiling - .12, .025, teal, wallGroup);
      }
      const headH = wallHeight - ceiling;
      box(0, ceiling + headH / 2, -.12, halfWidth * 2 + .2, headH + .05, .24, slate, wallGroup);
      box(0, ceiling + .05, .02, halfWidth * 2 + .24, .12, .18, brass, wallGroup);
      const label = k === 0 ? 'LOW TIDE' : 'VELVET VICE';
      const plaque = face(0, ceiling + .36, .03, 1.45, .32, kit.sign(label, '#f4d38b', '#121828', 360), wallGroup);
      plaque.material.toneMapped = false;
    } else {
      box(0, wallHeight / 2, -.12, sideLen + .14, wallHeight, .24, slate, wallGroup);
      // Recessed vertical panels & glowing constellation ribs
      for (let p = -2; p <= 2; p++) {
        box(p * 1.32, wallHeight / 2, .01, .95, wallHeight - .72, .06, stone, wallGroup);
        if (Math.abs(p) === 1) {
          box(p * 1.32, wallHeight / 2, .048, .03, wallHeight - 1.1, .025, violet, wallGroup);
        }
      }
      box(0, .14, .03, sideLen, .26, .1, basalt, wallGroup);
      box(0, .28, .06, sideLen - .4, .025, .03, brass, wallGroup);
    }

    // Upper cornice beam & soft cyan cove lighting along every wall
    box(0, wallHeight - .08, .06, sideLen + .16, .18, .22, stone, wallGroup);
    box(0, wallHeight - .18, .12, sideLen - .3, .032, .032, gold, wallGroup);
    box(0, wallHeight + .03, .14, sideLen - .3, .035, .035, teal, wallGroup);

    // Triangular pendentive spandrel bridging the hexagonal corner to the circular dome ring
    const c = corners[k];
    const cx = c.x - hub.x, cz = c.z - hub.z;
    addMesh(drum, brass, cx * .97, wallHeight / 2, cz * .97, .16, wallHeight, .16, obs);
    addMesh(drum, basalt, cx * .97, wallHeight + .06, cz * .97, .24, .22, .24, obs);
  }

  // Circular dome cornice ring & spandrel deck closing the corners between hexagon and dome
  const deckGeo = new T.RingGeometry(apothem - .15, radius + .35, 6);
  const deck = new T.Mesh(deckGeo, solid(basalt));
  deck.rotation.x = Math.PI / 2;
  deck.rotation.z = heading - Math.PI / 6;
  deck.position.y = wallHeight + .01;
  obs.add(deck);
  const cornice = addMesh(hoop, brass, 0, wallHeight, 0, apothem - .08, apothem - .08, apothem - .08, obs);
  cornice.rotation.x = Math.PI / 2;

  // --- 4. Domed Ceiling with Animated Universe Projection ---
  const universeMat = makeUniverseMaterial(T, kit.materials?.['observatory-sky']);
  const domeGeo = new T.SphereGeometry(apothem, 48, 28, 0, tau, 0, Math.PI / 2);
  const dome = new T.Mesh(domeGeo, universeMat);
  dome.position.set(hub.x, hubY + wallHeight, hub.z);
  dome.scale.set(1, domeRise / apothem, 1);
  dome.name = 'The Deep · celestial dome';
  dynamic.add(dome);

  // --- 5. Central Planetarium Projector & Rotating Armillary Orrery ---
  const dais = new T.Group();
  dais.position.set(hub.x, hubY, hub.z);
  shell.add(dais);
  addMesh(drum, basalt, 0, .09, 0, 1.05, .18, 1.05, dais);
  addMesh(drum, brass, 0, .19, 0, .96, .03, .96, dais);
  addMesh(drum, stone, 0, .48, 0, .58, .58, .58, dais);
  addMesh(drum, brass, 0, .82, 0, .46, .12, .46, dais);
  addMesh(drum, copper, 0, 1.08, 0, .24, .44, .24, dais);
  const ringBase = addMesh(hoop, teal, 0, .21, 0, .92, .92, .92, dais);
  ringBase.rotation.x = Math.PI / 2;

  // Rotating brass armillary rings & glowing star-lens core
  const orrery = new T.Group();
  orrery.position.set(hub.x, hubY + 1.56, hub.z);
  dynamic.add(orrery);
  const ring1 = addMesh(hoop, brass, 0, 0, 0, .52, .52, .52, orrery);
  const ring2 = addMesh(hoop, copper, 0, 0, 0, .41, .41, .41, orrery);
  const ring3 = addMesh(hoop, gold, 0, 0, 0, .29, .29, .29, orrery);
  addMesh(ball, lit('#9bf8ff'), 0, 0, 0, .14, .14, .14, orrery);

  // Soft upward projector light cone
  const coneGeo = new T.ConeGeometry(apothem * .82, wallHeight + domeRise - 1.7, 32, 1, true);
  const coneMat = new T.MeshBasicMaterial({
    color: '#5aa6ff', transparent: true, opacity: .055,
    side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending
  });
  const beam = new T.Mesh(coneGeo, coneMat);
  beam.position.set(hub.x, hubY + 1.56 + (wallHeight + domeRise - 1.7) / 2, hub.z);
  beam.rotation.x = Math.PI;
  dynamic.add(beam);

  // --- 6. Four Reclining Observatory Loungers ---
  for (const l of loungers) {
    const bed = new T.Group();
    bed.position.set(l.x, hubY, l.z);
    // Local +Z points toward the hub centre
    bed.rotation.y = Math.atan2(-l.out.x, -l.out.z);
    shell.add(bed);
    box(0, .18, 0, .74, .12, 1.82, basalt, bed);
    box(0, .26, 0, .78, .035, 1.86, brass, bed);
    box(0, .35, .14, .68, .15, 1.38, velvet, bed);
    // Reclined backrest at the outer (-Z) end so you gaze up at the dome
    const back = box(0, .58, -.68, .68, .14, .66, velvet, bed);
    back.rotation.x = .68;
    const bolster = addMesh(drum, brass, 0, .78, -.88, .08, .64, .08, bed);
    bolster.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      box(s * .35, .10, -.76, .06, .20, .06, brass, bed);
      box(s * .35, .10, .76, .06, .20, .06, brass, bed);
    }
  }

  // Observatory lighting (kept on root scene so toggling root.visible never recompiles shaders)
  addLight('#74b8ff', 14, 14, 1.6, hub.x, hubY + 2.4, hub.z);
  addLight('#a66eff', 10, 16, 1.5, hub.x, hubY + wallHeight + 2.2, hub.z);
  addLight('#ffbd73', 6, 8, 2, hub.x, hubY + 1.2, hub.z);

  batchStaticScenery(T, shell);
  root.visible = false;

  let clock = 0, bongTap = 0, ringTap = 0;
  function update(dt, locks, inside, anyNear, reduced) {
    // Animate sliding doors
    for (const door of doors) {
      const leaf = doorLeaves[door.id];
      const target = locks[door.id].open ? 1 : 0;
      if (leaf.travel !== target) {
        const delta = reduced ? 1 : Math.max(0, dt) / 1.05;
        leaf.travel = target ? Math.min(1, leaf.travel + delta) : Math.max(0, leaf.travel - delta);
        const p = Math.min(1, leaf.travel / .22);
        const s = Math.max(0, (leaf.travel - .18) / .82);
        const pocket = .26 * p * p * (3 - 2 * p);
        const slide = (leaf.half * 2 + .18) * s * s * (3 - 2 * s);
        leaf.leaf.position.x = leaf.baseX + leaf.nx * pocket + leaf.slideX * slide;
        leaf.leaf.position.z = leaf.baseZ + leaf.nz * pocket + leaf.slideZ * slide;
      }
    }

    // Subtle mechanical tilt on the decoy bong and wall ring when pressed
    bongTap = Math.max(0, bongTap - dt);
    ringTap = Math.max(0, ringTap - dt);
    bongPivot.rotation.x = reduced ? 0 : -.26 * Math.sin(Math.PI * bongTap / .42);
    ringPivot.rotation.x = reduced ? 0 : .42 * Math.sin(Math.PI * ringTap / .42);

    const anyOpen = doorLeaves.lowTide.travel > 0 || doorLeaves.cellar.travel > 0;
    root.visible = inside || (anyOpen && anyNear);
    for (const { light, base } of lights) light.intensity = root.visible ? base : 0;
    if (!root.visible) return;

    if (!reduced) clock += dt;
    universeMat.uniforms.uTime.value = clock;
    ring1.rotation.set(clock * .28, clock * .41, .35);
    ring2.rotation.set(-clock * .36, .6, clock * .24);
    ring3.rotation.set(.8, -clock * .52, clock * .31);
    coneMat.opacity = reduced ? .055 : .048 + .016 * Math.sin(clock * 1.1);
  }

  function nudge(doorId) {
    if (doorId === 'lowTide') bongTap = .42;
    else ringTap = .42;
  }

  return {
    root, panelsGroup, latches, update, nudge,
    doorTravel(id) { return doorLeaves[id].travel; }
  };
}
