import { busStops, pocketColour, wheelOrder } from './casino-rules.js';

const tau=Math.PI*2;
const cream='#ffe0a3', gold='#d49856', ink='#1c0e1b';
const colours={red:'#bd2836',black:'#171724',green:'#087654'};

function disk(c,r,fill,stroke,width=1) {
  c.beginPath(); c.arc(0,0,r,0,tau);
  if (fill) {c.fillStyle=fill; c.fill();}
  if (stroke) {c.lineWidth=width; c.strokeStyle=stroke; c.stroke();}
}

function label(c,text,x,y,font,colour,maxWidth) {
  c.textAlign='center'; c.textBaseline='middle'; c.font=font;
  c.fillStyle=colour;c.fillText(text,x,y,maxWidth);
}

function rule(c,x,y,w,h,colour=gold,width=2) {
  c.strokeStyle=colour; c.lineWidth=width; c.strokeRect(x,y,w,h);
}

// Both the 3D wheel and the playable table use the same physical pocket order.
// The centre of 0 sits at twelve o'clock, clockwise around the rim.
export function paintWheel(c) {
  c.save();c.scale(c.canvas.width/960,c.canvas.height/960);c.translate(480,480);
  const rim=c.createRadialGradient(0,0,397,0,0,478);
  for (const [pos,colour] of [[0,'#29100c'],[.28,'#954629'],[.36,'#451611'],[.68,'#bc6e38'],[1,'#3b1313']]) rim.addColorStop(pos,colour);
  disk(c,474,rim,cream,5);disk(c,454,null,gold,3);disk(c,415,'#100d13','#efbc69',6);
  const step=tau/37;
  for(const n of wheelOrder) {
    c.beginPath();c.moveTo(0,0);c.arc(0,0,404,-Math.PI/2-step/2,-Math.PI/2+step/2);
    c.closePath();c.fillStyle=colours[pocketColour(n)];c.fill();c.strokeStyle=cream;c.lineWidth=2;c.stroke();
    label(c,String(n),0,-367,'bold 36px Georgia', '#fff5d1',56);
    c.rotate(step);
  }
  disk(c,334,'#0b090b73',gold,3);
  disk(c,269,'#392119',cream,6);
  const wood=c.createRadialGradient(28,-14,14,0,0,253);
  wood.addColorStop(0,'#301615');wood.addColorStop(.34,'#64301d');wood.addColorStop(.89,'#20131b');wood.addColorStop(1,'#7d3421');
  disk(c,253,wood,gold,3);
  for(let i=0;i<24;i++){
    c.beginPath();c.moveTo(-9,-103);c.lineTo(0,-226);c.lineTo(9,-103);
    c.fillStyle=i%3 ? '#bf815439':'#d0915972';c.fill();c.rotate(tau/24);
  }
  disk(c,231,null,gold,2);disk(c,112,ink,gold,5);disk(c,98,null,cream,2);
  for(let i=0;i<4;i++) {
    c.fillStyle=gold;c.fillRect(-7,99,14,62);c.save();c.translate(0,169);
    disk(c,15,'#ffd991','#744825',4);c.restore();c.rotate(tau/4);
  }
  label(c,'7',0,5,'italic bold 136px Georgia',cream,106);c.restore();
}

export function marquee(c) {
  const w=c.canvas.width, h=c.canvas.height;
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#290f21');sky.addColorStop(.66,'#62152b');sky.addColorStop(1,'#1b1020');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  rule(c,8,8,w-16,h-16,gold,6);rule(c,34,32,w-68,h-64,'#f58952',3);
  for(const edge of [19,h-19]) for(let i=0;i<53;i++) {
    c.save();c.translate(25+(w-50)*i/52,edge);disk(c,5.2,'#fff3c6');c.restore();
  }
  for(const s of [-1,1]) {
    c.save();c.translate(w/2+s*w*.39,h/2);c.scale(s,1);
    for(let i=-3;i<=3;i++){
      c.fillStyle=Math.abs(i)%2 ? '#e3924c':'#ffdb96';
      c.fillRect(-111+Math.abs(i)*11,i*19-2,222-Math.abs(i)*22,4);
    }
    c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-64,-64,128,128);
    rule(c,-62,-62,124,124,cream,4);rule(c,-51,-51,102,102,gold,2);
    c.rotate(-Math.PI/4);c.scale(s,1);
    label(c,'7',0,6,'italic bold 110px Georgia',cream,78);c.restore();
  }
  label(c,'L U C K Y   S E V E N',w/2,68,'bold 40px Georgia',cream,w*.51);
  c.shadowColor='#ff392d';c.shadowBlur=21;
  label(c,'C A S I N O',w/2,182,'900 178px Georgia','#fff3cf',w*.615);
  c.shadowBlur=0;
}

export function plaque(c,text) {
  const {width:w,height:h}=c.canvas;
  c.fillStyle='#221323';c.fillRect(0,0,w,h);
  rule(c,5,5,w-10,h-10,cream,4);rule(c,14,14,w-28,h-28,gold,2);
  for (const x of [42,w-42]) label(c,'♦',x,h/2+1,'44px Georgia','#ff7255',26);
  label(c,text.toUpperCase(),w/2,h/2+4,'bold 65px Georgia',cream,w-130);
}

export function suitPanel(c,suit) {
  const {width:w,height:h}=c.canvas;
  c.fillStyle='#2a1020';c.fillRect(0,0,w,h);
  for(let i=0;i<3;i++) rule(c,9+i*8,9+i*8,w-18-i*16,h-18-i*16,i===1?cream:gold,2);
  c.save();c.translate(w/2,h/2);
  for(const s of [-1,1]){
    c.save();c.scale(1,s);
    for(let i=-7;i<=7;i++){
      c.strokeStyle=i%3 ? '#9e5340':'#ffcc86';c.lineWidth=3;
      c.beginPath();c.moveTo(0,0);c.lineTo(i*16,235-Math.abs(i)*6);c.lineTo(i*16,h*.5-27);c.stroke();
    }
    c.restore();
  }
  c.save();c.scale(.79,1.14);c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-108,-108,216,216);
  rule(c,-107,-107,214,214,cream,4);rule(c,-97,-97,194,194,gold,3);c.restore();
  label(c,suit,0,2,'156px Georgia',suit==='♥' || suit==='♦' ? '#ff5855':cream,148);
  c.restore();
}

export function carpet(c) {
  c.fillStyle='#531936';c.fillRect(0,0,512,512);
  for(let j=0;j<=4;j++) for(let i=-1;i<=4;i++) {
    c.save();c.translate(i*128+(j%2)*64,j*128);
    for(let n=1;n<=4;n++) {
      c.beginPath();c.arc(0,0,n*20,Math.PI*1.14,Math.PI*1.86);
      c.strokeStyle=n===4?'#aa664b':'#802847';c.lineWidth=3;c.stroke();
    }
    c.rotate(Math.PI/4);c.fillStyle='#ad7354';c.fillRect(-6,-6,12,12);c.restore();
  }
  // Fine, repeatable woven grain without loading a separate material.
  for(let i=0;i<44000;i++){
    c.fillStyle=i%2 ? '#09031130':'#fec89912';
    c.fillRect((i*1879)%512,(i*i*17+Math.floor(i/512)*23)%512,1,2);
  }
}

export function felt(c,game) {
  const w=c.canvas.width,h=c.canvas.height;
  c.fillStyle='#075849';c.fillRect(0,0,w,h);
  if(game==='roulette'){
    const x=85,y=35,sw=72,sh=81;
    c.fillStyle=colours.green;c.fillRect(9,y,76,sh*3);rule(c,9,y,76,sh*3,cream);
    label(c,'0',47,y+122,'bold 40px Georgia',cream,50);
    for(let n=1;n<=36;n++){
      const u=x+Math.floor((n-1)/3)*sw,v=y+(2-(n-1)%3)*sh;
      c.fillStyle=colours[pocketColour(n)];c.fillRect(u,v,sw,sh);rule(c,u,v,sw,sh,cream);
      label(c,String(n),u+sw/2,v+sh/2,'bold 36px Georgia','#fff2d3',59);
    }
    ['1–18','EVEN','RED','BLACK','ODD','19–36'].forEach((word,i)=>{
      rule(c,x+sw*2*i,278,sw*2,70,cream);label(c,word,x+sw*(i*2+1),315,'bold 24px Georgia',cream,129);
    });
    return;
  }
  c.translate(w/2,h/2);
  c.beginPath();c.ellipse(0,0,w*.455,h*.438,0,0,tau);c.strokeStyle=gold;c.lineWidth=5;c.stroke();
  if(game==='bus') {
    label(c,'RIDE THE BUS',0,-118,'bold 48px Georgia',cream,570);
    c.fillStyle=gold;c.fillRect(-220,98,440,6);
    busStops.forEach(({multiplier},i)=>{
      c.save();c.translate((i-1.5)*144,101);disk(c,38,ink,cream,4);
      label(c,multiplier+'×',0,0,'bold 29px Georgia',cream,65);c.restore();
    });
    return;
  }
  label(c,'L U C K Y   S E V E N',0,-76,'bold 21px Georgia',cream,510);
  label(c,game==='blackjack'?'BLACKJACK PAYS 3 TO 2':'THREE CARD POKER',0,-25,'bold 38px Georgia',cream,654);
  for (let i=-2;i<=2;i++){
    c.save();c.translate(i*139,124-i*i*16);c.rotate(-i*.21);
    if(game==='poker'){disk(c,32,null,cream,3);c.translate(0,-68);disk(c,30,null,gold,3);}
    else rule(c,-42,-45,84,90,cream,3);
    c.restore();
  }
}
