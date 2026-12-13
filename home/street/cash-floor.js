// All dimensions are in scene metres. The open middle aisle leads straight to this counter.
export const coinsPerNote = 6;
export const cashier = { x: 0, z: -7.55, rot: 0 };

export function furnishArcade(T, { scene, box, face, sign, sprite, solid, lit, bulb, obstacles }) {
  const wood = '#8b4b38', steel = '#8693ad', dark = '#211c30', gold = '#d8a25b';
  const hot = lit('#ff608d'), warm = lit('#ffde90');
  const cylinder = new T.CylinderGeometry(1, 1, 1, 28);
  function round(x,y,z,rx,h,rz,color) {
    const mesh = new T.Mesh(cylinder, typeof color === 'string' ? solid(color) : color);
    mesh.scale.set(rx,h,rz); mesh.position.set(x,y,z); scene.add(mesh); return mesh;
  }
  function board(x,y,z,w,h,label,fg,bg) {
    const mesh = face(x,y,z,w,h,sign(label,fg,bg));
    mesh.material.toneMapped = false;
    return mesh;
  }
  const { z } = cashier;
  // A fluted walnut counter with a brass foot rail and an overhanging laminate top.
  box(0,.59,z,3.06,1.06,.95,wood);
  for (let i=0;i<32;i++) box(-1.45+i*.094,.59,z+.486,.038,.85,.045,'#ae6b48');
  box(0,.16,z+.51,3.10,.12,.09,dark);
  box(0,1.115,z,3.24,.11,1.10,'#322737');
  box(0,1.087,z+.555,3.25,.035,.04,gold);
  box(0,.29,z+.65,2.80,.048,.047,gold);
  for (const x of [-1.22,1.22]) box(x,.25,z+.56,.045,.12,.24,steel);
  board(0,.66,z+.538,1.68,.32,`1 NOTE = ${coinsPerNote} COINS`,'#ffe6a0','#352132');
  obstacles.push([-1.62,1.62,z-.59,z+.67]);
  // Register with a sloped keypad, receipt roll and green vacuum-fluorescent display.
  box(-.70,1.25,z,.75,.16,.50,'#afa48e');
  const keypad=new T.Group(); keypad.position.set(-.70,0,z-.17); keypad.rotation.y=Math.PI; scene.add(keypad);
  box(0,1.39,-.085,.67,.19,.32,'#978e87',keypad);
  box(-.01,1.43,.095,.64,.07,.24,'#504853',keypad).rotation.x=.15;
  for (let row=0;row<3;row++) for(let col=0;col<5;col++)
    box(-.20+col*.090,1.467-row*.008,.04+row*.066,.054,.023,.047,col===4?gold:'#ddd4bf',keypad);
  box(-.70,1.58,z-.16,.59,.21,.13,dark);
  box(-.99,1.50,z-.12,.087,.085,.02,'#f3e6cc').rotation.x=-.29;
  // Empty felt-lined payout tray, sized for two rows of three tokens.
  box(.61,1.185,z+.21,.65,.036,.43,'#584356');
  box(.61,1.205,z+.21,.62,.004,.40,'#24525a');
  for (const x of [.295,.925]) box(x,1.216,z+.21,.014,.024,.42,gold);
  for (const offset of [.009,.413]) box(.61,1.216,z+offset,.64,.024,.014,gold);
  // Hanging change lightbox; a warm bulb separates the till from the cooler game floor.
  for(const x of [-1.07,1.07]) box(x,3.42,z-.37,.029,.93,.03,steel);
  box(0,2.91,z-.37,2.65,.63,.18,dark);
  const print=sprite(840,180,ctx=>{
    ctx.fillStyle='#37192a';ctx.fillRect(0,0,840,180);
    ctx.strokeStyle='#eb8f55';ctx.lineWidth=4;ctx.strokeRect(9,10,822,160);
    ctx.textAlign='center';ctx.font='900 110px Arial';ctx.fillStyle='#ffe59b';ctx.shadowColor='#ff873e';ctx.shadowBlur=10;
    ctx.fillText('CHANGE',420,120);ctx.shadowBlur=0;ctx.font='bold 24px monospace';ctx.fillText('J E D   /   C A S H I E R',420,153);
    for(let x=54;x<=786;x+=732){ctx.beginPath();ctx.arc(x,88,20,0,Math.PI*2);ctx.stroke();}
  });
  face(0,2.91,z-.269,2.58,.56,print).material.toneMapped=false;
  bulb('#ffce85',11,0,2.60,z+.36,5);
  // Paired vintage hi-fi speakers, complete with woofer cones and tweeters.
  for(const x of [-2.42,2.42]){
    box(x,1.00,-8.51,.70,1.83,.60,wood);
    box(x,1.02,-8.195,.61,1.67,.044,'#221f2b');
    for(const [y,r] of [[.72,.225],[1.41,.121]]){
      round(x,y,-8.152,r,.058,r,'#535461').rotation.x=Math.PI/2;
      round(x,y,-8.111,r*.79,.038,r*.79,'#2e2937').rotation.x=Math.PI/2;
      round(x,y,-8.08,r*.33,.035,r*.33,'#91888e').rotation.x=Math.PI/2;
    }
    board(x,.33,-8.152,.32,.073,'STEREO','#dcc78f','#29212d');
    obstacles.push([x-.37,x+.37,-8.84,-8.12]);
  }
  // A silver-faced tape deck sits on the left speaker, with a row of mechanical keys.
  box(-2.42,2.065,-8.51,.65,.24,.49,'#32303b');
  box(-2.42,2.064,-8.256,.63,.21,.028,'#999396');
  box(-2.48,2.081,-8.234,.27,.094,.024,'#35323c');
  for(const x of [-2.55,-2.41]) round(x,2.081,-8.217,.023,.016,.023,'#c1b7a2').rotation.x=Math.PI/2;
  box(-2.21,2.097,-8.232,.13,.049,.023,lit('#8ce5ae'));
  for(let i=0;i<5;i++) box(-2.59+i*.055,2.011,-8.227,.039,.024,.032,i===0?'#ad4c51':dark);
  for(let i=0;i<4;i++) box(-2.61+i*.038,2.20+i*.031,-8.50,.23,.029,.16,['#7a3e62','#536772','#b58050','#77667b'][i]).rotation.y=i*.10;

  // Pegboard prizes: blister-packed trinkets and bright plastic rings.
  box(3.78,1.93,-8.865,1.36,1.78,.11,'#5e3a45');
  box(3.78,1.93,-8.798,1.24,1.64,.034,'#8f635d');
  board(3.78,2.64,-8.77,1.11,.22,'PRIZES','#ffe2a0','#482938');
  const ring = new T.TorusGeometry(.056,.015,8,16);
  const prizeColors = ['#ee638d','#eeb255','#78d7cb'];
  for(let row=0;row<3;row++) for(let col=0;col<4;col++){
    const x=3.34+col*.29, y=1.46+row*.36, color=prizeColors[(row+col)%prizeColors.length];
    box(x,y,-8.759,.17,.225,.028,color);
    box(x,y+.084,-8.740,.12,.023,.017,'#efe3d0');
    const trinket = new T.Mesh(ring,solid(row===1?'#ddd2ab':'#664655'));
    trinket.position.set(x,y-.021,-8.728);scene.add(trinket);
  }
  // Wall-mounted coin phone and a coiled handset cord.
  box(-3.74,1.87,-8.83,.47,.85,.19,'#695e70');
  box(-3.74,1.88,-8.724,.38,.71,.04,'#b3a39c');
  box(-3.83,1.94,-8.675,.077,.47,.071,'#30283a').rotation.z=-.12;
  for(const y of [1.72,2.16])box(-3.83,y,-8.657,.13,.112,.09,'#30283a');
  for(let row=0;row<4;row++)for(let col=0;col<3;col++)
    box(-3.72+col*.047,1.85-row*.043,-8.689,.031,.024,.019,dark);
  box(-3.65,2.09,-8.692,.094,.031,.023,dark);
  const cordPoints = [];
  for(let i=0;i<=84;i++){
    const t=i/84, twist=t*Math.PI*25;
    cordPoints.push(new T.Vector3(-3.83+.21*t+Math.cos(twist)*.018,1.68-.28*Math.sin(Math.PI*t)-.10*t,-8.65+Math.sin(twist)*.018));
  }
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cordPoints),84,.009,5,false),solid(dark)));
  // Upholstered waiting benches in the front windows; magazine and soda on the side table.
  for(const x of [-3.20,3.20]) {
    box(x,.40,1.03,1.50,.19,.49,'#9d3263');
    box(x,.67,1.22,1.50,.37,.11,'#632d59');
    for(const dx of [-.56,.56]) box(x+dx,.22,1.04,.07,.32,.33,steel);
    obstacles.push([x-.78,x+.78,.76,1.31]);
  }
  round(2.13,.57,.99,.24,.06,.24,'#db925e');
  round(2.13,.32,.99,.042,.46,.042,steel);
  round(2.13,.11,.99,.17,.07,.17,dark);
  round(2.16,.69,.99,.053,.17,.053,hot);
  round(2.16,.78,.99,.052,.012,.052,steel);
  box(2.03,.607,1.04,.13,.016,.18,'#79dfcd').rotation.y=.26;
  obstacles.push([1.89,2.37,.75,1.23]);
  // The brass bell is within reach on the countertop.
  round(.08,1.19,z+.16,.118,.045,.118,dark);
  const bell=new T.Mesh(new T.SphereGeometry(.093,20,12,0,Math.PI*2,0,Math.PI/2),solid(gold));
  bell.position.set(.08,1.207,z+.16);scene.add(bell);
  round(.08,1.31,z+.16,.023,.022,.023,warm);
}
