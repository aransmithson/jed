import { cinemaDoor } from '../street/cinema-building.js';
import { batchStaticScenery } from '../street/scenery-batching.js';

const { x: cx, z: doorZ } = cinemaDoor;
const sides = [-1, 1];
const rows = [-1.63, -3.4, -5.17];
const inside = (x, z) => Math.abs(x - cx) < 5.56 && z < 1.84 && z > -9;
const smooth = t => t * t * (3 - 2 * t);
const clamp = t => Math.max(0, Math.min(1, t));

// Independent shell for Street II. Both glass doors retract into the frame.
function entrance(T,scene,{box,face,sprite,lit,bulb,glow,obstacles}) {
  const shell=new T.Group(),doors=sides.map(()=>new T.Group());
  scene.add(shell,...doors);
  const ink='#0a1021',panel='#1c2846',steel='#445775';
  const ice=lit('#68f3ff'),lilac=lit('#b27bff'),pink=lit('#ff4890');
  const part=(x,y,z,w,h,d,m,parent=shell)=>box(cx+x,y,z,w,h,d,m,parent);
  function print(x,y,z,w,h,map,parent=shell) {
    map.magFilter=T.LinearFilter;map.anisotropy=4;
    const mesh=face(cx+x,y,z,w,h,map,parent);
    mesh.material.toneMapped=false;return mesh;
  }
  part(0,4.82,-3.58,11.12,.12,10.84,ink).castShadow=true;
  part(0,2.44,-8.91,11.12,4.88,.18,ink);
  part(0,3.74,1.73,2.5,2.28,.22,ink);
  obstacles.push([cx-5.56,cx+5.56,-9,-7.83]);
  part(0,3.5,2.59,10.3,1.56,1.77,ink);
  const sign=sprite(2048,300,c=>{
    c.fillStyle='#0b1024';c.fillRect(0,0,2048,300);
    for(let i=0;i<300;i+=6){c.fillStyle='#26214a';c.fillRect(0,i,2048,2);}
    c.save();c.transform(1,0,-.18,1,30,0);c.textBaseline='middle';
    c.font='900 221px Arial';c.shadowBlur=22;
    for(const [word,x,w,col] of [['SLEEPY',174,793,'#c393ff'],['CINEMA',1010,861,'#86fbff']]){
      c.shadowColor=col;c.fillStyle=col;c.fillText(word,x,166,w);
    }
    c.restore();
    for(const s of sides)for(let i=0;i<3;i++){
      c.fillStyle=i===1?'#63fafa':'#aa71ff';c.fillRect(1024+s*(912+i*36)-9,65+i*21,18,170-i*42);
    }
  });
  print(0,3.54,3.489,10.14,1.41,sign);
  for(const y of [2.8,4.26]){
    part(0,y,3.5,10.33,.04,.04,ice);
    part(0,y-.075,3.5,9.35,.026,.04,lilac);
  }
  // Crescent satellite over a split bank of violet light fins.
  const moon=sprite(768,768,c=>{
    c.fillStyle='#0a132a';c.fillRect(0,0,768,768);c.translate(384,384);
    for(let i=0;i<76;i++){
      c.fillStyle=i%3?'#9076fe':'#67ecfd';c.fillRect(-4,-354,8,i%4?14:34);c.rotate(Math.PI/38);
    }
    c.shadowColor='#8c41ff';c.shadowBlur=45;c.fillStyle='#cca1ff';
    c.beginPath();c.arc(0,0,260,.26,4.92);c.bezierCurveTo(-122,-126,59,174,251,67);c.fill();
    c.fillStyle='#63f7ff';star(c,117,-109,65);star(c,213,-39,27);
    c.shadowBlur=0;for(let i=-290;i<290;i+=10){c.fillStyle='#09172e66';c.fillRect(-310,i,620,3);}
  });
  part(0,5.59,1.97,2.69,2.69,.3,ink);print(0,5.59,2.13,2.65,2.65,moon);
  const glass=sprite(256,512,c=>{
    const g=c.createLinearGradient(0,0,256,512);g.addColorStop(0,'#3c3262');g.addColorStop(.45,'#112445');g.addColorStop(1,'#0b1228');
    c.fillStyle=g;c.fillRect(0,0,256,512);
    for(let i=0;i<512;i+=8){c.fillStyle='#9cbaff17';c.fillRect(0,i,256,2);}
    for(let i=0;i<3;i++){
      c.strokeStyle=i===0?'#49fafc':'#9c6bfa';c.lineWidth=5;c.beginPath();
      c.moveTo(10,106-i*23);c.lineTo(128,181-i*23);c.lineTo(246,106-i*23);c.stroke();
    }
    c.fillStyle='#80f8ff';c.font='bold 36px monospace';c.textAlign='center';c.fillText('ENTER',128,263);
    for(let i=0;i<23;i++){c.fillStyle=i%4?'#6f78b2':'#91fffd';c.fillRect(34+i*8,431,3+i%3,37);}
  });
  for (const [i,s] of sides.entries()) {
    part(s*5.47,2.44,-3.58,.18,4.88,10.84,ink);
    obstacles.push([cx+s*5.47-.09,cx+s*5.47+.09,-9,1.84]);
    part(s*3.39,2.44,1.73,4.34,4.88,.22,panel);
    const ends=[cx+s*1.22,cx+s*5.56];
    obstacles.push([Math.min(...ends),Math.max(...ends),1.60,2.19]);
    for(let j=0;j<8;j++){
      const x=s*(1.6+j*.456),height=2.34-.19*j;
      part(x,4.25+height/2,1.89,.36,height,.31,ink);
      part(x,4.25+height/2,2.058,.115,height-.09,.05,j%3?lilac:ice);
    }
    for(const x of [1.45,4.92,5.32]){
      part(s*x,1.39,1.99,.32,2.78,.31,ink);
      part(s*x,1.49,2.16,.047,2.36,.036,x===1.45?ice:lilac);
      for(let j=0;j<4;j++)part(s*x,.28+j*.12,2.18,.2,.04,.036,pink).rotation.z=s*.4;
    }
    const px=s*3.18;
    part(px,1.43,1.94,2.73,2.48,.21,ink);
    for(const a of sides)part(px+a*.928,1.44,2.064,.025,2.26,.04,a===s?ice:lilac);
    const poster=sprite(480,640,c=>c.fillRect(0,0,480,640));
    print(px,1.44,2.07,1.7,2.29,poster);
    const id=i?'F7rAMg7YG5U':'5hOQQKkCB3I';
    new T.ImageLoader().load(new URL('../street/thumbnails/'+id+'.webp',import.meta.url).href,image=>{
      const c=poster.image.getContext('2d'),w=image.height*.75;
      c.drawImage(image,(image.width-w)/2,0,w,image.height,0,0,480,640);
      c.fillStyle='#071026dd';c.fillRect(0,486,480,154);
      c.fillStyle='#63fff8';c.font='bold 28px monospace';c.fillText('NOW SHOWING    /  0'+(i+1),22,532);
      c.fillStyle='#edeaff';c.font='italic 900 51px Arial';c.fillText(i?'METEOR SHOWER':'SNOWY STEAM TRAIN',20,603,440);poster.needsUpdate=true;
    });
    const door=doors[i],x=s*.616;
    part(x,1.34,1.986,1.23,2.58,.082,steel,door);
    print(x,1.37,2.036,1.10,2.38,glass,door);
    print(x,1.37,1.93,1.10,2.38,glass,door).rotation.y=Math.PI;
    part(s*.055,1.37,1.98,.045,2.55,.146,ice,door);
    part(s*.18,1.17,2.07,.042,.53,.076,lilac,door);
    for(let j=0;j<7;j++)part(s*(.41+j*.71),2.707,2.57,.38,.048,1.52,j%2 ? ice:lilac);
    part(s*1.27,.066,3.16,.029,.012,2.42,ice);
    glow(cx+s*3.26,.061,2.68,4.2,2.65,'#914fff',.41,true);
  }
  part(0,.051,3.15,2.68,.022,2.44,ink);part(0,.032,1.87,2.45,.06,.65,steel);
  bulb('#779dff',8.2,cx,2.49,3.02,4.7);glow(cx,.074,3.51,5.7,4.2,'#27e6ff',.22,true);
  batchStaticScenery(T,shell);
  doors.forEach(leaf=>batchStaticScenery(T,leaf));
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
    ctx.fillStyle = '#9dffff';
    for (let i = 0; i < 75; i++) star(ctx, i * 389 % 1024, i * i * 19 % 570, i % 5 + 2);
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 96px "Barlow Condensed", Arial';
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
  const violet = lit('#8b79ff'), pearl = lit('#adf6ff'), pink = lit('#ff408c');
  const aqua = lit('#4df0ff'), edgeLight = lit('#437bab'), ink = '#131629', petrol = '#122643';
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
    for (const [i, c] of [[0, '#26334b'], [.2, '#121729'], [.41, '#201534'], [.42, '#263366'],
      [.50, '#172844'], [.58, '#263366'], [.59, '#201534'], [.80, '#121729'], [1, '#26334b']]) stripe.addColorStop(i, c);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, 1024, 192);
    for (let n = 0; n < 12; n++) {
      for (let i = 0; i < 32; i++) {
        const x = 8 + i * 32 + 16 * (n % 2);
        ctx.fillStyle = Math.abs(x - 512) < 86 ? '#7b9cff50' : '#9cdedd30';
        star(ctx, x, 8 + n * 16, (i + n) % 3 ? 2 : 4);
      }
    }
    for (const s of sides) {
      ctx.fillStyle = '#3d98ca';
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
          part(s * x, lip - .035, b, length, .024, .032, i < 2 ? violet : aqua);
        }
      }
      height += steps[i][1];
    }
  }

  // Violet light channels wrap the projection surface.
  part(0, 2.43, -8.69, 10.78, 4.77, .21, '#0f112b');
  part(0, 2.48, -8.54, 7.76, 4.42, .19, edgeLight);
  part(0, 2.48, -8.43, 7.67, 4.34, .048, ink);
  part(0, 2.48, -8.41, 7.43, 4.21, .035, pearl);
  const project = projection(T, sprite, print);
  part(0, .16, -8.29, 10.73, .32, .86, petrol);
  part(0, .32, -8.28, 10.7, .038, .91, violet);
  part(0, .185, -7.85, 9.37, .039, .025, aqua);
  haze(0, .073, -7.58, 10.2, 3.4, '#3b9ddc', .35, true);
  for (const s of sides) {
    for (let i = 0; i < 9; i++) {
      const x = s * (3.92 + i * .172);
      prop(cylinder, i % 2 ? '#29175f' : '#423979', x, 2.54, -8.29, .148, 4.35, .187);
      prop(cylinder, i % 2 ? lit('#2a1661') : lit('#3b2777'), x, 2.54, -8.387, .14, 4.32, .3);
      for (const y of [1.17, 1.238]) part(x, y, -8.072, .175, .032, .05, violet);
    }
    for (const [i, h] of [4.35, 4.05, 3.74].entries()) {
      const x = s * (3.82 + i * .10);
      part(x, 2.47, -8.03, .061, h, .075, i === 0 ? pink : edgeLight);
    }
    haze(s * 4.09, 2.5, -7.99, 2.7, 5.7, '#6942ff', .24);
  }

  // Star chart ceiling with fine orbital arcs, echoed by the sconce fans.
  const sky = sprite(1024, 1024, ctx => {
    const sky = ctx.createRadialGradient(512, 512, 30, 512, 512, 620);
    sky.addColorStop(0, '#233556');
    sky.addColorStop(.7, '#0b1022');
    sky.addColorStop(1, '#251546');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = '#897cff80';
    ctx.lineWidth = 1.4;
    for (const r of [175, 183, 292, 392, 404, 515]) {
      ctx.beginPath();
      ctx.arc(512, 512, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = i % 3 ? '#bde5ff' : '#fa89ff';
      star(ctx, (i * 251 + i * i * 83) % 1024, i * 197 % 1024, i % 29 ? i % 3 + 1 : 7);
    }
    ctx.fillStyle = '#a6ffff';
    star(ctx, 512, 512, 85);
  });
  print(0, 4.745, -3.54, 10.77, 10.29, sky).rotation.x = Math.PI / 2;
  const panel = sprite(384, 704, ctx => {
    const light = ctx.createRadialGradient(192, 329, 18, 192, 329, 360);
    light.addColorStop(0, '#573099');
    light.addColorStop(.25, '#2b3552');
    light.addColorStop(.62, '#12354a');
    light.addColorStop(1, '#0a192d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 384, 704);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i === 0 ? '#7777ff' : '#387a90';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(16 + 13 * i, 22 + 13 * i, 352 - 26 * i, 660 - 26 * i, [180, 180, 5, 5]);
      ctx.stroke();
    }
    ctx.strokeStyle = '#43dcff';
    for (let i = -6; i <= 6; i++) {
      const a = i * .22;
      ctx.beginPath();
      ctx.moveTo(192, 326);
      ctx.lineTo(192 + Math.sin(a) * 125, 326 - Math.cos(a) * 192);
      ctx.stroke();
    }
    ctx.fillStyle = '#adc3ff';
    star(ctx, 192, 197, 25);
    star(ctx, 192, 537, 34);
    for (const x of [160, 224]) star(ctx, x, 516, 11);
  });
  for (const s of sides) {
    const turn = -s * Math.PI / 2;
    part(s * 5.3, 2.4, -3.5, .16, 4.7, 10.18, petrol);
    for (const [y, color] of [[.59, edgeLight], [4.24, violet], [4.41, pink], [4.61, edgeLight]]) {
      part(s * 5.12, y, -3.51, .24, .038, 10.22, color);
    }
    for (let i = 0; i < 5; i++) {
      const z = .55 - i * 2.02;
      print(s * 5.2, 2.415, z, 1.9, 3.57, panel, turn);
      for (const dz of [-.96, .96]) part(s * 5.16, 2.4, z + dz, .10, 3.81, .025, edgeLight);
      part(s * 5.1, 2.48, z, .19, .77, .22, ink);
      for (let j = -1; j <= 1; j++) {
        prop(cylinder, j ? violet : pearl, s * 5.0, 2.52, z + j * .097, .046, j ? .48 : .72, .046);
      }
      haze(s * 4.93, 2.54, z, 1.7, 2.28, '#624bfa', .27).rotation.y = turn;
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
  const wine = solid('#22254d'), velvet = solid('#353874'), trim = lit('#7661ed');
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
        // Illuminated seat marker and ribbed seat back, visible on entering the hall.
        part(x, y + 1.05, z + .38, .079, .079, .014, violet).rotation.z = Math.PI / 4;
        for (const dx of [-.24, 0, .24]) {
          part(x + dx, y + .686, z + .335, .012, .43, .02, '#18152b').rotation.x = .105;
        }
      }
      for (let i = 0; i < 4; i++) {
        const x = s * (.93 + i);
        part(x, y + .338, z, .122, .52, .62, ink);
        part(x, y + .606, z - .012, .135, .065, .735, wine);
        prop(cylinder, ink, x, y + .638, z - .269, .046, .009, .046);
        prop(cupRing, edgeLight, x, y + .646, z - .269, 1, 1, 1).rotation.x = Math.PI / 2;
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
      ctx.font = 'bold 82px "Barlow Condensed", Arial';
      ctx.shadowColor = color;
      ctx.shadowBlur = 9;
      ctx.fillText(title, 256, 76, 375);
    });
  }
  const tickets = sign('TICKETS', '#abfffb', '#152650');
  const kiosk = sprite(448, 480, ctx => {
    const light = ctx.createLinearGradient(0, 0, 388, 480);
    light.addColorStop(0, '#155771');
    light.addColorStop(1, '#16162d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 448, 480);
    ctx.fillStyle = '#83f5f0';
    for (const [x, y, r] of [[104, 88, 20], [290, 180, 10], [347, 95, 31]]) star(ctx, x, y, r);
    ctx.fillStyle = '#7d8bff';
    ctx.beginPath();
    ctx.arc(224, 111, 71, .4, 4.85);
    ctx.bezierCurveTo(167, 81, 214, 167, 289.4, 138.6);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 46px "Barlow Condensed", Arial';
    ctx.fillStyle = '#e7f2ff';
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
  part(-2.35, 2.16, .52, .91, .34, 1.23, edgeLight);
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
  part(3.44, .54, .85, 2.82, .93, 1.43, '#302461');
  for (let i = 0; i < 13; i++) part(2.126 + .218 * i, .536, .126, .088, .78, .03, edgeLight);
  part(3.44, 1.045, .76, 2.95, .109, 1.5, ink);
  part(3.44, .958, .76, 2.91, .032, 1.47, pink);
  part(3.44, 2.16, 1.46, 2.72, .61, .19, edgeLight);
  print(3.44, 2.16, 1.353, 2.64, .555, sign('POPCORN', '#8efeff', '#242562'), Math.PI);
  const tub = new T.CylinderGeometry(.16, .10, .32, 12);
  for (let i = 0; i < 4; i++) {
    const x = 2.53 + .434 * i;
    prop(tub, '#e74b50', x, 1.26, .48, 1, 1, 1);
    prop(cylinder, pearl, x, 1.414, .48, .162, .024, .162);
    for (let n = 0; n < 8; n++) {
      const angle = n * 2.4;
      prop(ball, n % 3 ? '#fff2bc' : violet, x + .093 * Math.sin(angle), 1.45 + n % 3 * .02,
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
    part(s * 1.26, 1.36, 1.585, .088, 2.62, .112, edgeLight);
    part(s * 1.27, 1.36, 1.522, .026, 2.56, .022, violet);
  }
  // A projection port and a sparse shaft of dust high above the aisle.
  part(0, 3.92, 1.535, 1.28, .56, .15, ink);
  for (const s of sides) {
    prop(cylinder, edgeLight, s * .31, 3.92, 1.43, .198, .15, .198).rotation.x = Math.PI / 2;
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
    const snackX=x-2.97,snackZ=z-.41,snackDistance=Math.hypot(snackX,snackZ);
    if (inside(player.x,z) && snackDistance<2.65 && snackX*sin+snackZ*cos>snackDistance*.48)
      return 'Pick up popcorn';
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
      if (action==='Pick up popcorn') return 'popcorn';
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
