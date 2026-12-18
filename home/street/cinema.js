import { channelURL, films } from './cinema-films.js';

const poster = file => new URL('./cinema-posters/' + file + '.webp', import.meta.url).href;
const featured = films[0];

export function createCinema(dialog, onLeave) {
  const find = selector => dialog.querySelector(selector);
  const catalog = find('.cinema-catalog');
  const feature = find('.cinema-feature');
  const rows = find('.cinema-rows');
  const search = find('input');
  const player = find('.cinema-player');
  const browse = find('.cinema-browse');
  const empty = find('.cinema-empty');
  const shelves = [];
  let selection;

  function watch(film, trigger) {
    selection = trigger;
    const frame = document.createElement('iframe');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.title = film.title;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + film.id + '?autoplay=1&playsinline=1&rel=0';
    find('.cinema-external').href = 'https://www.youtube.com/watch?v=' + film.id;
    find('.cinema-now').textContent = film.title;
    catalog.hidden = true;
    player.hidden = false;
    player.append(frame);
    browse.focus();
  }

  function stop() {
    player.querySelector('iframe')?.remove();
    player.hidden = true;
    catalog.hidden = false;
    selection?.focus({ preventScroll: true });
    selection = null;
  }

  function card(film) {
    const button = document.createElement('button');
    button.className = 'film-card';
    button.type = 'button';
    button.innerHTML = '<span class="film-still"><img width="640" height="360" alt="" loading="lazy"><small></small></span><strong></strong><span class="film-sounds"></span>';
    button.querySelector('img').src = poster(film.id);
    button.querySelector('small').textContent = film.duration;
    button.querySelector('strong').textContent = film.title;
    button.querySelector('.film-sounds').textContent = film.sounds;
    button.addEventListener('click', () => watch(film, button));
    return button;
  }

  function addRow(category, entries) {
    const row = document.createElement('section');
    row.innerHTML = '<header><h3></h3><button class="film-prev" type="button">‹</button><button class="film-next" type="button">›</button></header><div class="film-rail"></div>';
    row.querySelector('h3').textContent = category;
    const rail = row.querySelector('.film-rail');
    const previous = row.querySelector('.film-prev');
    const next = row.querySelector('.film-next');
    const items = entries.map(film => ({
      button: card(film),
      terms: [film.title, film.category, film.sounds, film.duration].join(' ').toLowerCase(),
    }));
    rail.append(...items.map(item => item.button));
    rows.append(row);
    function arrows() {
      const last = rail.scrollWidth - rail.clientWidth;
      previous.hidden = next.hidden = last <= 1;
      previous.disabled = rail.scrollLeft <= 1;
      next.disabled = rail.scrollLeft >= last - 1;
    }
    previous.setAttribute('aria-label', 'Previous in ' + category);
    next.setAttribute('aria-label', 'Next in ' + category);
    previous.addEventListener('click', () => rail.scrollBy({ left: -rail.clientWidth }));
    next.addEventListener('click', () => rail.scrollBy({ left: rail.clientWidth }));
    rail.addEventListener('scroll', arrows, { passive: true });
    rail.addEventListener('keydown', event => {
      const step = {ArrowLeft:-1, ArrowRight:1}[event.key];
      if (!step) return;
      event.preventDefault();
      const cards = items.filter(item => !item.button.hidden).map(item => item.button);
      cards[cards.indexOf(event.target) + step]?.focus();
    });
    new ResizeObserver(arrows).observe(rail);
    shelves.push({row, rail, items, arrows});
  }

  function filter() {
    const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    feature.hidden = words.length > 0;
    let matches = 0;
    for (const { row, rail, items, arrows } of shelves) {
      let count = 0;
      for (const { button, terms } of items) {
        button.hidden = !words.every(word => terms.includes(word));
        if (!button.hidden) count++;
      }
      matches += count;
      row.hidden = count === 0;
      rail.scrollLeft = 0;
      arrows();
    }
    empty.hidden = matches > 0;
    catalog.scrollTop = 0;
  }

  function populate() {
    find('.cinema-channel').href = channelURL;
    find('.cinema-feature img').src = poster(featured.id + '-hero');
    find('.cinema-feature h2').textContent = featured.title;
    find('.cinema-description').textContent = featured.duration + '  ·  ' + featured.sounds;
    for (const category of new Set(films.map(film => film.category))) {
      addRow(category, films.filter(film => film.category === category));
    }
  }

  search.addEventListener('input', filter);
  find('.cinema-play').addEventListener('click', event => watch(featured, event.currentTarget));
  find('.cinema-leave').addEventListener('click', () => dialog.close());
  browse.addEventListener('click', stop);
  dialog.addEventListener('cancel', event => {
    if (!player.hidden) { event.preventDefault(); stop(); }
    else if (search.value) { event.preventDefault(); search.value = ''; filter(); }
  });
  dialog.addEventListener('close', () => { stop(); onLeave(); });
  return {
    open() {
      if (!shelves.length) populate();
      dialog.showModal();
      search.value = '';
      filter();
      find('.cinema-play').focus({ preventScroll: true });
    },
  };
}