const showcase = document.querySelector('.showcase');
const profiles = [...showcase.querySelectorAll('.profile')];
const portraits = showcase.querySelector('.portraits');
const visibleSlots = 5;
portraits.style.setProperty('--visible-slots', visibleSlots);
portraits.classList.toggle('sliding', profiles.length > visibleSlots);
const statusText = document.querySelector('[role="status"]');
const soundButton = document.querySelector('#sound');
const languageButton = document.querySelector('#language');
let current = 0;
let firstVisible = 0;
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

const localizations = [...document.querySelectorAll('[data-en], [data-en-label]')].map(node => {
  const ko = [...node.childNodes];
  const label = node.getAttribute('aria-label');
  return english => {
    if (node.dataset.en) node.replaceChildren(...(english ? [node.dataset.en] : ko));
    if (node.dataset.enLabel) node.setAttribute('aria-label', english ? node.dataset.enLabel : label);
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
  button.addEventListener('click', () => select(index));
  portraits.append(button);
  return button;
});

for (let i = slots.length; i < visibleSlots; i++) {
  const empty = document.createElement('div');
  const portrait = document.createElement('span');
  empty.className = 'slot empty';
  empty.setAttribute('aria-hidden', 'true');
  portrait.className = 'portrait';
  portrait.textContent = '?';
  empty.append(portrait);
  portraits.append(empty);
}

function select(index) {
  current = (index + profiles.length) % profiles.length;
  // Keep the row still until the selection crosses one of its edges.
  if (current < firstVisible) firstVisible = current;
  if (current >= firstVisible + visibleSlots) firstVisible = current - visibleSlots + 1;
  portraits.style.setProperty('--offset', -firstVisible);
  portraits.style.setProperty('--cursor', current - firstVisible);
  profiles.forEach((profile, i) => {
    profile.hidden = i !== current;
    slots[i].inert = i < firstVisible || i >= firstVisible + visibleSlots;
    slots[i].setAttribute('aria-pressed', String(i === current));
  });
  statusText.textContent = slots[current].getAttribute('aria-label');
  playChime();
}

showcase.querySelector('.previous').addEventListener('click', () => select(current - 1));
showcase.querySelector('.next').addEventListener('click', () => select(current + 1));
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  select(current + (event.key === 'ArrowLeft' ? -1 : 1));
  if (slots.includes(event.target)) slots[current].focus({ preventScroll: true });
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
  if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) select(current + (dx < 0 ? 1 : -1));
  touchStart = null;
});

select(0);
document.querySelector('.options').hidden = false;
if (!window.AudioContext && !window.webkitAudioContext) soundButton.hidden = true;
showcase.querySelector('.selection').hidden = false;
