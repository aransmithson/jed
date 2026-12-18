// Procedural night skyline, three parallax depths, engine plume and debris.
const cyan='#67feff', rose='#ff3382';
function polygon(c,points,paint) {
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();
  c.fillStyle=paint;c.fill();
}
function ship(c,x,y,angle,size,t,powered) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    polygon(c,[[2,4],[27,27],[28,43],[6,33]],'#304775');
    polygon(c,[[10,18],[26,30],[26,35],[9,28]],rose);
    polygon(c,[[5,-19],[15,-9],[12,32],[0,36]],'#5982bf');
    c.restore();
  }
  if(powered){
    const n=60+Math.sin(t*45)*8;
    c.shadowBlur=20;c.shadowColor=cyan;
    polygon(c,[[-10,32],[10,32],[5,58],[0,35+n],[-6,55]],'#00bfff');
    polygon(c,[[-7,32],[7,32],[0,34+n*.69]],'#fbffff');
    c.shadowBlur=0;
  }
  const metal=c.createLinearGradient(-13,0,13,0);
  metal.addColorStop(0,'#7594d5');metal.addColorStop(.29,'#f6ffff');metal.addColorStop(.7,'#96cbea');metal.addColorStop(1,'#4b457f');
  polygon(c,[[0,-54],[9,-31],[13,-9],[10,24],[-10,24],[-13,-9],[-9,-31]],metal);
  polygon(c,[[0,-54],[8,-31],[-8,-31]],rose);
  polygon(c,[[-8,-17],[0,-25],[8,-17],[7,-3],[-7,-3]],'#092039');
  polygon(c,[[-6,-15],[0,-22],[6,-15],[4,-13],[-6,-8]],'#16efff');
  c.fillStyle='#202443';c.fillRect(-10,17,20,9);c.fillStyle=cyan;c.fillRect(-11,28,22,3);
  c.restore();
}
export function skyline(c,w,h,t) {
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#020617');grad.addColorStop(.52,'#131444');grad.addColorStop(.86,'#76265e');grad.addColorStop(1,'#ed3972');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  for(let i=0;i<115;i++){
    const a=(i*197.7)%h;
    c.fillStyle=i%4?'#94ddff88':'#ecffff';
    c.fillRect((i*i*71.31)%w,(a+t*19*(i%3+1))%h,1.4,1.6+(t?i%7:0));
  }
  const radius=Math.min(w*.19,h*.246), x=w*.74,y=h*.405;
  c.save();c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.clip();
  const sun=c.createLinearGradient(0,y-radius,0,y+radius);
  sun.addColorStop(0,'#ffcd87');sun.addColorStop(.4,'#ff539b');sun.addColorStop(1,'#6f2094');
  c.fillStyle=sun;c.fillRect(x-radius,y-radius,2*radius,2*radius);
  for(let i=0;i<12;i++){c.fillStyle='#1b1548';c.fillRect(x-radius,y+radius*(i/9-.25),2*radius,radius*(i+1)*.006);}
  c.restore();
  for(let layer=0;layer<3;layer++){
    const span=Math.max(22,w/(37-7*layer)),slide=t*14*(layer+1), offset=Math.floor(slide/span);
    for(let i=-1;i<w/span+2;i++){
      const k=i+offset+50*layer+47;
      const bx=i*span-slide%span, bh=h*(.13+(k*71%37)*.008-.047*layer)+Math.cos(k*14)*h*.06;
      const by=h-bh+Math.min(1,t*.15)*h*(.14+layer*.065);
      c.fillStyle=['#33234a','#191a41','#090c23'][layer];c.fillRect(bx,by,span+1,h);
      c.fillRect(bx+span*.2,by-12,span*.6,13);c.fillRect(bx+span*.26,by-36,2,35);
      c.fillStyle=k%2?rose:cyan;c.fillRect(bx+span*.26,by-38,2,3);
      if(k%3===0)c.fillRect(bx+span*.1,by,2,bh*.5);
      for(let n=0;n<bh/11;n++) {
        c.fillStyle=(k+n)%7 ? '#538acc80':'#ff74b3b0';
        if(n%4!==1)c.fillRect(bx+span*.28,by+6+n*11,span*.44,2);
      }
    }
  }
}
export function paintLaunchSign(c) {
  const {width:w,height:h}=c.canvas;skyline(c,w,h,0);
  ship(c,w*.76,h*.39,.62,h/232,0,true);
  c.fillStyle=cyan;c.font='bold 36px Arial';c.fillText('L U C K Y   7    /    F L I G H T   D E C K',48,103,w*.65);
  c.shadowBlur=18;c.shadowColor='#ff1475';c.fillStyle='#ffedf7';c.font='italic 900 140px Arial';
  c.fillText('AFTERBURN',32,290,w*.64);c.shadowBlur=0;
  c.fillStyle=cyan;c.font='bold 45px Arial';c.fillText('CASH OUT BEFORE ENGINE CUT',44,380,w*.66);
}
export function paintFlight(c,w,h,flight,reduced) {
  const seconds=flight.elapsed/1000, t=reduced ? 0 : seconds;
  skyline(c,w,h,t);
  const p=1-Math.exp(-t*.36),x=w*(.59+.2*p),y=h*(.69-.38*p);
  const scale=Math.min(w/370,h/300);
  if(flight.crashed) {
    c.save();c.translate(x,y);
    for(let i=0;i<42;i++){
      c.rotate(2.4);c.fillStyle=i%2?rose:'#ffe9bc';
      c.fillRect(0,(12+i*11%85)*scale,3*scale,(4+i%16)*scale);
    }
    c.restore();
  } else {
    if(!reduced && t>0){
      c.beginPath();c.moveTo(w*.12,h);c.quadraticCurveTo(x-w*.13,h*.96,x,y);
      c.lineWidth=5*scale;c.strokeStyle='#16e8ff55';c.stroke();
    }
    ship(c,x,y,.47+.12*Math.sin(t*2),scale,t,!flight.idle);
  }
}
