import { lineup } from './arcade-lineup.js';
import { cover } from '../street/neon-art.js?v=regatta';

const gold='#ffce77',mint='#63f6c2';
const circle=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
function palm(c,x,y,h,lean){
  c.save();c.translate(x,y);c.scale(h/300,h/300);c.rotate(lean);
  c.fillStyle='#091c27';c.strokeStyle=c.fillStyle;
  c.lineWidth=11;c.beginPath();c.moveTo(0,14);c.quadraticCurveTo(-35,-136,0,-230);c.stroke();
  c.translate(0,-230);
  for(let i=0;i<9;i++){
    c.save();c.rotate(i*.64-2.56);
    const w=92+Math.cos(i*3)*24;
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(35,-w*.89,122,-w*.65);
    for(let j=9;j>0;j--){
      const t=j/10;c.lineTo(120*t,-w*t*(1.04-.42*t)+11);c.lineTo(120*t-2,-w*t*(1.04-.42*t)-1);
    }
    c.closePath();c.fill();c.restore();
  }
  c.restore();
}

export function dubMural(c){
  const g=c.createLinearGradient(0,0,0,600);
  [[0,'#10223d'],[.4,'#953855'],[.65,'#fd8d50'],[.66,'#153f4c'],[1,'#081c2e']].forEach(([t,col])=>g.addColorStop(t,col));
  c.fillStyle=g;c.fillRect(0,0,1600,600);
  c.fillStyle='#ffc56e';circle(c,800,334,283);
  for(let i=0;i<10;i++){c.fillStyle='#ac4252';c.fillRect(512,270+i*21,576,2+i*1.23);}
  c.fillStyle='#0e3847';c.fillRect(0,394,1600,206);
  for(let i=0;i<145;i++){
    c.fillStyle=i%3?'#feb56398':'#6deed888';c.fillRect(800+Math.sin(i*194.42)*(325-i*1.48)-61,396+i*1.43,27+(i*53)%87,2);
  }
  for(let i=0;i<3;i++){
    c.fillStyle=['#4c2b4c','#18344a','#10212f'][i];
    for(let x=0;x<1600;x+=4){
      const y=410+i*20-(140+42*Math.sin(x*.019+i*3)+24*Math.sin(x*.045))*Math.min(1,Math.abs(800-x)/610);
      c.fillRect(x,y,5,450-y);
    }
  }
  for(const s of [-1,1]){
    c.save();if(s<0){c.translate(1600,0);c.scale(-1,1);}
    palm(c,70,510,495,.3);palm(c,344,471,347,-.23);palm(c,205,510,218,.48);c.restore();
  }
  c.fillStyle='#091c27';c.fillRect(0,540,1600,60);
  for(let i=0;i<490;i++){c.fillStyle='#0605181c';c.fillRect(0,i*1.6,1600,.74);}
}

export function marque(c){
  c.textAlign='center';c.lineJoin='round';
  c.strokeStyle='#0c182c';c.lineWidth=18;c.shadowColor='#162334';c.shadowBlur=20;
  c.font='bold 278px Allura, cursive';c.strokeText('Low Tide',740,297,1360);
  c.fillStyle='#fff1b6';c.shadowColor='#ff7145';c.shadowBlur=25;
  c.fillText('Low Tide',740,297,1360);c.shadowBlur=6;c.fillText('Low Tide',740,297,1360);
  c.fillStyle='#11202d';c.fillRect(314,351,908,89);
  c.fillStyle=mint;c.font='bold 45px Arial';c.fillText('C A N N A B I S    •    C L U B',768,413);
}
export function rug(c){
  c.fillStyle='#171729';c.fillRect(0,0,1024,1024);
  c.translate(512,512);
  for(let i=0;i<5;i++){
    c.strokeStyle=['#994056','#de8456','#452338','#11918c','#b36a50'][i];c.lineWidth=[17,5,15,9,3][i];
    const d=491-i*15;c.strokeRect(-d,-d,2*d,2*d);
  }
  for(let j=0;j<4;j++){
    for(let i=-6;i<=6;i++){
      c.save();c.translate(i*61,388);c.rotate(Math.PI/4);
      c.fillStyle=i%2?'#19706c':'#a74c40';c.fillRect(-18,-18,36,36);
      c.fillStyle='#e7a05e';c.fillRect(-6,-6,12,12);c.restore();
    }
    c.rotate(Math.PI/2);
  }
  for(let i=0;i<28;i++){
    c.rotate(Math.PI/14);
    c.fillStyle=i%2?'#663040':'#904c41';
    c.beginPath();c.moveTo(-22,153);c.lineTo(0,i%2?330:274);c.lineTo(22,153);c.fill();
    c.fillStyle='#158981';circle(c,0,215,7);
  }
  for(const [r,col] of [[184,'#d07949'],[176,'#12363f'],[153,'#204f55'],[145,'#161d30'],[78,'#e19760'],[28,'#984452']]){
    c.fillStyle=col;circle(c,0,0,r);
  }
  c.fillStyle='#f5b96e14';for(let i=-512;i<512;i+=4)c.fillRect(i,-512,1,1024);
}

export function planks(c){
  c.fillStyle='#1c141c';c.fillRect(0,0,1024,1024);
  for(let j=0;j<20;j++){
    for(let x=-(j*272%424);x<1024;x+=424){
      c.fillStyle=['#482b30','#523031','#573638','#402931','#453039'][(x+5000+j*7)%5];
      c.fillRect(x,j*52,422,50);
      for(let k=0;k<27;k++){
        c.fillStyle=k%3?'#ffbd6e0c':'#12132022';c.fillRect(x+(k*43)%216,j*52+(k*11)%49,13+(k*83)%183,1);
      }
    }
  }
}
export function makeTelevision(T,kit,root,artwork){
  const {sprite,face}=kit;
  const map=sprite(1152,648,()=>{});
  map.magFilter=T.LinearFilter;
  const tv=face(6.49,1.976,0,4.14,2.328,map,root);
  tv.rotation.y=-Math.PI/2;tv.material.toneMapped=false;
  let index=0;
  function choose(delta){
    index=(index+delta+lineup.length)%lineup.length;
    const game=lineup[index],c=map.image.getContext('2d');
    c.fillStyle='#04121b';c.fillRect(0,0,1152,648);
    if(artwork[index])cover(c,artwork[index],1152,648,game.focusX);
    const g=c.createLinearGradient(0,0,0,648);
    g.addColorStop(0,'#021024d9');g.addColorStop(.32,'#02102400');g.addColorStop(.62,'#02102455');g.addColorStop(.88,'#021024ff');
    c.fillStyle=g;c.fillRect(0,0,1152,648);
    c.fillStyle=mint;c.font='bold 30px Arial';c.fillText('J / '+String(lineup.length).padStart(2,'0')+'     •     FREE PLAY',45,60);
    c.fillStyle='#ffffff';c.font='bold 76px Arial';c.fillText(game.title,43,469,1010);
    c.font='34px Arial';c.fillStyle=gold;c.fillText(game.tagline,46,517);
    const step=1072/lineup.length;
    for(let j=0;j<lineup.length;j++){
      c.fillStyle=j===index?mint:'#3e5763';c.fillRect(44+j*step,564,step-13,7);
      c.fillStyle=j===index?mint:'#92a8b2';c.font='bold 23px Arial';c.fillText(String(j+1).padStart(2,'0'),44+j*step,608);
    }
    map.needsUpdate=true;
    return game;
  }
  choose(0);
  return {choose,get selected(){return lineup[index];}};
}
