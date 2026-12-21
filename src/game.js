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
const DRAWH = { cili: 96, durian: 86, serai: 106, kelapa: 104, siput: 62, belalang: 74, kumbang: 72, tikus: 64 };
const LOCS = ['sekolah', 'kampung'].filter(k => AI['bg_' + k]);
let loc = LOCS[0] || '';

// ---------- data ----------
const PLANTS = {
  cili:   { name: 'Cili',   cost: 50,  hp: 100, key: 'Q' },
  durian: { name: 'Durian', cost: 50,  hp: 450, key: 'W' },
  serai:  { name: 'Serai',  cost: 75,  hp: 120, key: 'E' },
  kelapa: { name: 'Kelapa', cost: 100, hp: 120, key: 'R' },
};
const PESTS = {
  siput:    { name: 'Siput',    cost: 20,  hp: 90,  spd: .20, bite: 20, pts: 10 },
  belalang: { name: 'Belalang', cost: 30,  hp: 70,  spd: .42, bite: 15, pts: 15 },
  tikus:    { name: 'Tikus',    cost: 45,  hp: 140, spd: .28, bite: 45, pts: 20 },
  kumbang:  { name: 'Kumbang',  cost: 60,  hp: 260, spd: .16, bite: 25, pts: 30 },
};
const PK = Object.keys(PLANTS), ZK = Object.keys(PESTS);
const ROWS = 5, COLS = 9, CW = 100, OX = 90, OY = 92, W = 1060, H = 600, PCOLS = 6;
const LB_KEY = 'wiraKebun.papan.v1', LB2_KEY = 'wiraKebun.papanBerdua.v1', LEN_KEY = 'wiraKebun.panjang';
// game length, chosen in the menu: solo = waves to clear, duo = minutes
const LENS = {
  pendek:    { name: 'Pendek',    waves: 3, secs: 120, step: 2 },
  sederhana: { name: 'Sederhana', waves: 5, secs: 180, step: 1.25 },
  panjang:   { name: 'Panjang',   waves: 8, secs: 300, step: 1 },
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
    stats: { ok: 0, all: 0 },
    P: { e: mode === 'solo' ? 150 : 100, sel: 'cili', cd: 0, lane: 2, col: 0, deck: deck(mode === 'solo'), q: null, qt: 0, lock: 0, ok: 0, all: 0, input: '' },
    Z: { e: 40, sel: 'siput', cd: 0, lane: 2, deck: deck(), q: null, qt: 0, lock: 0, ok: 0, all: 0 },
    timeLeft: LEN().secs, total: LEN().secs, len, final: false, killed: 0, P2: { pts: 0 }, Z2: { pts: 0 } };
}

// ---------- questions ----------
function nextQ(side, other) {
  const solo = S.mode === 'solo';
  if (!side.deck.length) side.deck = deck(solo);
  // harder (longer) words as the game goes on; meaning and number questions are not filtered
  const p = progress(), lo = 3 + Math.floor(p * 4), hi = p >= .85 ? 99 : lo + 2;
  const fits = q => q.input !== 'text' || bank().input !== 'text' || (q.answer.length >= lo && q.answer.length <= hi);
  let i = -1;
  for (let j = side.deck.length - 1; j >= 0 && j >= side.deck.length - 60; j--) { const q = side.deck[j]; if (fits(q) && !(other && other.q && q.id === other.q.id)) { i = j; break; } }
  let q = i >= 0 ? side.deck.splice(i, 1)[0] : side.deck.pop();
  if (other && other.q && q.id === other.q.id) { if (!side.deck.length) side.deck = deck(solo); q = side.deck.pop(); }
  side.q = q; side.qt = 0; side.input = '';
}
function progress() {
  if (!S) return 0;
  if (S.mode === 'duo') return Math.max(0, Math.min(1, 1 - S.timeLeft / S.total));
  const N = LEN().waves; return N <= 1 ? 1 : Math.max(0, Math.min(1, (S.wave - 1) / (N - 1)));
}
const digits = s => String(s).replace(/\D/g, '');
const fmt = s => { s = digits(s); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
const same = (a, b) => /\d/.test(a) && !/[a-z]/i.test(a) ? digits(a) === digits(b) : String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
function gain(t, mode) {
  const [t0, span] = bank().speed;
  if (mode === 'solo') return 25 + Math.round(25 * Math.max(0, Math.min(1, 1 - (t - t0) / span)));
  if (mode === 'duoT') return 30 + Math.round(20 * Math.max(0, Math.min(1, 1 - (t - 6) / 14)));
  return 20 + Math.round(20 * Math.max(0, Math.min(1, 1 - (t - 4) / 12)));
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------- solo UI ----------
function cardHTML(k, def, key) {
  return `<button class="card" data-k="${k}"><kbd>${key || ''}</kbd><img alt="" src="${IMG[k].src}"><b>${def.name}</b><span><img alt="" src="${IMG.tenaga.src}">${def.cost}</span><i class="cd"></i></button>`;
}
function buildSolo() {
  const txt = bank().input === 'text';
  $('soloCards').innerHTML = PK.map((k, i) => cardHTML(k, PLANTS[k], txt ? String(i + 1) : PLANTS[k].key)).join('');
  $('soloCards').querySelectorAll('.card').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); S.P.sel = b.dataset.k; SFX.pop(); syncCards(); }));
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
    const g = gain(P.qt, 'solo'); P.e += g; P.ok++; S.stats.ok++; S.score += 10 + (g - 25);
    $('soloFb').className = 'fb on ok'; $('soloFb').textContent = `Betul! +${g} tenaga`;
    floatText(OX + 40, OY + 16, `+${g}`, '#ffe36a'); SFX.ok(); P.lock = .9; P.after = 'next';
  } else {
    $('soloFb').className = 'fb on bad';
    $('soloFb').innerHTML = `<h3>Jawapan betul: ${esc(q.answer)}</h3><div class="you">Jawapan kamu: ${esc(bank().input === 'text' ? P.input : fmt(P.input))}</div><pre>${esc(q.explanation)}</pre><button id="fbGo">Faham, teruskan (Enter)</button>`;
    $('fbGo').addEventListener('pointerdown', e => { e.preventDefault(); P.lock = .001; });
    SFX.bad(); P.lock = 12; P.after = 'next';
  }
}

// ---------- duo UI ----------
function sideHTML(side) {
  const isP = side === 'P', defs = isP ? PLANTS : PESTS, keys = isP ? ['A', 'S', 'D', 'F'] : ['J', 'K', 'L', ';'];
  return `<div class="sideh"><span>${isP ? 'Pasukan Kebun' : 'Pasukan Perosak'}</span><span class="en"><img alt="" src="${IMG.tenaga.src}"><b id="en${side}">0</b></span></div>
  <div class="cards">${Object.keys(defs).map(k => cardHTML(k, defs[k], '')).join('')}</div>
  <div class="mcq" id="m${side}"><div class="qtext" id="q${side}"></div><div class="dans" id="a${side}"></div>
  <div class="ansbox"><div class="opts" id="o${side}">${keys.map((k, i) => `<button data-i="${i}"><kbd>${k}</kbd><span></span></button>`).join('')}</div>
  <div class="kb" id="k${side}">${KB.map(k => `<button data-k="${k}" class="${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}">${k === 'ok' ? 'Hantar' : k === 'del' ? '⌫' : k}</button>`).join('')}</div></div>
  <div class="fb" id="fb${side}"></div></div>
  <div class="keys">${isP ? 'Papan kekunci: jawab A S D F · lorong W/X · tukar Q · tanam E' : 'Papan kekunci: jawab J K L ; · lorong O/. · tukar P · hantar I'}</div>`;
}
const KB = [...'qwertyuiop', ...'asdfghjkl', 'del', ...'zxcvbnm', 'ok'];
function buildDuo() {
  $('duo').classList.toggle('mix', duoTyping());
  for (const s of ['P', 'Z']) {
    const el = $(s === 'P' ? 'sideP' : 'sideZ'); el.innerHTML = sideHTML(s);
    el.querySelectorAll('.card').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); S[s].sel = b.dataset.k; SFX.pop(); syncCards(); }));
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
    const g = gain(side.qt, 'duoT') * (S.final ? 2 : 1); side.e += g; side.ok++; S[s + '2'].pts += 10 + Math.round(g / (S.final ? 2 : 1)) - 30 + 10; $('a' + s).classList.add('right'); SFX.ok(); side.lock = .7;
    floatText(s === 'P' ? OX + 60 : W - 120, OY + 16, `+${g}`, '#ffe36a');
  } else {
    $('a' + s).classList.add('wrong'); SFX.bad(); side.lock = 3.2;
    const fb = $('fb' + s); fb.className = 'fb on bad';
    fb.innerHTML = `<h3>Jawapan betul: ${esc(q.answer)}</h3><div class="you">Jawapan kamu: ${esc(side.input)}</div><pre>${esc(q.explanation)}</pre>`;
  }
  side.after = 'next';
}
function answerDuo(s, i) {
  const side = S[s]; if (S.over || S.paused || side.lock > 0 || !side.q || side.typed) return;
  const q = side.q, btns = $('o' + s).querySelectorAll('button'); side.all++;
  const right = q.choices.findIndex(c => same(q.answer, c));
  if (i === right) {
    const g = gain(side.qt, 'duo') * (S.final ? 2 : 1); side.e += g; side.ok++; S[s + '2'].pts += 10 + Math.round(g / (S.final ? 2 : 1)) - 20; btns[i].className = 'right'; SFX.ok(); side.lock = .7;
    floatText(s === 'P' ? OX + 60 : W - 120, OY + 16, `+${g}`, '#ffe36a');
  } else {
    btns[i].className = 'wrong'; btns[right].className = 'right'; SFX.bad(); side.lock = 3.2;
    const fb = $('fb' + s); fb.className = 'fb on bad';
    fb.innerHTML = `<h3>Jawapan betul: ${esc(q.answer)}</h3><pre>${esc(q.explanation)}</pre>`;
  }
  side.after = 'next';
}

// ---------- shared UI sync ----------
function syncCards() {
  if (!S) return;
  const doSide = (root, side, defs) => root.querySelectorAll('.card').forEach(b => {
    const k = b.dataset.k; b.classList.toggle('sel', side.sel === k); b.classList.toggle('no', side.e < defs[k].cost);
    b.querySelector('.cd').style.transform = `scaleY(${Math.max(0, side.cd) / 1.2})`; });
  if (S.mode === 'solo') doSide($('soloCards'), S.P, PLANTS);
  else { doSide($('sideP'), S.P, PLANTS); doSide($('sideZ'), S.Z, PESTS); }
}
function syncHud() {
  const L = Math.max(0, Math.min(3, S.lives)), lv = '<i></i>'.repeat(L) + '<i class="off"></i>'.repeat(3 - L);
  if (S.mode === 'solo') { $('vWave').textContent = `${Math.max(1, S.wave)}/${LEN().waves}`; $('vScore').textContent = S.score; $('vLives').innerHTML = lv; }
  else { $('duoLives').innerHTML = lv; $('enP').textContent = S.P.e; $('enZ').textContent = S.Z.e;
    const t = Math.max(0, Math.ceil(S.timeLeft)); $('clock').textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; }
}
let bannerT = 0;
function banner(html, secs = 2.2) { $('banner').innerHTML = html; $('banner').classList.add('on'); bannerT = secs; }

// ---------- actions ----------
function canPlant(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < (S.mode === 'duo' ? PCOLS : COLS) && !S.plants[r][c]; }
function plant(r, c) {
  const P = S.P, d = PLANTS[P.sel];
  if (!canPlant(r, c)) return false;
  if (P.e < d.cost) { flashMsg(P === S.P && S.mode === 'solo' ? 'Tenaga tidak cukup. Jawab soalan dulu!' : ''); return false; }
  if (P.cd > 0) return false;
  P.e -= d.cost; P.cd = 1.2;
  S.plants[r][c] = { k: P.sel, r, c, hp: d.hp, max: d.hp, cd: .6, born: S.t, hit: 0, fire: 0 };
  puff(OX + c * CW + CW / 2, OY + r * CW + CW / 2, '#c9f27a', 8); SFX.plant(); syncCards(); return true;
}
function firstFree(r) { for (let c = 0; c < PCOLS; c++) if (!S.plants[r][c]) return c; return -1; }
function spawnPest(k, r, mult = 1) {
  const d = PESTS[k];
  if (S.mode === 'duo') mult *= 1 + .35 * progress();
  S.pests.push({ k, r, x: OX + COLS * CW + 40, hp: d.hp * mult, max: d.hp * mult, slow: 0, hit: 0, eat: false, ph: Math.random() * 6 });
}
function sendPest(r) {
  const Z = S.Z, d = PESTS[Z.sel];
  if (Z.e < d.cost || Z.cd > 0) return;
  Z.e -= d.cost; Z.cd = 1.2; spawnPest(Z.sel, r); SFX.pop(); syncCards();
}
let msgT = 0;
function flashMsg(m) { if (m) banner(`<small>${m}</small>`, 1.4); }

// ---------- fx ----------
function puff(x, y, col, n = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 80; S.fx.push({ t: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: .5 + Math.random() * .3, col, r: 4 + Math.random() * 5 }); } }
function floatText(x, y, s, col) { if (S) S.fx.push({ t: 'txt', x, y, s, col, life: 1.1, vy: -40 }); }

// ---------- waves (solo) ----------
function startWave() {
  S.wave++; const N = LEN().waves, last = S.wave >= N, n = 1 + (S.wave - 1) * LEN().step, count = Math.round(n <= 1 ? 3 : 2 + n * 2) + (last ? 2 : 0), interval = Math.max(2.4, 11 - n * .9);
  const types = ['siput'].concat(n >= 2 ? ['belalang'] : [], n >= 3 ? ['tikus'] : [], n >= 4 ? ['kumbang'] : []);
  S.waveQ = []; S.waveT = 0; S.mult = 1 + .32 * (n - 1) + (n > 6 ? .2 * (n - 6) ** 1.5 : 0);
  for (let i = 0; i < count; i++) S.waveQ.push({ at: 2 + i * interval + Math.random() * 2, k: types[Math.random() * types.length | 0], r: Math.random() * ROWS | 0 });
  banner(last ? `Gelombang terakhir!<small>${count} perosak datang. Tahan dan kamu menang!</small>` : `Gelombang ${S.wave} / ${N}<small>${count} perosak datang!</small>`, 2.6); syncHud();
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
      S.nextWave -= dt;
      if (S.wave === 0 && Math.ceil(S.nextWave) !== S._cnt) { S._cnt = Math.ceil(S.nextWave); if (S._cnt <= 5 && S._cnt > 0) banner(`${S._cnt}<small>Perosak hampir sampai!</small>`, 1); }
      if (S.nextWave <= 0) startWave();
    } else {
      S.waveT += dt;
      while (S.waveQ.length && S.waveQ[0].at <= S.waveT) { const w = S.waveQ.shift(); spawnPest(w.k, w.r, S.mult); }
      if (!S.waveQ.length && !S.pests.length && S.wave > 0) { S.score += 30 * S.wave; floatText(W / 2, H / 2, `Gelombang ${S.wave} selesai! +${30 * S.wave}`, '#fff'); S.nextWave = 8;
        if (S.wave >= LEN().waves) return endGame('win'); }
    }
  } else {
    S.timeLeft -= dt; if (S.timeLeft <= 0) return endGame('P');
    if (!S.final && S.timeLeft <= 60) { S.final = true; banner('Minit terakhir!<small>Jawapan betul dapat tenaga x2. Perosak lebih kuat.</small>', 2.8); }
  }
  // slow trickle of energy so slower learners can still play
  S.trickle = (S.trickle || 0) + dt;
  if (S.trickle >= 10) { S.trickle = 0; S.P.e += 5; if (S.mode === 'duo') S.Z.e += 5; }
  // plants
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = S.plants[r][c]; if (!p) continue;
    const px = OX + c * CW + CW / 2, py = OY + r * CW + CW / 2;
    if (p.hit > 0) p.hit -= dt; if (p.fire > 0) p.fire -= dt; p.cd -= dt;
    const ahead = S.pests.filter(z => z.r === r && z.x > px - 20 && z.x < OX + COLS * CW + 10);
    if (p.k === 'cili' && ahead.length && p.cd <= 0) { S.shots.push({ k: 'seed', r, x: px + 30, y: py - 14, dmg: 20 }); p.cd = 1.5; p.fire = .15; }
    if (p.k === 'kelapa' && ahead.length && p.cd <= 0) {
      const tg = ahead.reduce((a, b) => a.x < b.x ? a : b);
      S.shots.push({ k: 'nut', r, x0: px, y0: py - 20, tg, tx: tg.x, t: 0, T: .9, dmg: 70 }); p.cd = 3.2; p.fire = .2; }
    if (p.k === 'serai') for (const z of S.pests) if (z.r === r && z.x > px - 30 && z.x < px + 2.5 * CW) { z.slow = .3; z.hp -= 6 * dt; p.fire = .3; }
    if (p.hp <= 0) { S.plants[r][c] = null; puff(px, py, '#6a4224', 10); if (S.mode === 'duo') S.Z2.pts += 15; }
  }
  // pests
  for (const z of S.pests) {
    const d = PESTS[z.k]; z.ph += dt * 8; if (z.hit > 0) z.hit -= dt; if (z.slow > 0) z.slow -= dt;
    let target = null;
    for (let c = 0; c < COLS; c++) { const p = S.plants[z.r][c]; if (!p) continue; const px = OX + c * CW + CW / 2; if (z.x - px > -10 && z.x - px < 55) target = p; }
    z.eat = !!target;
    if (target) { target.hp -= d.bite * dt * (z.slow > 0 ? .5 : 1); target.hit = .1; if (target.k === 'durian') { z.hp -= 10 * dt; } }
    else z.x -= d.spd * CW * dt * (z.slow > 0 ? .5 : 1) * pace(z.k, z.ph);
  }
  for (const z of S.pests.slice()) {
    if (z.hp <= 0) { S.pests.splice(S.pests.indexOf(z), 1); const y = OY + z.r * CW + CW / 2; puff(z.x, y, '#fff6c8', 9);
      S.killed++; if (S.mode === 'solo') { S.score += PESTS[z.k].pts; floatText(z.x, y - 40, `+${PESTS[z.k].pts}`, '#fff'); } else S.P2.pts += PESTS[z.k].pts; SFX.pop(); }
    else if (z.x < OX - 20) { S.pests.splice(S.pests.indexOf(z), 1); S.lives--; if (S.mode === 'duo') S.Z2.pts += 100; S.shake = .4; SFX.lose(); banner('<small>Perosak masuk ke kebun!</small>', 1.4);
      if (S.lives <= 0) return endGame('Z'); }
  }
  // shots
  for (const s of S.shots.slice()) {
    let done = false;
    if (s.k === 'seed') {
      s.x += 420 * dt;
      const z = S.pests.find(z => z.r === s.r && Math.abs(z.x - s.x) < 30);
      if (z) { z.hp -= s.dmg; z.hit = .12; done = true; puff(s.x, s.y, '#ff6a4d', 3); }
      if (s.x > W) done = true;
    } else {
      s.t += dt; if (S.pests.includes(s.tg)) s.tx = s.tg.x;
      if (s.t >= s.T) { done = true; for (const z of S.pests) if (z.r === s.r && Math.abs(z.x - s.tx) < 45) { z.hp -= s.dmg; z.hit = .15; } puff(s.tx, OY + s.r * CW + CW / 2, '#d9f2a0', 8); }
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
    let c = S.mode === 'solo' ? P.col : firstFree(P.lane);
    if (c >= 0) {
      const ok = canPlant(P.lane, c) && P.e >= PLANTS[P.sel].cost;
      ctx.strokeStyle = ok ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      roundRect(ctx, OX + c * CW + 6, OY + P.lane * CW + 10, CW - 12, CW - 18, 14); ctx.stroke(); ctx.setLineDash([]);
      if (ok) { ctx.globalAlpha = .45; art(P.sel, 'idle', OX + c * CW + CW / 2, OY + P.lane * CW + CW - 6); ctx.globalAlpha = 1; }
    }
  }
  // rows back-to-front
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
      const g = z.eat ? { f: 2, y: 0, rot: Math.sin(z.ph * 1.6) * .06, sx: 1 + Math.max(0, Math.sin(z.ph * 1.6)) * .04, sy: 1 - Math.max(0, Math.sin(z.ph * 1.6)) * .05 } : gait(z.k, z.ph);
      shadow(z.x, by - 4, 30 * (1 - Math.min(.4, g.y / 60)));
      art(z.k, ['walk1', 'walk2', 'eat'][g.f], z.x, by - g.y, { rot: g.rot, sx: g.sx, sy: g.sy, flash: z.hit > 0 });
      if (z.slow > 0) { ctx.fillStyle = 'rgba(180,240,220,.8)'; ctx.font = '700 16px "Baloo 2"'; ctx.fillText('~', z.x, by - 90); }
      if (z.hp < z.max) bar(z.x, by - 92, z.hp / z.max, '#ff6a4d');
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
    else { ctx.font = '800 26px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.s, f.x, f.y); }
    ctx.globalAlpha = 1;
  }
  // solo energy badge on field
  if (S.mode === 'solo') {
    ctx.fillStyle = 'rgba(22,58,31,.85)'; roundRect(ctx, OX + 4, 2, 150, 26, 13); ctx.fill();
    if (IMG.tenaga.complete) ctx.drawImage(IMG.tenaga, OX + 12, 4, 16, 22);
    ctx.fillStyle = '#ffe36a'; ctx.font = '800 20px "Baloo 2",sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${S.P.e} tenaga`, OX + 36, 22);
  }
  ctx.restore();
}
function bar(x, y, f, col) { ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, x - 26, y, 52, 7, 3); ctx.fill(); ctx.fillStyle = col; roundRect(ctx, x - 26, y, 52 * Math.max(0, f), 7, 3); ctx.fill(); }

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
    const P = S.P, txt = bank().input === 'text', map = txt ? { 1: 'cili', 2: 'durian', 3: 'serai', 4: 'kelapa' } : { q: 'cili', w: 'durian', e: 'serai', r: 'kelapa' };
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (txt ? /^[a-z]$/i.test(k) : /^[0-9]$/.test(k)) padKey(k.toLowerCase());
    else if (k === 'Backspace') padKey('del');
    else if (k === 'Enter') padKey('ok');
    else if (map[k.toLowerCase()]) { P.sel = map[k.toLowerCase()]; syncCards(); }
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
  else if (lk === 'q') { S.P.sel = PK[(PK.indexOf(S.P.sel) + 1) % PK.length]; syncCards(); }
  else if (lk === 'e') { const c = firstFree(S.P.lane); if (c >= 0) plant(S.P.lane, c); }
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
  for (const id of ['sWave', 'sScore', 'vLives']) $(id).style.display = mode === 'solo' ? '' : 'none';
  $('rot').classList.toggle('need', mode === 'duo');
  if (mode === 'solo') { buildSolo(); nextQ(S.P); showSoloQ(); banner(`Tahan ${LEN().waves} gelombang untuk menang!<small>Jawab soalan untuk dapat tenaga, kemudian tanam. Perosak datang dalam 20 saat.</small>`, 4); }
  else { S.P.sel = 'cili'; buildDuo(); nextQ(S.P); nextQ(S.Z, S.P); showDuoQ('P'); showDuoQ('Z'); banner(`Mula!<small>Kebun bertahan ${S.total / 60} minit untuk menang. Perosak perlu masuk 3 kali.</small>`, 2.8); }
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
      <p>${winner === 'P' ? `Kebun bertahan ${S.total / 60} minit.` : 'Perosak berjaya masuk ke kebun 3 kali.'} Permainan ${lenName.toLowerCase()}.</p>
      <div class="big"><div><small>Skor Kebun</small><b>${sp}</b><small>Betul ${P.ok}/${P.all} (${pct(P)}%)</small></div><div><small>Skor Perosak</small><b>${sz}</b><small>Betul ${Z.ok}/${Z.all} (${pct(Z)}%)</small></div></div>
      <form class="form" id="lbForm"><input id="fP" maxlength="24" placeholder="Nama pemain Kebun"><input id="fZ" maxlength="24" placeholder="Nama pemain Perosak"><input id="fSekolah" maxlength="40" placeholder="Sekolah" value="${esc(saved.sekolah)}"><button class="btn">Simpan skor</button></form>
      <div id="lbHere"></div>
      <div class="row"><button class="btn alt" id="again">Main lagi</button><button class="btn alt" id="toMenu">Menu utama</button></div>`;
    $('lbForm').addEventListener('submit', ev => { ev.preventDefault();
      const sek = $('fSekolah').value.trim(), d = new Date().toLocaleDateString('ms-MY'), lb = store.get(LB2_KEY, []);
      saved.sekolah = sek;
      const row = (nama, pasukan, skor, s, menang) => ({ nama: nama || pasukan, pasukan, skor, menang, betul: s.ok, soalan: s.all, sekolah: sek, panjang: len, subjek: bank().name, tarikh: d });
      lb.push(row($('fP').value.trim(), 'Kebun', sp, P, winner === 'P'), row($('fZ').value.trim(), 'Perosak', sz, Z, winner !== 'P'));
      lb.sort((a, b) => b.skor - a.skor); store.set(LB2_KEY, lb.slice(0, 50)); _set('wiraKebun.pemain', saved);
      $('lbForm').remove(); $('lbHere').innerHTML = lbTable2(len); });
  } else {
    const won = winner === 'win', acc = S.stats.all ? Math.round(S.stats.ok / S.stats.all * 100) : 0;
    let bonus = 0, stars = 0;
    if (won) { stars = S.lives >= 3 ? 3 : S.lives === 2 ? 2 : 1; bonus = 100 * S.lives + 2 * acc; S.score += bonus; }
    const star = n => '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>';
    box.innerHTML = `<h2>${won ? 'Tahniah! Kebun selamat!' : 'Kebun telah ditawan!'}</h2>
      ${won ? star(stars) + `<p>Kamu tahan ${S.wave} gelombang (permainan ${lenName.toLowerCase()}). Bonus nyawa dan ketepatan: +${bonus}</p>` : `<p>Perosak masuk 3 kali pada gelombang ${S.wave} / ${LEN().waves}. Cuba lagi!</p>`}
      <div class="big"><div><small>Skor</small><b>${S.score}</b></div><div><small>Gelombang</small><b>${S.wave}/${LEN().waves}</b></div><div><small>Jawapan betul</small><b>${S.stats.ok}/${S.stats.all}</b><small>${acc}%</small></div></div>
      <form class="form" id="lbForm"><input id="fNama" maxlength="24" placeholder="Nama" required value="${esc(saved.nama)}"><input id="fKelas" maxlength="16" placeholder="Kelas (cth 4 Bestari)" value="${esc(saved.kelas)}"><input id="fSekolah" maxlength="40" placeholder="Sekolah" value="${esc(saved.sekolah)}"><button class="btn">Simpan skor</button></form>
      <div id="lbHere"></div>
      <div class="row"><button class="btn alt" id="again">Main lagi</button><button class="btn alt" id="toMenu">Menu utama</button></div>`;
    $('lbForm').addEventListener('submit', ev => { ev.preventDefault();
      saved = { nama: $('fNama').value.trim(), kelas: $('fKelas').value.trim(), sekolah: $('fSekolah').value.trim() };
      const lb = store.get(LB_KEY, []); lb.push({ ...saved, skor: S.score, gelombang: S.wave, menang: won, bintang: stars, panjang: len, betul: S.stats.ok, soalan: S.stats.all, subjek: bank().name, topik: topic, tarikh: new Date().toLocaleDateString('ms-MY') });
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
  return `<table><thead><tr><th>#</th><th>Nama</th><th>Kelas</th><th>Skor</th><th>Gel.</th><th>Betul</th></tr></thead><tbody>${
    lb.slice(0, 10).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nama)}${x.bintang ? ' <span class="stars sm">' + '★'.repeat(+x.bintang || 0) + '</span>' : ''}<br><small>${esc([x.sekolah, x.subjek].filter(Boolean).join(' · '))}</small></td><td>${esc(x.kelas)}</td><td><b>${+x.skor || 0}</b></td><td>${+x.gelombang || 0}</td><td>${+x.betul || 0}/${+x.soalan || 0}</td></tr>`).join('')}</tbody></table>`;
}
function lbTable2(l = len) {
  const lb = store.get(LB2_KEY, []).filter(x => lenOf(x) === l);
  if (!lb.length) return `<p class="note">Belum ada skor Mod Berdua untuk permainan ${LENS[l].name.toLowerCase()}.</p>`;
  return `<table><thead><tr><th>#</th><th>Nama</th><th>Pasukan</th><th>Skor</th><th>Betul</th></tr></thead><tbody>${
    lb.slice(0, 10).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nama)}${x.menang ? ' 🏆' : ''}<br><small>${esc([x.sekolah, x.subjek].filter(Boolean).join(' · '))}</small></td><td>${esc(x.pasukan)}</td><td><b>${+x.skor || 0}</b></td><td>${+x.betul || 0}/${+x.soalan || 0}</td></tr>`).join('')}</tbody></table>`;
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
