'use strict';
// Közös logika: képernyők, körök, kétjátékos kapcsolat (WebRTC / PeerJS).
const Games = {};
const $ = (s) => document.querySelector(s);

const PEER_SRC = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX = 'minijatekok-v1-';

let peer = null, conn = null;
let me = null;          // null = egy telefon; 0 = házigazda; 1 = vendég
let game = null, gameName = null, round = 0;
let toastTimer;

function toast(text) {
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3500);
}

function show(screen, title) {
  document.querySelectorAll('.screen').forEach((s) => (s.hidden = s.id !== screen));
  $('#title').textContent = title;
  $('#back').hidden = screen === 'menu';
  window.scrollTo(0, 0);
}

const playerName = (p) => (me === null ? `${p + 1}. játékos` : p === me ? 'Te' : 'Ellenfél');

// Amit a játékok a közös kódtól kapnak
const api = {
  canPlay: (p) => me === null || p === me,
  send(move) {
    game.apply(move);
    if (conn) conn.send({ type: 'move', round, move });
  },
  scores(a, b) {
    const els = document.querySelectorAll('.player b');
    els[0].textContent = a;
    els[1].textContent = b;
  },
  turn(p) {
    document.querySelectorAll('.player').forEach((el, i) => el.classList.toggle('active', i === p));
  },
  message: (text) => ($('#message').textContent = text),
  turnText: (p) => (me === null ? `${playerName(p)} jön` : p === me ? 'Te jössz' : 'Az ellenfél jön'),
  winText: (p) => (me === null ? `🏆 ${playerName(p)} nyert!` : p === me ? '🏆 Nyertél!' : 'Az ellenfél nyert'),
};

function startGame(name, newRound) {
  if (!Games[name]) return;
  if (game && game.destroy) game.destroy();
  gameName = name;
  round = newRound;
  $('#board').innerHTML = '';
  document.querySelectorAll('.player .name').forEach((el, i) => (el.textContent = playerName(i)));
  show('play', Games[name].title);
  game = Games[name].create($('#board'), api);
}

function choose(name) {
  const next = round + 1;
  startGame(name, next);
  if (conn) conn.send({ type: 'start', game: name, round: next });
}

function leaveGame() {
  if (game && game.destroy) game.destroy();
  game = null;
  show('games', 'Games');
}

// ---------- Kapcsolat ----------
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = PEER_SRC;
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(); };
    document.head.appendChild(s);
  });
}

function lobby(text, code) {
  $('#lobbyStart').hidden = text !== null;
  $('#lobbyBusy').hidden = text === null;
  $('#lobbyText').textContent = text || '';
  $('#roomCode').hidden = !code;
  $('#share').hidden = !code;
  if (code) $('#roomCode').textContent = code;
}

function disconnect(reason) {
  const old = peer;
  peer = conn = null;
  me = null;
  if (old) old.destroy();
  $('#status').hidden = true;
  lobby(null);
  if (game) leaveGame();
  if (reason) toast(reason);
}

function connected(c) {
  conn = c;
  $('#status').textContent = '● Kapcsolódva';
  $('#status').hidden = false;
  lobby('Kapcsolódva! Válasszatok játékot, mindkét telefonon elindul.');
  if (game) leaveGame();
  toast('Kapcsolódva!');
}

function wire(c) {
  c.on('data', (d) => {
    if (c !== conn || !d) return;
    if (d.type === 'start') startGame(d.game, d.round);
    else if (d.type === 'move' && game && d.round === round) game.apply(d.move);
    else if (d.type === 'quit' && game) { leaveGame(); toast('Az ellenfél kilépett a játékból.'); }
  });
  c.on('close', () => { if (c === conn) disconnect('Megszakadt a kapcsolat.'); });
}

async function openPeer(id) {
  try { await loadPeer(); } catch { disconnect('Nincs internet, a csatlakozás nem indult el.'); return null; }
  const p = id ? new Peer(id) : new Peer();
  peer = p;
  p.on('error', (e) => {
    if (p !== peer) return;
    if (e.type === 'unavailable-id') { disconnect(); host(); }
    else if (e.type === 'peer-unavailable') disconnect('Nincs ilyen szoba. Ellenőrizd a kódot!');
    else if (!conn) disconnect('Nem sikerült kapcsolódni. Próbáld újra!');
  });
  return p;
}

async function host() {
  const code = String(Math.floor(10000 + Math.random() * 90000));
  lobby('Szoba készül…');
  const p = await openPeer(PREFIX + code);
  if (!p) return;
  p.on('open', () => lobby('A másik telefonon írjátok be ezt a kódot:', code));
  let pending = null;
  p.on('connection', (c) => {
    if (p !== peer || conn || pending) { c.on('open', () => c.close()); return; }
    pending = c;
    c.on('open', () => { me = 0; wire(c); connected(c); });
  });
}

async function join(code) {
  lobby('Csatlakozás…');
  const p = await openPeer();
  if (!p) return;
  p.on('open', () => {
    const c = p.connect(PREFIX + code, { reliable: true });
    c.on('open', () => { me = 1; wire(c); connected(c); });
  });
  setTimeout(() => {
    if (p === peer && !conn) disconnect('Nem sikerült kapcsolódni. Ugyanazon a Wi-Fi-n vagytok?');
  }, 15000);
}

// ---------- Gombok ----------
$('#openGames').onclick = () => show('games', 'Games');
document.querySelectorAll('[data-game]').forEach((b) => (b.onclick = () => choose(b.dataset.game)));
$('#restart').onclick = () => choose(gameName);
$('#back').onclick = () => {
  if (!$('#play').hidden) {
    if (conn) conn.send({ type: 'quit' });
    leaveGame();
  } else show('menu', 'Menü');
};
$('#host').onclick = host;
$('#leave').onclick = () => disconnect();
$('#joinForm').onsubmit = (e) => {
  e.preventDefault();
  const code = $('#code').value.trim();
  if (!/^\d{5}$/.test(code)) return toast('A kód 5 számjegy.');
  $('#code').blur();
  join(code);
};
$('#share').onclick = async () => {
  const url = `${location.origin}${location.pathname}?szoba=${$('#roomCode').textContent}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Játsszunk!', url });
    else { await navigator.clipboard.writeText(url); toast('Link kimásolva.'); }
  } catch { /* a megosztás megszakítva */ }
};

// Meghívó linkkel érkezett vendég
window.addEventListener('load', () => {
  const code = new URLSearchParams(location.search).get('szoba');
  if (code && /^\d{5}$/.test(code)) {
    history.replaceState(null, '', location.pathname);
    show('games', 'Games');
    join(code);
  }
});
