// Small original 16-bit attract games, drawn only while a customer is playing.
// Each screen keeps its own artwork texture, including duplicates of the same title.
const tau = Math.PI * 2;
const sky = (c, top, bottom, h=108) => {
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,192,h);
};
const rect = (c,x,y,w,h,color) => { c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h); };
function shape(c,color,...pts) {
  c.beginPath(); for(let i=0;i<pts.length;i+=2)c.lineTo(Math.round(pts[i]),Math.round(pts[i+1]));
  c.closePath();c.fillStyle=color;c.fill();
}
function circle(c,x,y,r,color) {c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}

function sail(c,t,id) {
  const night=id==='song-hoa', race=id==='sunwake'||id==='sunwake-sail';
  sky(c,night?'#261040':race?'#1495d8':'#414172',night?'#f56a8e':'#ffcf78',56);
  circle(c,140,30,14,night?'#fff3dc':'#fff8b9');
  for(let i=0;i<7;i++){
    const x=225-((t*5+i*39)%270);
    shape(c,night?'#321a46':'#187075',x-40,53,x,26+10*Math.sin(i*5),x+32,53);
  }
  rect(c,0,52,192,56,night?'#4e2261':race?'#037dab':'#193866');
  for(let i=0;i<45;i++)rect(c,201-((t*(14+i%19)+i*37)%215),54+i*31%53,3+i%13,1,i%4===0?'#ffd8a3':night?'#b75b9d':'#43c8dc');
  const x=75+13*Math.sin(t), y=75+3*Math.cos(t*3);
  for(let i=0;i<16;i++)rect(c,x-12-((t*32+i*21)%56),y+4+(i%5)*2,4,1,'#e6f4f2');
  shape(c,'#fff1cf',x-23,y,x+23,y-3,x+15,y+5,x-18,y+6);
  rect(c,x-4,y-33,2,33,'#2a1a2b');
  if(race){
    shape(c,'#fff6dc',x-2,y-35,x+20,y-6,x-2,y-4);
    shape(c,id==='sunwake-sail'?'#009b99':'#f24939',x-2,y-23,x+8,y-22,x+13,y-15,x-2,y-15);
    shape(c,'#fff1cf',x-6,y-29,x-6,y-5,x-20,y-5);
  }else{
    rect(c,x-15,y-14,27,13,night?'#97254c':'#ff8c39');
    rect(c,x-18,y-17,32,4,'#291733');
    for(let i=0;i<3;i++)rect(c,x-12+i*8,y-12,5,6,'#ffe877');
    rect(c,x-4,y-32,9,4,'#ff6e49');
  }
  if(night)for(let i=0;i<9;i++)circle(c,(i*27+t*3)%194,25+14*Math.cos(i+t),2,'#ffda84');
}

function race(c,t) {
  sky(c,'#492864','#ffab47',43);circle(c,130,31,14,'#ffed86');
  rect(c,0,43,192,65,'#d87740');
  for(let i=0;i<10;i++)rect(c,i*23-11,28+i*19%14,22,15,'#923f4b');
  for(let y=0;y<68;y++){
    const x=96+32*Math.sin(t+y*.02),w=11+y*.94;
    rect(c,x-w-4,42+y,2*w+8,1,(Math.floor(85/(y+6)+t*6)%2)?'#e15141':'#ffe6c8');
    rect(c,x-w,42+y,2*w,1,'#62363e');
    if((Math.floor(160/(y+6)+t*7)%2))rect(c,x-1,42+y,2,1,'#f8b993');
  }
  for(const [y,dx,s,col] of [[58,12,.58,'#33bbff'],[72,-18,.74,'#ffe234'],[92,0,1,'#ff4e1d']]){
    const x=96+32*Math.sin(t+(y-42)*.02)+dx+4*Math.cos(t*3+y);
    for(const side of [-1,1])rect(c,x+(side*11-3)*s,y-7*s,7*s,12*s,'#100e21');
    rect(c,x-10*s,y-11*s,20*s,13*s,col);rect(c,x-7*s,y-9*s,14*s,5*s,'#272135');
    rect(c,x-8*s,y-3*s,4*s,2*s,'#fff5a2');rect(c,x+4*s,y-3*s,4*s,2*s,'#fff5a2');
  }
}

function space(c,t) {
  sky(c,'#140d38','#57206c');
  for(let i=0;i<90;i++)rect(c,193-(i*71+t*(12+i%27))%197,i*47%109,1+i%3,1,'#e3def9');
  const y=58+24*Math.sin(t*2);
  for(let i=0;i<9;i++){
    const x=216-(i*37+t*25)%240, h=14+(i*31)%80;
    circle(c,x,h,4+i%5,'#806590');circle(c,x-1,h-2,3+i%4,'#cd92aa');
  }
  shape(c,'#ff4760',16,y-10,48,y,16,y+10,23,y);
  shape(c,'#e7feff',23,y-4,45,y,23,y+4);
  rect(c,8,y-1,12,3,'#ffb547');rect(c,48+t*148%150,y,18,2,'#63fff7');
}

function grove(c,t) {
  sky(c,'#053538','#8fb45c');
  for(let i=0;i<13;i++){
    const x=210-(i*33+t*12)%231;
    rect(c,x,0,8+i%4,86,'#3d3445');
    circle(c,x,5+i%3*8,16,'#15504d');
  }
  rect(c,0,84,192,24,'#39283c');rect(c,0,80,192,5,'#b5db52');
  for(let i=0;i<6;i++){
    const x=206-(i*43+t*32)%225;
    rect(c,x-2,72,4,9,'#fff4ac');circle(c,x,71,6,'#ff7c33');rect(c,x-4,69,3,2,'#fffcea');
  }
  const y=76-23*Math.max(0,Math.sin(t*3));rect(c,51,y-10,11,13,'#e25438');circle(c,57,y-14,7,'#ffc771');
  rect(c,49,y-22,17,5,'#ffc64b');rect(c,60,y-15,2,2,'#1a1222');
}

function pond(c,t) {
  sky(c,'#0e6658','#0c3750');
  for(let i=0;i<6;i++)circle(c,i*51%195,11+i*35%99,12,'#448e4d');
  for(let i=0;i<5;i++){
    const a=t*.63+i*1.25;
    c.save();c.translate(95+69*Math.sin(a),57+33*Math.cos(a));c.rotate(Math.atan2(-33*Math.sin(a),69*Math.cos(a)));
    shape(c,'#fff5ca',-8,0,-16,-5,-15,5);circle(c,0,0,5,'#fff6de');circle(c,5,0,5,'#ff7136');circle(c,-5,0,4,'#ff7136');c.restore();
  }
  c.beginPath();c.arc(94,50,(t*13)%28,0,tau);c.strokeStyle='#bde7d8';c.stroke();
}

function claw(c,t) {
  sky(c,'#502965','#f289bf');const x=96+62*Math.sin(t),y=34+31*Math.pow(Math.cos(t),8);
  for(let i=0;i<14;i++){
    const cx=i*18%193,h=84+i*9%20,col=['#ffbe3b','#fff1cd','#6ae8de'][i%3];
    for(const s of [-1,1])circle(c,cx+s*6,h-9,4,col);
    circle(c,cx,h,11,col);rect(c,cx-4,h,2,2,'#311a44');rect(c,cx+3,h,2,2,'#311a44');
  }
  rect(c,x-2,0,4,y,'#392541');rect(c,x-7,y-5,14,8,'#f7dd48');
  for(const s of [-1,1])shape(c,'#e4ffff',x+s*4,y,x+s*16,y+8,x+s*9,y+20,x+s*12,y+9,x,y+4);
}

function canvas2D(width,height) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
}
function meadowArt() {
  const bg=canvas2D(192,108),flowers=canvas2D(232,108);
  sky(bg,'#60c9ec','#fff8bd',82);
  circle(bg,149,29,11,'#fff3a4');
  for(let i=0;i<8;i++)circle(bg,i*30,91+8*Math.sin(i),28,'#599a62');
  rect(bg,0,83,192,25,'#326448');
  for(let i=0;i<8;i++){
    const x=217-i*29,y=71+13*Math.sin(i*7);
    rect(flowers,x-1,y,3,108-y,'#9ccb52');
    for(let j=0;j<7;j++)circle(flowers,x+Math.cos(j*tau/7)*6,y+Math.sin(j*tau/7)*5,4,i%2?'#fff5d8':'#ff93a8');
    circle(flowers,x,y,4,'#ffbe22');
  }
  return {bg:bg.canvas,flowers:flowers.canvas};
}
function meadow(c,t,art) {
  c.drawImage(art.bg,0,0);
  const offset=-Math.round((14+t*23)%232);
  c.drawImage(art.flowers,offset,0);c.drawImage(art.flowers,offset+232,0);
  const y=46+11*Math.sin(t*3), x=70+18*Math.cos(t*1.5);
  circle(c,x-5,y-8-3*Math.sin(t*20),6,'#e9fcff');
  circle(c,x+3,y-8,5,'#ecffff');
  circle(c,x,y,9,'#ffce32');
  rect(c,x-5,y-8,4,16,'#382034');
  circle(c,x+8,y,6,'#39243a');
  rect(c,x+10,y-3,2,2,'#fff');
}

function peakBallz(c,t) {
  sky(c,'#0d5eb8','#9de2ff',46);
  circle(c,154,23,10,'#fff5c2');
  shape(c,'#5e8db5',0,50,36,20,76,50);
  shape(c,'#eef8ff',26,28,36,20,46,28,40,31,36,27,31,31);
  shape(c,'#46739c',106,50,152,18,192,50);
  shape(c,'#eef8ff',141,26,152,18,162,26,155,29,152,25,147,29);
  rect(c,0,46,192,62,'#e5f5ff');
  for(let y=0;y<62;y++){
    const cx=96+26*Math.sin(t*1.4+y*.035),w=14+y*.78;
    rect(c,cx-w,46+y,2*w,1,'#7ed9f8');
    if((Math.floor(110/(y+8)+t*7)%2))rect(c,cx-w+2,46+y,3,1,'#d4f5ff');
  }
  for(let i=0;i<6;i++){
    const p=((t*1.2+i*.19)%1),y=48+p*58,s=3+p*8;
    const x=i%2 ? 176-(1-p)*40 : 16+(1-p)*40;
    shape(c,'#1a5c4f',x-s,y,x,y-s*1.5,x+s,y);
  }
  const rp=(t*.55)%1,ry=50+rp*54,rw=8+rp*18,rx=96+20*Math.sin(t*1.4+(ry-46)*.035);
  shape(c,'#1b2638',rx-rw,ry+4,rx+rw,ry+4,rx+rw*.78,ry-4,rx-rw*.78,ry-4);
  rect(c,rx-rw*.55,ry-2,rw*1.1,2,'#f97316');
  rect(c,rx-rw*.45,ry+1,rw*.9,2,'#fde047');
  const air=Math.max(0,Math.sin(t*3.2))*17;
  for(const [by,dx,r,col,boost] of [[60,-16,5,'#10b981',false],[72,18,6,'#3b82f6',false],[84,-12,7,'#f59e0b',true],[92-air,4,9,'#ef4444',true]]){
    const bx=96+22*Math.sin(t*1.4+(by-46)*.035)+dx;
    if(boost){
      shape(c,'#f97316',bx-r*1.8,by-1,bx-r*.6,by-r*.55,bx-r*.6,by+r*.55);
      shape(c,'#fde047',bx-r*1.2,by,bx-r*.5,by-r*.3,bx-r*.5,by+r*.3);
    }
    circle(c,bx,by,r,col);
    rect(c,bx-r+1,by-1,r*2-2,2,'#ffffff');
    circle(c,bx-r*.3,by-r*.35,Math.max(1,r*.25),'#ffffffaa');
  }
}

// A tiny original 16-bit attract loop for Moss's Highland trial.
function herd(c,t) {
  rect(c,0,0,192,108,'#568a43');
  for(let i=0;i<45;i++)rect(c,(i*37)%190,(i*19)%107,2,1,i%2?'#416b37':'#8bb85c');
  for(let x=0;x<192;x+=3)rect(c,x,45+5*Math.sin(x*.04),3,9,'#398ea1');
  for(const x of [43,98,150])rect(c,x-7,40,14,20,'#b7a174');
  for(let x=72;x<=124;x+=4){rect(c,x,18,2,2,'#d4bc78');rect(c,x,35,2,2,'#d4bc78');}
  rect(c,72,18,2,18,'#d4bc78');rect(c,124,18,2,18,'#d4bc78');
  const cx=95+21*Math.sin(t*.65),cy=76+5*Math.sin(t*.9);
  for(let i=0;i<8;i++){
    const x=cx+Math.cos(i*tau/8+t*.22)*(14+i%2*5),y=cy+Math.sin(i*tau/8+t*.22)*8;
    circle(c,x,y,3.8,'#f6edcf');circle(c,x+3,y+1,1.65,'#454b48');
  }
  const dx=cx+Math.sin(t*1.15)*30,dy=cy+10+Math.cos(t*.8)*7;
  circle(c,dx,dy,4.1,'#252f30');circle(c,dx+3,dy,2.3,'#f7eee1');rect(c,dx-4,dy+1,2,3,'#f7eee1');
}

export function makeDemos(T,cabinets) {
  const draws={'off-road-racer':race,'jed-in-space':space,'forest-forage':grove,'zen-pond':pond,clawmania:claw,'peak-ballz':peakBallz,'shepherds-whistle':herd};
  const scanlines=canvas2D(192,108);
  for(let y=1;y<108;y+=3)rect(scanlines,0,y,192,1,'#08062232');
  const frustum=new T.Frustum(),projection=new T.Matrix4(),toEye=new T.Vector3();
  let flowers,cursor=0;
  const players=cabinets.map(b=>{
    const ctx=canvas2D(192,108),texture=new T.CanvasTexture(ctx.canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.minFilter=texture.magFilter=T.NearestFilter;texture.generateMipmaps=false;
    const screen=b.screen;
    screen.updateWorldMatrix(true,false);
    screen.geometry.computeBoundingSphere();
    const bounds=screen.geometry.boundingSphere.clone().applyMatrix4(screen.matrixWorld);
    const normal=new T.Vector3(0,0,1).transformDirection(screen.matrixWorld);
    return {b,ctx,texture,bounds,normal,idle:screen.material.map,next:0};
  });
  return (time,player,reduced,monitoring,camera) => {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Round-robin keeps CRT uploads off the same frame without starving a
    // cabinet. Reset vacant screens even when the paint budget is spent.
    const start=cursor;
    let painted=0;
    for(let i=0;i<players.length;i++){
      const index=(start+i)%players.length,video=players[index],b=video.b;
      const material=b.screen.material;
      const occupant=b.visitor || b.occupant;
      if(!occupant) {material.map=video.idle;video.next=0;continue;}
      if(painted>=2 || time<video.next)continue;
      const {asset,x,z,color}=b.game;
      if(!monitoring && (Math.hypot(player.x-x,player.z-z)>10 ||
        !frustum.intersectsSphere(video.bounds) ||
        toEye.subVectors(camera.position,video.bounds.center).dot(video.normal)<=0))continue;
      const c=video.ctx,t=time+occupant.id*.91;
      if(asset==='fat-bee-meadow')meadow(c,t,flowers??=meadowArt());
      else (draws[asset] || sail)(c,t,asset);
      rect(c,0,0,192,13,'#090a20cc');
      c.font='bold 9px monospace'; c.fillStyle=color;c.fillText('1P  '+occupant.name.toUpperCase(),6,10,137);
      c.fillStyle='#fff';c.fillText(String(Math.floor(t*9)*10%1000000).padStart(6,'0'),151,10);
      c.drawImage(scanlines.canvas,0,0);
      video.texture.needsUpdate=true;
      material.map=video.texture;
      video.next=time+(reduced ? .35 : .075);
      painted++;cursor=(index+1)%players.length;
    }
  };
}
