const cream = '#fff2cf';
const ink = '#402c51';

function disc(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function sparkle(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, radius = i % 2 ? r * .28 : r;
    const px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function text(ctx, label, x, y, size, color, maxWidth, family = 'sans-serif') {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 ' + size + 'px ' + family;
  ctx.fillText(label, x, y, maxWidth);
}

function rabbit(ctx, x, y, s, fur, accent) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const side of [-1, 1]) {
    disc(ctx, side * 9, -13, 5.5, 12, ink, side * .2);
    disc(ctx, side * 9, -13, 4.3, 10, fur, side * .2);
    disc(ctx, side * 9, -14, 2, 7, accent, side * .2);
  }
  disc(ctx, 0, 2, 19, 15, ink);
  disc(ctx, 0, 1, 17.6, 13.8, fur);
  for (const side of [-1, 1]) {
    disc(ctx, side * 6.6, 0, 1.55, 2, ink);
    disc(ctx, side * 11, 4, 3, 1.8, accent);
  }
  disc(ctx, 0, 3, 1.65, 1.1, ink);
  ctx.restore();
}

export const games = {
  rally: { title: 'MELON RUN', color: '#68c8b7', sky: '#537aa9', horizon: '#f9b787', ground: '#377e70' },
  orbit: { title: 'LUNA LOOP', color: '#b19bdf', sky: '#28284c', horizon: '#9978b6', ground: '#655186' },
  pop: { title: 'PEACH POP', color: '#ec91a5', sky: '#a94575', horizon: '#fac892', ground: '#df798f' },
  wave: { title: 'WAVE CLUB', color: '#79c5db', sky: '#376f99', horizon: '#f4cfad', ground: '#478baf' },
  bloom: { title: 'PETAL JAM', color: '#f0b170', sky: '#7171a6', horizon: '#ffbbac', ground: '#709f95' },
  luna: { title: 'JEDIN', color: '#ead3a0', sky: '#28254c', horizon: '#91659c', ground: '#685887' },
};

export function attractScreen(sprite, theme, featured = false) {
  const { title, color, sky, horizon, ground } = games[theme];
  return sprite(256, 150, ctx => {
    const grad = ctx.createLinearGradient(0, 0, 0, 145);
    grad.addColorStop(0, sky);
    grad.addColorStop(1, horizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 150);
    for (let i = 0; i < 22; i++) sparkle(ctx, (i * 73 + 17) % 253, (i * 29 + 7) % 100, 1.5 + (i % 4), cream);
    if (theme === 'rally' || theme === 'wave') {
      disc(ctx, 162, 54, 24, 24, '#ffe1a3');
      for (let i = 0; i < 4; i++) disc(ctx, i * 75, 93, 67, 18 + i % 2 * 14, ground);
      ctx.fillStyle = ground;
      ctx.fillRect(0, 91, 256, 60);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = color;
        ctx.fillRect((i * 53 + 18) % 250, 96 + i * 7, 35, 1.5);
      }
      if (theme === 'rally') {
        ctx.fillStyle = '#696082';
        ctx.beginPath(); ctx.moveTo(98, 150); ctx.lineTo(149, 87); ctx.lineTo(153, 87);
        ctx.lineTo(210, 150); ctx.fill();
        disc(ctx, 115, 87, 28, 9, '#ffac99');
        rabbit(ctx, 115, 75, .70, cream, '#ed9298');
      } else {
        disc(ctx, 113, 89, 31, 5, '#ffc5ad', -.22);
        rabbit(ctx, 114, 74, .75, cream, '#ed9298');
      }
    } else if (theme === 'pop' || theme === 'bloom') {
      for (let i = 0; i < 16; i++) {
        const x = i * 79 % 256, y = 38 + i * 23 % 88, r = 4 + i % 5;
        if (theme === 'pop') {
          disc(ctx, x, y, r, r, color); disc(ctx, x - 2, y - 2, 2, 1.5, cream);
        } else {
          for (let p = 0; p < 5; p++) disc(ctx, x + Math.cos(p * 1.26) * r, y + Math.sin(p * 1.26) * r, r * .7, r * .7, '#ffcdca');
          disc(ctx, x, y, r * .44, r * .44, '#ffce6b');
        }
      }
      rabbit(ctx, 130, 75, 1.35, cream, '#ef9ca7');
    } else {
      disc(ctx, 65, 72, 21, 21, '#d998b9');
      ctx.strokeStyle = '#ffe0a7'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.ellipse(65, 72, 32, 6, -.34, 0, 2 * Math.PI); ctx.stroke();
      disc(ctx, 180, 51, 9, 9, '#abc8c4');
      rabbit(ctx, 130, 71, 1.35, cream, '#f09eb1');
    }
    text(ctx, title, 129, 111, featured ? 36 : 25, ink, 230);
    text(ctx, title, 128, 108, featured ? 36 : 25, cream, 230);
    ctx.fillStyle = ink; ctx.fillRect(0, 132, 256, 18);
    text(ctx, featured ? 'GAME LIBRARY   •   SELECT' : '1UP     •     ATTRACT MODE', 128, 142, 10, color, 230, 'monospace');
  });
}

export function shopMarquee(sprite) {
  return sprite(1024, 208, ctx => {
    ctx.fillStyle = '#fff0cc'; ctx.fillRect(0, 0, 1024, 208);
    for (const x of [42, 982]) for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#ec8b9e', '#ddac7b', '#7fbeb0'][i];
      ctx.fillRect(x - 42, 81 + 15 * i, 84, 9);
    }
    rabbit(ctx, 156, 113, 2.1, '#fffcdf', '#f593aa');
    text(ctx, 'J E D I N', 574, 36, 30, '#935167', 560, 'monospace');
    text(ctx, 'ARCADE', 577, 120, 112, '#dd9997', 556);
    text(ctx, 'ARCADE', 572, 113, 112, '#533651', 556);
    text(ctx, 'ゲームセンター', 567, 182, 22, '#94526c', 350);
    sparkle(ctx, 892, 96, 25, '#cf707e'); sparkle(ctx, 921, 124, 11, '#67998e');
  });
}

export function cabinetDecal(sprite, theme) {
  const { color, title } = games[theme];
  return sprite(160, 216, ctx => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, 160, 216);
    for (const [i, band] of [cream, '#f7acac', '#8bbeb5'].entries()) {
      ctx.strokeStyle = band; ctx.lineWidth = 10; ctx.beginPath();
      ctx.arc(-8, 190, 138 - i * 10, -1.56, -.06); ctx.stroke();
    }
    sparkle(ctx, 124, 48, 14, cream);
    rabbit(ctx, 78, 98, 2.4, cream, '#eb96a4');
    text(ctx, title, 80, 165, 23, ink, 140);
    text(ctx, 'AMUSEMENTS', 80, 185, 10, ink, 120, 'monospace');
  });
}
