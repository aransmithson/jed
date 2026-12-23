import { machines } from './arcade-lineup.js';

const params = new URLSearchParams(location.search);
const asset = params.get('game'), requested = params.get('cabinet') || asset;
// Bookmarks for former duplicate seats still open the matching wall cabinet.
const moved = ['sunwake', 'zen-pond', 'jed-in-space'].includes(asset) && requested === 'centre-' + asset;
const cabinet = moved ? asset : requested;
const game = machines.find(item => item.asset === asset && item.cabinetId === cabinet);
if (game) {
  document.title = game.title + ' · JEDIN Arcade';
  document.querySelector('.title').textContent = game.title;
  const back = document.querySelector('.return');
  back.hash = 'cabinet=' + game.cabinetId;
  back.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const previous = window.navigation?.entries().findLast(entry =>
      entry.index < navigation.currentEntry.index && entry.url === document.referrer);
    if (previous) {
      navigation.traverseTo(previous.key).finished.catch(() => location.replace(back.href));
      return;
    }
    location.replace(back.href);
  });
  const standalone = document.querySelector('.separate');
  standalone.href = game.url;
  standalone.hidden = false;
  const frame = document.createElement('iframe');
  frame.title = game.title;
  frame.allow = 'autoplay; fullscreen; gamepad; gyroscope; accelerometer; xr-spatial-tracking';
  frame.allowFullscreen = true;
  frame.src = game.url;
  document.querySelector('main').append(frame);
  frame.focus();
} else {
  document.querySelector('main').textContent = 'Cabinet not found.';
}
