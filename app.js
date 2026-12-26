const showcase = document.querySelector('.showcase');
const profiles = [...showcase.querySelectorAll('.profile')];
const portraits = showcase.querySelector('.portraits');
const track = document.createElement('div');
track.className = 'portrait-track';
portraits.append(track);
const visibleSlots = 5;
const center = Math.floor(visibleSlots / 2);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
portraits.style.setProperty('--visible-slots', visibleSlots);
const statusText = document.querySelector('[role="status"]');
const soundButton = document.querySelector('#sound');
const languageButton = document.querySelector('#language');
const linkySupport = document.querySelector('#linky-support');
document.querySelector('#linky-help').addEventListener('click', () => linkySupport.showModal());
const requestedApp = new URLSearchParams(location.search).get('app');
let current = Math.max(0, profiles.findIndex(profile => profile.id === requestedApp));
let slide;
let audio;

function playChime() {
  if (soundButton.getAttribute('aria-pressed') !== 'true' || audio?.state !== 'running') return;
  const start = audio.currentTime;
  const note = audio.createOscillator();
  const volume = audio.createGain();
  note.type = 'square';
  note.frequency.setValueAtTime(523.25, start);
  note.frequency.setValueAtTime(783.99, start + .05);
  volume.gain.setValueAtTime(.04, start);
  volume.gain.exponentialRampToValueAtTime(.001, start + .14);
  note.connect(volume).connect(audio.destination);
  note.start(start);
  note.stop(start + .15);
}

soundButton.addEventListener('click', async () => {
  const enable = soundButton.getAttribute('aria-pressed') !== 'true';
  soundButton.setAttribute('aria-pressed', String(enable));
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (enable) {
      await audio.resume();
      playChime();
    } else {
      await audio.suspend();
    }
  } catch {
    soundButton.setAttribute('aria-pressed', 'false');
  }
});

const localizations = [...document.querySelectorAll('[data-en], [data-en-label], [data-en-href]')].map(node => {
  const ko = [...node.childNodes];
  const label = node.getAttribute('aria-label');
  const href = node.getAttribute('href');
  return english => {
    if (node.dataset.en) node.replaceChildren(...(english ? [node.dataset.en] : ko));
    if (node.dataset.enLabel) node.setAttribute('aria-label', english ? node.dataset.enLabel : label);
    if (node.dataset.enHref) node.setAttribute('href', english ? node.dataset.enHref : href);
  };
});

languageButton.addEventListener('click', () => {
  const english = document.documentElement.lang === 'ko';
  document.documentElement.lang = english ? 'en' : 'ko';
  localizations.forEach(localize => localize(english));
  statusText.textContent = slots[current].getAttribute('aria-label');
  playChime();
});

const slots = profiles.map((profile, index) => {
  // Stack inactive panels in the grid so the controls stay put across different heights.
  profile.hidden = false;
  profile.inert = index !== current;
  const button = document.createElement('button');
  const portrait = document.createElement('span');
  button.className = 'slot';
  const title = profile.querySelector('h2');
  const syncLabel = () => button.setAttribute('aria-label', title.textContent);
  syncLabel();
  if (title.dataset.en) localizations.push(syncLabel);
  portrait.className = 'portrait';
  const image = new Image();
  image.src = profile.querySelector('.sprite').src;
  image.alt = '';
  portrait.append(image);
  button.append(portrait);
  button.addEventListener('click', () => {
    const distance = wrap(index - current);
    select(distance > profiles.length / 2 ? distance - profiles.length : distance);
  });
  return button;
});

function emptySlot() {
  const empty = document.createElement('div');
  const portrait = document.createElement('span');
  empty.className = 'slot empty';
  empty.setAttribute('aria-hidden', 'true');
  portrait.className = 'portrait';
  portrait.textContent = '?';
  empty.append(portrait);
  return empty;
}

function wrap(index) {
  return (index % slots.length + slots.length) % slots.length;
}

function centerPortraits(distance) {
  const focused = track.contains(document.activeElement);
  // Continue from the current visual position if another input interrupts a slide.
  if (slide) {
    const box = portraits.getBoundingClientRect();
    distance += (track.getBoundingClientRect().left - box.left) / (box.width / visibleSlots);
    slide.onfinish = null;
    slide.cancel();
    slide = null;
  }

  const windowSlots = [];
  for (let i = -center; i <= center; i++) {
    const inRange = i > -slots.length / 2 && i <= slots.length / 2;
    windowSlots.push(inRange ? slots[wrap(current + i)] : emptySlot());
  }
  track.replaceChildren(...windowSlots);
  if (focused) slots[current].focus({ preventScroll: true });
  if (!distance || reducedMotion.matches || slots.length < visibleSlots) return;

  // Temporary edge copies let a portrait exit and re-enter without crossing the row.
  const copies = [];
  distance = Math.max(-visibleSlots, Math.min(visibleSlots, distance));
  for (let i = 1; i <= Math.ceil(Math.abs(distance)); i++) {
    const copy = slots[wrap(current - Math.sign(distance) * (center + i))].cloneNode(true);
    copy.inert = true;
    copy.removeAttribute('aria-pressed');
    copies.push(copy);
    copy.style.setProperty('--column', distance > 0 ? -i : visibleSlots - 1 + i);
    track.append(copy);
  }
  const start = distance * 100 / visibleSlots;
  slide = track.animate(
    [{ transform: `translateX(${start}%)` }, { transform: 'translateX(0)' }],
    { duration: 210, easing: 'ease-out' }
  );
  slide.onfinish = () => {
    copies.forEach(copy => copy.remove());
    slide = null;
  };
}

function select(distance) {
  current = wrap(current + distance);
  profiles.forEach((profile, i) => {
    profile.inert = i !== current;
    slots[i].setAttribute('aria-pressed', String(i === current));
  });
  centerPortraits(distance);
  statusText.textContent = slots[current].getAttribute('aria-label');
  playChime();
}

showcase.querySelector('.previous').addEventListener('click', () => select(-1));
showcase.querySelector('.next').addEventListener('click', () => select(1));
document.addEventListener('keydown', event => {
  if (linkySupport.open || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  select(event.key === 'ArrowLeft' ? -1 : 1);
});

let touchStart;
showcase.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
showcase.addEventListener('touchcancel', () => { touchStart = null; });
showcase.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) select(dx < 0 ? 1 : -1);
  touchStart = null;
});

select(0);
document.querySelector('.options').hidden = false;
if (!window.AudioContext && !window.webkitAudioContext) soundButton.hidden = true;
showcase.querySelector('.selection').hidden = false;
