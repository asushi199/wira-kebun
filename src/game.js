{
const $ = id => document.getElementById(id);
// question banks: listed in questions/catalog.json; items are embedded (single-file build) or fetched when first chosen
const BANKS = {};
for (const c of (window.CATALOG || [])) {
  const names = c.groupNames || {};
  BANKS[c.id] = Object.assign({}, c, { name: `${c.subject} T${c.year}`, unit: `${c.subject} Tahun ${c.year} · ${c.title}`,
    items: (window.BANKS || {})[c.id] || null, group: q => { const v = q[c.groupBy || 'topic']; return names[v] || v; } });
}
let subj = Object.keys(BANKS)[0];
const bank = () => BANKS[subj];
const loading = {};
function loadBank(id) {
  const b = BANKS[id];
  if (!b) return Promise.reject(new Error('no bank'));
  if (b.items) return Promise.resolve(b);
  return loading[id] || (loading[id] = fetch('questions/' + b.file).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { b.items = d; return b; }).catch(e => { delete loading[id]; throw e; }));
}
const uri = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const IMG = {};
for (const k in SPRITES) { const i = new Image(); i.src = uri(SPRITES[k]); IMG[k] = i; }
// painted art (Google Flow), falls back to the vector sprites if missing
const ART = window.ART || {}, AI = {};
for (const k in ART) { const i = new Image(); i.src = ART[k]; AI[k] = i; if (k.startsWith('bg_') || k.startsWith('tile_')) i.onload = () => drawBg(); }
const ok = i => i && i.complete && i.naturalWidth > 0;
for (const k of ['cili', 'durian', 'serai', 'kelapa']) if (AI[k + '_idle']) IMG[k] = AI[k + '_idle'];
for (const k of ['siput', 'belalang', 'kumbang', 'tikus']) if (AI[k + '_walk1']) IMG[k] = AI[k + '_walk1'];
if (AI.item_tenaga) IMG.tenaga = AI.item_tenaga;
const DRAWH = { cili: 96, durian: 86, serai: 106, kelapa: 104, siput: 62, belalang: 74, kumbang: 72, tikus: 64, raja: 128 };
const LOCS = ['sekolah', 'kampung'].filter(k => AI['bg_' + k]);
let loc = LOCS[0] || '';

// ---------- data ----------
const PLANTS = {
  cili:   { name: 'Cili',   cost: 50,  hp: 100, key: 'Q' },
  durian: { name: 'Durian', cost: 50,  hp: 450, key: 'W' },
  serai:  { name: 'Serai',  cost: 75,  hp: 120, key: 'E' },
  kelapa: { name: 'Kelapa', cost: 125, hp: 120, key: 'R' },
};
const PESTS = {
  siput:    { name: 'Siput',    cost: 20,  hp: 90,  spd: .20, bite: 20, pts: 10 },
  belalang: { name: 'Belalang', cost: 30,  hp: 70,  spd: .42, bite: 15, pts: 15 },
  tikus:    { name: 'Tikus',    cost: 45,  hp: 140, spd: .46, bite: 60, pts: 20 },
  kumbang:  { name: 'Kumbang',  cost: 60,  hp: 320, spd: .16, bite: 25, pts: 30 },
  raja:     { name: 'Tikus Raja', cost: 0, hp: 900, spd: .20, bite: 50, pts: 250, boss: true },
};
const PK = Object.keys(PLANTS), ZK = Object.keys(PESTS).filter(k => !PESTS[k].boss);
// counters: damage multiplier by pest and source (seed = cili, nut = kelapa, scent = serai, thorn = durian)
const HIT = { siput: { seed: .25, scent: 3 }, kumbang: { seed: .3, scent: .3, nut: 2 }, tikus: { thorn: 3 }, raja: { thorn: .5 } };
const TIPS = {
  siput: 'Siput datang!<small>Cangkerangnya tahan biji cili. Serai paling berkesan (x3).</small>',
  belalang: 'Belalang datang!<small>Ia melompat melepasi pokok pertama dan buah kelapa terlepas. Guna cili!</small>',
  tikus: 'Tikus datang!<small>Laju, kelapa selalu terlepas, gigitannya kuat. Durian berduri melantunkannya (x3)!</small>',
  kumbang: 'Kumbang datang!<small>Kulitnya keras: cili dan serai hampir tak berkesan. Kelapa x2!</small>',
  raja: 'Tikus Raja datang!<small>Sangat kuat dan memanggil tikus lain. Gabungkan semua tanaman!</small>',
};
const CAP = 300, WRONG = 20, STEP_COST = 25;
const COUNTER = { siput: 'serai', belalang: 'cili', tikus: 'durian', kumbang: 'kelapa' }; // what each pest is weak to (bubble over its head)
const ROWS = 5, COLS = 9, CW = 100, OX = 90, OY = 92, W = 1060, H = 600, PCOLS = 6;
const LB_KEY = 'wiraKebun.papan.v2', LB2_KEY = 'wiraKebun.papanBerdua.v2', LEN_KEY = 'wiraKebun.panjang';
// game length, chosen in the menu: correct answers needed (solo: then beat Tikus Raja; duo: first side there)
const LENS = {
  pendek:    { name: 'Pendek',    q: 10 },
  sederhana: { name: 'Sederhana', q: 20 },
  panjang:   { name: 'Panjang',   q: 30 },
};
let len = 'sederhana';
const LEN = () => LENS[len];

// ---------- canvas ----------
const cv = $('cv'), ctx = cv.getContext('2d');
let DPR = 1;
function fit() {
  const st = $('stage'), r = st.getBoundingClientRect();
  const s = Math.min(r.width / W, r.height / H);
  const cw = Math.max(1, Math.floor(W * s)), ch = Math.max(1, Math.floor(H * s));
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  DPR = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR);
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
}
const ro = new ResizeObserver(fit); ro.observe($('stage'));

// background, drawn once
const bg = document.createElement('canvas'); bg.width = W * 2; bg.height = H * 2;
function drawBg() {
  const b = bg.getContext('2d'); b.setTransform(2, 0, 0, 2, 0, 0);
  const bgi = AI['bg_' + loc];
  if (ok(bgi)) {
    b.drawImage(bgi, 0, 0, W, H);
    const TV = 'aaabcda';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = AI['tile_' + TV[(r * 31 + c * 17) % 7]], x = OX + c * CW, y = OY + r * CW;
      b.fillStyle = 'rgba(40,25,10,.18)'; roundRect(b, x + 5, y + 8, CW - 6, CW - 6, 12); b.fill();
      if (ok(t)) b.drawImage(t, x + 1, y + 1, CW - 2, CW - 2);
    }
    return;
  }
  b.fillStyle = '#5aa743'; b.fillRect(0, 0, W, H);
  // top hedge strip
  const g = b.createLinearGradient(0, 0, 0, OY); g.addColorStop(0, '#3f8a34'); g.addColorStop(1, '#5aa743');
  b.fillStyle = g; b.fillRect(0, 0, W, OY);
  for (let x = 0; x < W; x += 22) { b.fillStyle = (x / 22) % 2 ? '#ffe36a' : '#ff9fb2'; b.beginPath(); b.arc(x + 8, 12 + (x % 3) * 3, 3, 0, 7); b.fill(); }
  for (let r = 0; r < ROWS; r++) {
    const y = OY + r * CW;
    for (let c = 0; c < COLS; c++) {
      const x = OX + c * CW;
      const gg = b.createLinearGradient(0, y + 8, 0, y + CW - 8);
      const alt = (r + c) % 2;
      gg.addColorStop(0, alt ? '#8a5a32' : '#7d5130'); gg.addColorStop(1, alt ? '#6a4224' : '#5f3b20');
      b.fillStyle = gg; roundRect(b, x + 4, y + 8, CW - 8, CW - 14, 14); b.fill();
      b.strokeStyle = '#4a2e18'; b.lineWidth = 2; b.globalAlpha = .35;
      for (let k = 1; k < 4; k++) { b.beginPath(); b.moveTo(x + 14, y + 8 + k * 21); b.quadraticCurveTo(x + CW / 2, y + 12 + k * 21, x + CW - 14, y + 8 + k * 21); b.stroke(); }
      b.globalAlpha = 1;
    }
  }
  // fence on the left
  b.fillStyle = '#c9925a';
  for (let y = OY - 6; y < H; y += 34) { roundRect(b, 20, y, 22, 30, 5); b.fill(); roundRect(b, 52, y + 4, 22, 30, 5); b.fill(); }
  b.fillStyle = '#9a6634'; b.fillRect(14, OY + 40, 66, 8); b.fillRect(14, OY + 300, 66, 8);
  // sign
  b.fillStyle = '#f4e2b8'; b.strokeStyle = '#6a4224'; b.lineWidth = 3;
  roundRect(b, 6, OY + 196, 78, 46, 8); b.fill(); b.stroke();
  b.fillStyle = '#4a2e18'; b.font = '800 15px "Baloo 2",sans-serif'; b.textAlign = 'center';
  b.fillText('KEBUN', 45, OY + 216); b.fillText('SEKOLAH', 45, OY + 233);
  // right edge path
  const rg = b.createLinearGradient(OX + COLS * CW, 0, W, 0); rg.addColorStop(0, '#5aa743'); rg.addColorStop(1, '#3d7f30');
  b.fillStyle = rg; b.fillRect(OX + COLS * CW, OY, W - OX - COLS * CW, H);
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// ---------- sound ----------
let AC = null, sound = true;
function beep(f = 600, d = .08, type = 'sine', v = .06) {
  if (!sound) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(AC.destination);
    g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.start(); o.stop(AC.currentTime + d); } catch (e) {}
}
const SFX = { ok: () => { beep(660, .1); setTimeout(() => beep(990, .12), 90); }, bad: () => beep(200, .2, 'triangle', .07),
  plant: () => beep(420, .08, 'square', .04), pop: () => beep(880, .05, 'triangle', .05), lose: () => beep(120, .35, 'sawtooth', .05) };

// ---------- state ----------
let S = null, topic = 'Semua', last = 0, raf = 0;
const DUO_KEY = 'wiraKebun.duoJawab';
let duoMix = true; // Mod Berdua: spelling items typed on each side's own keyboard, others multiple choice
const MEM = {};
const store = { get(k, d) { try { const v = localStorage.getItem(k); if (v) return JSON.parse(v); } catch (e) {} return k in MEM ? MEM[k] : d; },
  set(k, v) { MEM[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let saved = { nama: '', kelas: '', sekolah: '' };

function groups(b = bank()) { return ['Semua', ...new Set((b.items || []).map(b.group))]; }
function pool(solo) {
  const b = bank(), all = b.items || []; let p = all.filter(q => topic === 'Semua' || b.group(q) === topic);
  if (!p.length) p = all;
  return solo ? p.filter(q => q.input !== 'choice') : p;
}
function deck(solo) { const d = pool(solo).slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; }

function newState(mode) {
  return { mode, t: 0, plants: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), pests: [], shots: [], fx: [],
    lives: 3, score: 0, wave: 0, waveQ: [], waveT: 0, nextWave: mode === 'solo' ? 20 : 0, paused: false, over: false, shake: 0,
    goal: LEN().q, plan: null, bossDue: false, bossWave: false, bossSent: false, seen: {},
    stats: { ok: 0, all: 0 },
    P: { e: mode === 'solo' ? 150 : 100, sel: 'cili', cd: 0, lane: 2, col: 0, deck: deck(mode === 'solo'), q: null, qt: 0, lock: 0, ok: 0, all: 0, input: '', streak: 0 },
    Z: { e: 40, sel: 'siput', cd: 0, lane: 2, deck: deck(), q: null, qt: 0, lock: 0, ok: 0, all: 0, streak: 0 },
    len, final: false, killed: 0, P2: { pts: 0 }, Z2: { pts: 0 } };
}

// ---------- questions ----------
function nextQ(side, other) {
  const solo = S.mode === 'solo';
  if (!side.deck.length) side.deck = deck(solo);
  // harder (longer) words as the game goes on; meaning and number questions are not filtered
  const p = progress(side), lo = 3 + Math.floor(p * 4), hi = p >= .85 ? 99 : lo + 2;
  const fits = q => q.input !== 'text' || bank().input !== 'text' || (q.answer.length >= lo && q.answer.length <= hi);
  let i = -1;
  for (let j = side.deck.length - 1; j >= 0 && j >= side.deck.length - 60; j--) { const q = side.deck[j]; if (fits(q) && !(other && other.q && q.id === other.q.id)) { i = j; break; } }
  let q = i >= 0 ? side.deck.splice(i, 1)[0] : side.deck.pop();
  if (other && other.q && q.id === other.q.id) { if (!side.deck.length) side.deck = deck(solo); q = side.deck.pop(); }
  side.q = q; side.qt = 0; side.input = '';
}
// how far through the game: correct answers / goal (one side, or the side furthest along)
function progress(side) {
  if (!S) return 0;
  const ok = side ? side.ok : S.mode === 'duo' ? Math.max(S.P.ok, S.Z.ok) : S.P.ok;
  return Math.max(0, Math.min(1, ok / S.goal));
}
// energy: capped, so it can't be hoarded; a correct answer streak of 3+ gives x1.5
function addE(side, g) { const b = side.e; side.e = Math.min(CAP, side.e + g); return side.e - b; }
function rightAns(side, base) {
  side.streak = (side.streak || 0) + 1;
  const g = Math.round(base * (side.streak >= 3 ? 1.5 : 1) * (S.final ? 2 : 1));
  return { g, got: addE(side, g), combo: side.streak >= 3 ? side.streak : 0 };
}
function wrongAns(side, x, y) { side.streak = 0; const lost = Math.min(side.e, WRONG); side.e -= lost; if (lost) floatText(x, y, `-${lost}`, '#ff8a7a'); return lost; }
const mmss = t => { t = Math.max(0, Math.round(t)); return `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; };
const digits = s => String(s).replace(/\D/g, '');
const fmt = s => { s = digits(s); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
const same = (a, b) => /\d/.test(a) && !/[a-z]/i.test(a) ? digits(a) === digits(b) : String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
function gain(t, mode) {
  const [t0, span] = bank().speed;
  if (mode === 'solo') return 30 + Math.round(30 * Math.max(0, Math.min(1, 1 - (t - t0) / span)));
  if (mode === 'duoT') return 30 + Math.round(20 * Math.max(0, Math.min(1, 1 - (t - 6) / 14)));
  return 20 + Math.round(20 * Math.max(0, Math.min(1, 1 - (t - 4) / 12)));
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------- solo UI ----------
function cardHTML(k, def, key) {
  return `<button class="card" data-k="${k}"><kbd>${key || ''}</kbd><img alt="" src="${IMG[k].src}"><b>${def.name}</b><span><img alt="" src="${IMG.tenaga.src}">${def.cost}</span><i class="cd"></i></button>`;
}
function toolHTML(key) {
  return `<button class="card tool" data-k="cabut" title="Cabut pokok: dapat balik tenaga (penuh jika baru ditanam)"><kbd>${key || ''}</kbd><img alt="" src="${artSrc('item_trowel') || IMG.tenaga.src}"><b>Cabut</b></button>`;
}
function buildSolo() {
  const txt = bank().input === 'text';
  $('soloCards').innerHTML = PK.map((k, i) => cardHTML(k, PLANTS[k], txt ? String(i + 1) : PLANTS[k].key)).join('') + toolHTML(txt ? '5' : 'T');
  $('soloCards').querySelectorAll('.card').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); pick(S.P, b.dataset.k); SFX.pop(); syncCards(); }));
  const keys = txt ? [...'qwertyuiopasdfghjkl', 'del', ...'zxcvbnm', 'ok'] : ['7', '8', '9', 'del', '4', '5', '6', 'ok', '1', '2', '3', '0'];
  $('pad').className = txt ? 'pad abc' : 'pad';
  $('pad').innerHTML = keys.map(k =>
    `<button data-k="${k}" class="${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}">${k === 'ok' ? 'Hantar' : k === 'del' ? '⌫' : k}</button>`).join('');
  $('pad').querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); padKey(b.dataset.k); }));
}
function padKey(k) {
  const P = S.P; if (S.over || S.paused) return;
  if (P.lock > 0) { if (k === 'ok' && P.lock > 1) P.lock = .001; return; }
  if (k === 'del') P.input = P.input.slice(0, -1);
  else if (k === 'ok') { if (P.input) submitSolo(); return; }
  else if (P.input.length < (bank().input === 'text' ? 14 : 6)) P.input += k;
  $('soloA').textContent = bank().input === 'text' ? P.input : fmt(P.input);
}
function showSoloQ() {
  const q = S.P.q;
  $('soloTag').textContent = `${q.subject} Tahun ${q.year} · ${bank().input === 'text' ? q.topic : 'SP ' + q.standard}`;
  $('soloQ').textContent = q.question; $('soloA').textContent = '';
  $('soloH').textContent = q.hint ? `${q.hint}   (${q.answer.length} huruf)` : '';
  $('soloFb').className = 'fb';
}
function submitSolo() {
  const P = S.P, q = P.q; P.all++; S.stats.all++;
  if (same(q.answer, P.input)) {
    const base = gain(P.qt, 'solo'), { g, got, combo } = rightAns(P, base); P.ok++; S.stats.ok++; S.score += 10 + (base - 30) + (combo ? 5 : 0);
    $('soloFb').className = 'fb on ok'; $('soloFb').textContent = `Betul! +${got} tenaga` + (combo ? ` · Kombo x${combo}!` : '') + (got < g ? ' (tenaga penuh)' : '');
    floatText(OX + 40, OY + 16, combo ? `Kombo x${combo}! +${got}` : `+${got}`, '#ffe36a'); SFX.ok(); P.lock = .9; P.after = 'next';
    if (P.ok === S.goal) goalReached();
  } else {
    $('soloFb').className = 'fb on bad';
    const lost = wrongAns(P, OX + 60, OY + 16);
    $('soloFb').innerHTML = `<h3>Jawapan betul: ${esc(q.answer)}</h3><div class="you">Jawapan kamu: ${esc(bank().input === 'text' ? P.input : fmt(P.input))}${lost ? ` · tenaga −${lost}` : ''}${'\u00a0'}</div><pre>${esc(q.explanation)}</pre><button id="fbGo">Faham, teruskan (Enter)</button>`;
    $('fbGo').addEventListener('pointerdown', e => { e.preventDefault(); P.lock = .001; });
    SFX.bad(); P.lock = 12; P.after = 'next';
  }
}

// ---------- duo UI ----------
function sideHTML(side) {
  const isP = side === 'P', defs = isP ? PLANTS : PESTS, keys = isP ? ['A', 'S', 'D', 'F'] : ['J', 'K', 'L', ';'];
  return `<div class="sideh"><span>${isP ? 'Pasukan Kebun' : 'Pasukan Perosak'} <em class="gl" id="g${side}"></em></span><span class="en"><img alt="" src="${IMG.tenaga.src}"><b id="en${side}">0</b></span></div>
  <div class="cards">${(isP ? PK : ZK).map(k => cardHTML(k, defs[k], '')).join('')}${isP ? toolHTML('R') : ''}</div>
  <div class="mcq" id="m${side}"><div class="qtext" id="q${side}"></div><div class="dans" id="a${side}"></div>
  <div class="ansbox"><div class="opts" id="o${side}">${keys.map((k, i) => `<button data-i="${i}"><kbd>${k}</kbd><span></span></button>`).join('')}</div>
  <div class="kb" id="k${side}">${KB.map(k => `<button data-k="${k}" class="${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}">${k === 'ok' ? 'Hantar' : k === 'del' ? '⌫' : k}</button>`).join('')}</div></div>
  <div class="fb" id="fb${side}"></div></div>
  <div class="keys">${isP ? 'Papan kekunci: jawab A S D F · lorong W/X · tukar Q · cabut R · tanam E' : 'Papan kekunci: jawab J K L ; · lorong O/. · tukar P · hantar I'}</div>`;
}
const KB = [...'qwertyuiop', ...'asdfghjkl', 'del', ...'zxcvbnm', 'ok'];
function buildDuo() {
  $('duo').classList.toggle('mix', duoTyping());
  for (const s of ['P', 'Z']) {
    const el = $(s === 'P' ? 'sideP' : 'sideZ'); el.innerHTML = sideHTML(s);
    el.querySelectorAll('.card').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); pick(S[s], b.dataset.k); SFX.pop(); syncCards(); }));
    el.querySelectorAll('.opts button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); answerDuo(s, +b.dataset.i); }));
    el.querySelectorAll('.kb button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); duoKey(s, b.dataset.k); }));
  }
}
const duoTyping = () => duoMix && bank().input === 'text';
function showDuoQ(s) {
  const side = S[s], q = side.q;
  side.typed = duoTyping() && q.input === 'text'; side.input = '';
  $('m' + s).classList.toggle('typing', side.typed);
  $('q' + s).textContent = side.typed ? q.question : (q.question_mcq || q.question); $('fb' + s).className = 'fb';
  showDuoAns(s);
  $('o' + s).querySelectorAll('button').forEach((b, i) => { b.className = ''; b.querySelector('span').textContent = q.choices[i]; });
}
// typed answer line: letters so far, then a blank for each letter still missing
function showDuoAns(s) {
  const side = S[s], el = $('a' + s); el.className = 'dans';
  if (!side.typed) { el.textContent = ''; return; }
  const n = Math.max(0, side.q.answer.length - side.input.length);
  el.innerHTML = `<b>${esc(side.input)}</b>${'<i></i>'.repeat(n)}`;
}
function duoKey(s, k) {
  const side = S[s]; if (!side || S.over || S.paused || !side.typed || !side.q) return;
  if (side.lock > 0) return;
  if (k === 'del') side.input = side.input.slice(0, -1);
  else if (k === 'ok') { if (side.input) submitDuoTyped(s); return; }
  else if (side.input.length < 14) side.input += k;
  showDuoAns(s);
}
function submitDuoTyped(s) {
  const side = S[s], q = side.q; side.all++;
  if (same(q.answer, side.input)) {
    const base = gain(side.qt, 'duoT'), { got, combo } = rightAns(side, base); side.ok++; S[s + '2'].pts += base - 10 + (combo ? 5 : 0); $('a' + s).classList.add('right'); SFX.ok(); side.lock = .7;
    floatText(s === 'P' ? OX + 60 : W - 140, OY + 16, combo ? `Kombo x${combo}! +${got}` : `+${got}`, '#ffe36a'); duoGoal(s);
  } else {
    $('a' + s).classList.add('wrong'); SFX.bad(); side.lock = 3.2; wrongAns(side, s === 'P' ? OX + 60 : W - 140, OY + 16);
    const fb = $('fb' + s); fb.className = 'fb on bad';
    fb.innerHTML = `<h3>Jawapan betul: ${esc(q.answer)}</h3><div class="you">Jawapan kamu: ${esc(side.input)}</div><pre>${esc(q.explanation)}</pre>`;
  }
  side.after = 'next';
}
// duo race: Kebun reaching the goal wins; Perosak reaching it first sets Tikus Raja loose
function duoGoal(s) {
  const side = S[s];
  if (!S.final && side.ok >= S.goal - 3) { S.final = true; banner('Hampir tamat!<small>Jawapan betul dapat tenaga x2.</small>', 2.4); }
  if (s === 'P' && side.ok >= S.goal) return endGame('P');
  if (s === 'Z' && side.ok >= S.goal && !S.bossSent) { S.bossSent = true; spawnPest('raja', S.Z.lane); S.shake = .5; }
}
function answerDuo(s, i) {
  const side = S[s]; if (S.over || S.paused || side.lock > 0 || !side.q || side.typed) return;
  const q = side.q, btns = $('o' + s).querySelectorAll('button'); side.all++;
  const right = q.choices.findIndex(c => same(q.answer, c));
  if (i === right) {
    const base = gain(side.qt, 'duo'), { got, combo } = rightAns(side, base); side.ok++; S[s + '2'].pts += base - 10 + (combo ? 5 : 0); btns[i].className = 'right'; SFX.ok(); side.lock = .7;
    floatText(s === 'P' ? OX + 60 : W - 140, OY + 16, combo ? `Kombo x${combo}! +${got}` : `+${got}`, '#ffe36a'); duoGoal(s);
  } else {
    btns[i].className = 'wrong'; btns[right].className = 'right'; SFX.bad(); side.lock = 3.2; wrongAns(side, s === 'P' ? OX + 60 : W - 140, OY + 16);
    const fb = $('fb' + s); fb.className = 'fb on bad';
    fb.innerHTML = `<h3>Jawapan betul: ${esc(q.answer)}</h3><pre>${esc(q.explanation)}</pre>`;
  }
  side.after = 'next';
}

// ---------- shared UI sync ----------
function syncCards() {
  if (!S) return;
  const doSide = (root, side, defs) => root.querySelectorAll('.card').forEach(b => {
    if (b.dataset.k === 'cabut') { b.classList.toggle('sel', side.sel === 'cabut'); return; }
    const k = b.dataset.k, cost = defs === PLANTS ? plantCost(k) : defs[k].cost, sp = b.querySelector('span');
    if (sp && sp.lastChild && sp.lastChild.nodeValue !== String(cost)) sp.lastChild.nodeValue = String(cost);
    b.classList.toggle('sel', side.sel === k); b.classList.toggle('no', side.e < cost);
    b.querySelector('.cd').style.transform = `scaleY(${Math.max(0, side.cd) / 1.2})`; });
  if (S.mode === 'solo') doSide($('soloCards'), S.P, PLANTS);
  else { doSide($('sideP'), S.P, PLANTS); doSide($('sideZ'), S.Z, PESTS); }
}
function syncHud() {
  const L = Math.max(0, Math.min(3, S.lives)), lv = '<i></i>'.repeat(L) + '<i class="off"></i>'.repeat(3 - L);
  if (S.mode === 'solo') { $('vWave').textContent = `${Math.min(S.P.ok, S.goal)}/${S.goal}`; $('vScore').textContent = S.score; $('vLives').innerHTML = lv; $('vTime').textContent = mmss(S.t); }
  else { $('duoLives').innerHTML = lv; $('enP').textContent = S.P.e; $('enZ').textContent = S.Z.e; $('clock').textContent = mmss(S.t);
    $('gP').textContent = `${Math.min(S.P.ok, S.goal)}/${S.goal}`; $('gZ').textContent = `${Math.min(S.Z.ok, S.goal)}/${S.goal}`; }
}
let bannerT = 0;
function banner(html, secs = 2.2) { $('banner').innerHTML = html; $('banner').classList.add('on'); bannerT = secs; }

// ---------- actions ----------
function plantCost(k) { let n = 0; if (S) for (const row of S.plants) for (const p of row) if (p && p.k === k) n++; return Math.min(CAP, PLANTS[k].cost + STEP_COST * Math.max(0, n - 4)); } // first 5 of a kind (one per row) at base price; never above the energy cap
function canPlant(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < (S.mode === 'duo' ? PCOLS : COLS) && !S.plants[r][c]; }
// selecting the trowel remembers the plant, so after one uproot the plant card comes back
function pick(side, k) { if (k === 'cabut' && side.sel === 'cabut') k = side.lastSel || 'cili'; if (k !== 'cabut' && PLANTS[k]) side.lastSel = k; side.sel = k; }
function lastPlant(r) { for (let c = PCOLS - 1; c >= 0; c--) if (S.plants[r][c]) return c; return -1; }
function uproot(r, c) {
  const P = S.P, p = r >= 0 && c >= 0 && S.plants[r] && S.plants[r][c];
  if (!p) { flashMsg(S.mode === 'solo' ? 'Pilih pokok yang hendak dicabut.' : ''); return false; }
  const paid = p.paid ?? PLANTS[p.k].cost, back = S.t - p.born < 5 ? paid : Math.round(paid / 2), got = addE(P, back);
  S.plants[r][c] = null; const x = OX + c * CW + CW / 2, y = OY + r * CW + CW / 2;
  puff(x, y + 20, '#8a5a32', 8); burst('item_fx_soil', x, y + 26, 60); floatText(x, y - 20, `+${got}`, '#ffe36a'); SFX.plant();
  pick(P, P.lastSel || 'cili'); syncCards(); return true;
}
function plant(r, c) {
  if (S.P.sel === 'cabut') return uproot(r, c);
  const P = S.P, d = PLANTS[P.sel], cost = plantCost(P.sel);
  if (!canPlant(r, c)) return false;
  if (P.e < cost) { flashMsg(P === S.P && S.mode === 'solo' ? 'Tenaga tidak cukup. Jawab soalan dulu!' : ''); return false; }
  if (P.cd > 0) return false;
  P.e -= cost; P.cd = 1.2;
  S.plants[r][c] = { k: P.sel, r, c, hp: d.hp, max: d.hp, cd: .6, born: S.t, hit: 0, fire: 0, paid: cost };
  puff(OX + c * CW + CW / 2, OY + r * CW + CW / 2, '#c9f27a', 8); SFX.plant(); syncCards(); return true;
}
function firstFree(r) { for (let c = 0; c < PCOLS; c++) if (!S.plants[r][c]) return c; return -1; }
function spawnPest(k, r, mult = 1) {
  const d = PESTS[k];
  if (S.mode === 'duo') mult *= 1 + .35 * progress();
  S.pests.push({ k, r, x: OX + COLS * CW + 40, hp: d.hp * mult, max: d.hp * mult, slow: 0, hit: 0, eat: false, ph: Math.random() * 6, kb: 0, ft: 0, sum: 5, mult, bub: S.seen[k] ? 0 : 5 });
  if (!S.seen[k]) { S.seen[k] = 1; banner(TIPS[k], d.boss ? 3.4 : 3); }
  else if (d.boss) banner(TIPS[k], 3);
}
function sendPest(r) {
  const Z = S.Z, d = PESTS[Z.sel];
  if (Z.e < d.cost || Z.cd > 0) return;
  Z.e -= d.cost; Z.cd = 1.2; spawnPest(Z.sel, r); SFX.pop(); syncCards();
}
let msgT = 0;
function flashMsg(m) { if (m) banner(`<small>${m}</small>`, 1.4); }
// damage with counters; floating text shows when a hit is weak ("Tak!") or strong ("x3!")
function dmg(z, src, amt) {
  const m = (HIT[z.k] || {})[src] ?? 1; z.hp -= amt * m; z.hit = .12;
  if (m < 1 && src === 'seed') burst('item_fx_shell', z.x - 20, OY + z.r * CW + 40, 44);
  if (m < 1) z.bub = 2.5; // weak hit: the pest's bubble shows what it is weak to
  else if (m > 1 && S.t - z.ft > .9) { z.ft = S.t; floatText(z.x, OY + z.r * CW + 10, `x${m}!`, '#ffb347'); }
}
function airborne(z) {
  if (z.leap) return true;
  if (z.k !== 'belalang' || z.eat) return false;
  const c = (z.ph * .32 / TAU) % 1; return c >= .66 && c < .9;
}

// ---------- fx ----------
function puff(x, y, col, n = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 80; S.fx.push({ t: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: .5 + Math.random() * .3, col, r: 4 + Math.random() * 5 }); } }
// painted hit effect (Flow art): grows and fades
function burst(k, x, y, size = 56) { if (S && ok(AI[k])) S.fx.push({ t: 'img', k, x, y, size, life: .45, max: .45, vy: 0 }); }
function floatText(x, y, s, col) { if (S) S.fx.push({ t: 'txt', x, y, s, col, life: 1.1, vy: -40 }); }

// ---------- waves (solo) ----------
// the next wave is planned during the break so it can be shown at the right edge (preview)
// level rises with correct answers, and slowly with waves too, so slow play also gets harder
function planWave() {
  const w = S.wave + 1, lv = Math.min(8, Math.max(1 + progress() * 4.5, 1 + (w - 1) * .45));
  const unlocked = ['siput'].concat(lv >= 1.9 ? ['belalang'] : [], lv >= 2.8 ? ['tikus'] : [], lv >= 3.7 ? ['kumbang'] : []);
  const newest = unlocked[unlocked.length - 1];
  // 2 or 3 types per wave, always including one that has not been seen yet
  const mix = unlocked.slice().sort(() => Math.random() - .5).slice(0, unlocked.length > 2 && Math.random() < .5 ? 3 : 2);
  if (!S.seen[newest] && !mix.includes(newest)) mix[0] = newest;
  const count = S.bossDue ? 4 + Math.round(S.goal / 10) : Math.round(2 + lv * 1.4), gap = S.bossDue ? 5 : Math.max(2.5, 9 - lv * .7);
  // pests come in 2 or 3 lanes per wave, so the preview tells the player where to plant
  const lanes = [0, 1, 2, 3, 4].sort(() => Math.random() - .5).slice(0, lv < 3 ? 2 : 3);
  const list = [];
  if (S.bossDue) list.push({ at: 1.5, k: 'raja', r: lanes[0] });
  for (let i = 0; i < count; i++) list.push({ at: (S.bossDue ? 5 : 2) + i * gap + Math.random() * 1.5, k: mix[i % mix.length], r: lanes[i % lanes.length] });
  S.plan = { lv, list, boss: S.bossDue };
}
function startWave() {
  if (!S.plan || (S.bossDue && !S.plan.boss)) planWave();
  const pl = S.plan; S.plan = null; S.wave++; S.bossWave = pl.boss;
  S.waveQ = pl.list.sort((a, b) => a.at - b.at); S.waveT = 0; S.mult = 1 + .2 * (pl.lv - 1) + (pl.lv > 6 ? .2 * (pl.lv - 6) ** 1.5 : 0);
  if (!pl.list.some(x => !S.seen[x.k])) banner(pl.boss ? `Serangan terakhir!<small>Kalahkan Tikus Raja untuk menang!</small>` : `Gelombang ${S.wave}<small>${pl.list.length} perosak datang!</small>`, 2.4);
  syncHud();
}
function goalReached() {
  S.bossDue = true;
  banner(`${S.goal} soalan betul!<small>Tikus Raja sedang datang. Bersedia!</small>`, 3);
  if (!S.waveQ.length && !S.pests.length) { planWave(); S.nextWave = Math.min(S.nextWave, 6); }
}

// ---------- update ----------
function update(dt) {
  if (S.over) return;
  S.t += dt; if (S.shake > 0) S.shake -= dt; if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on');
  for (const s of S.mode === 'solo' ? [S.P] : [S.P, S.Z]) {
    s.qt += dt; if (s.cd > 0) s.cd -= dt;
    if (s.lock > 0) { s.lock -= dt; if (s.lock <= 0 && s.after === 'next') { s.after = null; nextQ(s, s === S.P ? S.Z : S.P); S.mode === 'solo' ? showSoloQ() : showDuoQ(s === S.P ? 'P' : 'Z'); } }
  }
  if (S.mode === 'solo') {
    if (S.wave === 0 || (!S.waveQ.length && !S.pests.length && S.nextWave > 0)) {
      if (!S.plan) planWave();
      S.nextWave -= dt;
      if (S.wave === 0 && Math.ceil(S.nextWave) !== S._cnt) { S._cnt = Math.ceil(S.nextWave); if (S._cnt <= 5 && S._cnt > 0) banner(`${S._cnt}<small>Perosak hampir sampai!</small>`, 1); }
      if (S.nextWave <= 0) startWave();
    } else {
      S.waveT += dt;
      while (S.waveQ.length && S.waveQ[0].at <= S.waveT) { const w = S.waveQ.shift(); spawnPest(w.k, w.r, w.k === 'raja' ? 1 + .1 * S.goal / 10 : S.mult); }
      if (!S.waveQ.length && !S.pests.length && S.wave > 0) {
        if (S.bossWave) return endGame('win');
        S.score += 30; floatText(W / 2, H / 2, `Gelombang ${S.wave} selesai! +30`, '#fff'); S.nextWave = 7; planWave(); }
    }
  }
  // slow trickle of energy so slower learners can still play
  S.trickle = (S.trickle || 0) + dt;
  if (S.trickle >= 10) { S.trickle = 0; addE(S.P, 10); if (S.mode === 'duo') addE(S.Z, 5); }
  // plants
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = S.plants[r][c]; if (!p) continue;
    const px = OX + c * CW + CW / 2, py = OY + r * CW + CW / 2;
    if (p.hit > 0) p.hit -= dt; if (p.fire > 0) p.fire -= dt; p.cd -= dt;
    const ahead = S.pests.filter(z => z.r === r && z.x > px - 20 && z.x < OX + COLS * CW + 10);
    if (p.k === 'cili' && ahead.length && p.cd <= 0) { S.shots.push({ k: 'seed', r, x: px + 30, y: py - 14, dmg: 20 }); p.cd = 1.5; p.fire = .15; }
    if (p.k === 'kelapa' && ahead.length && p.cd <= 0) { // aimed where the pest is now: fast or jumping pests can dodge
      const tg = ahead.reduce((a, b) => a.x < b.x ? a : b);
      S.shots.push({ k: 'nut', r, x0: px, y0: py - 20, tx: tg.x, t: 0, T: .9, dmg: 70 }); p.cd = 4; p.fire = .2; }
    if (p.k === 'serai') for (const z of S.pests) if (z.r === r && z.x > px - 30 && z.x < px + 2.5 * CW) { z.slow = .3; dmg(z, 'scent', 6 * dt); z.hit = 0; p.fire = .3; }
    if (p.hp <= 0) { S.plants[r][c] = null; puff(px, py, '#6a4224', 10); if (S.mode === 'duo') S.Z2.pts += 15; }
  }
  // pests
  for (const z of S.pests) {
    const d = PESTS[z.k]; z.ph += dt * 8; if (z.bub > 0) z.bub -= dt; if (z.hit > 0) z.hit -= dt; if (z.slow > 0) z.slow -= dt;
    if (z.kb > 0) z.kb -= dt;
    if (z.leap) { // grasshopper vaulting over its first plant
      const L = z.leap; L.t += dt; z.x = L.x0 + (L.x1 - L.x0) * Math.min(1, L.t / L.T); z.eat = false;
      if (L.t >= L.T) z.leap = null; continue;
    }
    let target = null;
    for (let c = 0; c < COLS; c++) { const p = S.plants[z.r][c]; if (!p) continue; const px = OX + c * CW + CW / 2; if (z.x - px > -10 && z.x - px < 55) target = p; }
    if (target && z.k === 'belalang' && !z.jumped) { z.jumped = true; const px = OX + target.c * CW + CW / 2; z.leap = { t: 0, T: .75, x0: z.x, x1: px - 64 }; SFX.pop(); continue; }
    z.eat = !!target;
    if (target) {
      target.hp -= d.bite * dt * (z.slow > 0 ? .5 : 1); target.hit = .1;
      if (target.k === 'durian') { dmg(z, 'thorn', 10 * dt); z.hit = 0;
        if ((z.k === 'tikus' || z.k === 'raja') && z.kb <= 0) { z.kb = 1.2; dmg(z, 'thorn', 15); burst('item_fx_thorn', z.x - 24, OY + z.r * CW + 45, 70); z.x += z.k === 'raja' ? 15 : 70; puff(z.x - 30, OY + z.r * CW + CW / 2, '#c8e06a', 5); } }
    }
    else z.x -= d.spd * CW * dt * (z.slow > 0 ? .5 : 1) * pace(z.k, z.ph);
    if (d.boss && (z.calls || 0) < 3 && (z.sum -= dt) <= 0) { z.sum = 9; z.calls = (z.calls || 0) + 1; z.side = -(z.side || 1); // Tikus Raja calls a rat into a lane beside it
      for (const rr of [z.r + z.side < 0 || z.r + z.side >= ROWS ? z.r - z.side : z.r + z.side]) { spawnPest('tikus', rr, Math.max(1, (S.mult || 1) * .7)); S.pests[S.pests.length - 1].x = Math.min(z.x + 40, OX + COLS * CW + 40); } }
  }
  for (const z of S.pests.slice()) {
    if (z.hp <= 0) { S.pests.splice(S.pests.indexOf(z), 1); const y = OY + z.r * CW + CW / 2; puff(z.x, y, '#fff6c8', 9);
      S.killed++; if (S.mode === 'solo') { S.score += PESTS[z.k].pts; floatText(z.x, y - 40, `+${PESTS[z.k].pts}`, '#fff'); } else S.P2.pts += PESTS[z.k].pts; SFX.pop(); }
    else if (z.x < OX - 20) { S.pests.splice(S.pests.indexOf(z), 1); S.lives -= PESTS[z.k].boss ? 2 : 1; if (S.mode === 'duo') S.Z2.pts += 100; S.shake = .4; SFX.lose(); banner('<small>Perosak masuk ke kebun!</small>', 1.4);
      if (S.lives <= 0) return endGame('Z'); }
  }
  // shots
  for (const s of S.shots.slice()) {
    let done = false;
    if (s.k === 'seed') {
      s.x += 420 * dt;
      const z = S.pests.find(z => z.r === s.r && Math.abs(z.x - s.x) < 30);
      if (z) { dmg(z, 'seed', s.dmg); done = true; puff(s.x, s.y, (HIT[z.k] || {}).seed < 1 ? '#cfcfcf' : '#ff6a4d', 3); }
      if (s.x > W) done = true;
    } else {
      s.t += dt;
      if (s.t >= s.T) { done = true; let hit = 0, near = 0;
        for (const z of S.pests) if (z.r === s.r && Math.abs(z.x - s.tx) < 42) { if (airborne(z)) near++; else { dmg(z, 'nut', s.dmg); hit++; } }
        if (!hit && (near || S.pests.some(z => z.r === s.r && Math.abs(z.x - s.tx) < 120))) { floatText(s.tx, OY + s.r * CW + 30, 'Terlepas!', '#d8d8d8'); burst('item_fx_dust', s.tx, OY + s.r * CW + 62, 64); }
        puff(s.tx, OY + s.r * CW + CW / 2, '#d9f2a0', 8); }
    }
    if (done) S.shots.splice(S.shots.indexOf(s), 1);
  }
  for (const f of S.fx.slice()) { f.life -= dt; if (f.t === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 200 * dt; } else f.y += f.vy * dt; if (f.life <= 0) S.fx.splice(S.fx.indexOf(f), 1); }
  syncHud(); syncCards();
}

// ---------- draw ----------
// natural movement for pests: one pose visible at a time, frame changes only when the body is at its lowest point
// p grows ~8 per second. returns frame (0/1), y lift in sprite pixels (~90px tall), rotation, scale x/y
const TAU = Math.PI * 2, ease = u => u * u * (3 - 2 * u);
function gait(k, p) {
  if (k === 'siput') { const s = Math.sin(p * .55); return { f: 0, y: 0, rot: 0, sx: 1 + .05 * s, sy: 1 - .045 * s }; }
  if (k === 'belalang') { // stand, crouch, hop, land
    const c = (p * .32 / TAU) % 1;
    if (c < .55) { const b = Math.sin(c / .55 * TAU * 2) * .012; return { f: 0, y: 0, rot: 0, sx: 1 - b, sy: 1 + b }; }
    if (c < .66) { const u = ease((c - .55) / .11); return { f: 0, y: 0, rot: .04 * u, sx: 1 + .07 * u, sy: 1 - .1 * u }; }
    if (c < .9) { const u = (c - .66) / .24; return { f: 1, y: Math.sin(Math.PI * u) * 30, rot: .1 - .18 * u, sx: .96, sy: 1.06 }; }
    const u = (c - .9) / .1, q = Math.sin(Math.PI * u); return { f: 0, y: 0, rot: -.03 * (1 - u), sx: 1 + .06 * q, sy: 1 - .08 * q };
  }
  const fast = k === 'tikus', c = p * (fast ? 1.35 : .72), s = Math.sin(c), a = Math.abs(s);
  return { f: s >= 0 ? 0 : 1, y: a * (fast ? 3.5 : 2.5), rot: (fast ? -.03 : 0) + s * (fast ? .02 : .028), sx: 1 + (1 - a) * .025, sy: 1 - (1 - a) * .035 + a * .01 };
}
// forward speed multiplier along the gait (average 1): the grasshopper only moves while it is in the air
function pace(k, p) {
  if (k !== 'belalang') return 1;
  const c = (p * .32 / TAU) % 1;
  return c >= .66 && c < .9 ? Math.PI / 2 / .24 * Math.sin(Math.PI * (c - .66) / .24) : 0;
}
function art(k, st, x, y, opts = {}) {
  const img = AI[k + '_' + st];
  if (!ok(img)) return sprite(k, x, y, 90, opts);
  const s = DRAWH[k] / 170 * (opts.s || 1), w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.save(); ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(opts.sx || 1, opts.sy || 1);
  if (opts.flash) ctx.globalAlpha *= .6;
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
}
function sprite(k, x, y, size, opts = {}) {
  const img = IMG[k]; if (!img.complete) return;
  ctx.save(); ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(opts.sx || 1, opts.sy || 1);
  if (opts.flash) ctx.globalAlpha = .55;
  ctx.drawImage(img, -size / 2, -size, size, size);
  ctx.restore();
}
function shadow(x, y, w) { ctx.fillStyle = 'rgba(30,15,5,.28)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * .28, 0, 0, 7); ctx.fill(); }
function draw() {
  ctx.save();
  if (S.shake > 0) ctx.translate((Math.random() - .5) * 10, (Math.random() - .5) * 6);
  ctx.drawImage(bg, 0, 0, W, H);
  // duo divider + lane tabs
  if (S.mode === 'duo') {
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(OX, OY, PCOLS * CW, ROWS * CW);
    ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(OX + PCOLS * CW, OY); ctx.lineTo(OX + PCOLS * CW, H); ctx.stroke(); ctx.setLineDash([]);
    for (let r = 0; r < ROWS; r++) {
      const y = OY + r * CW + CW / 2, on = S.Z.lane === r;
      ctx.fillStyle = on ? '#7a5bd0' : 'rgba(80,55,150,.7)'; roundRect(ctx, W - 58, y - 30, 52, 60, 12); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(W - 22, y - 14); ctx.lineTo(W - 44, y); ctx.lineTo(W - 22, y + 14); ctx.fill();
    }
  }
  // cursor
  const P = S.P;
  if (!S.over) {
    const tool = P.sel === 'cabut';
    let c = S.mode === 'solo' ? P.col : tool ? lastPlant(P.lane) : firstFree(P.lane);
    if (c >= 0 && tool) {
      const has = !!S.plants[P.lane][c];
      ctx.strokeStyle = has ? '#ff6a4d' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      roundRect(ctx, OX + c * CW + 6, OY + P.lane * CW + 10, CW - 12, CW - 18, 14); ctx.stroke(); ctx.setLineDash([]);
      const ti = AI.item_trowel; if (ok(ti)) { ctx.globalAlpha = has ? .95 : .5; ctx.drawImage(ti, OX + c * CW + 52, OY + P.lane * CW + 8, 44, 44 * ti.naturalHeight / ti.naturalWidth); ctx.globalAlpha = 1; }
    } else if (c >= 0) {
      const ok = canPlant(P.lane, c) && P.e >= plantCost(P.sel);
      ctx.strokeStyle = ok ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      roundRect(ctx, OX + c * CW + 6, OY + P.lane * CW + 10, CW - 12, CW - 18, 14); ctx.stroke(); ctx.setLineDash([]);
      if (ok) { ctx.globalAlpha = .45; art(P.sel, 'idle', OX + c * CW + CW / 2, OY + P.lane * CW + CW - 6); ctx.globalAlpha = 1; }
    }
  }
  // rows back-to-front
  const bubbles = [];
  for (let r = 0; r < ROWS; r++) {
    const by = OY + r * CW + CW - 6;
    for (let c = 0; c < COLS; c++) {
      const p = S.plants[r][c]; if (!p) continue;
      const x = OX + c * CW + CW / 2, age = S.t - p.born, grow = Math.min(1, age * 4);
      const bob = Math.sin(S.t * 2.2 + c + r) * .022;
      shadow(x, by - 4, 30);
      if (p.k === 'serai' && p.fire > 0) { const sc = AI.item_scent; for (let i = 0; i < 3; i++) { const k = ((S.t * .6 + i / 3) % 1), ax = x + 30 + k * 2.2 * CW;
          ctx.globalAlpha = .55 * Math.sin(Math.PI * k); if (ok(sc)) ctx.drawImage(sc, ax - 18, by - 64 + Math.sin(S.t * 3 + i) * 8, 36, 36); } ctx.globalAlpha = 1; }
      const st = p.k === 'durian' ? (p.hp < p.max * .45 ? 'hurt' : p.hit > 0 ? 'fire' : 'idle') : p.hit > 0 && p.hp < p.max * .6 ? 'hurt' : p.fire > 0 ? 'fire' : 'idle';
      art(p.k, st, x, by, { rot: Math.sin(S.t * 1.6 + c * .8 + r * 1.3) * .025, sx: grow * (1 - bob * .5 + (p.fire > 0 ? .05 : 0)), sy: grow * (1 + bob - (p.fire > 0 ? .05 : 0)), flash: p.hit > 0 && Math.sin(S.t * 40) > 0 });
      if (p.hp < p.max) bar(x, by - 92, p.hp / p.max, '#7ed957');
    }
    for (const z of S.pests) {
      if (z.r !== r) continue;
      const L = z.leap, u = L ? Math.min(1, L.t / L.T) : 0;
      const g = L ? { f: 1, y: Math.sin(Math.PI * u) * 62, rot: .12 - .26 * u, sx: .95, sy: 1.07 }
        : z.eat ? { f: 2, y: 0, rot: Math.sin(z.ph * 1.6) * .06, sx: 1 + Math.max(0, Math.sin(z.ph * 1.6)) * .04, sy: 1 - Math.max(0, Math.sin(z.ph * 1.6)) * .05 } : gait(z.k, z.ph);
      const boss = PESTS[z.k].boss, ak = boss && !AI.raja_walk1 ? 'tikus' : z.k, sc = boss && ak === 'tikus' ? 1.85 : 1, top = by - (boss ? 150 : 92);
      shadow(z.x, by - 4, 30 * sc * (1 - Math.min(.4, g.y / 60)));
      art(ak, ['walk1', 'walk2', 'eat'][g.f], z.x, by - g.y, { rot: g.rot, sx: g.sx, sy: g.sy, flash: z.hit > 0, s: sc });
      if (boss && ak === 'tikus') crown(z.x + 4, by - g.y - 118);
      if (z.slow > 0) { ctx.fillStyle = 'rgba(180,240,220,.8)'; ctx.font = '700 16px "Baloo 2"'; ctx.fillText('~', z.x, top + 2); }
      if (z.hp < z.max || boss) bar(z.x, top, z.hp / z.max, boss ? '#ff3b3b' : '#ff6a4d', boss ? 1.8 : 1);
      if (z.bub > 0 && COUNTER[z.k]) bubbles.push([z.x, Math.min(z.hp < z.max ? top : 1e9, by - g.y - DRAWH[ak] * sc) - 4, COUNTER[z.k], Math.min(1, z.bub * 2)]);
    }
  }
  for (const s of S.shots) {
    if (s.k === 'seed') { if (ok(AI.item_seed)) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(.5); ctx.drawImage(AI.item_seed, -14, -14, 28, 28); ctx.restore(); }
      else { ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#a3101a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, 9, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); } }
    else { const k = s.t / s.T, x = s.x0 + (s.tx - s.x0) * k, y = s.y0 + (OY + s.r * CW + CW / 2 - s.y0) * k - Math.sin(Math.PI * k) * 110;
      if (ok(AI.item_coconut)) { ctx.save(); ctx.translate(x, y); ctx.rotate(k * 9); ctx.drawImage(AI.item_coconut, -17, -17, 34, 34); ctx.restore(); }
      else { ctx.fillStyle = '#6aa43a'; ctx.strokeStyle = '#23461a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.stroke(); } }
  }
  for (const f of S.fx) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 2));
    if (f.t === 'p') { ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
    else if (f.t === 'img') { const k = 1 - f.life / f.max, im = AI[f.k], sz = f.size * (.6 + .6 * k), w = sz * im.naturalWidth / Math.max(im.naturalWidth, im.naturalHeight), h = sz * im.naturalHeight / Math.max(im.naturalWidth, im.naturalHeight);
      ctx.globalAlpha = Math.min(1, f.life / f.max * 2.2); ctx.drawImage(im, f.x - w / 2, f.y - h / 2, w, h); }
    else { ctx.font = '800 26px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.s, f.x, f.y); }
    ctx.globalAlpha = 1;
  }
  for (const b of bubbles) bubble(...b);
  // solo energy badge on field
  if (S.mode === 'solo') {
    const full = S.P.e >= CAP;
    const et = full ? `${S.P.e} PENUH, tanam!` : `${S.P.e}/${CAP} tenaga`;
    ctx.font = '800 20px "Baloo 2",sans-serif'; ctx.textAlign = 'left'; const ew = ctx.measureText(et).width + 46;
    ctx.fillStyle = full ? 'rgba(150,40,20,.9)' : 'rgba(22,58,31,.85)'; roundRect(ctx, OX + 4, 2, ew, 26, 13); ctx.fill();
    if (IMG.tenaga.complete) ctx.drawImage(IMG.tenaga, OX + 12, 4, 16, 22);
    ctx.fillStyle = '#ffe36a'; ctx.fillText(et, OX + 36, 22);
    if (S.P.streak >= 3) { const kt = `Kombo x${S.P.streak}`, kw = ctx.measureText(kt).width + 20;
      ctx.fillStyle = 'rgba(120,60,0,.85)'; roundRect(ctx, OX + ew + 10, 2, kw, 26, 13); ctx.fill(); ctx.fillStyle = '#ffd27a'; ctx.fillText(kt, OX + ew + 20, 22); }
    preview();
  }
  ctx.restore();
}
function bar(x, y, f, col, k = 1) { const w = 52 * k, h = 7 * (k > 1 ? 1.4 : 1); ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, x - w / 2, y, w, h, 3); ctx.fill(); ctx.fillStyle = col; roundRect(ctx, x - w / 2, y, w * Math.max(0, f), h, 3); ctx.fill(); }
// speech bubble over a pest: picture and name of the plant it is weak to
function bubble(x, y, k, a) {
  const im = AI[k + '_idle'] || IMG[k], w = 104, h = 80, x0 = Math.max(4, Math.min(W - w - 4, x - w / 2)), y0 = Math.max(2, y - h - 10);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#6a4224'; ctx.lineWidth = 3;
  roundRect(ctx, x0, y0, w, h, 14); ctx.fill(); ctx.stroke();
  const tx = Math.max(x0 + 14, Math.min(x0 + w - 14, x));
  ctx.beginPath(); ctx.moveTo(tx - 9, y0 + h - 1.5); ctx.lineTo(tx, y0 + h + 10); ctx.lineTo(tx + 9, y0 + h - 1.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tx - 9, y0 + h); ctx.lineTo(tx, y0 + h + 10); ctx.lineTo(tx + 9, y0 + h); ctx.stroke();
  if (ok(im)) { const ih = 46, iw = Math.min(56, ih * im.naturalWidth / im.naturalHeight); ctx.drawImage(im, x0 + (w - iw) / 2, y0 + 4, iw, ih); }
  ctx.fillStyle = '#b3261e'; ctx.font = '800 16px "Baloo 2",sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Takut ' + PLANTS[k].name + '!', x0 + w / 2, y0 + h - 8);
  ctx.restore();
}
function crown(x, y) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#ffcc33'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-22, 14); ctx.lineTo(-24, -6); ctx.lineTo(-12, 4); ctx.lineTo(0, -12); ctx.lineTo(12, 4); ctx.lineTo(24, -6); ctx.lineTo(22, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e0303a'; ctx.beginPath(); ctx.arc(0, 4, 4, 0, 7); ctx.fill(); ctx.restore();
}
// right-edge preview: which pests are still to come in each lane
function preview() {
  const list = S.waveQ.length ? S.waveQ : S.plan ? S.plan.list : [];
  if (!list.length) return;
  const by = {};
  for (const w of list) ((by[w.r] = by[w.r] || {})[w.k] = (by[w.r][w.k] || 0) + 1);
  const x0 = OX + COLS * CW + 4;
  ctx.fillStyle = 'rgba(40,20,10,.55)'; roundRect(ctx, x0, OY - 30, W - x0 - 2, 24, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 13px "Baloo 2",sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(S.waveQ.length ? 'Datang' : 'Seterusnya', (x0 + W) / 2, OY - 13);
  for (const r in by) {
    const ks = Object.keys(by[r]), y0 = OY + r * CW + CW / 2 - (ks.length - 1) * 19;
    ks.forEach((k, j) => {
      const y = y0 + j * 38, img = AI[(PESTS[k].boss && !AI.raja_walk1 ? 'tikus' : k) + '_walk1'];
      ctx.fillStyle = PESTS[k].boss ? 'rgba(200,30,30,.75)' : 'rgba(40,20,10,.55)'; roundRect(ctx, x0 + 2, y - 18, W - x0 - 6, 36, 10); ctx.fill();
      if (ok(img)) { const h = 30, w = img.naturalWidth / img.naturalHeight * h; ctx.drawImage(img, x0 + 6, y - h / 2, Math.min(w, 40), h); }
      ctx.fillStyle = '#fff'; ctx.font = '800 15px "Baloo 2",sans-serif'; ctx.textAlign = 'right'; ctx.fillText('×' + by[r][k], W - 8, y + 6);
    });
  }
  ctx.textAlign = 'left';
}

// ---------- loop ----------
function loop(ts) {
  const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts;
  if (S && !S.paused && !S.over) update(dt);
  if (S) draw();
  raf = requestAnimationFrame(loop);
}

// ---------- input ----------
function toLogical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
cv.addEventListener('pointerdown', e => {
  if (!S || S.paused || S.over) return; e.preventDefault();
  const { x, y } = toLogical(e), r = Math.floor((y - OY) / CW), c = Math.floor((x - OX) / CW);
  if (r < 0 || r >= ROWS) return;
  if (S.mode === 'solo') { if (c >= 0 && c < COLS) { S.P.lane = r; S.P.col = c; plant(r, c); } return; }
  if (x < OX + PCOLS * CW) { if (c >= 0) { S.P.lane = r; plant(r, c); } }
  else { S.Z.lane = r; sendPest(r); }
});
addEventListener('keydown', e => {
  if (!S || S.over) return;
  if (e.target.tagName === 'INPUT') return;
  const k = e.key;
  if (k === 'Escape') { togglePause(); return; }
  if (S.paused) return;
  if (S.mode === 'solo') {
    const P = S.P, txt = bank().input === 'text', map = txt ? { 1: 'cili', 2: 'durian', 3: 'serai', 4: 'kelapa', 5: 'cabut' } : { q: 'cili', w: 'durian', e: 'serai', r: 'kelapa', t: 'cabut' };
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (txt ? /^[a-z]$/i.test(k) : /^[0-9]$/.test(k)) padKey(k.toLowerCase());
    else if (k === 'Backspace') padKey('del');
    else if (k === 'Enter') padKey('ok');
    else if (map[k.toLowerCase()]) { pick(P, map[k.toLowerCase()]); syncCards(); }
    else if (k === 'ArrowUp') P.lane = Math.max(0, P.lane - 1);
    else if (k === 'ArrowDown') P.lane = Math.min(ROWS - 1, P.lane + 1);
    else if (k === 'ArrowLeft') P.col = Math.max(0, P.col - 1);
    else if (k === 'ArrowRight') P.col = Math.min(COLS - 1, P.col + 1);
    else if (k === ' ') plant(P.lane, P.col);
    else return;
    e.preventDefault(); return;
  }
  const lk = k.toLowerCase(), aP = 'asdf'.indexOf(lk), aZ = ['j', 'k', 'l', ';'].indexOf(lk);
  if (aP >= 0 && lk.length === 1) answerDuo('P', aP);
  else if (aZ >= 0) answerDuo('Z', aZ);
  else if (lk === 'w') S.P.lane = Math.max(0, S.P.lane - 1);
  else if (lk === 'x') S.P.lane = Math.min(ROWS - 1, S.P.lane + 1);
  else if (lk === 'q') { pick(S.P, PK[(PK.indexOf(S.P.sel === 'cabut' ? S.P.lastSel || 'cili' : S.P.sel) + 1) % PK.length]); syncCards(); }
  else if (lk === 'r') { pick(S.P, 'cabut'); syncCards(); }
  else if (lk === 'e') { const c = S.P.sel === 'cabut' ? lastPlant(S.P.lane) : firstFree(S.P.lane); if (c >= 0) plant(S.P.lane, c); }
  else if (lk === 'o') S.Z.lane = Math.max(0, S.Z.lane - 1);
  else if (lk === '.') S.Z.lane = Math.min(ROWS - 1, S.Z.lane + 1);
  else if (lk === 'p') { S.Z.sel = ZK[(ZK.indexOf(S.Z.sel) + 1) % ZK.length]; syncCards(); }
  else if (lk === 'i') sendPest(S.Z.lane);
  else return;
  e.preventDefault();
});

// ---------- flow ----------
function start(mode) {
  S = newState(mode);
  if (LOCS.length) { loc = LOCS[(LOCS.indexOf(loc) + 1) % LOCS.length]; drawBg(); }
  $('menu').classList.remove('on'); $('over').classList.remove('on'); $('pauseO').classList.remove('on');
  $('solo').classList.toggle('on', mode === 'solo'); $('duo').classList.toggle('on', mode === 'duo'); $('app').classList.toggle('duoOn', mode === 'duo');
  for (const id of ['sWave', 'sScore', 'vLives', 'sTime']) $(id).style.display = mode === 'solo' ? '' : 'none';
  $('rot').classList.toggle('need', mode === 'duo');
  if (mode === 'solo') { buildSolo(); nextQ(S.P); showSoloQ(); banner(`Jawab ${S.goal} soalan betul, kemudian kalahkan Tikus Raja!<small>Lihat perosak yang akan datang di tepi kanan, pilih tanaman yang sesuai. Perosak datang dalam 20 saat.</small>`, 4.5); }
  else { S.P.sel = 'cili'; buildDuo(); nextQ(S.P); nextQ(S.Z, S.P); showDuoQ('P'); showDuoQ('Z'); banner(`Mula!<small>Kebun menang jika jawab ${S.goal} soalan betul dahulu. Perosak menang jika masuk 3 kali, dan dapat Tikus Raja jika capai ${S.goal} dahulu.</small>`, 3.4); }
  requestAnimationFrame(fit); syncHud(); syncCards(); beep(0, .01);
}
function togglePause() { if (!S || S.over) return; S.paused = !S.paused; $('pauseO').classList.toggle('on', S.paused); }
function endGame(winner) {
  S.over = true; const box = $('overBox'), lenName = LEN().name;
  if (S.mode === 'duo') {
    const P = S.P, Z = S.Z, pct = s => s.all ? Math.round(s.ok / s.all * 100) : 0;
    if (winner === 'P') S.P2.pts += 200 + 50 * S.lives; else S.Z2.pts += 200;
    const sp = S.P2.pts, sz = S.Z2.pts;
    box.innerHTML = `<h2>${winner === 'P' ? 'Pasukan Kebun menang!' : 'Pasukan Perosak menang!'}</h2>
      <p>${winner === 'P' ? `Kebun jawab ${S.goal} soalan betul dahulu dalam ${mmss(S.t)}.` : 'Perosak berjaya masuk ke kebun 3 kali.'} Permainan ${lenName.toLowerCase()}.</p>
      <div class="big"><div><small>Skor Kebun</small><b>${sp}</b><small>Betul ${P.ok}/${P.all} (${pct(P)}%)</small></div><div><small>Skor Perosak</small><b>${sz}</b><small>Betul ${Z.ok}/${Z.all} (${pct(Z)}%)</small></div></div>
      <form class="form" id="lbForm"><input id="fP" maxlength="24" placeholder="Nama pemain Kebun"><input id="fZ" maxlength="24" placeholder="Nama pemain Perosak"><input id="fSekolah" maxlength="40" placeholder="Sekolah" value="${esc(saved.sekolah)}"><button class="btn">Simpan skor</button></form>
      <div id="lbHere"></div>
      <div class="row"><button class="btn alt" id="again">Main lagi</button><button class="btn alt" id="toMenu">Menu utama</button></div>`;
    $('lbForm').addEventListener('submit', ev => { ev.preventDefault();
      const sek = $('fSekolah').value.trim(), d = new Date().toLocaleDateString('ms-MY'), lb = store.get(LB2_KEY, []);
      saved.sekolah = sek;
      const row = (nama, pasukan, skor, s, menang) => ({ nama: nama || pasukan, pasukan, skor, menang, betul: s.ok, soalan: s.all, masa: Math.round(S.t), sekolah: sek, panjang: len, subjek: bank().name, tarikh: d });
      lb.push(row($('fP').value.trim(), 'Kebun', sp, P, winner === 'P'), row($('fZ').value.trim(), 'Perosak', sz, Z, winner !== 'P'));
      lb.sort((a, b) => b.skor - a.skor); store.set(LB2_KEY, lb.slice(0, 50)); _set('wiraKebun.pemain', saved);
      $('lbForm').remove(); $('lbHere').innerHTML = lbTable2(len); });
  } else {
    const won = winner === 'win', acc = S.stats.all ? Math.round(S.stats.ok / S.stats.all * 100) : 0;
    let bonus = 0, tb = 0, stars = 0;
    // faster finish = more points: par is 30 s per question
    if (won) { stars = S.lives >= 3 && acc >= 80 ? 3 : S.lives >= 2 ? 2 : 1; tb = Math.max(0, Math.round((S.goal * 30 - S.t) * 2)); bonus = 100 * S.lives + 2 * acc + tb; S.score += bonus; }
    const star = n => '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>';
    box.innerHTML = `<h2>${won ? 'Tahniah! Kebun selamat!' : 'Kebun telah ditawan!'}</h2>
      ${won ? star(stars) + `<p>Kamu kalahkan Tikus Raja dalam ${mmss(S.t)} (permainan ${lenName.toLowerCase()}). Bonus nyawa, ketepatan dan masa: +${bonus}</p>` : `<p>Perosak masuk 3 kali selepas ${Math.min(S.P.ok, S.goal)} / ${S.goal} soalan betul. Cuba lagi!</p>`}
      <div class="big"><div><small>Skor</small><b>${S.score}</b></div><div><small>Masa</small><b>${mmss(S.t)}</b></div><div><small>Jawapan betul</small><b>${S.stats.ok}/${S.stats.all}</b><small>${acc}%</small></div></div>
      <form class="form" id="lbForm"><input id="fNama" maxlength="24" placeholder="Nama" required value="${esc(saved.nama)}"><input id="fKelas" maxlength="16" placeholder="Kelas (cth 4 Bestari)" value="${esc(saved.kelas)}"><input id="fSekolah" maxlength="40" placeholder="Sekolah" value="${esc(saved.sekolah)}"><button class="btn">Simpan skor</button></form>
      <div id="lbHere"></div>
      <div class="row"><button class="btn alt" id="again">Main lagi</button><button class="btn alt" id="toMenu">Menu utama</button></div>`;
    $('lbForm').addEventListener('submit', ev => { ev.preventDefault();
      saved = { nama: $('fNama').value.trim(), kelas: $('fKelas').value.trim(), sekolah: $('fSekolah').value.trim() };
      const lb = store.get(LB_KEY, []); lb.push({ ...saved, skor: S.score, masa: Math.round(S.t), menang: won, bintang: stars, panjang: len, betul: S.stats.ok, soalan: S.stats.all, subjek: bank().name, topik: topic, tarikh: new Date().toLocaleDateString('ms-MY') });
      lb.sort((a, b) => b.skor - a.skor); store.set(LB_KEY, lb.slice(0, 100)); $('lbForm').remove(); $('lbHere').innerHTML = lbTable(len); });
  }
  $('over').classList.add('on');
  $('again').addEventListener('click', () => start(S.mode));
  $('toMenu').addEventListener('click', toMenu);
}
const lenOf = x => x.panjang || 'sederhana';
function lbTable(l = len) {
  const lb = store.get(LB_KEY, []).filter(x => lenOf(x) === l);
  if (!lb.length) return `<p class="note">Belum ada skor untuk permainan ${LENS[l].name.toLowerCase()}. Main Mod Cabaran untuk masuk papan markah.</p>`;
  return `<table><thead><tr><th>#</th><th>Nama</th><th>Kelas</th><th>Skor</th><th>Masa</th><th>Betul</th></tr></thead><tbody>${
    lb.slice(0, 10).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nama)}${x.bintang ? ' <span class="stars sm">' + '★'.repeat(+x.bintang || 0) + '</span>' : ''}<br><small>${esc([x.sekolah, x.subjek].filter(Boolean).join(' · '))}</small></td><td>${esc(x.kelas)}</td><td><b>${+x.skor || 0}</b></td><td>${x.menang ? mmss(+x.masa || 0) : '–'}</td><td>${+x.betul || 0}/${+x.soalan || 0}</td></tr>`).join('')}</tbody></table>`;
}
function lbTable2(l = len) {
  const lb = store.get(LB2_KEY, []).filter(x => lenOf(x) === l);
  if (!lb.length) return `<p class="note">Belum ada skor Mod Berdua untuk permainan ${LENS[l].name.toLowerCase()}.</p>`;
  return `<table><thead><tr><th>#</th><th>Nama</th><th>Pasukan</th><th>Skor</th><th>Masa</th><th>Betul</th></tr></thead><tbody>${
    lb.slice(0, 10).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nama)}${x.menang ? ' 🏆' : ''}<br><small>${esc([x.sekolah, x.subjek].filter(Boolean).join(' · '))}</small></td><td>${esc(x.pasukan)}</td><td><b>${+x.skor || 0}</b></td><td>${mmss(+x.masa || 0)}</td><td>${+x.betul || 0}/${+x.soalan || 0}</td></tr>`).join('')}</tbody></table>`;
}
let lbView = 'solo';
function lbBoth() {
  return `<div class="lbtabs"><button data-v="solo" class="${lbView === 'solo' ? 'sel' : ''}">Mod Cabaran</button><button data-v="duo" class="${lbView === 'duo' ? 'sel' : ''}">Mod Berdua</button><span>Permainan ${LEN().name.toLowerCase()}</span></div>${lbView === 'solo' ? lbTable() : lbTable2()}`;
}
function renderLb() {
  $('lbTable').innerHTML = lbBoth();
  $('lbTable').querySelectorAll('.lbtabs button').forEach(b => b.addEventListener('click', () => { lbView = b.dataset.v; renderLb(); }));
}
function toMenu() {
  S = null; $('app').classList.remove('duoOn'); $('over').classList.remove('on'); $('pauseO').classList.remove('on'); $('menu').classList.add('on'); $('rot').classList.remove('need');
  renderLb(); showScr('title');
}
// ---------- title scene ----------
const artSrc = k => (AI[k] && AI[k].src) || (IMG[k] && IMG[k].src) || '';
const CAST = [ // key, x %, bottom %, size, z
  ['kelapa', 5, 7, 1.25, 1], ['serai', 13, 3, 1.2, 2], ['durian', 22, 6, 1, 1], ['cili', 28, 1, 1.05, 3],
  ['kumbang', 71, 5, .8, 2], ['siput', 79, 1, .72, 3], ['belalang', 87, 8, .8, 1], ['tikus', 94, 2, .78, 2]];
let sceneBuilt = false;
function buildScene() {
  $('menu').querySelectorAll('img[data-k]').forEach(i => { i.src = artSrc(i.dataset.k + (AI[i.dataset.k + '_idle'] ? '_idle' : AI[i.dataset.k + '_walk1'] ? '_walk1' : '')) || artSrc(i.dataset.k); });
  if (sceneBuilt) return; sceneBuilt = true;
  const bg = ART.title_bg || ART.bg_kampung; if (bg) document.querySelector('#scene .bgimg').style.backgroundImage = `url("${bg}")`;
  $('cast').innerHTML = CAST.map(([k, x, y, s, z], i) => {
    const pl = !!PLANTS[k], a = pl ? [k + '_idle', k + '_fire'] : [k + '_walk1', k + '_walk2'];
    const imgs = AI[a[0]] ? (pl ? `<img class="idle" alt="" src="${artSrc(a[0])}"><img class="fire" alt="" src="${artSrc(a[1])}">` : `<img alt="" src="${artSrc(a[0])}"><img alt="" src="${artSrc(a[1])}">`) : `<img alt="" src="${artSrc(k)}">`;
    return `<div class="ch ${pl ? 'p' : 'z'}" data-k="${k}" style="--x:${x}%;--y:${y}%;--s:${s};--z:${z};--ph:${(-i * .37).toFixed(2)}s;--dl:${(.15 + (pl ? 3 - i % 4 : i % 4) * .08).toFixed(2)}s"><div>${imgs}</div></div>`;
  }).join('');
  $('motes').innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;--d:${9 + i % 5 * 2}s;--dl:${-i * 1.3}s;--dx:${(i % 2 ? 1 : -1) * (20 + i * 5)}px"></i>`).join('');
  const chs = [...$('cast').querySelectorAll('.ch')].map((el, i) => ({ el, k: el.dataset.k, i, body: el.firstElementChild, imgs: [...el.querySelectorAll('img')] }));
  let last = -1, t0 = performance.now();
  const tick = now => {
    requestAnimationFrame(tick);
    if (!$('menu').classList.contains('on') || now - last < 30) return; last = now;
    const t = (now - t0) / 1000, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    for (const c of chs) {
      let g;
      if (PLANTS[c.k]) { const w = Math.sin(t * 1.3 + c.i * 1.7), b = Math.sin(t * 2.1 + c.i) * .02;
        g = { f: -1, y: 0, rot: w * .035, sx: 1 - b * .5, sy: 1 + b }; }
      else g = gait(c.k, t * 8 + c.i * 2.3);
      if (still) g = { f: g.f < 0 ? -1 : 0, y: 0, rot: 0, sx: 1, sy: 1 };
      c.body.style.transform = `translateY(${(-g.y / 90 * 100).toFixed(2)}%) rotate(${g.rot.toFixed(4)}rad) scale(${g.sx.toFixed(4)},${g.sy.toFixed(4)})`;
      c.el.style.setProperty('--sh', (1 - Math.min(.4, g.y / 60)).toFixed(3));
      if (g.f >= 0 && c.imgs.length > 1) { c.imgs[0].hidden = g.f !== 0; c.imgs[1].hidden = g.f !== 1; }
    }
  };
  requestAnimationFrame(tick);
  setInterval(() => { // chili fires a seed now and then
    if (!$('menu').classList.contains('on') || !$('scrTitle').classList.contains('on') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const c = $('cast').querySelector('.ch[data-k="cili"]'); if (!c || !AI.item_seed) return;
    c.classList.add('firing'); setTimeout(() => c.classList.remove('firing'), 260);
    const r = c.getBoundingClientRect(), sd = document.createElement('i'); sd.className = 'seed';
    sd.style.cssText = `left:${r.right - r.width * .25}px;top:${r.top + r.height * .38}px;background-image:url("${AI.item_seed.src}")`;
    $('cast').appendChild(sd); setTimeout(() => sd.remove(), 1700);
  }, 3400);
}
function showScr(n) {
  $('scrTitle').classList.toggle('on', n === 'title'); $('scrMode').classList.toggle('on', n === 'mode');
  $('menu').classList.toggle('dim', n === 'mode');
  (n === 'mode' ? $('mSolo') : $('bPlay')).focus({ preventScroll: true });
}
let pnlFrom = null;
function openPnl(id) { if (id === 'pnlLb') renderLb(); pnlFrom = document.activeElement; $(id).classList.add('on'); $('menu').classList.add('dim'); $(id).querySelector('.x').focus(); }
function closePnl() {
  const o = document.querySelector('.pnl.on'); if (!o) return false;
  o.classList.remove('on'); $('menu').classList.toggle('dim', $('scrMode').classList.contains('on')); pnlFrom?.focus?.(); return true;
}
const PICK_KEY = 'wiraKebun.pilihan';
function countText(b, p) { return b.input === 'text' ? new Set(p.filter(q => q.input !== 'choice').map(q => q.answer)).size + ' perkataan' : p.length + ' soalan'; }
function buildMenu() {
  const b = bank();
  $('pickMain').textContent = `${b.subject} · Tahun ${b.year}`;
  $('pickSub').innerHTML = !b.items ? `<span>${esc(b.title)}</span><span>memuatkan…</span>`
    : `<span>${esc(b.title)}</span><span>${esc(topic === 'Semua' ? 'Semua topik' : topic)} · ${esc(countText(b, pool()))}</span>`;
  buildScene();
  $('sndOpt').querySelectorAll('button').forEach(el => el.classList.toggle('sel', (el.dataset.v === '1') === sound));
  renderLb();
  $('lenOpt').querySelectorAll('button').forEach(el => el.classList.toggle('sel', el.dataset.l === len));
  const txt = b.input === 'text';
  $('duoOpt').style.display = txt ? '' : 'none';
  $('duoOpt').querySelectorAll('button').forEach(el => el.classList.toggle('sel', (el.dataset.m === '1') === duoMix));
  $('mDuoTxt').innerHTML = '<i>2 pemain</i><i>Satu skrin</i><i>' + (txt && duoMix ? 'Eja + pilih' : 'Pilih A B C D') + '</i>';
}
function choose(id, t) {
  subj = id; topic = t || 'Semua'; store.set(PICK_KEY, { subj, topic }); buildMenu();
  loadBank(id).then(buildMenu, () => { $('pickSub').textContent = 'Soalan tidak dapat dimuatkan. Semak internet dan cuba lagi.'; });
}
// picker: Subjek -> Tahun -> Unit (only if more than one) -> Topik
const PICK = { step: 'subj', s: null, y: null, id: null };
const uniq = a => [...new Set(a)];
function openPicker() { const b = bank(); Object.assign(PICK, { step: 'subj', s: b.subject, y: b.year, id: subj }); $('picker').classList.add('on'); renderPicker(); }
function closePicker() { $('picker').classList.remove('on'); $('pickBtn').focus(); }
function pickBack() {
  const units = Object.values(BANKS).filter(b => b.subject === PICK.s && b.year === PICK.y);
  const years = uniq(Object.values(BANKS).filter(b => b.subject === PICK.s).map(b => b.year));
  if (PICK.step === 'topic') PICK.step = units.length > 1 ? 'unit' : years.length > 1 ? 'year' : 'subj';
  else if (PICK.step === 'unit') PICK.step = years.length > 1 ? 'year' : 'subj';
  else if (PICK.step === 'year') PICK.step = 'subj';
  else return closePicker();
  renderPicker();
}
function goYear(s) {
  PICK.s = s; const years = uniq(Object.values(BANKS).filter(b => b.subject === s).map(b => b.year)).sort((a, b) => a - b);
  if (years.length === 1) return goUnit(years[0]);
  PICK.step = 'year'; renderPicker();
}
function goUnit(y) {
  PICK.y = y; const units = Object.values(BANKS).filter(b => b.subject === PICK.s && b.year === y);
  if (units.length === 1) return goTopic(units[0].id);
  PICK.step = 'unit'; renderPicker();
}
function goTopic(id) { PICK.id = id; PICK.step = 'topic'; renderPicker(); loadBank(id).then(() => PICK.step === 'topic' && PICK.id === id && renderPicker(), () => PICK.step === 'topic' && renderPicker(true)); }
function renderPicker(failed) {
  const all = Object.values(BANKS), cur = bank();
  const item = (attr, label, sub, sel) => `<button ${attr} class="${sel ? 'sel' : ''}"><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`;
  let title = '', crumbs = [], html = '';
  if (PICK.step === 'subj') {
    title = 'Pilih subjek';
    html = uniq(all.map(b => b.subject)).map(s => { const ys = uniq(all.filter(b => b.subject === s).map(b => b.year)).sort((a, b) => a - b);
      return item(`data-s="${esc(s)}"`, s, 'Tahun ' + ys.join(', '), s === cur.subject); }).join('');
  } else if (PICK.step === 'year') {
    title = 'Pilih tahun'; crumbs = [PICK.s];
    html = uniq(all.filter(b => b.subject === PICK.s).map(b => b.year)).sort((a, b) => a - b).map(y => {
      const n = all.filter(b => b.subject === PICK.s && b.year === y).length;
      return item(`data-y="${y}"`, 'Tahun ' + y, n + ' unit', PICK.s === cur.subject && y === cur.year); }).join('');
  } else if (PICK.step === 'unit') {
    title = 'Pilih unit'; crumbs = [PICK.s, 'Tahun ' + PICK.y];
    html = all.filter(b => b.subject === PICK.s && b.year === PICK.y).map(b => item(`data-u="${b.id}"`, b.title, '', b.id === subj)).join('');
  } else {
    const b = BANKS[PICK.id]; title = 'Pilih topik'; crumbs = [b.subject, 'Tahun ' + b.year, b.title];
    if (!b.items) html = `<p class="note">${failed ? 'Soalan tidak dapat dimuatkan. Semak internet dan cuba lagi.' : 'Memuatkan soalan…'}</p>`;
    else html = groups(b).map(t => { const p = t === 'Semua' ? b.items : b.items.filter(q => b.group(q) === t);
      return item(`data-t="${esc(t)}"`, t === 'Semua' ? 'Semua topik' : t, countText(b, p), b.id === subj && t === topic); }).join('');
  }
  $('pkTitle').textContent = title;
  $('pkCrumbs').textContent = crumbs.join(' › ');
  $('pkBack').textContent = PICK.step === 'subj' ? 'Tutup' : '‹ Kembali';
  $('pkList').innerHTML = html;
  $('pkList').scrollTop = 0;
  $('pkList').querySelectorAll('button').forEach(el => el.addEventListener('click', () => {
    const d = el.dataset;
    if (d.s != null) goYear(d.s); else if (d.y != null) goUnit(+d.y); else if (d.u != null) goTopic(d.u);
    else if (d.t != null) { choose(PICK.id, d.t); closePicker(); }
  }));
  ($('pkList').querySelector('button.sel') || $('pkList').querySelector('button') || $('pkBack')).focus({ preventScroll: true });
}
$('pickBtn').addEventListener('click', openPicker);
$('pkBack').addEventListener('click', pickBack);
$('pkClose').addEventListener('click', closePicker);
$('picker').addEventListener('click', e => { if (e.target === $('picker')) closePicker(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('picker').classList.contains('on')) { e.stopPropagation(); closePicker(); } }, true);
function startWhenReady(mode) {
  const b = bank();
  if (b.items) return start(mode);
  $('pickSub').textContent = b.title + ' · memuatkan…';
  loadBank(subj).then(() => { buildMenu(); start(mode); }, () => { $('pickSub').textContent = 'Soalan tidak dapat dimuatkan. Semak internet dan cuba lagi.'; });
}
$('mSolo').addEventListener('click', () => startWhenReady('solo'));
$('bPlay').addEventListener('click', () => { beep(0, .01); showScr('mode'); });
$('bBack').addEventListener('click', () => showScr('title'));
$('bLb').addEventListener('click', () => openPnl('pnlLb'));
$('bHow').addEventListener('click', () => openPnl('pnlHow'));
$('bSet').addEventListener('click', () => openPnl('pnlSet'));
document.querySelectorAll('.pnl').forEach(p => { p.querySelector('.x').addEventListener('click', closePnl); p.addEventListener('click', e => { if (e.target === p) closePnl(); }); });
$('sndOpt').querySelectorAll('button').forEach(el => el.addEventListener('click', () => { sound = el.dataset.v === '1'; $('bSound').textContent = 'Bunyi: ' + (sound ? 'ya' : 'tidak'); buildMenu(); }));
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
$('bFull').addEventListener('click', () => { const d = document.documentElement;
  if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); else (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); });
document.addEventListener('fullscreenchange', () => { $('bFull').textContent = fsOn() ? 'Keluar skrin penuh' : 'Skrin penuh'; });
document.addEventListener('keydown', e => {
  if (!$('menu').classList.contains('on') || $('picker').classList.contains('on')) return;
  if (e.key === 'Escape') { if (!closePnl() && $('scrMode').classList.contains('on')) showScr('title'); return; }
  if (document.querySelector('.pnl.on')) return;
  if ($('scrTitle').classList.contains('on') && (e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) { e.preventDefault(); showScr('mode'); }
});
$('mDuo').addEventListener('click', () => startWhenReady('duo'));
$('lenOpt').querySelectorAll('button').forEach(el => el.addEventListener('click', () => { len = el.dataset.l; store.set(LEN_KEY, len); buildMenu(); }));
$('duoOpt').querySelectorAll('button').forEach(el => el.addEventListener('click', () => { duoMix = el.dataset.m === '1'; store.set(DUO_KEY, duoMix); buildMenu(); }));
$('bPause').addEventListener('click', togglePause); $('bPause2').addEventListener('click', togglePause);
$('bResume').addEventListener('click', togglePause); $('bQuit').addEventListener('click', toMenu);
$('bSound').addEventListener('click', () => { sound = !sound; $('bSound').textContent = 'Bunyi: ' + (sound ? 'ya' : 'tidak'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.paused && !S.over) togglePause(); });

window.__wkDebug = () => ({ S, draw, update, drawBg });
function boot(d) {
  d = d || {}; saved = Object.assign(saved, store.get('wiraKebun.pemain', {}), d.saved || {});
  const pk = store.get(PICK_KEY, {}); duoMix = store.get(DUO_KEY, true) !== false; const l0 = store.get(LEN_KEY, 'sederhana'); if (LENS[l0]) len = l0;
  if (pk.subj && BANKS[pk.subj]) { subj = pk.subj; if (pk.topic) topic = pk.topic; }
  if (d.subj && BANKS[d.subj]) subj = d.subj;
  if (d.topic) topic = d.topic;
  window.claude?.hot?.snapshot?.(() => ({ subj, topic, saved }));
  drawBg(); buildMenu(); fit(); raf = requestAnimationFrame(loop);
  loadBank(subj).then(() => { if (!groups().includes(topic)) topic = 'Semua'; buildMenu(); }, () => { $('pickSub').textContent = 'Soalan tidak dapat dimuatkan. Semak internet dan cuba lagi.'; });
}
const _set = store.set; store.set = (k, v) => { _set(k, v); if (k === LB_KEY) _set('wiraKebun.pemain', saved); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
if (document.fonts) document.fonts.ready.then(() => drawBg());
window.__WK = { get S() { return S; }, start, update, draw, endGame, showQ: s => showDuoQ(s) };
}
