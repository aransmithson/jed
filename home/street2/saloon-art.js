// Painted boards, silvered glass and a saddle-maker's landscape. These are
// generated once, so the lettering and illustrations stay crisp at the counter.
const tau = Math.PI * 2;

function ink(c, colour, draw) {
  c.fillStyle = colour;
  c.beginPath();
  draw();
  c.closePath();
  c.fill();
}

function star(c, x, y, outer, inner, count, colour) {
  ink(c, colour, () => {
    for (let i = 0; i < count * 2; i++) {
      const a = i * Math.PI / count - Math.PI / 2, r = i % 2 ? inner : outer;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
  });
}

function grain(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

export function plankFloor(c) {
  const r = grain(29471), colours = ['#915d43', '#a46a49', '#8b5941', '#9a644a', '#80503e', '#a37050'];
  c.fillStyle = '#382d2a'; c.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 40; row++) {
    const y = row * 25.6;
    for (let x = -r() * 207; x < 1024;) {
      const w = 152 + r() * 102;
      c.fillStyle = colours[Math.floor(r() * colours.length)]; c.fillRect(x+1,y,w-1,24.8);
      c.fillStyle = '#f6c18741'; c.fillRect(x+1,y,w-2,1.05);
      for (let n = 0; n < 16; n++) {
        const px=x+5+r()*(w-21), py=y+2+r()*20, len=Math.min(13+r()*90,x+w-px-2);
        c.strokeStyle = n%3 ? '#542c1d42' : '#f8c78d45'; c.lineWidth=.75+r()*.5;
        c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+len*.42,py+2.8*r()-1.4,px+len,py);c.stroke();
      }
      if(r()>.69) {
        const kx=x+w*.52, ky=y+11;
        for(let k=1;k<=3;k++) {
          c.strokeStyle='#59372855';c.lineWidth=.85;c.beginPath();
          c.ellipse(kx,ky,2+k*5,k*.95,-.03,0,tau);c.stroke();
        }
      }
      c.fillStyle='#4d3a34';c.fillRect(x+4,y+4,1.8,1.9);c.fillRect(x+4,y+19,1.8,1.9);
      x+=w;
    }
  }
}

export function copperSign(c) {
  const w=1536,h=276;
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#5b312e');grad.addColorStop(.32,'#3b2229');
  grad.addColorStop(.8,'#251e29');grad.addColorStop(1,'#483333');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  const r=grain(82551);
  for(let i=0;i<1200;i++){
    c.fillStyle=i%3?'#eaa67913':'#1c18212b';c.fillRect(r()*w,r()*h,4+r()*78,.7+r()*.9);
  }
  c.lineJoin='round';
  for(const [margin,colour,weight] of [[6,'#e59a60',5],[15,'#c27c4f',2],[22,'#78604d',1]]) {
    c.beginPath();c.moveTo(margin+29,margin);c.lineTo(w-margin-29,margin);
    c.quadraticCurveTo(w-margin-29,margin+25,w-margin,margin+25);
    c.lineTo(w-margin,h-margin-25);c.quadraticCurveTo(w-margin-29,h-margin-25,w-margin-29,h-margin);
    c.lineTo(margin+29,h-margin);c.quadraticCurveTo(margin+29,h-margin-25,margin,h-margin-25);
    c.lineTo(margin,margin+25);c.quadraticCurveTo(margin+29,margin+25,margin+29,margin);
    c.strokeStyle=colour;c.lineWidth=weight;c.stroke();
  }
  for(const x of [117,1419]){
    c.save();c.translate(x,142);
    c.strokeStyle='#a86748';c.lineWidth=7;c.beginPath();c.arc(0,0,54,0,tau);c.stroke();
    c.strokeStyle='#75c6b4';c.lineWidth=2;c.beginPath();c.arc(0,0,43,0,tau);c.stroke();
    star(c,0,0,41,19,8,'#efb470');star(c,0,0,17,9,8,'#693e37');
    for(const y of [-82,82])star(c,0,y,10,3.5,4,'#73cbbb');
    c.restore();
  }
  c.textAlign='center';c.font='900 157px Georgia, "Times New Roman", serif';
  c.strokeStyle='#201e26';c.lineWidth=12;c.strokeText('COPPER SPUR',769,165,1190);
  c.fillStyle='#b96645';c.fillText('COPPER SPUR',769,166,1190);
  const gild=c.createLinearGradient(0,38,0,157);
  gild.addColorStop(0,'#fff2bd');gild.addColorStop(.57,'#f1c68b');gild.addColorStop(.58,'#eaba7a');gild.addColorStop(1,'#d78e61');
  c.fillStyle=gild;c.fillText('COPPER SPUR',766,157,1190);
  c.font='bold 31px Georgia,serif';c.fillStyle='#a0e4ce';c.fillText('S  A  L  O  O  N',768,222);
  for(const s of [-1,1]) {
    c.save();c.translate(768,212);c.scale(s,1);
    ink(c,'#bf8156',()=>{c.moveTo(174,-2);c.lineTo(432,-2);c.lineTo(473,0);c.lineTo(432,2);c.lineTo(174,2);});
    star(c,154,0,8,3,4,'#91d6c1');c.restore();
  }
}

function horse(c, x, y, size) {
  c.save();c.translate(x,y);c.scale(size,size);
  ink(c,'#251b2c',()=>{
    c.moveTo(-80,0);c.bezierCurveTo(-66,-22,-47,-21,-30,-16);
    c.bezierCurveTo(-16,-12,9,-16,20,-27);c.lineTo(40,-53);c.lineTo(48,-62);
    c.lineTo(50,-76);c.lineTo(56,-68);c.lineTo(63,-76);c.lineTo(64,-65);
    c.bezierCurveTo(77,-60,76,-46,86,-39);c.lineTo(82,-33);c.lineTo(70,-35);
    c.lineTo(56,-44);c.lineTo(51,-29);c.quadraticCurveTo(53,-8,38,1);
    c.lineTo(58,17);c.lineTo(44,37);c.lineTo(50,41);c.lineTo(40,46);
    c.lineTo(34,39);c.lineTo(46,19);c.lineTo(24,13);c.lineTo(10,14);
    c.lineTo(-10,40);c.lineTo(-10,51);c.lineTo(-18,54);c.lineTo(-18,41);
    c.lineTo(-6,14);c.lineTo(-39,11);c.lineTo(-53,33);c.lineTo(-67,46);
    c.lineTo(-68,56);c.lineTo(-77,58);c.lineTo(-76,46);c.lineTo(-62,30);c.lineTo(-64,11);
    c.quadraticCurveTo(-74,12,-80,4);c.bezierCurveTo(-90,12,-97,22,-114,20);
    c.quadraticCurveTo(-101,15,-98,6);c.quadraticCurveTo(-91,-5,-80,0);
  });
  c.strokeStyle='#f2b46c';c.lineWidth=1.6;c.beginPath();c.moveTo(-58,-15);c.quadraticCurveTo(-39,-20,-24,-14);
  c.moveTo(18,-23);c.lineTo(42,-55);c.stroke();c.restore();
}

export function rangeMural(c) {
  const w=1280,h=410;
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#263749');sky.addColorStop(.47,'#795463');sky.addColorStop(.78,'#dc875d');sky.addColorStop(1,'#efb577');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const r=grain(3465);
  for(let n=0;n<105;n++)star(c,r()*w,r()*195,1+r()*2,.65,4,'#eedcaa');
  const sx=465,sy=180,sr=130;
  c.save();c.beginPath();c.arc(sx,sy,sr,0,tau);c.clip();
  c.fillStyle='#f7ce88';c.fillRect(sx-sr,sy-sr,sr*2,sr*2);
  for(let n=0;n<11;n++){c.fillStyle='#d78667';c.fillRect(sx-sr,173+n*11,sr*2,1+n*.64);}
  c.restore();
  // Sandstone buttes, a dry riverbed and three horses at dusk.
  for(const [base,col,profile] of [
    [236,'#9f6567',[0,0,54,-19,99,-19,105,-66,165,-67,180,-73,219,-76,232,-23,312,3,410,-17,445,-43,461,-46,487,-96,526,-96,538,-63,558,-61,572,-33,636,0,816,-2,900,-36,950,-32,977,-55,1038,-57,1053,-28,1102,-1,1160,-13,1196,-57,1239,-61,1267,-14,1280,-9]],
    [286,'#624053',[0,-17,84,-36,117,-33,161,-3,235,-12,306,-42,359,-37,390,-20,475,-6,552,-14,610,-31,674,-22,735,-40,778,-104,810,-107,825,-100,851,-34,923,-22,991,-41,1026,-77,1085,-76,1099,-37,1178,-12,1280,-21]],
    [331,'#442d40',[0,-21,80,-7,169,-12,245,2,347,-6,433,2,566,-12,674,-6,778,-13,865,-3,959,-9,1034,-24,1114,-8,1209,-29,1280,-26]]
  ]) {
    ink(c,col,()=>{c.moveTo(0,h);for(let i=0;i<profile.length;i+=2)c.lineTo(profile[i],base+profile[i+1]);c.lineTo(w,h);});
  }
  horse(c,530,285,.84);horse(c,704,300,.60);horse(c,828,309,.44);
  for(let i=0;i<138;i++) {
    c.fillStyle=i%4?'#c47d6048':'#68c7b261';
    c.fillRect(r()*w,335+r()*64,4+r()*62,1+r()*1.2);
  }
  c.strokeStyle='#edc38a';c.lineWidth=2;c.strokeRect(12,12,w-24,h-24);
  c.textAlign='left';c.font='bold 30px Georgia,serif';c.fillStyle='#f0d49a';c.fillText('THE COPPER RANGE',36,369);
  c.font='15px monospace';c.fillStyle='#89d9c3';c.fillText('NIGHT HERD   /   PLATE III',37,390);
}

export function backbarGlass(c) {
  const w=1024,h=436;
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#162b33');g.addColorStop(.38,'#3d5656');g.addColorStop(.62,'#283a43');g.addColorStop(1,'#163039');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(const [x,a] of [[35,22],[98,62],[346,9],[639,71],[849,15]]) {
    ink(c,'#eee0b00e',()=>{c.moveTo(x,0);c.lineTo(x+a,0);c.lineTo(x-135+a,h);c.lineTo(x-135,h);});
  }
  for(const [inset,col] of [[12,'#cc925e'],[21,'#65b6a7']]) {
    c.strokeStyle=col;c.lineWidth=2;c.strokeRect(inset,inset,w-inset*2,h-inset*2);
  }
  c.save();c.translate(512,131);c.lineJoin='round';c.lineCap='round';
  // Geometric longhorn brand in bent copper and pale neon enamel.
  const outline=()=>{
    for(const s of [-1,1]){
      c.moveTo(s*45,4);c.bezierCurveTo(s*85,-25,s*170,19,s*228,-58);
      c.bezierCurveTo(s*213,-1,s*146,34,s*73,24);
      c.lineTo(s*46,34);c.lineTo(s*58,54);c.lineTo(s*39,68);
      c.lineTo(s*22,112);c.lineTo(s*9,116);c.lineTo(0,110);
      c.moveTo(s*45,43);c.lineTo(s*23,48);c.lineTo(s*38,58);
    }
    c.moveTo(-48,12);c.quadraticCurveTo(0,-15,48,12);
  };
  c.beginPath();outline();c.strokeStyle='#713d34';c.lineWidth=14;c.stroke();
  c.strokeStyle='#f5ba7e';c.lineWidth=5;c.stroke();c.restore();
  c.textAlign='center';c.fillStyle='#f7e2ac';c.font='bold 83px Georgia,serif';c.fillText('LAST LIGHT',512,328,905);
  c.fillStyle='#85d7c5';c.font='bold 24px Georgia,serif';c.fillText('D  I  S  T  I  L  L  I  N  G      C  O.',512,376);
  for(const x of [177,847]){star(c,x,156,27,8,4,'#d19c67');star(c,x,156,11,3,4,'#d8edc4');}
}

// A boot fitter's bent-tube advert, in the colours of the house cocktail.
// The deep face is opaque: no additive layers sit between a player and darts.
export function bootNeon(c) {
  const w=704,h=360;
  const g=c.createRadialGradient(263,149,5,330,165,404);
  g.addColorStop(0,'#49313d');g.addColorStop(.54,'#292731');g.addColorStop(1,'#17252c');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.lineCap='round';c.lineJoin='round';
  function tube(colour,thickness,path) {
    c.beginPath();path();c.strokeStyle=c.shadowColor=colour;
    c.shadowBlur=thickness*2.1;c.lineWidth=thickness;c.stroke();c.stroke();
    c.shadowBlur=0;c.strokeStyle='#fff2d8';c.lineWidth=thickness*.3;c.stroke();
  }
  c.strokeStyle='#865a4a';c.lineWidth=3;c.strokeRect(8,8,w-16,h-16);
  c.strokeStyle='#4d5f60';c.lineWidth=1.5;c.strokeRect(16,16,w-32,h-32);
  tube('#ff9357',6,()=>{
    c.moveTo(139,55);c.quadraticCurveTo(164,72,177,65);c.quadraticCurveTo(200,46,232,42);
    c.lineTo(217,143);c.quadraticCurveTo(229,174,288,185);c.quadraticCurveTo(312,193,307,204);
    c.quadraticCurveTo(270,224,191,208);c.lineTo(154,196);c.lineTo(146,211);
    c.lineTo(111,202);c.lineTo(118,174);c.quadraticCurveTo(123,151,134,132);c.lineTo(139,55);
    c.moveTo(113,194);c.lineTo(149,200);c.moveTo(154,186);c.quadraticCurveTo(228,215,303,199);
  });
  tube('#58dad3',4,()=>{
    c.moveTo(132,142);c.quadraticCurveTo(169,140,218,162);
    c.moveTo(156,83);c.quadraticCurveTo(171,97,170,123);c.quadraticCurveTo(178,91,203,75);
    c.moveTo(174,133);c.lineTo(193,114);c.moveTo(142,155);c.lineTo(112,173);c.lineTo(88,164);
  });
  tube('#ffba6d',3.4,()=>{
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/8, r=i%2===0?24:11, x=78+Math.cos(a)*r, y=159+Math.sin(a)*r;
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }
  });
  c.textAlign='left';c.font='italic bold 69px Georgia,serif';c.shadowColor='#ef9754';c.shadowBlur=9;
  c.fillStyle='#ffcf91';c.fillText('House',339,135,305);c.fillText('Mule',370,201,276);
  c.shadowBlur=0;
  tube('#53c9c3',3.4,()=>{
    c.moveTo(58,242);c.lineTo(111,242);c.lineTo(120,235);c.lineTo(622,235);
    c.moveTo(80,250);c.lineTo(115,250);c.lineTo(124,244);c.lineTo(605,244);
  });
  c.textAlign='center';c.font='bold 27px Georgia,serif';c.fillStyle='#cbe4c7';
  c.fillText('G I N G E R    +    L I M E',352,304);
}
