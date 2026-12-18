import { tunnelMouth, tunnelBay, tunnelSeam } from './tunnels.js?v=through';

// District 07. All measurements use the same metre grid as the shop interiors.
// The painted panes are packed into one atlas; each one has its own sills,
// mullions, reflected colour and interior. Geometry, not a backdrop, supplies
// the parallax, the setbacks and the shadows between different buildings.
function paneAtlas(T, sprite, random) {
  const map = sprite(1536, 1024, ctx => {
    const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const gradient = (y, h, a, b) => {
      const ink = ctx.createLinearGradient(0, y, 0, y + h);
      ink.addColorStop(0, a); ink.addColorStop(1, b);
      return ink;
    };
    const paint = [
      ['#0b1826', '#204354', '#344c5a'],
      ['#101528', '#282448', '#483a64'],
      ['#1c3343', '#44798a', '#84d1df'],
      ['#20364a', '#3376a0', '#a2ecff'],
      ['#215057', '#4fa39c', '#d9fff1'],
      ['#473040', '#cd7355', '#ffdfa0'],
      ['#302248', '#a44671', '#ffa4af'],
      ['#6c402f', '#de9b69', '#fff4ce'],
    ];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 16; col++) {
        ctx.save(); ctx.translate(col * 96, row * 128);
        const [night, glass, lamp] = paint[row], blind = col % 4 === 1;
        const top = col < 8 ? 18 : 8, foot = col < 8 ? 95 : 110;
        rect(0, 0, 96, 128, gradient(0, 128, '#0c1926', '#223043'));
        rect(0, 0, 3, 128, '#0a1019'); rect(5, 2, 1, 125, '#374959');
        rect(6, top - 5, 86, foot - top + 10, '#060f1b');
        rect(10, top, 79, foot - top, gradient(top, foot - top, glass, night));
        rect(11, top + 2, 77, 4, night);
        if (row > 1) {
          rect(14, top + 6, 70, 2, lamp);
          if (col % 3 === 0) {
            rect(42, top + 6, 2, 16, night); rect(36, top + 22, 15, 3, lamp);
            rect(31, top + 25, 25, 2, lamp + '84');
          }
        }
        // Reflected towers, blinds and an irregular silhouette of desks and partitions.
        for (let i = 0; i < 4; i++) {
          const x = 11 + Math.floor(random() * 65), h = 7 + Math.floor(random() * 24);
          rect(x, foot - h, 4 + random() * 8, h, '#0c142477');
          if (i % 2) rect(x + 1, foot - h + 2, 3, 2, lamp + '70');
        }
        rect(16 + (col * 17) % 35, top + 2, 7 + random() * 19, foot - top - 4, '#0710203d');
        if (blind) for (let y = top + 10; y < foot - 16; y += 6) rect(10, y, 79, 3, '#07101f85');
        if (col % 3 !== 1) rect(col % 2 ? 34 : 55, top, 3, foot - top, '#101a29');
        rect(10, foot - 6, 79, 5, '#0e192577');
        rect(6, foot + 4, 86, 2, '#405361');
        rect(6, foot + 7, 86, 3, '#0e1622');
        if (col < 8) for (let y = foot + 14; y < 122; y += 4) rect(13, y, 65, 2, '#101b29');
        for (let i = 0; i < 18; i++) rect(5 + random() * 86, 2, 1, random() * 122, '#bbdeff09');
        ctx.restore();
      }
    }
  });
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  return map;
}

// Hand-drawn tube work. No platform font is needed for the game glyphs.
function neonBlade(ctx, koi) {
  const aqua = '#43ffed', pink = '#ff285f', amber = '#ff7f39';
  const base = ctx.createLinearGradient(0, 0, 256, 1024);
  base.addColorStop(0, koi ? '#082e40' : '#370e29');
  base.addColorStop(.48, '#090f22');
  base.addColorStop(1, koi ? '#183040' : '#2e1429');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 1024);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  function tube(color, width, draw) {
    ctx.beginPath(); draw();
    ctx.strokeStyle = ctx.shadowColor = color;
    ctx.shadowBlur = width * 2.6; ctx.lineWidth = width;
    ctx.stroke(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fffbef';
    ctx.lineWidth = width * .34; ctx.stroke();
  }
  const line = (color, width, ...points) => tube(color, width, () => {
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  });
  const ring = (x, y, r, color, width) => tube(color, width, () => ctx.arc(x, y, r, 0, 2 * Math.PI));
  const ink = koi ? aqua : pink;
  for (const x of [13, 243]) {
    line(ink, 5, x, 59, x, 882);
    for (let i = 0; i < 3; i++) line(ink, 4, x, 904 + 20*i, x, 912 + 20*i);
  }
  if (koi) {
    // A carp against a rising solar disc, with a split tail and ripples.
    const sun = ctx.createLinearGradient(0, 122, 0, 354);
    sun.addColorStop(0, '#ffc15c'); sun.addColorStop(.62, '#ff4f36'); sun.addColorStop(1, '#ed1254');
    ctx.fillStyle = sun; ctx.shadowColor = '#fa341e'; ctx.shadowBlur = 36;
    ctx.beginPath(); ctx.arc(128, 221, 91, 0, 2 * Math.PI); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#121e30';
    for (let i = 0; i < 6; i++) ctx.fillRect(24, 227 + 15 * i, 208, 2 + i);
    tube(aqua, 9, () => {
      ctx.moveTo(163, 263); ctx.bezierCurveTo(224, 303, 228, 392, 154, 483);
      ctx.bezierCurveTo(85, 570, 87, 594, 101, 643);
      ctx.bezierCurveTo(53, 589, 40, 538, 80, 450);
      ctx.bezierCurveTo(98, 401, 85, 318, 163, 263);
    });
    tube('#ffcb75', 8, () => {
      ctx.moveTo(101, 639); ctx.bezierCurveTo(143, 604, 191, 612, 213, 672);
      ctx.bezierCurveTo(190, 649, 137, 666, 120, 662);
      ctx.bezierCurveTo(157, 704, 164, 754, 138, 768);
      ctx.bezierCurveTo(135, 713, 72, 702, 101, 639);
    });
    ring(161, 310, 7, '#fff1b1', 6);
    tube(aqua, 6, () => {ctx.moveTo(117, 339);ctx.quadraticCurveTo(140, 381, 194, 362);});
    tube(amber, 7, () => {ctx.moveTo(101, 385);ctx.quadraticCurveTo(54, 359, 40, 438);ctx.lineTo(90, 409);});
    for (let i = 0; i < 4; i++) {
      tube(aqua, 5, () => {ctx.moveTo(118 - i*8, 402 + i*29);ctx.quadraticCurveTo(131 - i*9, 438 + i*28, 164 - i*16, 414 + i*29);});
    }
    for (let i = 0; i < 3; i++) {
      tube(aqua, 5, () => ctx.ellipse(128, 815 + i*20, 69 - i*14, 11, 0, 0, Math.PI*2));
    }
  } else {
    // A joystick and the vertically typeset katakana for "game".
    ring(113, 132, 36, amber, 14);
    line(aqua, 13, 123, 177, 137, 230);
    line(pink, 12, 66, 226, 187, 226, 208, 262, 44, 262, 66, 226);
    line(aqua, 9, 163, 201, 181, 201);
    line(pink, 15, 90, 342, 78, 384, 54, 414);
    line(pink, 15, 83, 379, 202, 379);
    tube(pink, 15, () => {ctx.moveTo(153, 386);ctx.quadraticCurveTo(150, 456, 87, 474);});
    line(pink, 10, 158, 323, 171, 343); line(pink, 10, 188, 317, 201, 337);
    line(pink, 15, 128, 536, 128, 650);
    line(pink, 15, 119, 716, 61, 839, 188, 823);
    line(pink, 15, 158, 765, 202, 851);
  }
  for (let i = 0; i < 2; i++) line(koi ? amber : aqua, 8, 80, 899 + 29*i, 128, 920 + 29*i, 176, 899 + 29*i);
  ctx.fillStyle = '#060e220f';
  for (let i = 0; i < 1024; i += 4) ctx.fillRect(0, i, 256, 1);
}

// Tiny local seed: rebuilding this street gives the same occupied rooms,
// independently of rain, traffic or the number of cabinets inside the arcade.
export function buildCity(T, scene, { box, wall, face, sprite, lit, obstacles }) {
  let seed = 0xdf74011;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const sides = [-1, 1];
  const rail = '#263d50', iron = '#11202d', ink = '#091522', steel = '#465d68', brass = '#ac6748';
  const ice = lit('#7df8ff'), fire = lit('#ff5347'), jade = lit('#42efcf'), rose = lit('#ff2868');
  const gold = lit('#ffbf66'), snow = lit('#c2ebff'), wire = lit('#091322');
  const glowClock = { value: 0 };
  const panes = paneAtlas(T, sprite, random);
  const positions = [], texcoords = [], colors = [], indices = [];

  // The ribbons also wrap around corners. Opaque quads slightly proud of
  // the structural shell let the much darker side elevations read as depth.
  function ribbon(x, y, z, width, height, heading, columns, floors, brightness, style) {
    const cos = Math.cos(heading), sin = Math.sin(heading);
    const bay = width / columns, storey = height / floors;
    const corner = [0, 1, 1, 0], level = [0, 0, 1, 1];
    for (let j = 0; j < floors; j++) {
      const colour = style === 2 ? 5 : (random() < .32 ? 4 : 3);
      const occupied = .09 + random() * .32;
      const ambient = brightness * (.70 + random() * .3);
      let row = 0;
      for (let i = 0; i < columns; i++) {
        if (!i || random() > .31) {
          row = random() < occupied ? (random() < .72 ? colour : 2 + Math.floor(random()*6))
            : (random() < .12 ? 2 : style === 2 ? 1 : 0);
        }
        const col = Math.floor(random() * 8) + (style === 0 ? 0 : 8);
        const first = positions.length / 3;
        const value = ambient * (row > 1 ? .72 + random()*.64 : .9);
        for (let c = 0; c < 4; c++) {
          const dx = (i + corner[c]) * bay - width / 2;
          const v = (j + level[c]) / floors;
          positions.push(x + dx*cos, y + height*v, z - dx*sin);
          texcoords.push((col + .018 + .964*corner[c]) / 16, 1 - (row + .018 + .964*(1-level[c])) / 8);
          const l = value * (.70 + v*.32);
          colors.push(l, l, l);
        }
        indices.push(first,first+1,first+2, first,first+2,first+3);
      }
    }
  }
  function beam(a, b, w, material, d = w) {
    const v = new T.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    const m = box((a[0]+b[0])*.5, (a[1]+b[1])*.5, (a[2]+b[2])*.5, w, v.length(), d, material);
    m.quaternion.setFromUnitVectors(up, v.normalize());
    return m;
  }
  const up = new T.Vector3(0, 1, 0);
  function antenna(x, y, z, h) {
    box(x, y+h*.24, z, .13, h*.48, .13, steel);
    box(x, y+h*.71, z, .051, h*.59, .051, rail);
    box(x, y+h, z, .093, .19, .093, fire);
    box(x, y+h*.44, z, .69, .07, .07, rail);
    box(x+.21, y+h*.51, z, .075, .63, .075, steel);
  }
  // z is the address of the front elevation, not the centre of the volume.
  function tower(x, z, width, depth, base, top, style, accent, back = false, distant = false) {
    const sign = back ? -1 : 1, height = top - base, centre = base + height/2, mid = z - sign*depth/2;
    const wallColor = [iron, '#112d3d', '#231d33'][style];
    const floors = Math.max(1, Math.round(height / (distant ? 2.9 : 2.36)));
    const bay = distant ? 2.2 : style === 1 ? 1.19 : 1.52;
    box(x, centre, mid, width, height, depth, wallColor);
    const side = x > 0 ? -1 : 1;
    ribbon(x, base+.07, z + sign*.018, width-.24, height-.14, back ? Math.PI : 0,
      Math.max(2, Math.round(width/bay)), floors, distant ? .69 : .85, style);
    ribbon(x+side*(width/2+.018), base+.07, mid, depth-.21, height-.14, side*Math.PI/2,
      Math.max(2, Math.round(depth/bay)), floors, distant ? .26 : .40, style);
    box(x, top, mid, width+.22, .22, depth+.22, rail);
    const edge = x + side*(width/2-.12);
    if (accent) {
      const length = height * (.31 + random() * .61);
      box(edge, top - length/2, z + sign*.07, distant ? .105 : .082, length, .12, accent);
      box(x, top-.19, z + sign*.07, width*.97, .058, .095, accent);
    }
    if (height > 7) {
      box(x - side*width*.18, top+.56, mid, width*.55, 1.07, depth*.66, wallColor);
      antenna(x - side*width*.29, top+1.1, mid, 1.35 + random()*3.5);
    }
    if (distant) return;
    const interval = style === 0 ? 1 : 3;
    for (let i = interval; i < floors; i += interval) {
      const y = base + height*i/floors;
      box(x, y, z + sign*.061, width+.07, .15, .30, rail);
      box(x, y-.11, z + sign*.089, width, .05, .25, ink);
      if (accent && i % 2) box(x+width*.28, y, z + sign*.223, width*.33, .041, .04, accent);
    }
    for (const dx of sides) {
      box(x + dx*width*.49, centre, z + sign*.11, .22, height, .23, iron);
      box(x + dx*width*.49, centre, z + sign*.24, .066, height, .052, steel);
    }
    if (style !== 0) {
      const spine = x - side*width*.33;
      box(spine, centre, z + sign*.175, width*.17, height, .53, wallColor);
      for (let i = -1; i <= 1; i++) {
        box(spine + i*.17, centre, z + sign*.46, .066, height, .12, i === 0 && accent ? accent : steel);
      }
    }
  }

  // The corridor opens over the lower roof of the arcade. Leave breathing
  // space between these silhouettes; a single unbroken wall hides the sky.
  for (const [x,z,w,h,style,accent] of [
    [-47,-20,10,39,0,null], [-38,-30,7,56,1,ice], [-28,-31,9,48,2,rose],
    [-18,-39,10,57,0,null], [-10,-35,6,34,1,ice], [-3,-42,7,29,2,null],
    [4,-37,4,36,1,null], [10,-32,6,50,1,fire], [18,-36,8,42,2,null],
    [28,-32,8,53,0,ice], [35,-24,6,46,1,rose], [47,-23,11,35,1,null],
    [-28,-13,6,28,2,rose], [-20,-19,7,33,1,null], [-13,-16,5,38,1,jade],
    [-7.5,-23,5,24,0,null], [.9,-26,5.5,17,0,null], [7.5,-23,5,27,2,rose],
    [15,-14,6,32,0,ice], [22,-19,7,37,1,fire], [32,-8,9,28,2,null],
  ]) tower(x,z,w,6,0,h,style,accent,false,true);
  for (const side of sides) {
    for (let i = 0; i < 5; i++) {
      const x = side*(22.8 + i*8.5);
      // No bare horizon when looking down either end of the carriageway.
      tower(x, .84 - (i%2)*1.7, 7.9, 7, 0, [20,14,29,25,18][i], i%3, i%2 ? rose : ice, false, i>1);
      tower(x, 15.6 + i%2, 8.25, 8, 0, [17,24,20,31,14][i], (i+1)%3, i%2 ? jade : fire, true, i>1);
    }
    // The cross-street tower straddles the tunnel roof, not the roadway.
    tower(side*60, 16, 6.4, 17, 6.04, 38.04, 1, rose, false, true);
  }
  // Recessed residential wings, staggered in plan and in height.
  tower(-14.27, .86, 6.69, 11, 4.46, 16.7, 1, jade);
  tower(-8.2, 1.36, 5.32, 11, 4.46, 11.82, 0, null);
  tower(-9.97, -4, 6.52, 6, 11.82, 26.2, 2, rose);
  tower(-3.77, -.3, 3.02, 8.5, 4.28, 9.33, 0, null);
  tower(3.87, -.83, 2.76, 8.23, 4.28, 10.09, 2, fire);
  tower(.05, -1.17, 4.97, 7.97, 4.08, 6.77, 0, null);
  tower(8.53, -.38, 4.63, 7.44, 4.81, 15.37, 2, rose);
  tower(14.41, -.97, 7.12, 6.36, 4.81, 20.5, 1, gold);
  tower(11.76, -7.88, 6.34, 5.88, 4.86, 29.6, 1, ice);

  // Behind the player: a continuous covered transit concourse with glazed
  // units, motorised shutters, cantilevered canopy and route displays.
  for (let i = -2; i <= 2; i++) {
    const x = i*7.36, z = 15.87 + Math.abs(i%2)*.32;
    tower(x, z, 7.33, 8.7, 4.1, [26,13.4,20,14,24][i+2], (i+3)%3, i%2 ? jade : rose, true);
    box(x, 2.06, z+3.2, 7.36, 4.12, 6.4, rail);
    box(x, 3.41, 15.23, 7.38, .31, 2.11, iron);
    box(x, 3.54, 14.13, 7.34, .075, .097, i%2 ? jade : rose);
    box(x, 3.26, 14.61, 5.66, .052, .13, snow);
    if (i%2) {
      for (let n = 0; n < 24; n++) box(x, .29 + n*.121, z-.08, 6.56, .064, .10, iron);
      for (let n = -2; n <= 2; n++) box(x+n*1.2, 1.48, z-.11, .05, 2.78, .13, rail);
    } else {
      ribbon(x, .33, z-.05, 6.62, 2.64, Math.PI, 6, 1, 1.03, 1);
      for (const dx of [-3.22, -1.18, 0, 1.18, 3.22]) box(x+dx, 1.55, z-.12, .11, 3.05, .21, steel);
      box(x, .32, z-.17, 6.62, .11, .04, jade);
    }
    for (const s of sides) {
      box(x+3.51*s, 1.61, 14.81, .23, 3.22, .34, rail);
      box(x+3.51*s, 1.98, 14.618, .061, 1.85, .046, i%2 ? jade : gold);
      beam([x+3.51*s,2.32,14.81], [x+2.96*s,3.31,14.81], .12, steel, .14);
    }
  }
  const station = sprite(1024, 160, ctx => {
    ctx.fillStyle = '#0b2230'; ctx.fillRect(0,0,1024,160);
    ctx.fillStyle = '#53f2d9'; ctx.fillRect(0,0,166,160);
    ctx.fillStyle = '#082035'; ctx.font = '900 86px Arial'; ctx.fillText('07',34,111);
    ctx.fillStyle = '#d0f3f2'; ctx.font = 'bold 77px Arial'; ctx.fillText('NIGHT LINE',207,106);
    ctx.strokeStyle = '#53f2d9'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(814,80); ctx.lineTo(964,80); ctx.moveTo(923,39); ctx.lineTo(964,80); ctx.lineTo(923,121); ctx.stroke();
  });
  station.magFilter = T.LinearFilter;
  const transit = face(0, 2.85, 14.64, 4.5, .7, station);
  transit.rotation.y = Math.PI; transit.material.toneMapped = false;
  box(0, 2.85, 14.74, 4.66, .79, .17, ink);
  const route = sprite(544, 384, ctx => {
    ctx.fillStyle = '#12283c'; ctx.fillRect(0,0,544,384);
    ctx.fillStyle = '#213f51';
    for (let y=0; y<11; y++) for(let x=0; x<16; x++) ctx.fillRect(x*36,y*36,31,31);
    ctx.lineCap='round'; ctx.lineJoin='round';
    const network = [
      ['#ff8260', [[24,206],[104,206],[178,132],[384,132],[450,66],[518,66]]],
      ['#53d9f1', [[92,351],[166,277],[307,277],[375,209],[375,55]]],
      ['#fadb74', [[53,73],[133,153],[133,218],[190,275],[461,275],[512,327]]],
      ['#ee5189', [[238,353],[238,228],[321,145],[321,65]]],
    ];
    for (const [color, stops] of network) {
      ctx.lineWidth=9; ctx.strokeStyle=color; ctx.beginPath();
      for (const [x,y] of stops) ctx.lineTo(x,y);
      ctx.stroke();
      for (const [x,y] of stops) {
        ctx.fillStyle='#0c1922'; ctx.strokeStyle='#cff5ee'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(x,y,7,0,Math.PI*2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.fillStyle='#0c1922';ctx.fillRect(0,0,544,42);
    ctx.fillStyle='#bff1ed';ctx.font='bold 22px monospace';ctx.fillText('07   /   NIGHT LINE',18,28);
    for(let i=0;i<4;i++){ctx.fillStyle=network[i][0];ctx.fillRect(401+i*28,14,21,12);}
  });
  route.magFilter = T.LinearFilter;
  for (const s of sides) {
    const x = s * 6.26;
    box(x,1.91,15.94,2.42,1.72,.26,iron);
    const diagram = face(x,1.91,15.80,2.27,1.59,route);
    diagram.rotation.y=Math.PI; diagram.material.toneMapped=false;
    box(x,2.81,15.83,2.55,.064,.13,snow);
    for (const dx of [-1.35,-.45,.45,1.35]) {
      box(x+dx,.51,15.29,.86,.092,.57,steel);
      box(x+dx,.77,15.59,.86,.49,.09,rail).rotation.x=.135;
      box(x+dx,.515,14.992,.82,.032,.034,jade);
    }
    for (const dx of [-1.15,1.15]) {
      box(x+dx,.26,15.34,.13,.48,.19,iron);
      box(x+dx,.088,15.34,.23,.08,.56,steel);
    }
  }

  // The loop has its own wayfinding mark, paired with the station lightbox.
  const loop = sprite(1024, 192, ctx => {
    ctx.fillStyle = '#09192b'; ctx.fillRect(0,0,1024,192);
    ctx.strokeStyle = '#56f2d5'; ctx.lineWidth = 5; ctx.strokeRect(8,8,1008,176);
    ctx.beginPath(); ctx.moveTo(133,96);
    ctx.bezierCurveTo(242,-59,242,251,133,96);
    ctx.bezierCurveTo(24,-59,24,251,133,96);
    ctx.lineWidth = 15; ctx.stroke();
    ctx.fillStyle = '#ccfbff'; ctx.font = '900 95px Arial, sans-serif';
    ctx.fillText('STREET LOOP',267,130,706);
  });
  loop.magFilter = T.LinearFilter;
  // Each tunnel is one half of the same passage. Both sleeves finish just
  // past the join so a camera grazing the centre line never exposes a crack.
  const bays = 2, boreLength = tunnelSeam-tunnelMouth+.12;
  for (const s of sides) {
    const x = s*tunnelMouth, z = 9.1, accent = s < 0 ? ice : gold;
    const mid = x+s*boreLength/2;
    box(x+s*1.65,6.96,z,3.3,3.29,16.85,iron);
    ribbon(x-s*.025,5.99,z,14.65,2.17,-s*Math.PI/2,12,1,.84,1);
    box(x,8.16,z,.38,.19,16.83,steel);
    box(x-s*.21,8.18,z,.06,.066,16.59,accent);
    box(mid,5.68,z-.625,boreLength,.72,12.82,iron);
    box(x-s*.09,5.51,z-.625,.33,.46,12.58,rail);
    box(x-s*.29,4.52,z,.19,1,5.14,iron);
    const sign = face(x-s*.397,4.52,z,4.99,.935,loop);
    sign.rotation.y = -s*Math.PI/2; sign.material.toneMapped = false;
    box(s*tunnelSeam,5.14,z-.625,.14,.12,11.48,jade);
    // The reverse of each overhead sign is visible from the other end, too.
    const arrival = sprite(1024,192,ctx=>{
      const tint = s<0 ? '#80fff4' : '#ffcc77';
      ctx.fillStyle='#081924';ctx.fillRect(0,0,1024,192);
      ctx.strokeStyle=tint;ctx.lineWidth=6;ctx.strokeRect(6,6,1012,180);
      ctx.fillStyle=tint;ctx.fillRect(21,22,150,148);
      ctx.textAlign='center';ctx.fillStyle='#0b1c27';ctx.font='900 117px Arial';
      ctx.fillText(s<0?'W':'E',96,138);
      ctx.fillStyle='#effdff';ctx.font='900 105px Arial';
      ctx.fillText('NEON QUAY',542,135,629);
      ctx.fillStyle=tint;
      for(let i=0;i<2;i++){
        const y=65+i*42;
        ctx.beginPath();ctx.moveTo(884,y);ctx.lineTo(934,y+26);ctx.lineTo(984,y);
        ctx.lineTo(984,y+21);ctx.lineTo(934,y+47);ctx.lineTo(884,y+21);ctx.fill();
      }
    });
    arrival.magFilter=T.LinearFilter;
    const inward=face(x-s*.184,4.52,z,4.99,.935,arrival);
    inward.rotation.y=s*Math.PI/2;inward.material.toneMapped=false;
    for(const support of [-1.71,1.71])box(x-s*.29,5.155,z+support,.056,.38,.068,steel);
    for (const side of sides) {
      const post = z + (side < 0 ? -6.4 : 5.15);
      box(mid,2.75,post+side*1.21,boreLength,5.5,2.08,iron);
      box(x,2.62,post+side*.81,.61,5.24,1.76,rail);
      box(x-s*.335,1.95,post+side*.23,.09,3.82,.13,accent);
      for (let segment=0;segment<8;segment++) {
        const tint=new T.Color(accent.color).lerp(jade.color,segment/7);
        box(x+s*(segment+.5)*boreLength/8,.79,post+side*.09,boreLength/8+.002,.085,.16,lit(tint.getHex()));
      }
      box(s*tunnelSeam,2.59,post, .16,5.18,.32,rail);
      box(s*tunnelSeam,2.59,post-side*.18,.11,5.18,.055,jade);
      // Inlaid guide lights and paired chevrons stay outside both traffic lanes.
      const path = side < 0 ? 4.9 : 13.05;
      box(mid,.033,side<0?5.69:12.53,boreLength,.009,.038,accent);
      for (let i=-2; i<bays; i++) {
        const px = x+s*(i+.5)*tunnelBay;
        if(i<0) {
          for (const dx of [-.34,0]) for (const arm of sides) {
            box(px+s*dx,.037,path+arm*.15,.07,.012,.405,accent).rotation.y=-s*arm*.65;
          }
        } else {
          for(const offset of [-1,0,1])for(const edge of [-1,1]){
            box(px+offset*1.36,.037,path+edge*.57,.48,.012,.038,i?jade:accent);
          }
        }
      }
      for (let i=0;i<bays;i++) {
        const px=x+s*i*tunnelBay;
        box(px,5.17,z+side*2.38,1.67,.085,.27,i%2 ? gold : snow);
        box(px,1.1,post-side*.24,.56,.17,.08,gold);
        const a=[px,3.64,post-side*.02], b=[px,5.28,post-side*1.7];
        beam(a,b,.36,rail,.42);
        for (const offset of [-.204,.204]){
          beam([a[0]+offset,a[1]-.04,a[2]],[b[0]+offset,b[1]-.04,b[2]],.075,accent);
        }
        box(px,2.03,post,.43,4.03,.44,rail);
        box(px,5.24,z+side*2.38,1.89,.11,1.53,steel);
      }
      const lane=z+side*1.69;
      box(x-s*.29,5.04,lane,.12,.29,.087,steel);
      box(x-.31*s,5.46,lane,.22,.82,1.69,ink);
      for (const arm of sides) {
        beam([x-.44*s,5.28,lane],[x-.44*s,5.63,lane+arm*.41],.104,jade);
      }
      for(let i=0;i<8;i++) {
        box(x-.33*s,.38+i*.37,post+side*1.13,.086,.17,.85,i%2?ink:brass).rotation.x=side*.27;
      }
    }
    // Shuttered loading bays close the gap between shop and tunnel jamb.
    box(s*22.43,1.98,1.62,9.64,3.96,.2,ink);
    box(s*22.43,.12,1.74,9.64,.24,.24,rail);
    for (const dx of [21.035,24.085]) {
      box(s*dx,1.68,1.74,2.78,2.88,.09,rail);
      for (let i=0; i<14; i++) box(s*dx,.36+i*.2,1.79,2.76,.033,.028,iron);
      box(s*dx,3.33,1.78,1.64,.052,.09,snow);
    }
    for (const dx of [19.51,22.56,25.61]) {
      box(s*dx,2.36,1.50,.31,4.72,.64,rail);
      box(s*dx,2.63,1.84,.067,3.39,.074,accent);
      box(s*dx,2.35,15.02,.32,4.7,1.22,rail);
      box(s*dx,2.41,14.38,.071,4.16,.06,rose);
    }
    box(s*22.47,4.16,1.54,8.99,.42,1.72,iron);
    box(s*22.47,4.17,2.43,8.98,.089,.112,accent);
    box(s*22.47,4.16,14.97,8.99,.42,1.95,iron);
    box(s*22.47,4.17,13.96,8.98,.089,.112,rose);
  }

  const facade = new T.BufferGeometry();
  facade.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  facade.setAttribute('uv', new T.Float32BufferAttribute(texcoords, 2));
  facade.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  facade.setIndex(indices);
  const glazing = new T.Mesh(facade, new T.MeshBasicMaterial({ map: panes, vertexColors: true, toneMapped: false }));
  glazing.name = 'District 07 / occupied windows';
  scene.add(glazing);

  // A stepped parapet joins the three arcade lofts to the existing fascia.
  // The central valley leaves a view of the trains and much taller skyline.
  box(0, 4.32, -3.67, 10.6, .35, 11.19, iron);
  box(0, 4.60, 1.84, 10.65, .20, .75, rail);
  box(0, 4.69, 2.24, 10.72, .042, .042, rose);
  for (const s of sides) {
    const sx = s*5.07;
    box(sx, 2.23, 2.09, .36, 4.39, .27, iron);
    box(sx-.11*s, 2.34, 2.244, .055, 4, .055, rose);
    box(sx, .29, 2.14, .42, .52, .34, rail);
    for (let i = 0; i < 6; i++) box(sx, 1.04+i*.12, 2.247, .17, .052, .062, i === 5 ? ice : steel);
    box(s*1.58, 1.44, 2.02, .092, 2.6, .22, rail);
    beam([s*1.58,2.33,2.17], [s*1.17,2.74,2.17], .093, iron, .081);
    beam([s*1.54,2.35,2.224], [s*1.22,2.67,2.224], .032, ice, .048);
    // Narrow folded metal edge profiles on both sides of the roller awning.
    for (let i=0; i<4; i++) {
      box(s*(4.15+i*.24), 4.645, 1.81, .096, .21, 1.04, ink);
    }
    for (const y of [4.94,5.16]) box(s*3.78, y, 1.11, 2.66, .116, .14, steel);
    for (let i = 0; i < 4; i++) {
      const x = s*(2.51+i*.82);
      box(x, 4.91, 1.10, .084, .68, .28, rail);
    }
    box(s*3.85, 5.66, .43, 2.87, .155, 2.62, iron);
    box(s*3.85, 5.63, 1.77, 2.82, .063, .061, s<0 ? jade : rose);
    beam([s*3.01,4.69,1.68], [s*3.69,5.6,1.68], .12, steel, .17);
    beam([s*4.91,4.69,1.68], [s*4.26,5.6,1.68], .12, steel, .17);
  }

  // Projection cassettes on the quieter storefront shade the glass above
  // the existing entrance. The cinema retains its original moon and crown.
  box(-11.55, 4.54, 1.22, 12.26, .25, 2.31, iron);
  box(-11.55, 4.56, 2.397, 12.19, .048, .056, jade);
  for (const x of [-17.34,-10.52,-6.38,-5.65]) {
    box(x, 2.24, 2.03, .18, 4.37, .21, rail);
    box(x, 2.32, 2.152, .052, 3.21, .032, jade);
    box(x, .37, 2.12, .29, .66, .26, iron);
  }
  box(-8.48, 4.02, 2.28, 4.42, .16, 1.39, iron);
  box(-8.48, 4.04, 2.994, 4.36, .043, .063, jade);
  for (const x of [-10.34,-6.62]) beam([x,4.46,2.09], [x,4.06,2.89], .054, steel);
  for (const y of [.76,3.34]) box(-13.56, y, 2.085, 6.06, .064, .095, jade);
  for (const s of sides) {
    const x = 12.075 + s*5.52;
    box(x, 2.41, 1.94, .18, 4.78, .18, brass);
    box(x, 2.65, 2.05, .055, 3.84, .055, gold);
    for (let i=0; i<3; i++) {
      const h = 2.63-i*.45, px = 12.075+s*(3.51+i*.31);
      box(px, 4.88+h/2, .67, .23, h, .51, iron);
      box(px, 4.88+h/2, .94, .076, h, .061, i === 1 ? gold : rose);
    }
  }

  // Service decks, grilles, lift ladders and real three-dimensional stair
  // flights. The handrails cast silhouettes in front of lit apartments.
  function landing(x, y, z, w) {
    box(x, y, z, w, .12, 1.03, iron);
    box(x, y+.065, z+.52, w, .045, .055, steel);
    for (let i = 0; i <= 8; i++) box(x+w*(i/8-.5), y+.43, z+.48, .038, .86, .038, rail);
    for (const dy of [.42,.87]) box(x, y+dy, z+.48, w+.03, .042, .045, steel);
    for (const s of sides) {
      const px = x+s*(w*.5-.12);
      beam([px,y-.53,z-.48], [px,y-.061,z+.44], .075, rail);
      box(px, y+.87, z, .046, .044, 1, rail);
    }
  }
  function fireEscape(x, first, z, rise, w, count) {
    for (let i = 0; i <= count; i++) {
      const y = first+i*rise;
      landing(x, y, z, w);
      if (i === count) continue;
      const left = i%2 ? 1 : -1;
      const a = x+left*w*.35, b = x-left*w*.35;
      for (let j = 0; j < 12; j++) {
        const f = (j+.5)/12;
        box(a+(b-a)*f, y+rise*f, z+.81, w*.064, .049, .69, rail);
      }
      for (const dz of [.49,1.12]) {
        for (const lift of [0,.72]) beam([a,y+lift,z+dz], [b,y+rise+lift,z+dz], lift ? .047 : .10, lift ? steel : iron);
      }
      for (let j=0; j<5; j++) box(a+(b-a)*j/4, y+rise*j/4+.36, z+1.12, .033, .72, .033, steel);
    }
  }
  fireEscape(-8.38, 4.92, 1.95, 2.39, 4.47, 2);
  fireEscape(8.43, 7.45, .25, 2.55, 3.92, 2);
  landing(.16, 6.65, -.55, 4.46);
  for (let i = 0; i < 7; i++) box(-1.58, 4.72+i*.29, .12, .58, .042, .059, steel);
  for (const x of [-1.86,-1.30]) box(x, 5.66, .12, .057, 2.31, .068, steel);
  // Inset ventilation cabinets. Repeated shared material and plane mold.
  const grille = sprite(256, 160, ctx => {
    ctx.fillStyle = '#445264'; ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#0c1826'; ctx.beginPath(); ctx.arc(83,80,68,0,Math.PI*2); ctx.fill();
    ctx.translate(83,80);
    for (let i=0; i<7; i++) {
      ctx.rotate(2*Math.PI/7); ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(72,-49,63,-4);
      ctx.quadraticCurveTo(42,16,0,0); ctx.fillStyle = '#263649'; ctx.fill();
    }
    ctx.strokeStyle = '#4d606a'; ctx.lineWidth = 2;
    for (let i=12; i<68; i+=8) {ctx.beginPath();ctx.arc(0,0,i,0,Math.PI*2);ctx.stroke();}
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle = '#101f2d';
    for (let i=0;i<14;i++) ctx.fillRect(169,16+i*9,69,5);
    ctx.fillStyle = '#85ffcb'; ctx.fillRect(226,139,10,6);
  });
  grille.magFilter = T.LinearFilter;
  const ventilation = new T.MeshBasicMaterial({map:grille,toneMapped:false});
  const grillePanel = new T.PlaneGeometry();
  function airUnit(x, y, z, s) {
    box(x, y, z, s*1.27, s*.83, s*.72, steel);
    const front = new T.Mesh(grillePanel, ventilation);
    front.position.set(x, y, z+.37*s); front.scale.set(1.21*s, .76*s, 1);
    scene.add(front);
    box(x, y-.46*s, z-.27*s, s*1.44, .093, s*1.32, iron);
    for (const k of sides) box(x+k*.51*s, y-.56*s, z, .071, .28*s, .55*s, rail);
  }
  for (const unit of [[-.44,5.23,-.51,.83],[.91,5.23,-.51,.83],[1.41,7.27,-1.21,.92],
    [-4,6.32,.33,1.08],[-3.15,8.34,.24,.72],[3.68,6.47,-.21,.92],[4.16,8.94,-.1,.88],
    [-11.84,5.96,1.32,.92],[-13.04,5.96,1.32,.92],[-15.02,9.72,1.34,1.12],
    [10.24,7.02,.036,.72],[14.23,9.37,-.43,1.21],[15.93,9.37,-.43,1.21]]) airUnit(...unit);
  for (const [x, bottom, top, z] of [[-11,4.61,14.72,1.18],[-2.49,4.69,9.24,.06],[4.95,5.53,10.13,-.25],[6.54,4.92,15.3,.1],[13.28,6.41,15.75,-.48]]) {
    for (const delta of [-.092,.092]) box(x+delta,(bottom+top)/2,z,.115,top-bottom,.12,delta<0 ? rail : brass);
    for(let y=bottom+.24;y<top;y+=1.05)box(x,y,z,.42,.069,.21,steel);
  }
  antenna(-2.97,9.43,-1.42,3.31);
  antenna(4.35,10.17,-1.23,2.17);

  function blade(x, y, z, width, height, angle, koi) {
    const group = new T.Group(); group.position.set(x,y,z); group.rotation.y=angle;
    scene.add(group);
    const frame = (dx, dy, dz, w, h, d, mat) => box(dx,dy,dz,w,h,d,mat,group);
    const edge = koi ? jade : rose;
    const top = y+height*.5;
    box(x,(top+4.57)*.5,1.49,.162,top-4.57,.19,rail);
    if (!koi) {
      for (const dy of [5.01,8.96]) beam([x,dy,1.48],[6.61,dy,-.23],.15,iron,.19);
    }
    frame(0,0,0,width+.17,height+.17,.38,iron);
    frame(0,0,.12,width+.081,height+.091,.19,steel);
    for (const s of sides) {
      frame(s*(width*.5+.075),0,.052,.041,height-.12,.097,edge);
      frame(0,s*(height*.5+.09),0,width+.22,.12,.53,rail);
      frame(0,s*(height*.5+.088),.271,width*.57,.036,.032,edge);
      const dy = y+s*height*.38;
      box(x,dy,(z+1.48)/2,.15,.14,z-1.48,rail);
      beam([x,dy+.49,1.56],[x,dy,z-.12],.075,steel);
    }
    const map=sprite(256,1024,ctx=>neonBlade(ctx,koi));
    map.magFilter=T.LinearFilter; map.anisotropy=4;
    const print=face(0,0,.223,width,height,map,group);
    print.material.toneMapped=false;
    // A soft traveling excitation in the tubes. No texture uploads or mesh
    // animation; only this clock changes after the rest of the city is batched.
    print.material.onBeforeCompile = shader => {
      shader.uniforms.districtTime = glowClock;
      shader.fragmentShader = 'uniform float districtTime;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', `#include <map_fragment>
        float phase = fract(vMapUv.y * 0.79 + districtTime * ${koi ? '0.24' : '0.34'});
        float pulse = 1.0 - smoothstep(0.0, 0.13, abs(phase - 0.5));
        diffuseColor.rgb *= 0.88 + 0.74 * pulse;
        if (vMapUv.y < 0.145) diffuseColor.rgb *= 0.7 + 0.65 * sin(phase * 6.2831853);`);
    };
    print.material.customProgramCacheKey = () => 'district-blade-' + koi;
  }
  blade(-5.52,7.02,2.86,1.08,4.38,.57,true);
  blade(5.78,7.24,2.72,1.05,4.40,-.53,false);

  // Recessed service riser closes the narrow space behind the cash machine.
  box(5.90, 2.38, 1.31, 1.20, 4.76, .83, iron);
  for (let i=0;i<9;i++) box(5.88,2.48+i*.21,1.79,1.02,.077,.13,rail);
  box(5.90, 4.73, 1.33, 1.23,.18,1.04,steel);
  box(-5.34, 2.28, 1.82, .19, 4.42, .31, iron);

  // Pavement furniture is confined to the kerb or the far wall. Keep the
  // two pedestrian tracks, the public doors and the ATM approach clear.
  for (const s of sides) {
    const x = s < 0 ? -10.87 : 13.36, z = 5.52;
    wall(x,.28,z,.32,.54,.32,iron);
    box(x, 2.65,z,.126,4.79,.13,rail);
    box(x, 1.02,z,.17,1.11,.19,steel);
    box(x, 1.34,z+.104,.086,.16,.03,gold);
    for(const y of [.56,.71]) box(x,y,z,.181,.064,.204,fire);
    beam([x,4.9,z],[x-s*.26,5.51,z+.87],.149,steel,.18);
    beam([x-s*.26,5.51,z+.87],[x-s*.39,5.51,z+1.96],.184,iron,.17);
    beam([x-s*.26,5.401,z+.88],[x-s*.386,5.401,z+1.88],.112,s<0?ice:gold,.107);
    box(x,4.16,z,.23,.18,.29,iron);
    box(x,4.15,z+.16,.18,.12,.059,rose);
    for (const xx of [s*2.06,s*2.79,s*9.54,s*16.07]) {
      box(xx,.36,5.55,.124,.66,.13,rail);
      box(xx,.69,5.55,.146,.07,.154,iron);
      box(xx,.59,5.55,.13,.07,.14,s<0?jade:gold);
      box(xx,.095,5.55,.19,.15,.19,iron);
      obstacles.push([xx-.083, xx+.083, 5.47, 5.63]);
    }
  }
  // Catenaries sag in three dimensions. A segmented shared mold keeps even
  // small clamps and the thinner parallel wires in a single static batch.
  function catenary(a,b,sag,width,clips=false) {
    const point = t => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t-4*sag*t*(1-t), a[2]+(b[2]-a[2])*t];
    let last = a;
    for (let i=1;i<=21;i++) {
      const next=point(i/21);
      beam(last,next,width,wire);
      if (clips && i%4 === 0) box(...next,.086,.12,.086,rail);
      last=next;
    }
  }
  for(let j=0;j<3;j++) {
    catenary([-11.1,12.83+j*.13,1.4],[6.52,10.73+j*.15,.49],1.31+j*.28,j===1?.039:.026,j===1);
    catenary([-5.59,8.97+j*.11,1.53],[4.91,9.92+j*.096,.64],1.13+j*.19,j===0?.036:.021,j===0);
    catenary([-14.4,12.62+j*.14,1.21],[-8.3,9.71+j*.10,15.91],1.33+j*.19,.047);
    catenary([13.7,10.31+j*.16,-.43],[8.29,11.62+j*.14,16.19],1.49+j*.35,.041);
  }
  catenary([-17.2,7.52,1.34],[-5.58,6.49,1.58],.93,.039,true);
  catenary([6.48,9.23,.27],[15.75,11.9,-.74],1.02,.033);
  catenary([-3.26,9.14,.29],[4.94,6.7,.36],1.21,.023);
  catenary([-4.35,9.16,.29],[4.94,6.86,.36],1.51,.037,true);

  // A short exposed section of elevated railway, disappearing into the
  // flanking towers. One independent instanced mesh carries the entire train.
  const track = new T.Group();
  track.position.set(0,16.48,-11.02); track.rotation.y=.151;
  scene.add(track);
  const bridge = (x,y,z,w,h,d,m) => box(x,y,z,w,h,d,m,track);
  bridge(0,0,0,23,.68,2.45,iron);
  bridge(0,.34,0,23.4,.23,2.63,rail);
  bridge(0,.29,1.35,23.4,.064,.06,ice);
  bridge(0,-.33,1.13,23.4,.083,.12,rail);
  for (let i=-11;i<=11;i++) {
    bridge(i,.024,1.26,.081,.54,.135,steel);
    if (i%3 === 0) bridge(i,-.35,1.22,.40,.086,.143,fire);
  }
  for (const s of sides) {
    bridge(s*8.59,-6.08,0,.98,11.89,1.41,iron);
    bridge(s*8.59,-.68,0,3.24,.61,2.29,rail);
    bridge(s*7.95,-1.69,0,.39,2.88,1.22,steel).rotation.z=s*.53;
    bridge(s*8.59,-4.4,.73,.08,5.4,.14,fire);
  }
  const cars = [];
  const carPart = (x,y,z,w,h,d,color,tilt=0) => {
    const matrix = new T.Matrix4().makeRotationZ(tilt);
    matrix.scale(new T.Vector3(w,h,d)); matrix.setPosition(x,y,z);
    cars.push([matrix,new T.Color(color)]);
  };
  for (let c=-1;c<=1;c++) {
    const x=c*5.91;
    carPart(x,1.44,0,5.73,1.68,1.85,'#275164');
    carPart(x,1.61,.94,5.63,1.00,.04,'#08172d');
    carPart(x,2.29,0,5.43,.18,1.71,'#7293a0');
    carPart(x,2.08,.984,5.68,.083,.07,'#ff5055');
    carPart(x,.86,.935,5.74,.092,.066,'#ff9e59');
    carPart(x,.61,.02,5.01,.29,1.57,'#101523');
    for (let i=-3;i<=3;i++) {
      const xx=x+i*.78;
      carPart(xx,1.57,.974,.62,.62,.04,i%2 ? '#71c9d5':'#93e8e9');
      carPart(xx,1.81,1.001,.61,.051,.02,'#ecfff7');
      if(i%2)carPart(xx+.086,1.376,1.003,.16,.27,.02,'#2d546b');
    }
    if (c> -1) carPart(x-2.96,1.41,0,.21,1.39,1.57,'#0b2534');
  }
  carPart(9.00,1.32,0,.85,1.33,1.63,'#2f5a6b',.32);
  carPart(9.22,1.66,.85,.29,1.13,.096,'#0a1d2a',.6);
  carPart(9.49,1.11,.85,.27,.16,.12,'#ffeed1');
  const train = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),cars.length);
  train.name='Night line / elevated local';
  cars.forEach(([matrix,color],i)=>{train.setMatrixAt(i,matrix);train.setColorAt(i,color);});
  train.computeBoundingSphere(); track.add(train);

  function update(time, dt, reduced) {
    const t = reduced ? 0 : time;
    glowClock.value = t;
    train.position.x = ((t*6.47 + 27) % 81) - 33;
    train.visible = Math.abs(train.position.x) < 25;
  }
  update(0,0,false);
  return {update};
}
