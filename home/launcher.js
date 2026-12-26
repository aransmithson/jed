import { arcadeUrl } from './arcade-links.js?v=shepherds-whistle';

const games = [
  {
    name: 'Peak Ballz', art: 'peak-ballz', genre: 'Alpine racing', color: '#7dd3fc',
    description: 'Race balls or tyres down the mountain with up to eight players. Hit the ramps and boost past your rivals in Sport Mode.',
  },
  {
    name: "Shepherd's Whistle", art: 'shepherds-whistle', poster: 'shepherds-whistle-poster', genre: 'Sheepdog herding', color: '#d6c66e',
    description: 'Guide Moss through five Highland trials. Gather loose flocks, navigate stepping-stone fords and keep your sheep calm as the weather changes.',
  },
  {
    name: 'Tidekeepers', art: 'tidekeepers', genre: 'Seafaring sim', color: '#fbc363',
    description: 'Captain a little fishing boat through the Driftwater Isles, where the weather turns fast and there’s always another harbour over the horizon.',
  },
  {
    name: 'Sông Hoa', art: 'song-hoa', genre: 'River adventure', color: '#ffb3c5',
    description: 'Drift down the River of Blossoms in a lantern-lit boat, past quiet banks and petals floating on the water.',
  },
  {
    name: 'Forest Forage', art: 'forest-forage', genre: 'Woodland exploration', color: '#d1dc87',
    description: 'Leave the trail behind, search the forest floor and see what mushrooms are hiding in the undergrowth.',
  },
  {
    name: 'Clawmania', art: 'clawmania', genre: 'Claw arcade', color: '#ffbb9b',
    description: 'Pick Baozi Claw or Mochi Grab, aim the claw and collect plush food prizes.',
  },
  {
    name: 'Jed in Space', art: 'jed-in-space', genre: 'Space adventure', color: '#f5a591',
    description: 'Trade the familiar ground for the vastness of space in Jed’s off-world adventure.',
  },
  {
    name: 'Zen Pond', art: 'zen-pond', genre: 'Relaxing pond sim', color: '#f6bb9f',
    description: 'Feed the koi, watch ripples spread between the water lilies and take a quiet moment by the pond.',
  },
  {
    name: 'Sunwake Sail', art: 'sunwake-sail', genre: 'Sailing simulator', color: '#ffcb72',
    description: 'Choose a cruiser, catamaran or day yacht. Explore the Ionian islands at your own pace or race three rivals on a new course every time.',
  },
  {
    name: 'Sunwake', art: 'sunwake', genre: 'Sailing regatta', color: '#72e5e1',
    description: 'Race through the rock arches of the Mango Cays, or take the helm in free sail and explore the islands at your own pace.',
  },
  {
    name: 'Off Road Racer', art: 'off-road-racer', genre: 'Arcade racing', color: '#ffa75f',
    description: 'Slide through muddy corners, launch off ramps and hit the nitro to beat three rival trucks to the finish.',
  },
  {
    name: 'Bumblebee Meadow', art: 'fat-bee-meadow', genre: 'Meadow adventure', color: '#ffcc42',
    description: 'Fly from flower to flower, gather pollen and find your way back to the hive.',
  },
].map(game => ({ ...game, url: arcadeUrl(game.art) }));

const hero = document.querySelector('.hero');
const art = hero.querySelector('.hero-art');
const feature = hero.querySelector('.feature');
const picker = hero.querySelector('.slide-picker');
const counter = hero.querySelector('.counter');
const toggle = hero.querySelector('.toggle');
const shelf = document.querySelector('.shelf');
document.querySelector('.library-count').textContent = games.length + ' titles';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const interval = 7500;
let active = 0;
let timer;
let playing = false;
let hovering = false;

const number = index => String(index + 1).padStart(2, '0');
const imagePath = game => `/home/art/${game.poster || game.art}.webp`;

const slides = games.map((game, index) => {
  const image = new Image();
  image.dataset.game = game.art;
  image.alt = '';
  image.fetchPriority = index === 0 ? 'high' : 'low';
  image.src = imagePath(game);
  art.append(image);
  return image;
});

const panels = games.map((game, index) => {
  const panel = document.createElement('div');
  panel.className = 'feature-panel';
  panel.innerHTML = `
    <p class="eyebrow"><span></span> ${index === 0 ? 'Featured game' : game.genre}</p>
    <h1>${game.name}</h1>
    <p class="description">${game.description}</p>
    <a class="play" href="${game.url}" aria-label="Play ${game.name}"><i aria-hidden="true"></i> Play game <span aria-hidden="true">↗</span></a>
  `;
  feature.append(panel);
  return panel;
});

const selectors = games.map((game, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', `Feature ${game.name}`);
  button.addEventListener('click', () => select(index));
  picker.append(button);
  return button;
});

const cards = games.map((game, index) => {
  const item = document.createElement('li');
  if (index === 0) item.className = 'spotlight';
  item.style.setProperty('--card-accent', game.color);
  item.innerHTML = `
    <a class="tile" href="${game.url}">
      <div class="tile-art">
        <img src="${imagePath(game)}" alt="" width="768" height="340">
        <span class="tile-launch" aria-hidden="true">↗</span>
      </div>
      ${index === 0 ? '<span class="tile-pick">★ Featured</span>' : ''}
      <h3>${game.name}</h3>
      <p>${game.genre}</p>
    </a>
  `;
  const link = item.firstElementChild;
  link.dataset.game = game.art;
  const tileArt = link.firstElementChild;
  tileArt.addEventListener('pointermove', event => {
    if (!finePointer.matches || reduceMotion.matches) return;
    const bounds = item.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    link.style.setProperty('--yaw', `${x * 10}deg`);
    link.style.setProperty('--shine', `${50 + x * 100}%`);
  });
  tileArt.addEventListener('pointerleave', () => {
    ['--yaw', '--shine'].forEach(property => link.style.removeProperty(property));
  });
  link.addEventListener('keydown', event => {
    const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!direction || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      cards[(index + direction + games.length) % games.length].focus();
      return;
    }
    // Pick the nearest column on the next row, including the double-width lead tile.
    const here = link.getBoundingClientRect();
    const x = here.left + here.width / 2;
    const row = cards.filter(card => (card.getBoundingClientRect().top - here.top) * direction > 1);
    const next = direction > 0 ? row[0] : row.at(-1);
    if (!next) return;
    const y = next.getBoundingClientRect().top;
    const target = row.find(card => {
      const rect = card.getBoundingClientRect();
      return Math.abs(rect.top - y) < 1 && x >= rect.left && x <= rect.right;
    });
    (target || next).focus();
  });
  shelf.append(item);
  return link;
});

function schedule() {
  clearTimeout(timer);
  // Explicitly starting the slideshow should work without moving focus off Play.
  const paused = document.activeElement !== toggle && (hovering || hero.contains(document.activeElement));
  if (playing && !paused && !document.hidden) {
    timer = setTimeout(() => select(active + 1), interval);
  }
}

function select(index) {
  if (index !== active) hero.classList.add('has-changed');
  active = (index + games.length) % games.length;
  hero.dataset.game = games[active].art;
  hero.style.setProperty('--accent', games[active].color);
  slides.forEach((slide, position) => slide.classList.toggle('visible', position === active));
  panels.forEach((panel, position) => { panel.hidden = position !== active; });
  selectors.forEach((button, position) => button.setAttribute('aria-pressed', position === active));
  cards.forEach((card, position) => card.classList.toggle('featured', position === active));
  counter.textContent = `${number(active)} / ${number(games.length - 1)}`;
  schedule();
}

function setPlaying(value) {
  playing = value;
  feature.setAttribute('aria-live', value ? 'off' : 'polite');
  toggle.setAttribute('aria-label', value ? 'Pause slideshow' : 'Start slideshow');
  toggle.firstElementChild.textContent = value ? 'Ⅱ' : '▶';
  schedule();
}

hero.querySelector('.previous').addEventListener('click', () => select(active - 1));
hero.querySelector('.next').addEventListener('click', () => select(active + 1));
toggle.addEventListener('click', () => setPlaying(!playing));
hero.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse') return;
  hovering = true;
  schedule();
});
hero.addEventListener('pointerleave', () => {
  hovering = false;
  schedule();
});
hero.addEventListener('focusin', schedule);
hero.addEventListener('focusout', () => queueMicrotask(schedule));
document.addEventListener('visibilitychange', schedule);
reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) setPlaying(false); });

select(0);
setPlaying(playing);
