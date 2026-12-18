// Close-up art for the playing surface. A transparent strip above the far
// rail keeps the actual dealer and the rest of the 3D room in view.
export const cyan='#6afaff', pink='#ff4d97', white='#edfaff', dim='#98b9cf';
export const suits={S:'♠',H:'♥',D:'♦',C:'♣'};
export const names={S:'Spades',H:'Hearts',D:'Diamonds',C:'Clubs'};
export const count=n=>n+(n===1?' chip':' chips');
export const netLabel=n=>n===0?'Stake returned':(n>0?'+':'−')+count(Math.abs(n));
export const limit=(n,min,max)=>Math.max(min,Math.min(n,max));
export function text(c,word,x,y,size,colour=white,width=10000,align='center',style='title') {
  c.save();c.fillStyle=colour;c.textAlign=align;c.textBaseline='middle';
  c.font=style==='title' ? 'italic 800 '+size+'px "Barlow Condensed", sans-serif' :
    style==='suit' ? 'bold '+size+'px Georgia,serif':'600 '+size+'px Barlow,sans-serif';
  c.fillText(String(word),x,y,width);c.restore();
}
export function panel(c,x,y,w,h,cut,fill,stroke) {
  c.beginPath();c.moveTo(x+cut,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-cut);
  c.lineTo(x+w-cut,y+h);c.lineTo(x,y+h);c.lineTo(x,y+cut);c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=1.4;c.stroke();}
}

export function key(c,x,y,w,h,label,mode,disabled) {
  const strong=mode==='accent',red=mode==='red';
  const colour=strong?cyan:red?pink:'#476388';
  c.save();
  const light=c.createLinearGradient(0,y,0,y+h);
  light.addColorStop(0,strong?'#a0fffa':red?'#c91d61':'#243959');
  light.addColorStop(1,strong?'#23c5cd':red?'#73153d':'#0d1931');
  panel(c,x,y+4,w,h,10,'#020818','#243552');
  if(disabled)c.globalAlpha=.42;
  panel(c,x,y,w,h,10,light,colour);
  c.fillStyle=strong?'#dfffff':'#97eaff88';c.fillRect(x+13,y+2,w*.24,2);
  text(c,label.toUpperCase(),x+w/2,y+h/2,limit(h*.46,16,28),strong?'#032334':white,w-15);
  c.restore();
}

let grain;
function cloth(c) {
  if(!grain){
    grain=document.createElement('canvas');grain.width=grain.height=160;
    const pen=grain.getContext('2d');
    for(let y=0;y<160;y+=2) for(let x=0;x<160;x+=2){
      pen.fillStyle=(x*27+y*37+x*y)%16<8?'#79d6ed0b':'#0212261c';pen.fillRect(x,y,1,2);
    }
  }
  return c.createPattern(grain,'repeat');
}

export function table(c,w,h,top,rail) {
  const path=(y,fill,stroke,thickness=2)=>{
    c.beginPath();c.moveTo(-10,h);c.lineTo(-10,y+h*.038);
    c.quadraticCurveTo(w*.5,y-h*.04,w+10,y+h*.038);c.lineTo(w+10,h);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=thickness;c.strokeStyle=stroke;c.stroke();}
  };
  const glow=c.createRadialGradient(w*.5,(top+rail)*.47,0,w*.5,top+h*.32,Math.max(w*.66,h*.59));
  glow.addColorStop(0,'#095260');glow.addColorStop(.64,'#072e43');glow.addColorStop(1,'#060e21');
  path(top-18,'#142039','#48627a');path(top-14,'#070d1e',pink,2.5);
  path(top-5,'#254660',cyan,2);path(top,glow,'#091021',5);path(top+3,cloth(c),'#51aebe66');
  path(top+11,null,'#7bd0ca55',1);
  c.fillStyle='#050b19';c.fillRect(0,rail,w,h-rail);
  const strip=c.createLinearGradient(0,rail,0,h);
  strip.addColorStop(0,'#253858');strip.addColorStop(.11,'#0e1c35');strip.addColorStop(1,'#050b18');
  c.fillStyle=strip;c.fillRect(0,rail+3,w,h-rail-3);
  c.fillStyle='#4276a0';c.fillRect(0,rail+2,w,1);
  for(const s of [-1,1]){
    c.fillStyle=cyan;c.fillRect(s===1?w*.79:0,rail+1,w*.21,2);
    for(let i=0;i<4;i++) c.fillRect((s===1?w*.78:w*.22)+s*i*-7,rail+1,3,2);
  }
}
function disc(c,x,y,r,fill,stroke) {
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.lineWidth=1.3;c.strokeStyle=stroke;c.stroke();}
}
export function chip(c,x,y,r,value,active=false,layers=1) {
  c.save();c.translate(x,y);c.scale(1,.88);
  const colour=({1:'#ca255a',2:'#2961c4',4:'#2961c4',5:'#008d82',6:'#008d82',10:'#773abb'})[value]||'#ad6013';
  if(active) {c.shadowColor=cyan;c.shadowBlur=14;disc(c,0,2,r+4,'#38dee533',cyan);c.shadowBlur=0;}
  for(let i=layers;i>0;i--){
    disc(c,0,3*i,r,'#10172f');disc(c,0,3*i-1,r,colour);
  }
  disc(c,0,0,r,colour,'#a7b8cc');
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4);c.fillStyle='#eafffd';c.fillRect(-r*.125,-r,r*.25,r*.25);
  }
  disc(c,0,0,r*.72,colour,'#efffff');
  disc(c,0,0,r*.56,null,'#ffffff55');
  text(c,value,0,0,Math.max(11,r*.94),white,r*1.26,'center','body');c.restore();
}

export function card(c,x,y,w,code,angle=0) {
  const h=w*1.395;
  c.save();c.translate(x,y);c.rotate(angle);
  c.shadowColor='#000a';c.shadowOffsetY=4;c.shadowBlur=9;
  c.beginPath();c.roundRect(-w/2,-h/2,w,h,w*.07);
  c.fillStyle=code?'#f6faff':'#102846';c.fill();c.shadowBlur=c.shadowOffsetY=0;
  c.lineWidth=2;c.strokeStyle=code?'#dafaff':'#5fd7e8';c.stroke();
  if(!code){
    c.clip();c.strokeStyle='#496589';c.lineWidth=1;
    for(let t=-12;t<13;t++) {
      c.beginPath();c.moveTo(-w,t*w*.145-w);c.lineTo(w,t*w*.145+w);c.stroke();
      c.beginPath();c.moveTo(-w,t*w*.145+w);c.lineTo(w,t*w*.145-w);c.stroke();
    }
    c.save();c.rotate(Math.PI*.25);c.fillStyle='#101124';c.fillRect(-w*.28,-w*.28,w*.56,w*.56);
    c.strokeStyle=pink;c.lineWidth=2;c.strokeRect(-w*.28,-w*.28,w*.56,w*.56);c.restore();
    text(c,'7',0,0,w*.56,cyan);
  } else {
    const colour='HD'.includes(code[1])?'#cf154e':'#061d37';
    const rank=code[0]==='T'?'10':code[0],suit=suits[code[1]];
    for(let i=0;i<2;i++){
      text(c,rank,-w*.347,-h*.373,w*.268,colour,w*.26,'center','body');
      text(c,suit,-w*.347,-h*.207,w*.205,colour,w*.24,'center','suit');c.rotate(Math.PI);
    }
    if('JQK'.includes(rank)){
      c.save();c.rotate(Math.PI/4);c.fillStyle='#d3ddec';c.fillRect(-w*.237,-w*.237,w*.474,w*.474);c.restore();
      text(c,rank,0,0,w*.48,colour);
    }else text(c,suit,0,0,w*.54,colour,w*.56,'center','suit');
  }
  c.restore();
}

export function banknote(c,x,y,w) {
  c.save();c.translate(x,y);c.rotate(-.14);
  for(let i=3;i>=0;i--){
    c.fillStyle=i?'#286161':'#4e9d85';c.fillRect(-w*.5,-w*.24+i*4,w,w*.48);
    c.strokeStyle='#aefedb';c.lineWidth=1;c.strokeRect(-w*.48,-w*.22+i*4,w*.96,w*.44);
  }
  for(let i=0;i<23;i++){
    c.beginPath();c.ellipse(0,0,w*.27,w*.19,i*.11,0,Math.PI*2);c.strokeStyle='#a4ffdf65';c.stroke();
  }
  disc(c,0,0,w*.154,'#234444','#acffe5');
  text(c,'1',0,0,w*.29,'#b5ffdf');
  text(c,'JEDIN',-w*.32,-w*.143,w*.094,'#baffef');text(c,'01',w*.38,w*.141,w*.087,'#c4fff1');
  c.restore();
}
