// Texture artwork is only used as a skin on individual physical objects.
// Nothing in this module projects or draws a screen-space game.
export const cyan='#58eff1',pink='#ff4289',white='#ebfaff',gold='#ffca75';
export const suits={S:'♠',H:'♥',D:'♦',C:'♣'};
export const names={S:'Spades',H:'Hearts',D:'Diamonds',C:'Clubs'};
export const count=n=>n+(n===1?' chip':' chips');
export const netLabel=n=>n===0?'Stake returned':(n>0?'+':'−')+count(Math.abs(n));
export function text(c,word,x,y,size,colour=white,width=10000,style='title') {
  c.save();c.fillStyle=colour;c.textAlign='center';c.textBaseline='middle';
  c.font=style==='title' ? 'italic 800 '+size+'px "Barlow Condensed", sans-serif' :
    style==='suit' ? 'bold '+size+'px Georgia,serif':'bold '+size+'px Arial,sans-serif';
  c.fillText(String(word),x,y,width);c.restore();
}
export function circle(c,x,y,r,fill,stroke,width=2){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function cardPaint(c,code){
  const front=!!code;
  c.fillStyle=front?'#bec6c6':'#0a2040';c.fillRect(0,0,256,360);
  if(!front){
    c.strokeStyle='#24657c';c.lineWidth=2;
    for(let i=-16;i<21;i++){
      c.beginPath();c.moveTo(0,i*18);c.lineTo(256,i*18+256);
      c.moveTo(0,i*18);c.lineTo(256,i*18-256);c.stroke();
    }
    c.strokeStyle=cyan;c.lineWidth=6;c.strokeRect(9,9,238,342);
    c.translate(128,180);c.rotate(Math.PI/4);c.fillStyle='#0c1430';c.fillRect(-70,-70,140,140);
    c.strokeStyle=pink;c.strokeRect(-70,-70,140,140);c.rotate(-Math.PI/4);
    text(c,'7',0,1,149,cyan);return;
  }
  const [r,s]=code,icon=suits[s],rank=r==='T'?'10':r;
  const tint='DH'.includes(s)?'#c2114f':'#071329';
  for(let i=0;i<2;i++){
    text(c,rank,44,54,75,tint,77,'body');text(c,icon,44,112,52,tint,57,'suit');
    c.translate(256,360);c.rotate(Math.PI);
  }
  if('KQJ'.includes(r)){
    c.save();c.translate(128,180);c.rotate(Math.PI/4);
    c.strokeStyle='#9ca3be';c.lineWidth=6;c.strokeRect(-57,-57,114,114);c.restore();
    text(c,rank,128,181,124,tint);
  }else text(c,icon,128,180,148,tint,149,'suit');
}
const chipColour=n=>({1:'#c71450',2:'#1b5fc3',4:'#1b5fc3',5:'#007464',6:'#007464',10:'#7031b1'})[n]||'#b04e0c';
function chipPaint(c,n){
  c.translate(128,128);
  circle(c,0,0,128,chipColour(n),'#e8e9e7',6);
  for(let i=0;i<10;i++){
    c.fillStyle='#effafa';c.fillRect(-12,-128,24,31);c.rotate(Math.PI/5);
  }
  circle(c,0,0,91,null,'#e6ffff',5);circle(c,0,0,79,null,'#d9faff91',2);
  text(c,n,0,5,117,'#ffffff',149,'body');
}

export function tableKit(T) {
  const atlas=new Map(),paints=new Map();
  const plane=new T.PlaneGeometry(),disc=new T.CircleGeometry(1,80);
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,48);
  const sphere=new T.SphereGeometry(1,20,14);
  function texture(w,h,paint) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return new T.MeshBasicMaterial({map,toneMapped:false});
  }
  function art(id,w,h,paint) {
    if(!atlas.has(id))atlas.set(id,texture(w,h,paint));
    return atlas.get(id);
  }
  function mat(colour,glow=false){
    const id=colour+glow;
    if(!paints.has(id))paints.set(id,glow ? new T.MeshBasicMaterial({color:colour,toneMapped:false}) :
      new T.MeshStandardMaterial({color:colour,metalness:.28,roughness:.49}));
    return paints.get(id);
  }
  const light=colour=>mat(colour,true);
  function mesh(parent,geo,m,x,y,z,sx=1,sy=1,sz=1){
    const o=new T.Mesh(geo,typeof m==='string'?mat(m):m);
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
  }
  const box=(parent,x,y,z,w,h,d,m)=>mesh(parent,cube,m,x,y,z,w,h,d);
  const drum=(parent,x,y,z,r,h,m)=>mesh(parent,cylinder,m,x,y,z,r,h,r);
  const ball=(parent,x,y,z,r,m)=>mesh(parent,sphere,m,x,y,z,r,r,r);
  function flat(parent,x,y,z,w,d,m,round=false) {
    const size=round?.5:1;
    const o=mesh(parent,round?disc:plane,m,x,y,z,w*size,d*size);
    o.rotation.x=-Math.PI/2;return o;
  }
  function ring(parent,x,y,z,r,t,m){
    const key='ring:'+r+':'+t;
    if(!atlas.has(key))atlas.set(key,new T.TorusGeometry(r,t,8,88));
    const o=mesh(parent,atlas.get(key),m,x,y,z);o.rotation.x=-Math.PI/2;return o;
  }
  function shadow(parent,x,z,w,d,round=true) {
    const m=art('shadow',128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#010415e3');g.addColorStop(.65,'#0104199a');g.addColorStop(1,'#01041100');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    m.transparent=true;m.depthWrite=false;
    return flat(parent,x,.002,z,w,d,m,round);
  }

  // A reusable emissive print. Only upload again when its text changes.
  function readout(parent,w,d,pixels=768,vertical=false) {
    const h=Math.max(72,Math.min(256,Math.round(pixels*d/w)));
    const m=texture(pixels,h,()=>{}),ctx=m.map.image.getContext('2d');
    const obj=vertical?mesh(parent,plane,m,0,0,0,w,d,1):flat(parent,0,0,0,w,d,m);
    let prev;
    function write(label,colour=white,background='#07162a',style='title',size=.815,span=.91) {
      const id=label+'|'+colour+'|'+background+'|'+style;
      if(id===prev)return;
      prev=id;ctx.clearRect(0,0,pixels,h);
      if(background){ctx.fillStyle=background;ctx.fillRect(0,0,pixels,h);}
      m.transparent=!background;m.depthWrite=!!background;
      text(ctx,label,pixels/2,h*.51,h*size,colour,pixels*span,style);
      m.map.needsUpdate=true;
    }
    return {obj,write,dispose(){m.map.dispose();m.dispose();}};
  }

  function token(parent,n,layers=1) {
    const g=new T.Group();parent.add(g);
    const r=.05,thickness=.013;
    const band=art('band'+n,256,32,c=>{
      c.fillStyle=chipColour(n);c.fillRect(0,0,256,32);
      c.fillStyle='#e3eefa';for(let i=0;i<8;i++)c.fillRect(i*32,0,9,32);
      c.fillStyle='#08081f99';c.fillRect(0,0,256,5);
    });
    for(let j=0;j<layers;j++)drum(g,0,(j+.5)*thickness,0,r,thickness,band).rotation.y=.38*j;
    flat(g,0,layers*thickness+.0006,0,2*r,2*r,art('chip'+n,256,256,c=>chipPaint(c,n)),true);
    g.name='Chip · '+n;
    return g;
  }
  function card(parent,code) {
    const g=new T.Group();parent.add(g);g.name='Playing card';
    box(g,0,0,0,1,.022,1.405,'#d2d5d6');
    flat(g,0,.0115,0,1,1.405,art('card'+code,256,360,c=>cardPaint(c,code)));
    const back=flat(g,0,-.0115,0,1,1.405,art('cardnull',256,360,c=>cardPaint(c,null)));
    back.rotation.x=Math.PI/2;back.rotateZ(Math.PI);
    return g;
  }
  return {art,texture,mat,light,mesh,box,drum,ball,flat,ring,shadow,readout,token,card};
}
