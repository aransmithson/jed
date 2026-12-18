const ink = '#100d28';
const pink = '#ff377e';
const cyan = '#4dfbfe';

function gradient(ctx, top, bottom, stops) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  for (const [position, color] of stops) g.addColorStop(position, color);
  return g;
}

function line(ctx, points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function cover(ctx, image, w, h, focusX = .5) {
  if (!image) return;
  const s = Math.max(w / image.width, h / image.height);
  ctx.drawImage(image, (w - image.width * s) * focusX, (h - image.height * s) / 2, image.width * s, image.height * s);
}

export function cabinetPrints(sprite, game, image) {
  const title = game.title.toUpperCase();
  const marquee = sprite(640, 108, ctx => {
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 640, 108);
    ctx.fillStyle = game.color;
    for (let i = 0; i < 5; i++) {
      const x = i * 14 - 20;
      line(ctx, [[x, 91], [x + 33, 17]], game.color, 6);
      line(ctx, [[640 - x, 17], [607 - x, 91]], game.color, 6);
    }
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 69px Arial, sans-serif';
    ctx.shadowBlur = 11; ctx.shadowColor = game.color;
    ctx.fillText(title, 320, 80, 496);
    ctx.fillStyle = '#effaff'; ctx.shadowBlur = 0;
    ctx.fillText(title, 318, 76, 496);
  });
  const screen = sprite(352, 232, ctx => {
    ctx.fillStyle = ink; ctx.fillRect(0, 0, 352, 232);
    cover(ctx, image, 352, 232, game.focusX);
    ctx.fillStyle = gradient(ctx, 91, 230, [[0, '#05051a00'], [1, '#060417']]);
    ctx.fillRect(0, 0, 352, 232);
    ctx.fillStyle = '#00000032';
    for (let y = 0; y < 232; y += 4) ctx.fillRect(0, y, 352, 1);
    ctx.textAlign = 'center'; ctx.font = 'italic 900 36px Arial';
    ctx.fillStyle = '#fff'; ctx.fillText(title, 176, 179, 320);
    ctx.fillStyle = game.color; ctx.font = 'bold 15px monospace'; ctx.fillText('•  1 COIN / PLAY  •', 176, 207);
  });
  const side = sprite(262, 464, ctx => {
    ctx.fillStyle = ink; ctx.fillRect(0, 0, 262, 464);
    cover(ctx, image, 262, 464, game.focusX);
    ctx.fillStyle = gradient(ctx, 90, 430, [[0, '#0d082300'], [1, '#100920']]); ctx.fillRect(0, 0, 262, 464);
    for (let i = 0; i < 3; i++) line(ctx, [[-10, 336 + i * 11], [95, 291 + i * 11], [272, 336 + i * 11]], game.color, i ? 2 : 5);
    ctx.fillStyle = game.color; ctx.font = 'italic 900 32px Arial'; ctx.textAlign = 'center'; ctx.fillText(title, 131, 405, 232);
  });
  return { marquee, screen, side };
}

export function chromeSign(sprite) {
  return sprite(1536, 300, ctx => {
    ctx.fillStyle = '#100d27'; ctx.fillRect(0, 0, 1536, 300);
    for (let i = 0; i < 6; i++) {
      const y = 78 + i * 24;
      line(ctx, [[0,y],[275 - i * 14,y],[311 - i * 14,y-13]], i < 3 ? cyan : pink, 5);
      line(ctx, [[1536,y],[1261 + i * 14,y],[1225 + i * 14,y-13]], i < 3 ? cyan : pink, 5);
    }
    ctx.save(); ctx.translate(768, 0); ctx.transform(1, 0, -.16, 1, 21, 0);
    ctx.textAlign = 'center'; ctx.font = '900 240px Arial Black, Arial, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 13; ctx.strokeStyle = '#6b1752'; ctx.strokeText('ARCADE', 3, 244);
    ctx.lineWidth = 4; ctx.strokeStyle = '#a8fcff'; ctx.strokeText('ARCADE', 0, 233);
    ctx.fillStyle = gradient(ctx, 56, 233, [[0,'#ffffff'], [.43,'#5deaff'], [.49,'#efefff'], [.5,'#281451'], [.64,'#9a45a3'], [1,'#ff97b7']]);
    ctx.fillText('ARCADE', 0, 233); ctx.restore();
    ctx.font = 'bold 26px monospace'; ctx.fillStyle = '#f5ebff'; ctx.textAlign = 'center'; ctx.fillText('J  E  D  I  N', 768, 35);
  });
}

export function horizonMural(sprite) {
  return sprite(1536, 528, ctx => {
    ctx.fillStyle = gradient(ctx,0,528,[[0,'#090929'],[.42,'#281044'],[.67,'#941f65'],[1,'#0b0826']]);
    ctx.fillRect(0,0,1536,528);
    for (let i=0; i<185; i++) {
      const x=(i*719)%1536, y=(i*i*11+i*71)%290;
      ctx.fillStyle=i%3 ? '#9a8bbb' : '#fff4df'; ctx.fillRect(x,y,i%9 ? 2 : 4,2);
    }
    ctx.save(); ctx.beginPath(); ctx.arc(768,217,149,0,Math.PI*2); ctx.clip();
    ctx.fillStyle=gradient(ctx,62,368,[[0,'#ffe184'],[.34,'#ff9a60'],[.73,'#ff3b80'],[1,'#c62b9b']]);
    ctx.fillRect(605,55,326,157);
    for (let y=216; y<370;) { const gap=Math.floor((y-216)/24)+2; ctx.fillRect(605,y,326,13); y+=13+gap; }
    ctx.restore();
    for (const [base, amplitude, color, edge] of [[312,66,'#391a59','#c052b0'],[338,55,'#171332','#427db3']]) {
      const top=[];
      for(let x=-50; x<=1590; x+=42){
        const height=Math.abs(Math.sin(x*.007+base)*Math.cos(x*.020+base));
        top.push([x,base-amplitude*height]);
      }
      ctx.beginPath(); ctx.moveTo(-50,350); for(const [x,y] of top) ctx.lineTo(x,y);
      ctx.lineTo(1590,350); ctx.closePath(); ctx.fillStyle=color; ctx.fill(); line(ctx,top,edge,2);
    }
    ctx.fillStyle='#130d2b'; ctx.fillRect(0,345,1536,183);
    for(let i=-18;i<=18;i++) line(ctx,[[768+i*22,345],[768+i*228,529]],'#913070',2);
    for(const y of [347,351,358,369,386,411,452,513]) line(ctx,[[0,y],[1536,y]],'#b43783',2);
  });
}

export function arcadeCarpet(sprite) {
  return sprite(256, 256, ctx => {
    ctx.fillStyle='#201831'; ctx.fillRect(0,0,256,256);
    for(let i=0;i<3900;i++){
      ctx.fillStyle=i%2 ? '#ffffff0b' : '#05000c40';
      ctx.fillRect((i*541)%256, (i*i*31+Math.floor(i/9))%256,1.5,1);
    }
    line(ctx,[[19,32],[53,21],[42,47],[68,38]],'#dc398c',3);
    line(ctx,[[143,161],[160,176],[184,143]],'#278aac',3);
    line(ctx,[[64,187],[87,204],[58,211],[64,187]],'#865bcd',2);
    for(const [x,y] of [[86,88],[212,228],[122,56],[17,149],[222,103]]) {
      line(ctx,[[x-4,y+4],[x+5,y-5]],'#db9762',2);
    }
  });
}
export function gamePoster(sprite,game,image) {
  return sprite(400,560,ctx=>{
    ctx.fillStyle=ink;ctx.fillRect(0,0,400,560);cover(ctx,image,400,560,game.focusX);
    ctx.fillStyle=gradient(ctx,240,560,[[0,'#09061b00'],[.53,'#0d091fcb'],[1,'#0d091f']]);ctx.fillRect(0,0,400,560);
    ctx.strokeStyle=game.color;ctx.lineWidth=6;ctx.strokeRect(8,8,384,544);
    ctx.font='bold 20px monospace';ctx.fillStyle='#111423';ctx.fillRect(18,18,136,35);
    ctx.fillStyle=game.color;ctx.fillText('JEDIN PLAY',23,43);
    ctx.font='italic 900 52px Arial';ctx.fillStyle='#fff9df';ctx.fillText(game.title.toUpperCase(),24,443,350);
    ctx.fillStyle=game.color;ctx.fillRect(24,457,98,4);ctx.font='bold 23px Arial';ctx.fillText(game.tagline,24,500,350);
  });
}
