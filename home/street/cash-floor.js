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
  box(-.70,1.39,z-.085,.67,.19,.32,'#978e87');
  box(-.71,1.43,z+.095,.64,.07,.24,'#504853').rotation.x = .15;
  for (let row=0;row<3;row++) for(let col=0;col<5;col++)
    box(-.90+col*.090,1.467-row*.008,z+.04+row*.066,.054,.023,.047,col===4?gold:'#ddd4bf');
  box(-.70,1.58,z-.16,.59,.21,.13,dark);
  board(-.70,1.58,z-.087,.50,.115,'0.00','#87ffc9','#122622');
  box(-.99,1.50,z-.12,.087,.085,.02,'#f3e6cc').rotation.x=-.29;
  box(.66,1.185,z+.10,.69,.039,.37,dark);
  for (let i=0;i<4;i++) for(let j=0;j<3+i%3;j++)
    round(.47+i*.115,1.213+j*.017,z+.10,.056,.017,.056,gold);
  // Hanging change lightbox; a warm bulb separates the till from the cooler game floor.
  for(const x of [-1.07,1.07]) box(x,3.42,z-.37,.029,.93,.03,steel);
  box(0,2.91,z-.37,2.65,.63,.18,dark);
  const print=sprite(840,180,ctx=>{
    ctx.fillStyle='#37192a';ctx.fillRect(0,0,840,180);
    ctx.strokeStyle='#eb8f55';ctx.lineWidth=4;ctx.strokeRect(9,10,822,160);
    ctx.textAlign='center';ctx.font='900 110px Arial';ctx.fillStyle='#ffe59b';ctx.shadowColor='#ff873e';ctx.shadowBlur=10;
    ctx.fillText('CHANGE',420,120);ctx.shadowBlur=0;ctx.font='bold 24px monospace';ctx.fillText('C A S H I E R',420,153);
    for(let x=54;x<=786;x+=732){ctx.beginPath();ctx.arc(x,88,20,0,Math.PI*2);ctx.stroke();}
  });
  face(0,2.91,z-.269,2.58,.56,print).material.toneMapped=false;
  bulb('#ffce85',16,0,2.60,z+.36,5);
  // The change attendant leans across the counter in a teal satin staff jacket.
  const clerk=new T.Group(); clerk.position.set(.24,.06,z-.61); scene.add(clerk);
  const oval=new T.SphereGeometry(1,16,12);
  const skin='#bd805e', hair='#302239', jacket='#258f9c';
  function ovalPart(x,y,z,rx,ry,rz,color) {
    const part=new T.Mesh(oval,solid(color));part.position.set(x,y,z);part.scale.set(rx,ry,rz);clerk.add(part);return part;
  }
  function sleeve(a,b,r,color) {
    const start=new T.Vector3(...a), end=new T.Vector3(...b), axis=end.clone().sub(start);
    const arm=new T.Mesh(cylinder,solid(color));
    arm.position.copy(start).lerp(end,.5);arm.scale.set(r,axis.length(),r);
    arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());clerk.add(arm);
  }
  ovalPart(0,1.22,0,.255,.35,.16,jacket);
  ovalPart(0,1.53,.014,.084,.14,.075,skin);
  ovalPart(0,1.72,.015,.146,.193,.135,skin);
  ovalPart(0,1.845,-.017,.158,.115,.137,hair);
  ovalPart(-.085,1.83,.073,.104,.059,.075,hair).rotation.z=.30;
  for(const side of [-1,1]){
    ovalPart(side*.142,1.72,.002,.027,.044,.028,skin);
    ovalPart(side*.054,1.743,.136,.017,.010,.008,'#332638');
    ovalPart(side*.054,1.768,.129,.031,.008,.008,hair).rotation.z=side*.12;
    sleeve([side*.19,1.40,.013],[side*.295,1.12,.15],.080,jacket);
    sleeve([side*.295,1.12,.15],[side*.25,1.14,.45],.060,jacket);
    ovalPart(side*.25,1.14,.49,.054,.043,.079,skin);
  }
  ovalPart(0,1.70,.142,.026,.033,.026,skin);
  ovalPart(0,1.64,.129,.037,.008,.006,'#855552');
  box(-.094,1.37,.142,.090,.036,.009,'#ffdda0',clerk);
  box(0,1.24,.161,.012,.35,.01,'#ddd0b4',clerk);
  // Paired vintage hi-fi speakers, complete with woofer cones and tweeters.
  for(const x of [-2.69,2.69]){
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
  // Fluorescent show bills occupy the wall bays between machines.
  const posters=[['LASER','LEAGUE','#fa4e85'],['MIDNIGHT','MIXTAPE','#3dd4e4'],['HIGH','SCORE','#ffb849'],['NIGHT','SHIFT','#c180ff']];
  for(const [i,[a,b,color]] of posters.entries()){
    const side=i%2 ? 1 : -1, pz=i<2?-2.0:-5.0;
    box(side*4.93,1.79,pz,.06,1.29,.88,dark);
    const poster=sprite(256,384,ctx=>{
      ctx.fillStyle='#1e1530';ctx.fillRect(0,0,256,384);ctx.fillStyle=color;
      for(let n=0;n<13;n++){ctx.save();ctx.translate(128,182);ctx.rotate(n*.17);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(-70+n*3,-70+n*3,140-n*6,140-n*6);ctx.restore();}
      ctx.font='italic 900 48px Arial';ctx.textAlign='center';ctx.fillText(a,128,76,234);ctx.fillText(b,128,319,234);
      ctx.fillRect(18,340,220,6);ctx.fillRect(18,355,138,2);
    });
    const frame=face(side*4.89,1.79,pz,.79,1.18,poster);
    frame.rotation.y=-side*Math.PI/2;frame.material.toneMapped=false;
  }
  // The brass bell is within reach on the countertop.
  round(.08,1.19,z+.16,.118,.045,.118,dark);
  const bell=new T.Mesh(new T.SphereGeometry(.093,20,12,0,Math.PI*2,0,Math.PI/2),solid(gold));
  bell.position.set(.08,1.207,z+.16);scene.add(bell);
  round(.08,1.31,z+.16,.023,.022,.023,warm);
}
