import { busStops, pocketColour, wheelOrder } from './casino-rules.js?v=signal';

const tau=Math.PI*2;
const ice='#65f6ff', pink='#ff3987', ink='#071123';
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

function rule(c,x,y,w,h,colour=pink,width=2) {
  c.strokeStyle=colour; c.lineWidth=width; c.strokeRect(x,y,w,h);
}

// Both the 3D wheel and the playable table use the same physical pocket order.
// The centre of 0 sits at twelve o'clock, clockwise around the rim.
export function paintWheel(c) {
  c.save();c.scale(c.canvas.width/960,c.canvas.height/960);c.translate(480,480);
  const rim=c.createRadialGradient(0,0,397,0,0,478);
  for (const [pos,colour] of [[0,'#040919'],[.28,'#344e79'],[.36,'#10172e'],[.68,'#60729c'],[1,'#071326']]) rim.addColorStop(pos,colour);
  disk(c,474,rim,ice,5);disk(c,454,null,pink,3);disk(c,415,'#11102d','#5cdcea',6);
  const step=tau/37;
  for(const n of wheelOrder) {
    c.beginPath();c.moveTo(0,0);c.arc(0,0,404,-Math.PI/2-step/2,-Math.PI/2+step/2);
    c.closePath();c.fillStyle=colours[pocketColour(n)];c.fill();c.strokeStyle=ice;c.lineWidth=2;c.stroke();
    label(c,String(n),0,-367,'bold 36px Arial', '#fff5d1',56);
    c.rotate(step);
  }
  disk(c,334,'#0b090b73',pink,3);
  disk(c,269,'#14162b',ice,6);
  const wood=c.createRadialGradient(28,-14,14,0,0,253);
  wood.addColorStop(0,'#090d23');wood.addColorStop(.34,'#203953');wood.addColorStop(.89,'#20131b');wood.addColorStop(1,'#273560');
  disk(c,253,wood,pink,3);
  for(let i=0;i<24;i++){
    c.beginPath();c.moveTo(-9,-103);c.lineTo(0,-226);c.lineTo(9,-103);
    c.fillStyle=i%3 ? '#28eeff39':'#fb297672';c.fill();c.rotate(tau/24);
  }
  disk(c,231,null,pink,2);disk(c,112,ink,pink,5);disk(c,98,null,ice,2);
  for(let i=0;i<4;i++) {
    c.fillStyle=pink;c.fillRect(-7,99,14,62);c.save();c.translate(0,169);
    disk(c,15,'#d0fbff','#304463',4);c.restore();c.rotate(tau/4);
  }
  label(c,'7',0,5,'italic bold 136px Arial',ice,106);c.restore();
}

export function marquee(c) {
  const {width:w,height:h}=c.canvas;
  c.fillStyle=ink;c.fillRect(0,0,w,h);
  for(let i=0;i<h;i+=5){c.fillStyle='#222040';c.fillRect(0,i,w,1);}
  for(const side of [-1,1]){
    c.save();c.translate(w/2+side*595,h/2);
    for(let i=-3;i<=3;i++) {
      c.fillStyle=i%2 ? '#45dfff':'#ef246e';
      c.fillRect(-150+Math.abs(i)*15,i*27-4,300-Math.abs(i)*30,8);
    }
    c.save();c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-79,-79,158,158);
    rule(c,-74,-74,148,148,'#ff347e',9);rule(c,-60,-60,120,120,'#80224e',3);c.restore();
    c.shadowColor='#ff2472';c.shadowBlur=24;
    label(c,'7',-3,2,'italic 900 155px Arial','#fff2fc',110);c.restore();
  }
  label(c,'L U C K Y   S E V E N',w/2,49,'bold 45px Arial',ice,720);
  c.save();c.translate(w/2,187);c.transform(1,0,-.18,1,0,0);
  c.shadowColor='#ff1764';c.shadowBlur=28;
  label(c,'CASINO',-3,9,'900 222px Arial','#c31567',865);
  label(c,'CASINO',0,-2,'900 222px Arial','#ff80bc',865);
  c.restore();
  for(const y of [5,289]){c.fillStyle=ice;c.fillRect(0,y,w,5);}
}

export function plaque(c,text) {
  const {width:w,height:h}=c.canvas;
  c.fillStyle=ink;c.fillRect(0,0,w,h);
  for(const s of [-1,1]){
    c.fillStyle=s===-1?ice:pink;c.fillRect(0,s===-1?1:h-6,w,5);
    for(let i=0;i<3;i++) {
      c.save();c.translate(w/2+s*(w/2-20-i*16),h/2);c.transform(1,0,-.24,1,0,0);c.fillRect(-4,-30,8,60);c.restore();
    }
  }
  c.shadowColor='#2be8ff';c.shadowBlur=12;
  label(c,text.toUpperCase(),w/2,h/2+3,'italic 900 75px Arial','#deffff',w-148);
}

export function suitPanel(c,suit) {
  const {width:w,height:h}=c.canvas;
  const colour=suit==='♥' || suit==='♦' ? pink:ice;
  c.fillStyle='#070c1c';c.fillRect(0,0,w,h);rule(c,9,9,w-18,h-18,colour,4);
  c.translate(w/2,h/2);
  for(const s of [-1,1]){
    c.save();c.scale(1,s);c.strokeStyle=colour;
    for(let i=0;i<4;i++){
      c.lineWidth=i===0?8:3;
      c.beginPath();c.moveTo(-119,245-i*30);c.lineTo(0,287-i*30);c.lineTo(119,245-i*30);c.stroke();
    }
    c.restore();
  }
  c.shadowColor=colour;c.shadowBlur=30;
  label(c,suit,0,-7,'250px Georgia',colour,220);
  c.shadowBlur=0;
  for(let i=-130;i<130;i+=6){c.fillStyle='#02051966';c.fillRect(-151,i,302,2);}
}

export function carpet(c) {
  c.fillStyle='#10182c';c.fillRect(0,0,512,512);
  for(let j=-1;j<5;j++)for(let i=-1;i<5;i++){
    const x=i*128,y=j*128;
    c.strokeStyle='#273354';c.lineWidth=3;
    c.beginPath();c.moveTo(x+12,y);c.lineTo(x+107,y);c.lineTo(x+128,y+21);c.lineTo(x+128,y+116);c.stroke();
    c.fillStyle=(i+j)%2?'#2e6780':'#80315b';
    c.fillRect(x+27,y+10,39,3);c.fillRect(x+116,y+70,3,19);
  }
}

export function felt(c,game) {
  const w=c.canvas.width,h=c.canvas.height;
  c.fillStyle='#094455';c.fillRect(0,0,w,h);
  if(game==='roulette'){
    const x=85,y=35,sw=72,sh=81;
    c.fillStyle=colours.green;c.fillRect(9,y,76,sh*3);rule(c,9,y,76,sh*3,ice);
    label(c,'0',47,y+122,'bold 40px Arial',ice,50);
    for(let n=1;n<=36;n++){
      const u=x+Math.floor((n-1)/3)*sw,v=y+(2-(n-1)%3)*sh;
      c.fillStyle=colours[pocketColour(n)];c.fillRect(u,v,sw,sh);rule(c,u,v,sw,sh,ice);
      label(c,String(n),u+sw/2,v+sh/2,'bold 36px Arial','#f4ffff',59);
    }
    ['1–18','EVEN','RED','BLACK','ODD','19–36'].forEach((word,i)=>{
      rule(c,x+sw*2*i,278,sw*2,70,ice);label(c,word,x+sw*(i*2+1),315,'bold 24px Arial',ice,129);
    });
    return;
  }
  c.translate(w/2,h/2);
  c.beginPath();c.ellipse(0,0,w*.455,h*.438,0,0,tau);c.strokeStyle=pink;c.lineWidth=5;c.stroke();
  if(game==='bus') {
    label(c,'RIDE THE BUS',0,-118,'bold 48px Arial',ice,570);
    c.fillStyle=pink;c.fillRect(-220,98,440,6);
    busStops.forEach(({multiplier},i)=>{
      c.save();c.translate((i-1.5)*144,101);disk(c,38,ink,ice,4);
      label(c,multiplier+'×',0,0,'bold 29px Arial',ice,65);c.restore();
    });
    return;
  }
  label(c,'L U C K Y   S E V E N',0,-76,'bold 21px Arial',ice,510);
  label(c,game==='blackjack'?'BLACKJACK PAYS 3 TO 2':'THREE CARD POKER',0,-25,'bold 38px Arial',ice,654);
  for (let i=-2;i<=2;i++){
    c.save();c.translate(i*139,124-i*i*16);c.rotate(-i*.21);
    if(game==='poker'){disk(c,32,null,ice,3);c.translate(0,-68);disk(c,30,null,pink,3);}
    else rule(c,-42,-45,84,90,ice,3);
    c.restore();
  }
}
